// Tonight view: the night drawn as a band from dark to light, with one
// row per planet. A faint bar shows when the planet is up; a solid bar
// shows the best time to look. Calculations live in js/sky.js.

const COUNT_WORDS = ["No", "One", "Two", "Three", "Four", "Five"];

// "Mars", "Mars and Venus", "Mars, Venus and Saturn".
function listWords(items) {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

// The sentence at the top. "hidden" lists naked-eye planets that clouds
// will likely hide (filled in once the cloud forecast arrives).
function updateSummary(tonight, hidden) {
  const up = tonight.planets.filter((p) => p.nakedEye && p.up);
  const clear = up.filter((p) => !hidden.includes(p.name));
  const plural = (n) => (n === 1 ? "planet" : "planets");
  let text;
  if (clear.length === up.length) {
    text = `<strong>${COUNT_WORDS[up.length]} ${plural(up.length)}</strong> you can see with your eyes tonight.`;
  } else if (clear.length === 0) {
    text = `<strong>${COUNT_WORDS[up.length]} ${plural(up.length)}</strong> ${up.length === 1 ? "is" : "are"} up tonight, but clouds will likely hide ${up.length === 1 ? "it" : "them"}.`;
  } else {
    text = `<strong>${COUNT_WORDS[clear.length]} ${plural(clear.length)}</strong> you can see with your eyes tonight. Clouds will likely hide ${listWords(hidden)}.`;
  }
  const moonText = tonight.moonStretches.length
    ? "The Moon is up too."
    : "The Moon stays too low to see after dark.";
  document.getElementById("summary").innerHTML = `${text} ${moonText}`;
}

function renderTonight(now) {
  const tonight = planetsForNight(now);
  const { night, planets, moonStretches } = tonight;
  const summary = document.getElementById("summary");
  const rows = document.getElementById("rows");
  if (!night) {
    summary.textContent = "The sky does not get dark enough tonight to see the planets.";
    return tonight;
  }

  const span = night.end - night.start;
  const pct = (date) => Math.min(100, Math.max(0, ((date - night.start) / span) * 100));

  updateSummary(tonight, []);

  document.getElementById("dusk").textContent = `Dark from ${formatTime(night.start)}`;
  document.getElementById("dawn").textContent = `Light again at ${formatTime(night.end)}`;

  // One row per body that is up: naked-eye planets first, in the order
  // they come up, then the Moon, then the telescope planets.
  const up = planets.filter((p) => p.up);
  up.sort((a, b) =>
    (a.nakedEye ? 0 : 1) - (b.nakedEye ? 0 : 1) || a.stretches[0].start - b.stretches[0].start);
  // The Moon always gets a row, so visitors can see it was checked.
  const moonRow = [{ name: "Moon", nakedEye: true, stretches: moonStretches, hours: null, isMoon: true }];
  const ordered = [...up.filter((p) => p.nakedEye), ...moonRow, ...up.filter((p) => !p.nakedEye)];

  rows.innerHTML = ordered.map((body) => {
    const bars = body.stretches.map((s) =>
      `<span class="bar" style="left:${pct(s.start)}%;width:${pct(s.end) - pct(s.start)}%"></span>`).join("");
    const upText = body.stretches.map((s) => `${formatTime(s.start)} to ${formatTime(s.end)}`).join(" and ");

    let best = "";
    let label = "";
    if (body.hours) {
      const x0 = pct(body.hours.start), x1 = pct(body.hours.end);
      best = `<span class="best" style="left:${x0}%;width:${x1 - x0}%"></span>`;
      const place = x0 > 70 ? `right:${100 - x1}%` : `left:${x0}%`;
      label = `<span class="best-label" style="${place}">Best ${bestTimeText(body.hours)}</span>`;
    } else if (body.isMoon && !body.stretches.length) {
      label = `<span class="best-label low-label" style="left:0">Too low to see after dark tonight</span>`;
    } else if (!body.isMoon) {
      label = `<span class="best-label" style="left:${pct(body.stretches[0].start)}%">Only briefly</span>`;
    }

    const note = body.telescope ? `<span class="scope-tag">${body.telescope}</span>` : "";
    return `<li class="row${body.nakedEye ? "" : " scope"}${body.isMoon ? " moon-row" : ""}" data-name="${body.name}" style="${colorStyle(body.name)}">
      <span class="row-name">${body.name}${note}</span>
      <span class="track">
        ${bars}${best}${label}
        ${upText ? `<span class="visually-hidden">Up from ${upText}.</span>` : ""}
      </span>
    </li>`;
  }).join("");

  // Hour marks every three hours along the band.
  const marks = [];
  for (let t = Math.ceil(night.start / HOUR) * HOUR; t < night.end; t += HOUR) {
    if (seattleParts(new Date(t)).hour % 3 === 0) marks.push(t);
  }
  document.getElementById("hours").innerHTML = marks
    .map((t) => `<span style="left:${pct(new Date(t))}%">${formatTime(new Date(t)).replace(":00", "")}</span>`)
    .join("");

  const missing = planets.filter((p) => !p.up).map((p) => p.name);
  document.getElementById("quiet").textContent = missing.length
    ? `${missing.length === 1 ? "The planet" : "The planets"} not visible after dark tonight: ${missing.join(", ")}`
    : "";
  return tonight;
}
