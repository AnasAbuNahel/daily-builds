import { working, type Roster, type Team } from "./plan";

/** The week as a message: a bold line for each day, then who is on each shift. */
export function message(team: Team, roster: Roster, title: string, dayName: (i: number) => string, join: string): string {
  const days = team.order.flatMap((d, i) => {
    const lines = team.shifts.flatMap((s) => {
      const names = working(team, roster, d, s.id).map((p) => p.name.trim());
      return names.length ? [`${s.name.trim()} (\u2066${s.start}-${s.end}\u2069): ${names.join(join)}`] : [];
    });
    return lines.length ? [`*${dayName(i)}*\n${lines.join("\n")}`] : [];
  });
  return [`*${title}*`, ...days].join("\n\n");
}
