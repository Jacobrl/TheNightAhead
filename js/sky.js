// Shared sky calculations for Seattle, used by the Tonight view and the
// month calendar.
//
// Planet positions and Moon phase times come from Astronomy Engine
// (js/vendor/astronomy.browser.min.js, MIT license):
// https://github.com/cosinekitty/astronomy
// Checked on 2026-12-09: planet positions match NASA JPL Horizons, and all
// 50 Moon phases in 2026 match the US Naval Observatory within 2 minutes.
//
// How the site decides "you can see it tonight" (see docs/requirements.md):
// - the sky is dark enough: the Sun is at least 6 degrees below the
//   horizon, the end of civil twilight (US Naval Observatory);
// - the planet is high enough: at least 10 degrees above the horizon
//   (NASA says 10 degrees or higher is best);
// - it is one of the five planets NASA lists as visible without a
//   telescope.
// These limits are our own choice, built from those sources.

const SEATTLE = { latitude: 47.61, longitude: -122.33, heightMeters: 0 };
const TIME_ZONE = "America/Los_Angeles";

const SUN_BELOW = -6;     // degrees: end of civil twilight
const ABOVE = 10;         // degrees above the horizon
const STEP_MINUTES = 10;  // how often to check the sky through the night
const HOUR = 60 * 60 * 1000;

const PLANETS = [
  { name: "Mercury", nakedEye: true },
  { name: "Venus",   nakedEye: true },
  { name: "Mars",    nakedEye: true },
  { name: "Jupiter", nakedEye: true },
  { name: "Saturn",  nakedEye: true },
  // NASA: Uranus is very faint, so a telescope is recommended.
  { name: "Uranus",  nakedEye: false, telescope: "Telescope recommended" },
  // NASA: Neptune needs a telescope.
  { name: "Neptune", nakedEye: false, telescope: "Needs a telescope" },
];

const QUARTER_NAMES = ["New Moon", "First Quarter", "Full Moon", "Last Quarter"];

// The phase between two main phases. For example, after a New Moon
// and before the First Quarter, the Moon is a waxing crescent.
const BETWEEN = {
  "New Moon": "Waxing Crescent",
  "First Quarter": "Waxing Gibbous",
  "Full Moon": "Waning Gibbous",
  "Last Quarter": "Waning Crescent",
};

const observer = new Astronomy.Observer(SEATTLE.latitude, SEATTLE.longitude, SEATTLE.heightMeters);

// Year, month (1 to 12), day and hour on the clock in Seattle.
function seattleParts(date) {
  const parts = {};
  new Intl.DateTimeFormat("en-US", {
    year: "numeric", month: "numeric", day: "numeric", hour: "numeric",
    hourCycle: "h23", timeZone: TIME_ZONE,
  }).formatToParts(date).forEach((p) => { parts[p.type] = Number(p.value); });
  return parts;
}

function sameSeattleDay(a, b) {
  const x = seattleParts(a), y = seattleParts(b);
  return x.year === y.year && x.month === y.month && x.day === y.day;
}

// A moment in the afternoon of a Seattle calendar day (month is 1 to 12).
// 22:00 UTC is 2pm or 3pm in Seattle, depending on daylight saving time.
function seattleAfternoon(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day, 22));
}

// Formats a time like "9:00pm" in Seattle time.
function formatTime(date) {
  return date
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: TIME_ZONE })
    .replace(" ", "")
    .toLowerCase();
}

// A night runs from when the evening sky gets dark enough until the
// morning sky gets too light. After midnight, "tonight" still means the
// night that started yesterday evening. Once it is light again, "tonight"
// means the coming night.
function darkWindow(now) {
  const hour = seattleParts(now).hour;
  const hoursSinceNoon = hour >= 12 ? hour - 12 : hour + 12;
  const noon = new Date(now.getTime() - hoursSinceNoon * HOUR);

  const dusk = Astronomy.SearchAltitude("Sun", observer, -1, noon, 1, SUN_BELOW);
  const dawn = dusk && Astronomy.SearchAltitude("Sun", observer, +1, dusk, 1, SUN_BELOW);
  if (!dusk || !dawn) return null;
  if (dawn.date < now) return darkWindow(new Date(noon.getTime() + 24 * HOUR));
  return { start: dusk.date, end: dawn.date };
}

// eq is the body's position among the stars; worked out here if not given.
function altitude(body, date, eq) {
  eq = eq || Astronomy.Equator(body, date, observer, true, true);
  return Astronomy.Horizon(date, observer, eq.ra, eq.dec, "normal").altitude;
}

// Every stretch of the night when the body is high enough. Each stretch
// records when the body is highest.
function stretches(body, night) {
  // Planets move slowly and steadily against the stars, so their position
  // is worked out at dusk and dawn only, and filled in between. This makes
  // the month calendar about 10 times faster with the same results. The
  // Moon moves faster, so it is worked out at every step.
  const isPlanet = body !== "Moon";
  const from = isPlanet && Astronomy.Equator(body, night.start, observer, true, true);
  const to = isPlanet && Astronomy.Equator(body, night.end, observer, true, true);
  // Right ascension is in hours (0 to 24) and wraps around at 24.
  const raChange = isPlanet && ((to.ra - from.ra + 36) % 24) - 12;
  const span = night.end.getTime() - night.start.getTime();
  const found = [];
  let current = null;
  for (let t = night.start.getTime(); t <= night.end.getTime(); t += STEP_MINUTES * 60 * 1000) {
    const date = new Date(t);
    const f = (t - night.start.getTime()) / span;
    const eq = isPlanet && { ra: (from.ra + f * raChange + 24) % 24, dec: from.dec + f * (to.dec - from.dec) };
    const alt = altitude(body, date, eq);
    if (alt >= ABOVE) {
      if (!current) current = { start: date, end: date, peak: date, peakAlt: alt };
      current.end = date;
      if (alt > current.peakAlt) {
        current.peak = date;
        current.peakAlt = alt;
      }
    } else if (current) {
      found.push(current);
      current = null;
    }
  }
  if (current) found.push(current);
  return found;
}

