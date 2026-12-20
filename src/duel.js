import { shuffle } from "./lobby.js";
export const defaults = { names: ["ATLAS", "NOVA"], seconds: 45 };
export const penalty = 3;
export const revealMs = 500;

export function drawTopics(eligible, random = Math.random) {
  const pool = [...new Set(eligible)];
  if (pool.length < 3) return [];
  return Array.from(
    { length: 3 },
    () => pool.splice(Math.floor(random() * pool.length), 1)[0],
  );
}

export function createVeto(topics) {
  const remaining = new Set(topics);
  return {
    topics,
    remaining,
    get turn() {
      return topics.length - remaining.size;
    },
    remove(topic) {
      if (remaining.size <= 1 || !remaining.delete(topic)) return;
      if (remaining.size === 1) return [...remaining][0];
    },
  };
}

// Times are monotonic milliseconds. The caller owns scheduling and rendering.
export function createDuel(
  pack,
  { names, seconds, opponent = false, randomise = false } = defaults,
  saved,
) {
  const order = saved?.order ?? pack.slice(2).map((_, i) => i + 2);
  if (
    order.length !== pack.length - 2 ||
    new Set(order).size !== order.length ||
    order.some((i) => !Number.isInteger(i) || i < 2 || i >= pack.length)
  )
    throw Error("Invalid question order");
  if (!saved && randomise) shuffle(order);
  const questions = order.map((i) => pack[i]);
  const duration = seconds * 1000;
  const time = [duration, duration];
  let phase = "ready",
    team = 0,
    index = 0,
    last;

  const stats =
    saved?.stats ?? [0, 1].map(() => ({ correct: 0, passes: 0, incorrect: 0 }));
  let previous;
  function remember() {
    previous = {
      phase,
      team,
      index,
      time: [...time],
      stats: structuredClone(stats),
    };
  }
  function play(now) {
    if (phase !== "ready" && phase !== "paused") return;
    last = now;
    phase = "run";
  }
  function tick(now) {
    if (phase !== "run") return;
    time[team] = Math.max(0, time[team] - (now - last));
    last = now;
    if (!time[team]) phase = "end";
  }
  function advance(now, correct) {
    if (!correct) time[team] = Math.max(0, time[team] - penalty * 1000);
    if (!time[team] || index + 1 === questions.length) {
      phase = "end";
      return;
    }
    if (correct) team = 1 - team;
    index++;
    last = now;
    phase = "run";
  }

  if (saved) {
    if (
      !Number.isInteger(seconds) ||
      seconds < 1 ||
      seconds > 999 ||
      ![0, 1].includes(saved.team) ||
      !Number.isInteger(saved.index) ||
      !questions[saved.index] ||
      saved.time.length !== 2 ||
      !saved.time.every(
        (ms) => Number.isFinite(ms) && ms >= 0 && ms <= duration,
      ) ||
      !["ready", "run", "paused", "show", "review", "end"].includes(saved.phase)
    )
      throw Error("Invalid duel");
    phase = saved.phase;
    team = saved.team;
    index = saved.index;
    time.splice(0, 2, ...saved.time);
    // A timed reveal already has a verdict. Complete it once before pausing.
    if (phase === "show") advance(0, true);
    if (phase === "run") phase = "paused";
  }
  return {
    opponent,
    pack,
    names,
    duration,
    time,
    stats,
    get canUndo() {
      return !!previous;
    },
    undo() {
      if (!previous) return;
      team = previous.team;
      index = previous.index;
      time.splice(0, 2, ...previous.time);
      stats.splice(0, 2, ...previous.stats);
      phase = previous.phase === "review" ? "review" : "paused";
      previous = null;
    },
    questions,
    order,
    get phase() {
      return phase;
    },
    get team() {
      return team;
    },
    get index() {
      return index;
    },
    get winner() {
      return time[0] === time[1] ? null : Number(time[1] > time[0]);
    },
    play,
    tick,
    pause(now) {
      tick(now);
      if (phase === "run") phase = "paused";
    },
    judge(correct, now) {
      tick(now);
      if (phase !== "run") return;
      if (correct && opponent) return;
      remember();
      stats[team][correct ? "correct" : "passes"]++;
      if (correct) {
        phase = "show";
        return;
      }
      advance(now, false);
    },
    reveal(now) {
      if (!opponent) return;
      tick(now);
      if (phase === "run") phase = "review";
    },
    confirm(correct, now) {
      if (phase === "review") {
        remember();
        stats[team][correct ? "correct" : "incorrect"]++;
        advance(now, correct);
      }
    },
    finishReveal(now) {
      if (phase === "show") advance(now, true);
    },
  };
}
