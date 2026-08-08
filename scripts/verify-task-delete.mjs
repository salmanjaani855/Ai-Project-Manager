/**
 * One-off E2E check for the task delete button on /projects/[id].
 * Run: node scripts/verify-task-delete.mjs <projectId> <apmTokenCookie>
 */
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const [, , projectId, token] = process.argv;
if (!projectId || !token) {
  console.error("Usage: node scripts/verify-task-delete.mjs <projectId> <apmToken>");
  process.exit(1);
}

const outDir = path.resolve("scripts", "e2e-shots");
fs.mkdirSync(outDir, { recursive: true });
const shot = (name) => path.join(outDir, name);

const browser = await chromium.launch({ channel: "msedge", headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await context.addCookies([
  { name: "apm_token", value: token, domain: "localhost", path: "/", httpOnly: true },
]);
const page = await context.newPage();

const patchResponses = [];
page.on("response", (res) => {
  if (res.url().includes(`/api/projects/${projectId}`) && res.request().method() === "PATCH") {
    patchResponses.push(res.status());
  }
});

await page.goto(`http://localhost:3000/projects/${projectId}`, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "Edit project" }).waitFor({ timeout: 15000 });

const tasksHeading = page.getByRole("heading", { name: /^Tasks \(\d+\)$/ });
await tasksHeading.waitFor({ timeout: 15000 });
const beforeCount = (await tasksHeading.textContent()).match(/\((\d+)\)/)[1];
console.log(`Tasks before: ${beforeCount}`);

const deleteBtn = page.getByRole("button", { name: "Delete task 1" });
await deleteBtn.waitFor({ state: "attached", timeout: 10000 });
console.log("Delete button present in DOM:", await deleteBtn.count());

await tasksHeading.scrollIntoViewIfNeeded();
const idleOpacity = await deleteBtn.evaluate((el) => getComputedStyle(el).opacity);
console.log(`Idle opacity: ${idleOpacity}`);
await page.screenshot({ path: shot("1-before-hover.png"), fullPage: false });

// Hover the task card and let the opacity transition finish.
const taskCard = page.locator("form > div", { hasText: "Task 1" });
await deleteBtn.hover();
await page.waitForTimeout(400);
const hoverOpacity = await deleteBtn.evaluate((el) => getComputedStyle(el).opacity);
console.log(`Hover opacity: ${hoverOpacity}`);
await page.screenshot({ path: shot("2-hover.png"), fullPage: false });

await deleteBtn.click();
await page.getByText("Task deleted.").waitFor({ timeout: 15000 });
await page.waitForTimeout(300);
const afterCount = (await tasksHeading.textContent()).match(/\((\d+)\)/)[1];
console.log(`Tasks after: ${afterCount}`);
console.log(`PATCH statuses: ${JSON.stringify(patchResponses)}`);
await page.screenshot({ path: shot("3-after-delete.png"), fullPage: false });

const pass =
  Number(afterCount) === Number(beforeCount) - 1 &&
  patchResponses.every((s) => s === 200) &&
  patchResponses.length > 0 &&
  Number(idleOpacity) === 1 &&
  Number(hoverOpacity) === 1;
console.log(pass ? "RESULT: PASS" : "RESULT: FAIL");

await browser.close();
process.exit(pass ? 0 : 1);
