// Each team opens one duel and sits out one duel in the three-team event.
const fixtures = [
  { sides: [0, 1], referee: 2 },
  { sides: [1, 2], referee: 0 },
  { sides: [2, 0], referee: 1 },
];

export function createEvent(teams) {
  if (teams.length !== 3) throw new RangeError("Expected three teams");
  const results = [];
  return {
    teams,
    fixtures,
    results,
    get current() {
      return fixtures[results.length];
    },
    record(fixture, duel) {
      if (!fixture || fixture !== this.current || duel.phase !== "end")
        return false;
      results.push({
        fixture,
        winner: duel.winner,
        time: [...duel.time],
        topic: duel.pack[0],
      });
      return true;
    },
    standings() {
      const rows = teams.map((team, id) => ({
        id,
        wins: 0,
        draws: 0,
        losses: 0,
      }));
      for (const { fixture, winner } of results) {
        fixture.sides.forEach((id, side) => {
          if (winner === null) rows[id].draws++;
          else if (winner === side) rows[id].wins++;
          else rows[id].losses++;
        });
      }
      return rows.sort((a, b) => b.wins - a.wins);
    },
  };
}
