# SkyVote launch requirements

What the first version of SkyVote must do. Phase one covers full moons only.

**Site name:** visitors see the site as **The Night Ahead**. SkyVote stays the project name. See [docs/site-name.md](site-name.md).

## Audience

- **Site visitors:** friends and curious stargazers. Plain language, no jargon in the main text. Technical terms belong in a "learn more" section, if anywhere.
- **Recruiters on GitHub:** they care that I shipped and kept going. The repo stays tidy, the commit history clear and the README easy to skim.

## Must-haves

1. **Next full moon.** A page showing the next full moon with a countdown.
   - *Done when:* the page shows the date of the next full moon and a countdown to it, and switches to the following full moon once it passes.
2. **This year's full moons.** A list of this year's full moons with their dates.
   - *Done when:* every full moon in the current year is listed, and each date matches the cited source.
3. **Names and stories.** Each full moon's traditional name and a short story behind it.
   - *Done when:* every full moon in the list has a traditional name and a short story.
4. **Date source.** A link to the source for the dates, such as NASA or the US Naval Observatory.
   - *Done when:* the site links to the source used for the dates, and the link works.
5. **Static site.** No logins, accounts or AI chat yet.
   - *Done when:* the site is plain files with no backend, and has no login, sign-up or AI chat anywhere.
6. **Privacy.** No cookies or data collection at launch, plus a short privacy page saying so.
   - *Done when:* the browser shows no cookies set, the site loads no trackers or analytics, and a privacy page saying so is linked from the site.
7. **Original stories.** Moon name stories written in my own words, with sources credited.
   - *Done when:* every story is my own writing, not copied, and credits at least one source.

**How full Moons are named** (from The Old Farmer's Almanac and Royal Museums Greenwich): each full Moon takes its month's traditional name, except that the full Moon closest to the September equinox is the Harvest Moon, the next one is the Hunter's Moon, and a second full Moon in one calendar month (Seattle time) is a Blue Moon. Stories say plainly where sources disagree or where a name is not Native American in origin.

## Content rules

- **Astronomy, not astrology.** All facts must be scientifically accurate.
- **Facts need sources.** No invented dates, figures or stories. Anything unverified is flagged until checked.

## Next feature: planets you can see tonight

Chosen by community vote. Uses a fixed default location for now so results can be checked for accuracy: Seattle, WA (47.61° N, 122.33° W, Pacific time).

1. **Tonight view.** The top of the page answers "what can I see tonight?" at a glance, in plain words with no degrees or technical terms:
   - one sentence saying how many planets you can see with your naked eye tonight, and whether the Moon is up;
   - the night drawn as a band from when it gets dark to when it gets light, with one row per planet that is up: a faint bar for when it is up and a solid bar for the best time to look, as a range of whole hours that falls inside that time (for example "1:00am-3:00am", never a single time);
   - Uranus and Neptune drawn as outlines and labelled "Telescope recommended" and "Needs a telescope";
   - the Moon as its own row when it is up after dark;
   - one line naming the planets not visible after dark tonight;
   - short general tips on where to go, folded away until opened, with no specific places named. Tips credit their sources.
   - *Done when:* the view shows every planet that is up tonight with its best time, and the results for a sample of nights match a cited source such as NASA or the US Naval Observatory.
2. **Month calendar and night panel.** The calendar shows the current month in Seattle time. Each day shows the Moon's phase and one coloured dot per naked-eye planet up that night, with a colour key. Clicking a day shows that night in a panel: the Moon's phase with a short explanation, the time of the main phase if it happens that day, and each planet's best time to look. The panel replaces the old hover tooltips. It uses astronomy only, with no weather.
   - *Done when:* any day can be picked with a mouse or keyboard, and its panel matches the Tonight view for tonight.
3. **Weather on the Tonight view.** The view uses the cloud forecast from the National Weather Service (api.weather.gov) to say whether clouds are likely to block the view. It is labelled as a forecast and credits the source.
   - *Done when:* the view shows tonight's cloud forecast with a credit, and still shows the astronomy results if the weather service fails to respond.
4. **Sky data.** Planet positions and Moon phase times are calculated in the browser with Astronomy Engine (MIT license), kept in the repo as a single file with no build tools. All times are shown in Seattle time.
   - *Done when:* the library file is in the repo with its license, planet positions for Seattle match NASA JPL Horizons, and Moon phase times match the US Naval Observatory.
5. **Privacy update.** The privacy page says the visitor's browser asks the National Weather Service for the forecast, so that service sees the visitor's IP address. SkyVote itself still sets no cookies and collects no data.
   - *Done when:* the privacy page names the weather service and explains what it can see.

**How the site decides "you can see it tonight"** (used behind the scenes, never shown to visitors):
- the sky is dark enough: the Sun is at least 6 degrees below the horizon (end of civil twilight, per the US Naval Observatory);
- the planet is high enough: at least 10 degrees above the horizon (per NASA);
- it is one of the five planets NASA lists as visible without a telescope: Mercury, Venus, Mars, Jupiter or Saturn;
- on the Tonight card only, the sky is not too cloudy: less than about 5/8 covered, the National Weather Service's "mostly cloudy" line.

These thresholds are our own choice, built from the sources above. They are not a single official definition.

**Not in this feature:** the visitor's own location (comes later), weather on calendar days other than tonight, a sky map, and naming specific stargazing spots.

## Out of scope for launch

- Meteor showers
- Eclipses
- AI chat
- User accounts
- Voting on the site (voting happens on LinkedIn and Instagram)
