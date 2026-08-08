/**
 * Self-contained E2E check for the always-visible task delete button.
 * Signs up a throwaway account, seeds a project with tasks, then verifies
 * in a real browser that the delete button is fully visible at rest and
 * that clicking it deletes the task (PATCH 200).
 *
 * Run: node scripts/verify-task-delete-full.mjs
 */
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://localhost:3000";

const outDir = path.resolve("scripts", "e2e-shots");
fs.mkdirSync(outDir, { recursive: true });
const shot = (name) => path.join(outDir, name);

// --- Seed: signup + project with tasks ---
const email = `test-delete-${Date.now()}@example.com`;
const signupRes = await fetch(`${BASE}/api/auth/signup`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    name: "Delete Tester",
    email,
    password: "password123",
  }),
});
if (signupRes.status !== 201) {
  console.error(`Signup failed (${signupRes.status}):`, await signupRes.text());
  process.exit(1);
}
const setCookie = signupRes.headers.get("set-cookie") ?? "";
const tokenMatch = setCookie.match(/apm_token=([^;]+)/);
if (!tokenMatch) {
  console.error("No apm_token cookie in signup response.");
  process.exit(1);
}
const token = tokenMatch[1];

const projectRes = await fetch(`${BASE}/api/projects`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    cookie: `apm_token=${token}`,
  },
  body: JSON.stringify({
    name: "Delete Verify Project",
    clientMessage:
      "Seeded project for verifying the always-visible task delete button.",
    priority: "High",
    estimate: {
      totalHours: 10,
      hourlyRate: 50,
      totalCost: 500,
      currency: "USD",
      note: "seed",
    },
    timeline: {
      startDate: "2026-08-08",
      endDate: "2026-09-08",
      durationDays: 30,
      description: "seed",
    },
    tasks: [
      {
        title: "First task",
        description: "Task one",
        estimatedHours: 2,
        priority: "High",
      },
      {
        title: "Second task",
        description: "Task two",
        estimatedHours: 3,
        priority: "Medium",
      },
    ],
    milestones: [],
    riskAnalysis: [],
  }),
});
const projectData = await projectRes.json();
const projectId = projectData?.project?._id ?? projectData?.project?.id;
if (!projectRes.ok || !projectId) {
  console.error(`Project seed failed (${projectRes.status}):`, projectData);
  process.exit(1);
}
console.log(`Seeded project ${projectId} for ${email}`);

// --- Browser verification ---
const browser = await chromium.launch({ channel: "msedge", headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
});
await context.addCookies([
  {
    name: "apm_token",
    value: token,
    domain: "localhost",
    path: "/",
    httpOnly: true,
  },
]);
const page = await context.newPage();

const patchResponses = [];
page.on("response", (res) => {
  if (
    res.url().includes(`/api/projects/${projectId}`) &&
    res.request().method() === "PATCH"
  ) {
    patchResponses.push(res.status());
  }
});

await page.goto(`${BASE}/projects/${projectId}`, { waitUntil: "networkidle" });
await page
  .getByRole("heading", { name: "Edit project" })
  .waitFor({ timeout: 15000 });

const tasksHeading = page.getByRole("heading", { name: /^Tasks \(\d+\)$/ });
await tasksHeading.waitFor({ timeout: 15000 });
const beforeCount = (await tasksHeading.textContent()).match(/\((\d+)\)/)[1];
console.log(`Tasks before: ${beforeCount}`);

const deleteButtons = page.getByRole("button", { name: /^Delete task \d+$/ });
const buttonCount = await deleteButtons.count();
console.log(`Delete buttons rendered: ${buttonCount}`);

// Check every task card's delete button at rest (no hover).
await tasksHeading.scrollIntoViewIfNeeded();
const restStates = [];
for (let i = 0; i < buttonCount; i++) {
  const state = await deleteButtons.nth(i).evaluate((el) => {
    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return {
      opacity: cs.opacity,
      color: cs.color,
      visible: rect.width > 0 && rect.height > 0,
    };
  });
  restStates.push(state);
}
console.log("Rest states:", JSON.stringify(restStates));
await page.screenshot({ path: shot("1-rest-no-hover.png"), fullPage: false });

// Click the first delete button and confirm the task is removed via PATCH.
await deleteButtons.first().click();
await page.getByText("Task deleted.").waitFor({ timeout: 15000 });
await page.waitForTimeout(300);
const afterCount = (await tasksHeading.textContent()).match(/\((\d+)\)/)[1];
console.log(`Tasks after: ${afterCount}`);
console.log(`PATCH statuses: ${JSON.stringify(patchResponses)}`);
await page.screenshot({ path: shot("2-after-delete.png"), fullPage: false });

const pass =
  buttonCount === Number(beforeCount) &&
  restStates.every((s) => Number(s.opacity) === 1 && s.visible) &&
  Number(afterCount) === Number(beforeCount) - 1 &&
  patchResponses.length > 0 &&
  patchResponses.every((s) => s === 200);
console.log(pass ? "RESULT: PASS" : "RESULT: FAIL");

await browser.close();
process.exit(pass ? 0 : 1);
