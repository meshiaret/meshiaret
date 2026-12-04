import { md } from "../lib/markers.mjs";

const API = "https://api.openf1.org/v1";

// Find the most recent race that has finished, then get its result and drivers.
// fetchJson is passed in so tests can use fixtures instead of the network.
export async function getLastRace(fetchJson, now = new Date()) {
  const year = now.getUTCFullYear();
  let races = [];
  // Early in the year there is no race yet, so also look at last year.
  for (const y of [year, year - 1]) {
    races = (await fetchJson(`${API}/sessions?session_name=Race&year=${y}`))
      .filter((s) => new Date(s.date_end) < now);
    if (races.length) break;
  }
  if (!races.length) return null;
  races.sort((a, b) => new Date(a.date_start) - new Date(b.date_start));
  const race = races.at(-1);

  const [results, drivers, meetings] = await Promise.all([
    fetchJson(`${API}/session_result?session_key=${race.session_key}`),
    fetchJson(`${API}/drivers?session_key=${race.session_key}`),
    fetchJson(`${API}/meetings?meeting_key=${race.meeting_key}`),
  ]);
  const byNumber = new Map(drivers.map((d) => [d.driver_number, d]));
  const podium = results
    .filter((r) => [1, 2, 3].includes(r.position))
    .sort((a, b) => a.position - b.position)
    .map((r) => ({ ...r, driver: byNumber.get(r.driver_number) }));

  return {
    name: meetings[0]?.meeting_name ?? race.location,
    date: race.date_start.slice(0, 10),
    podium,
  };
}

// Short dry lines. The day of the year picks one, so it changes daily but is stable within a day.
const EXCUSES = [
  "My CI pipeline finished in a similar time.",
  "I also went in circles this weekend. Mine was a bug.",
  "Pit stop: 2 seconds. My npm install: 2 minutes.",
  "Box box. (Me, leaving standup.)",
  "Track limits are like code reviews. Everyone has opinions.",
];

export function renderF1(race, now = new Date()) {
  if (!race) return "_Off season. The cars are resting. So am I. (I am not.)_";
  const medal = ["🥇", "🥈", "🥉"];
  const rows = race.podium.map((p, i) => {
    const d = p.driver;
    const name = d ? `${md(d.full_name)} <sub>${md(d.team_name ?? "")}</sub>` : `#${p.driver_number}`;
    const gap = p.position === 1 ? "winner" : typeof p.gap_to_leader === "number" ? `+${p.gap_to_leader.toFixed(3)}s` : md(p.gap_to_leader ?? "");
    return `| ${medal[i]} | ${name} | ${gap} |`;
  });
  const day = Math.floor(now / 86_400_000);
  return [
    `**${md(race.name)}** · ${race.date}`,
    "",
    "| | Driver | Gap |",
    "|:-:|---|--:|",
    ...rows,
    "",
    `<sub>${EXCUSES[day % EXCUSES.length]} Data: OpenF1.</sub>`,
  ].join("\n");
}
