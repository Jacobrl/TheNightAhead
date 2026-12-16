// Full Moons: a countdown to the next one, and this year's list, in
// Seattle time. Calculations live in js/sky.js.

function formatLongDate(date) {
  return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: TIME_ZONE });
}

function formatShortDate(date) {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: TIME_ZONE });
}

// Days, hours and minutes until a moment, as countdown parts.
function countdownParts(target, now) {
  const minutes = Math.max(0, Math.floor((target - now) / 60000));
  return [
    { n: Math.floor(minutes / 1440), unit: "day" },
    { n: Math.floor((minutes % 1440) / 60), unit: "hour" },
    { n: minutes % 60, unit: "minute" },
  ];
}

const SOURCE_LINKS = {
  almanac: { label: "The Old Farmer's Almanac", url: "https://www.almanac.com/content/full-moon-names" },
  history: { label: "History.com", url: "https://www.history.com/articles/full-moons-naming-native-american" },
  rmg: { label: "Royal Museums Greenwich", url: "https://www.rmg.co.uk/stories/topics/what-are-names-full-moons-throughout-year" },
};

function sourcesText(ids) {
  const links = ids.map((id) => `<a href="${SOURCE_LINKS[id].url}">${SOURCE_LINKS[id].label}</a>`);
  return `Sources: ${listWords(links)}.`;
}

function renderFullMoons(now) {
  const year = seattleParts(now).year;
  let next = nextFullMoon(now);

  function tick() {
    const current = new Date();
    // Once the full Moon passes, move on to the following one.
    if (next && current >= next) {
      next = nextFullMoon(current);
      if (next) document.getElementById("next-name").textContent = fullMoonName(next).name;
    }
    if (!next) return;
    document.getElementById("next-date").textContent = `${formatLongDate(next)} at ${formatTime(next)}`;
    document.getElementById("countdown").innerHTML = countdownParts(next, current)
      .map((p) => `<span class="count"><span class="num">${p.n}</span> ${p.unit}${p.n === 1 ? "" : "s"}</span>`)
      .join("");
  }
  if (next) document.getElementById("next-name").textContent = fullMoonName(next).name;
  tick();
  setInterval(tick, 30 * 1000);

  const moons = nameFullMoons(fullMoonsInYear(year), year);
  const list = document.getElementById("fm-list");
  const story = document.getElementById("fm-story");

  function showStory(i) {
    const moon = moons[i];
    list.querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
    story.innerHTML = `<h3>${moon.name}</h3>
      <p class="fm-story-date">${formatLongDate(moon.date)} at ${formatTime(moon.date)}</p>
      <p>${moon.story}</p>
      <p class="fm-sources">${sourcesText(moon.sources)}</p>`;
  }

  document.getElementById("fm-title").textContent = `Full Moons in ${year}`;
  list.innerHTML = moons.map((moon) => {
    const state = next && moon.date.getTime() === next.getTime() ? "is-next" : moon.date < now ? "is-past" : "";
    return `<li class="${state}"><button type="button" aria-pressed="false">
      <span class="fm-date">${formatShortDate(moon.date)}${state === "is-next" ? ' <span class="fm-next">Next</span>' : ""}</span>
      <span class="fm-name">${moon.name}</span>
    </button></li>`;
  }).join("");
  list.querySelectorAll("button").forEach((b, i) => b.addEventListener("click", () => showStory(i)));

  // Start with the next full Moon's story, or the last one of the year
  // once they have all passed.
  const nextIndex = moons.findIndex((m) => next && m.date.getTime() === next.getTime());
  showStory(nextIndex >= 0 ? nextIndex : moons.length - 1);
}
