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
  { names, seconds, opponent = false } = defaults,
) {
  const questions = pack.slice(2);
  const duration = seconds * 1000;
  const time = [duration, duration];
  let phase = "ready",
    team = 0,
    index = 0,
    last;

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

  return {
    opponent,
    pack,
    names,
    duration,
    time,
    questions,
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
      if (phase === "review") advance(now, correct);
    },
    finishReveal(now) {
      if (phase === "show") advance(now, true);
    },
  };
}
