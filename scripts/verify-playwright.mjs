import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = process.env.APP_URL || "http://127.0.0.1:4173/pixelmaker-mobile/";
const ARTIFACTS = "/opt/cursor/artifacts";

function attachLogging(page, bag) {
  page.on("console", (msg) => {
    if (msg.type() === "error") bag.consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => bag.consoleErrors.push(String(err)));
  page.on("response", (res) => {
    if (res.status() === 404) bag.notFound.push(res.url());
  });
}

async function assertClean(bag, label) {
  if (bag.consoleErrors.length || bag.notFound.length) {
    throw new Error(`${label} console=${JSON.stringify(bag.consoleErrors)} 404=${JSON.stringify(bag.notFound)}`);
  }
}

async function checkViewport(browser, size) {
  const bag = { consoleErrors: [], notFound: [] };
  const page = await browser.newPage({ viewport: size, hasTouch: true });
  attachLogging(page, bag);
  await page.goto(BASE, { waitUntil: "networkidle" });
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      scrollHeight: doc.scrollHeight,
      clientHeight: doc.clientHeight,
      bodyHeight: document.body.getBoundingClientRect().height,
    };
  });
  if (overflow.scrollWidth > overflow.clientWidth + 1) {
    throw new Error(`horizontal overflow at ${size.width}x${size.height}: ${JSON.stringify(overflow)}`);
  }
  if (overflow.bodyHeight < size.height - 2) {
    throw new Error(`height collapse at ${size.width}x${size.height}: ${JSON.stringify(overflow)}`);
  }
  for (const tab of ["sprites", "objects", "rooms", "sounds"]) {
    await page.getByTestId(`tab-${tab}`).click();
    await page.waitForTimeout(80);
  }
  await assertClean(bag, `${size.width}x${size.height}`);
  await page.close();
}

async function main() {
  await mkdir(ARTIFACTS, { recursive: true });
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox", "--disable-gpu"],
  });

  for (const size of [
    { width: 412, height: 915 },
    { width: 390, height: 844 },
    { width: 915, height: 412 },
    { width: 1280, height: 720 },
  ]) {
    await checkViewport(browser, size);
  }

  const bag = { consoleErrors: [], notFound: [] };
  const page = await browser.newPage({ viewport: { width: 412, height: 915 }, hasTouch: true, acceptDownloads: true });
  attachLogging(page, bag);
  await page.goto(BASE, { waitUntil: "networkidle" });

  await page.getByTestId("tab-sprites").click();
  const canvas = page.getByTestId("sprite-canvas");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("sprite canvas missing");
  await page.getByTestId("tool-pencil").click();
  await page.mouse.click(box.x + 20, box.y + 20);
  await page.screenshot({ path: join(ARTIFACTS, "sprite-editor-mobile.png") });

  await page.getByTestId("tab-rooms").click();
  await page.screenshot({ path: join(ARTIFACTS, "room-editor-mobile.png") });

  await page.getByTestId("open-projects").click();
  for (const id of ["sky-hopper", "dungeon-quest", "outpost-defense"]) {
    await page.getByTestId(`template-${id}`).click();
    await page.getByTestId("open-projects").click();
  }
  await page.getByTestId("template-sky-hopper").click();

  await page.getByTestId("play-game").click();
  await page.getByTestId("play-mode").waitFor();
  await page.getByTestId("btn-right").dispatchEvent("pointerdown");
  await page.waitForTimeout(250);
  await page.getByTestId("btn-right").dispatchEvent("pointerup");
  await page.getByTestId("btn-a").dispatchEvent("pointerdown");
  await page.waitForTimeout(80);
  await page.getByTestId("btn-a").dispatchEvent("pointerup");
  await page.screenshot({ path: join(ARTIFACTS, "play-mode-mobile.png") });
  await page.getByTestId("play-back").click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByTestId("export-html").click();
  const download = await downloadPromise;
  const exportPath = join(tmpdir(), await download.suggestedFilename());
  await download.saveAs(exportPath);
  const html = await readFile(exportPath, "utf8");
  if (/https?:\/\//i.test(html) || /<script[^>]+src=/i.test(html)) {
    throw new Error("exported HTML is not self-contained");
  }

  const exported = await browser.newPage({ viewport: { width: 412, height: 915 } });
  const exportBag = { consoleErrors: [], notFound: [] };
  attachLogging(exported, exportBag);
  const server = createServer(async (_req, res) => {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  await exported.goto(`http://127.0.0.1:${port}/game.html`, { waitUntil: "networkidle" });
  await exported.waitForSelector("#game");
  await exported.waitForTimeout(400);
  const pixels = await exported.evaluate(() => {
    const canvas = document.getElementById("game");
    const ctx = canvas.getContext("2d");
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    return data.some((v, i) => i % 4 !== 3 && v !== 0);
  });
  if (!pixels) throw new Error("exported game canvas appears blank");
  await assertClean(exportBag, "exported html");
  await assertClean(bag, "studio flow");
  server.close();
  await browser.close();
  await writeFile(join(ARTIFACTS, "playwright-verify.json"), JSON.stringify({ ok: true, exportPath }, null, 2));
  console.log("Playwright verification passed");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
