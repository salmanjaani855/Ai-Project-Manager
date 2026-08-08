/**
 * E2E: delete button visible at rest on /projects, DELETE returns 200, row gone.
 * Run: node scripts/verify-project-delete.mjs
 */
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://localhost:3000";
const outDir = path.resolve("scripts", "e2e-shots");
fs.mkdirSync(outDir, { recursive: true });
const shot = (name) => path.join(outDir, name);

const email = `projdel_${Date.now()}@example.com`;
const password = "password123";
const projectName = `Delete Me ${Date.now()}`;

async function api(pathname, { method = "GET", body, cookie } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${BASE}${pathname}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.getSetCookie?.() || [];
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  return { status: res.status, data, setCookie };
}

function cookieHeaderFromSetCookie(setCookie) {
  return setCookie
    .map((c) => c.split(";")[0])
    .filter(Boolean)
    .join("; ");
}

function tokenFromCookieHeader(cookieHeader) {
  const match = cookieHeader.match(/apm_token=([^;]+)/);
  return match?.[1] || "";
}

console.log("Signup…");
const signup = await api("/api/auth/signup", {
  method: "POST",
  body: { name: "Delete Tester", email, password },
});
if (signup.status >= 400) {
  console.error("Signup failed", signup.status, signup.data);
  process.exit(1);
}
let cookie = cookieHeaderFromSetCookie(signup.setCookie);
if (!cookie) {
  const login = await api("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
  cookie = cookieHeaderFromSetCookie(login.setCookie);
}
const token = tokenFromCookieHeader(cookie);
if (!token) {
  console.error("No apm_token cookie");
  process.exit(1);
}
console.log("Auth ok:", email);

console.log("Create project…");
const created = await api("/api/projects", {
  method: "POST",
  cookie,
  body: {
    name: projectName,
    clientMessage:
      "Client needs a full marketing site with blog, CMS, and contact form for a bakery.",
    status: "Planning",
    priority: "Medium",
    tasks: [
      {
        title: "Discovery",
        description: "Kickoff",
        estimatedHours: 4,
        priority: "High",
      },
    ],
  },
});
if (created.status >= 400 || !created.data?.project?.id) {
  console.error("Create failed", created.status, created.data);
  process.exit(1);
}
const projectId = created.data.project.id;
console.log("Project id:", projectId);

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

const deleteStatuses = [];
page.on("response", (res) => {
  if (
    res.url().includes(`/api/projects/${projectId}`) &&
    res.request().method() === "DELETE"
  ) {
    deleteStatuses.push(res.status());
  }
});

page.on("dialog", async (dialog) => {
  console.log("Confirm dialog:", dialog.message());
  await dialog.accept();
});

await page.goto(`${BASE}/projects`, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "All projects" }).waitFor({
  timeout: 15000,
});

const row = page.locator("div", { hasText: projectName }).filter({
  has: page.getByRole("button", { name: new RegExp(`Delete project`, "i") }),
}).first();
await row.waitFor({ timeout: 15000 });

const deleteBtn = page.getByRole("button", {
  name: `Delete project ${projectName}`,
});
await deleteBtn.waitFor({ state: "visible", timeout: 10000 });

const idleOpacity = await deleteBtn.evaluate(
  (el) => getComputedStyle(el).opacity,
);
const idleVisibility = await deleteBtn.evaluate(
  (el) => getComputedStyle(el).visibility,
);
const box = await deleteBtn.boundingBox();
console.log(`Idle opacity: ${idleOpacity}, visibility: ${idleVisibility}`);
console.log(`Button box: ${JSON.stringify(box)}`);

await page.screenshot({
  path: shot("projects-delete-at-rest.png"),
  fullPage: false,
});

const beforeCount = await page.getByRole("button", {
  name: /Delete project/i,
}).count();
console.log("Delete buttons visible:", beforeCount);

await Promise.all([
  page.waitForResponse(
    (res) =>
      res.url().includes(`/api/projects/${projectId}`) &&
      res.request().method() === "DELETE",
    { timeout: 15000 },
  ),
  deleteBtn.click(),
]);
await page.waitForTimeout(400);

const stillThere = await page.getByText(projectName, { exact: true }).count();
console.log(`Project name count after delete: ${stillThere}`);
console.log(`DELETE statuses: ${JSON.stringify(deleteStatuses)}`);

await page.screenshot({
  path: shot("projects-delete-after.png"),
  fullPage: false,
});

const listCheck = await api("/api/projects", { cookie });
const stillInApi = (listCheck.data.projects || []).some(
  (p) => p.id === projectId,
);
console.log("Still in API list:", stillInApi);

const pass =
  Number(idleOpacity) === 1 &&
  idleVisibility === "visible" &&
  box &&
  box.width > 0 &&
  box.height > 0 &&
  deleteStatuses.includes(200) &&
  stillThere === 0 &&
  !stillInApi;

console.log(pass ? "RESULT: PASS" : "RESULT: FAIL");
console.log("Screenshot:", shot("projects-delete-at-rest.png"));

await browser.close();
process.exit(pass ? 0 : 1);