// The best time to look, as whole hours inside the stretch, centred on
// when the planet is highest. Tries a two-hour range first, then one
// hour. Returns null if not even one whole hour fits.
function bestHours(stretch) {
  const firstHour = Math.ceil(stretch.start.getTime() / HOUR) * HOUR;
  const lastHour = Math.floor(stretch.end.getTime() / HOUR) * HOUR;
  for (const length of [2, 1]) {
    let best = null;
    for (let start = firstHour; start + length * HOUR <= lastHour; start += HOUR) {
      const middle = start + (length * HOUR) / 2;
      const distance = Math.abs(middle - stretch.peak.getTime());
      if (!best || distance < best.distance) best = { start, distance };
    }
    if (best) return { start: new Date(best.start), end: new Date(best.start + length * HOUR) };
  }
  return null;
}

function bestTimeText(hours) {
  return hours ? `${formatTime(hours.start)}-${formatTime(hours.end)}` : "Only briefly";
}

// Everything about one night: when it is dark, and for each planet when
// it is up and the best time to look. If a planet is up in two stretches
// (evening and before dawn), the best time comes from the higher one.
function planetsForNight(when) {
  const night = darkWindow(when);
  const planets = PLANETS.map((planet) => {
    const found = night ? stretches(planet.name, night) : [];
    const main = found.reduce((a, b) => (!a || b.peakAlt > a.peakAlt ? b : a), null);
    return { ...planet, stretches: found, up: found.length > 0, hours: main ? bestHours(main) : null };
  });
  const moon = night ? stretches("Moon", night) : [];
  return { night, planets, moonStretches: moon };
}

// The New, First Quarter, Full and Last Quarter Moons around a month.
function moonEvents(year, month) {
  const events = [];
  const end = seattleAfternoon(year, month + 1, 2);
  let q = Astronomy.SearchMoonQuarter(seattleAfternoon(year, month, 1 - 8));
  while (q.time.date < end) {
    events.push({ name: QUARTER_NAMES[q.quarter], date: q.time.date });
    q = Astronomy.NextMoonQuarter(q);
  }
  return events;
}

// The Moon's phase on a Seattle calendar day, and the main phase event if
// one happens that day.
function phaseForDay(events, year, month, day) {
  const afternoon = seattleAfternoon(year, month, day);
  const event = events.find((e) => sameSeattleDay(e.date, afternoon));
  if (event) return { name: event.name, event };
  let last = null;
  for (const e of events) {
    if (e.date <= afternoon) last = e;
  }
  return { name: last ? BETWEEN[last.name] : null, event: null };
}

// Draws the Moon as an SVG. The lit part is a half circle on one side,
// plus or minus an ellipse that marks the line between light and dark.
// The drawing is a guide, not an exact figure, as seen from the Northern
// Hemisphere.
const SHAPES = {
  "New Moon":        { lit: 0,    waxing: true },
  "Waxing Crescent": { lit: 0.25, waxing: true },
  "First Quarter":   { lit: 0.5,  waxing: true },
  "Waxing Gibbous":  { lit: 0.75, waxing: true },
  "Full Moon":       { lit: 1,    waxing: true },
  "Waning Gibbous":  { lit: 0.75, waxing: false },
  "Last Quarter":    { lit: 0.5,  waxing: false },
  "Waning Crescent": { lit: 0.25, waxing: false },
};

function moonSvg(phaseName) {
  const { lit, waxing } = SHAPES[phaseName];
  const r = 20;
  let litShape = "";
  if (lit === 1) {
    litShape = `<circle r="${r}" class="moon-lit"/>`;
  } else if (lit > 0) {
    const rx = Math.abs(1 - 2 * lit) * r;
    const sweep = lit > 0.5 ? 1 : 0;
    const d = `M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} A ${rx} ${r} 0 0 ${sweep} 0 ${-r} Z`;
    const flip = waxing ? "" : ` transform="scale(-1 1)"`;
    litShape = `<path d="${d}" class="moon-lit"${flip}/>`;
  }
  return `<svg viewBox="-22 -22 44 44" class="moon" aria-hidden="true" focusable="false">
    <circle r="${r}" class="moon-dark"/>${litShape}
  </svg>`;
}

// CSS colour variable for each body, so dots and bars match.
function colorStyle(name) {
  return `--c: var(--${name.toLowerCase()})`;
}

// Full Moons whose Seattle date falls in the given year. Times checked
// against the US Naval Observatory for 2026 and 2027 (within 2 minutes).
function fullMoonsInYear(year) {
  const found = [];
  let t = Astronomy.SearchMoonPhase(180, seattleAfternoon(year, 1, 1 - 3), 40);
  while (t && seattleParts(t.date).year <= year) {
    if (seattleParts(t.date).year === year) found.push(t.date);
    t = Astronomy.SearchMoonPhase(180, t.AddDays(1), 40);
  }
  return found;
}

// The next full Moon after a moment.
function nextFullMoon(now) {
  const t = Astronomy.SearchMoonPhase(180, now, 40);
  return t ? t.date : null;
}
