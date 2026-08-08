import { errorResponse, jsonResponse, readJsonBody, requireSession, unauthorized } from "@/lib/api";
import { createGeminiClient, createPlanModel } from "@/lib/gemini";
import { PLAN_SYSTEM_PROMPT, buildPlanUserPrompt } from "@/lib/ai/prompt";
import { normalizePlan, parsePlanJson } from "@/lib/ai/plan";

export const maxDuration = 60;

const MIN_MESSAGE_LENGTH = 20;
const MAX_MESSAGE_LENGTH = 8000;

/** Maps a Gemini SDK failure onto a user-facing message and HTTP status. */
function describeGeminiError(err) {
  const status = err?.status ?? err?.statusCode;
  const message = typeof err?.message === "string" ? err.message.toLowerCase() : "";

  if (
    message.includes("timeout") ||
    message.includes("deadline") ||
    err?.name === "AbortError"
  ) {
    return {
      status: 504,
      message: "The AI service took too long to respond. Please try again.",
    };
  }

  if (
    message.includes("fetch failed") ||
    message.includes("network") ||
    message.includes("econnrefused") ||
    message.includes("enotfound")
  ) {
    return {
      status: 502,
      message: "Could not reach the AI service. Check your connection and try again.",
    };
  }

  switch (status) {
    case 401:
    case 403:
      return {
        status: 503,
        message:
          "The AI service rejected the configured API key. Check GEMINI_API_KEY.",
      };
    case 429:
      return {
        status: 429,
        message:
          "The AI service is rate limited right now. Wait a moment and try again.",
      };
    case 400:
      return {
        status: 502,
        message: "The AI service rejected the request. Try rephrasing the message.",
      };
    default:
      break;
  }

  if (
    message.includes("api key") ||
    message.includes("api_key") ||
    message.includes("invalid key") ||
    message.includes("permission denied")
  ) {
    return {
      status: 503,
      message:
        "The AI service rejected the configured API key. Check GEMINI_API_KEY.",
    };
  }

  if (typeof status === "number" && status >= 500) {
    return {
      status: 502,
      message: "The AI service is temporarily unavailable. Please try again.",
    };
  }

  return {
    status: 500,
    message: "Something went wrong while generating the plan. Please try again.",
  };
}

/**
 * Generates a project plan from a raw client message.
 * Intentionally does not persist anything — the user reviews and edits first,
 * then POSTs the result to /api/projects.
 */
export async function POST(request) {
  const session = await requireSession();
  if (!session) return unauthorized();

  const body = await readJsonBody(request);
  if (!body) return errorResponse("Request body must be valid JSON.", 400);

  const clientMessage =
    typeof body.clientMessage === "string" ? body.clientMessage.trim() : "";

  if (clientMessage.length < MIN_MESSAGE_LENGTH) {
    return errorResponse(
      `Paste at least ${MIN_MESSAGE_LENGTH} characters of the client message.`,
      400,
    );
  }
  if (clientMessage.length > MAX_MESSAGE_LENGTH) {
    return errorResponse(
      `The client message is too long (max ${MAX_MESSAGE_LENGTH} characters).`,
      413,
    );
  }

  const client = createGeminiClient();
  if (!client) {
    return errorResponse(
      "AI generation is not configured. Add GEMINI_API_KEY to .env.local.",
      503,
    );
  }

  let content;
  try {
    const model = createPlanModel(client, {
      systemInstruction: PLAN_SYSTEM_PROMPT,
      temperature: 0.3,
    });

    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [{ text: buildPlanUserPrompt(clientMessage) }],
        },
      ],
    });

    content = result?.response?.text?.() ?? "";
  } catch (err) {
    const { status, message } = describeGeminiError(err);
    console.error("[api/generate] gemini", err?.status ?? "", err?.message ?? err);
    return errorResponse(message, status);
  }

  try {
    const plan = normalizePlan(parsePlanJson(content));
    return jsonResponse({ plan });
  } catch (err) {
    console.error("[api/generate] parse", err?.message ?? err);
    return errorResponse(
      "The AI returned an unreadable plan. Please try generating again.",
      502,
    );
  }
}
