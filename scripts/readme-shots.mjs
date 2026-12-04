// Plays a short Pass & Play win through the UI (desktop click, then phone tap), checks the
// win-next-move warning and the victory glow, and saves README screenshots.
// Usage: npm run build; npx vite preview --port 5341; node scripts/readme-shots.mjs docs/screenshots [url]
import { chromium, devices } from "playwright";
const [out, url = "http://localhost:5341"] = process.argv.slice(2);
const W = ["e2e4", "e1e2", "e2e3", "d1h5", "h5f7", "f7f8", "e3f4", "f4f5", "f5f6", "f6e7", "e7e8"];
const B = ["e7e5", "e8e7", "e7d6", "a7a6", "a6a5", "a5a4", "h7h6", "h6h5", "b8c6", "c6b8"];
async function run(mobile) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext(mobile ? { ...devices["iPhone 13"] } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.goto(url);
  await page.waitForTimeout(700);
  if (!mobile) await page.screenshot({ path: `${out}/home.jpg`, type: "jpeg", quality: 82 });
  await page.getByText("Pass & Play").first().click();
  await page.waitForTimeout(600);
  const tapSq = async (name) => { const el = page.locator(`[data-square="${name}"]`); mobile ? await el.tap() : await el.click(); };
  for (let i = 0; i < W.length; i++) {
    for (const id of [W[i], B[i]]) {
      if (!id) continue;
      const before = await page.locator(".move-list li, .move-list .move, [class*=move-entry]").count();
      await tapSq(id.slice(0, 2)); await page.waitForTimeout(120); await tapSq(id.slice(2, 4));
      await page.waitForTimeout(450);
      if (id === "f6e7") {
        const warn = await page.locator(".diplomat-warning").textContent().catch(() => null);
        console.log(mobile ? "mobile" : "desktop", "warning after De7:", warn, "threat squares:", await page.locator(".diplomat-threat").count());
        await page.screenshot({ path: `${out}/${mobile ? "mobile-threat" : "threat"}.jpg`, type: "jpeg", quality: 82 });
      }
    }
  }
  await page.waitForTimeout(900);
  const dialog = await page.locator(".modal-dialog h2").first().textContent().catch(() => null);
  console.log(mobile ? "mobile" : "desktop", "dialog:", dialog);
  await page.getByText("View board").click().catch(() => {});
  await page.waitForTimeout(500);
  console.log("victory squares:", await page.locator(".diplomat-victory").count(), "panel:", (await page.locator(".diplomat-status").textContent())?.slice(0, 160));
  await page.screenshot({ path: `${out}/${mobile ? "mobile-win" : "win"}.jpg`, type: "jpeg", quality: 82 });
  console.log("errors", JSON.stringify(errors));
  await browser.close();
}
await run(false);
await run(true);
