// Runs a test in headless Chromium against a local static server.
//   node tests/run.cjs smoke            -> gameplay smoke test, prints RESULT: PASS / FAIL
//   node tests/run.cjs demo <level> <s> -> lets the CPU play a level and prints progress
//   node tests/run.cjs shot <file>      -> screenshot of the title screen (and more, see below)
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".ttf": "font/ttf" };

function serve() {
  const server = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" });
    fs.createReadStream(p).pipe(res);
  });
  return new Promise((ok) => server.listen(0, () => ok(server)));
}

(async () => {
  const [mode = "smoke", ...args] = process.argv.slice(2);
  const server = await serve();
  const url = `http://localhost:${server.address().port}/index.html?test`;
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
    if (m.type() === "log") console.log(m.text());
  });
  await page.goto(url);
  try {
    await page.waitForFunction(() => window.game && window.game.tick, null, { timeout: 30000 });
  } catch (e) {
    console.log("game did not start:\n" + errors.join("\n"));
    console.log("RESULT: FAIL");
    process.exit(1);
  }
  let ok = true;
  if (mode === "smoke") {
    const res = await page.evaluate(async () => (await import("./tests/smoke-page.js")).runSmoke(window.game));
    ok = res.length === 0 && errors.length === 0;
    if (errors.length) console.log("page errors:\n" + errors.join("\n"));
    console.log("RESULT: " + (ok ? "PASS" : "FAIL " + JSON.stringify(res)));
  } else if (mode === "demo") {
    const [lvl = 0, secs = 90] = args.map(Number);
    await page.evaluate(async ([lvl, secs]) => (await import("./tests/smoke-page.js")).runDemo(window.game, lvl, secs), [lvl, secs]);
    if (errors.length) console.log("page errors:\n" + errors.join("\n"));
  } else if (mode === "shot") {
    const out = args[0] || "shot";
    const scale = Number(args[1] || 1);
    if (scale !== 1) {
      await page.setViewportSize({ width: 1280, height: 720 });
    }
    await page.evaluate(() => window.game.tick(1 / 60) || window.game.render());
    await page.screenshot({ path: out + "-title.png" });
    await page.evaluate(async () => (await import("./tests/smoke-page.js")).stageScene(window.game));
    await page.screenshot({ path: out + "-play.png" });
    await page.evaluate(() => {
      const g = window.game;
      g.loadLevel(6);
      g.showBriefing(6);
      g.render();
    });
    await page.screenshot({ path: out + "-brief.png" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    await page.evaluate(async () => (await import("./tests/smoke-page.js")).stageScene(window.game));
    await page.evaluate(() => window.game.render());
    await page.screenshot({ path: out + "-phone.png" });
    if (errors.length) console.log("page errors:\n" + errors.join("\n"));
  }
  await browser.close();
  server.close();
  process.exit(ok ? 0 : 1);
})();
