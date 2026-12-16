// Month calendar in Seattle time. Each day shows the Moon's phase and one
// coloured dot per planet you can see with your eyes that night. Clicking
// a day shows that night's details in the panel beside the calendar.
// Calculations live in js/sky.js.

// Plain-language explanation of each phase, written in our own words,
// based on Britannica, "Lunar phase":
// https://www.britannica.com/science/lunar-phases
const EXPLANATIONS = {
  "New Moon":
    "The Moon is between Earth and the Sun. Sunlight hits the far side of the Moon, so the side facing us is in shadow and we can barely see it. Fun fact: if you stood on the Moon right now, Earth would look full.",
  "Waxing Crescent":
    "Only about a quarter of the Moon's face is lit, in a thin curve. “Waxing” means growing: the lit part gets a little bigger each night.",
  "First Quarter":
    "Seen from Earth, the Moon and the Sun form a right angle. That means half of the Moon's face is lit and half is dark.",
  "Waxing Gibbous":
    "About three-quarters of the Moon's face is lit. The lit part is still growing, on its way to a full Moon.",
  "Full Moon":
    "Earth is between the Sun and the Moon. The whole sunlit side of the Moon faces us, so we see a bright, round disk. Fun fact: if you stood on the Moon right now, Earth would look dark.",
  "Waning Gibbous":
    "About three-quarters of the Moon's face is still lit, but the full Moon has passed. “Waning” means shrinking: the lit part gets a little smaller each night.",
  "Last Quarter":
    "The Moon and the Sun form a right angle again, as seen from Earth. Half of the Moon's face is lit, but it's the opposite half from the first quarter.",
  "Waning Crescent":
    "Only about a quarter of the Moon's face is lit, in a thin curve that shrinks each night until the next new Moon.",
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function buildMonth(now) {
  // "Today" is the day tonight's dark sky starts, so after midnight it
  // matches the Tonight view.
  const today = seattleParts((darkWindow(now) || { start: now }).start);
  const { year, month } = today;
  const monthName = new Date(Date.UTC(year, month - 1, 15)).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const events = moonEvents(year, month);

  document.getElementById("month-title").textContent = `${monthName} nights`;
  document.getElementById("legend").innerHTML = PLANETS.filter((p) => p.nakedEye)
    .map((p) => `<li style="${colorStyle(p.name)}">${p.name}</li>`).join("");

  const days = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const phase = phaseForDay(events, year, month, d);
    const sky = planetsForNight(seattleAfternoon(year, month, d));
    days.push({ d, phase, planets: sky.planets.filter((p) => p.up), isToday: d === today.day });
  }

  const cells = Array(firstWeekday).fill("<td></td>");
  days.forEach((day) => {
    const eye = day.planets.filter((p) => p.nakedEye);
    const dots = eye.map((p) => `<i style="${colorStyle(p.name)}"></i>`).join("");
    const label = `${monthName} ${day.d}: ${day.phase.name}. ${eye.map((p) => p.name).join(", ") || "No planets"} to see with your eyes.`;
    cells.push(`<td><button type="button" class="day${day.isToday ? " today" : ""}" data-d="${day.d}"
      aria-pressed="${day.isToday}" aria-label="${label}"${day.isToday ? ' aria-current="date"' : ""}>
      <span class="n">${day.d}</span>${moonSvg(day.phase.name)}<span class="dots">${dots}</span>
    </button></td>`);
  });
  while (cells.length % 7) cells.push("<td></td>");

  let rowsHtml = "";
  for (let i = 0; i < cells.length; i += 7) rowsHtml += `<tr>${cells.slice(i, i + 7).join("")}</tr>`;
  const calendar = document.getElementById("calendar");
  calendar.innerHTML = `<table>
    <caption class="visually-hidden">${monthName} ${year}. Pick a day to see that night's sky.</caption>
    <thead><tr>${WEEKDAYS.map((w) => `<th scope="col">${w}</th>`).join("")}</tr></thead>
    <tbody>${rowsHtml}</tbody></table>`;

  function showDay(d) {
    const day = days[d - 1];
    calendar.querySelectorAll(".day").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.d) === d)));
    const eventText = day.phase.event ? ` at ${formatTime(day.phase.event.date)}` : "";
    const list = day.planets.length
      ? `<ul>${day.planets.map((p) => `
          <li class="${p.nakedEye ? "" : "scope"}" style="${colorStyle(p.name)}">
            <span class="p">${p.name}${p.nakedEye ? "" : " (telescope)"}</span>
            <span class="t">${bestTimeText(p.hours)}</span>
          </li>`).join("")}</ul>`
      : `<p class="phase-text">No planets are up after dark this night.</p>`;
    document.getElementById("panel").innerHTML = `
      <h3>${day.isToday ? "Tonight, " : ""}${monthName} ${d}</h3>
      <div class="phase">${moonSvg(day.phase.name)}<span class="phase-name">${day.phase.name}${eventText}</span></div>
      <p class="phase-text">${EXPLANATIONS[day.phase.name]}</p>
      <p class="list-title">Best time to look</p>
      ${list}`;
  }

  calendar.addEventListener("click", (e) => {
    const button = e.target.closest(".day");
    if (button) showDay(Number(button.dataset.d));
  });
  showDay(today.day);
}
