// Checks the sky rules in js/sky.js and js/moonnames.js.
// Run with: node --test tests/
// Uses only Node's built-in test runner, so there is nothing to install.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// Load the browser scripts into one shared scope, as the page does.
const ctx = vm.createContext({});
for (const file of ["js/vendor/astronomy.browser.min.js", "js/sky.js", "js/moonnames.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), ctx);
}
const run = (code) => vm.runInContext(code, ctx);

// Which night counts as "tonight", as Seattle dates "start-end".
// Seattle is UTC-8 in December.
const nightFor = (utc) => run(`(() => {
  const w = darkWindow(new Date("${utc}"));
  const day = (d) => d.toLocaleDateString("en-US", { timeZone: TIME_ZONE });
  return day(w.start) + "-" + day(w.end);
})()`);

test("tonight is the right night at any hour", () => {
  assert.strictEqual(nightFor("2026-12-17T05:00:00Z"), "12/16/2026-12/17/2026", "9pm Dec 16");
  assert.strictEqual(nightFor("2026-12-17T10:00:00Z"), "12/16/2026-12/17/2026", "2am Dec 17: still last night");
  assert.strictEqual(nightFor("2026-12-17T17:00:00Z"), "12/17/2026-12/18/2026", "9am Dec 17: the coming night");
});

test("planet stretches match working out the position at every step", () => {
  const same = run(`(() => {
    const night = darkWindow(new Date("2026-03-20T20:00:00Z"));
    return PLANETS.every((p) => {
      const fast = stretches(p.name, night).map((s) => s.start.getTime() + "-" + s.end.getTime());
      const exact = [];
      let current = null;
      for (let t = night.start.getTime(); t <= night.end.getTime(); t += STEP_MINUTES * 60 * 1000) {
        if (altitude(p.name, new Date(t)) >= ABOVE) {
          current = current || { start: t };
          current.end = t;
        } else if (current) { exact.push(current.start + "-" + current.end); current = null; }
      }
      if (current) exact.push(current.start + "-" + current.end);
      return fast.join() === exact.join();
    });
  })()`);
  assert.strictEqual(same, true);
});

test("best time is a range of whole hours inside the time the planet is up", () => {
  const ok = run(`(() => {
    const stretch = { start: new Date("2026-12-17T01:10:00Z"), end: new Date("2026-12-17T06:40:00Z"), peak: new Date("2026-12-17T04:00:00Z") };
    const h = bestHours(stretch);
    return h.start >= stretch.start && h.end <= stretch.end && h.start.getUTCMinutes() === 0 && h.end - h.start === 2 * HOUR;
  })()`);
  assert.strictEqual(ok, true);
});

test("2026 full Moon names follow the Harvest and Blue Moon rules", () => {
  const names = run(`nameFullMoons(fullMoonsInYear(2026), 2026).map((m) => m.name)`);
  assert.strictEqual(names.length, 13);
  assert.strictEqual(names[5], "Blue Moon", "second full Moon in May (May 31)");
  assert.strictEqual(names[9], "Harvest Moon", "closest to the September equinox");
  assert.strictEqual(names[10], "Hunter's Moon", "the one after the Harvest Moon");
});
