// Codeforces public API client + analysis utilities

export type CFSubmission = {
  id: number;
  contestId?: number;
  creationTimeSeconds: number;
  problem: {
    contestId?: number;
    index: string;
    name: string;
    rating?: number;
    tags: string[];
  };
  verdict?: string;
  programmingLanguage: string;
  timeConsumedMillis: number;
};

export type CFUser = {
  handle: string;
  rating?: number;
  maxRating?: number;
  rank?: string;
  maxRank?: string;
  avatar?: string;
  titlePhoto?: string;
  contribution?: number;
  organization?: string;
};

export type CFRatingChange = {
  contestId: number;
  contestName: string;
  rank: number;
  ratingUpdateTimeSeconds: number;
  oldRating: number;
  newRating: number;
};

import { createServerFn } from "@tanstack/react-start";

const BASE = "https://codeforces.com/api";

const cfFetch = createServerFn({ method: "GET" })
  .validator((path: string) => path)
  .handler(async ({ data: path }) => {
    const res = await fetch(`${BASE}${path}`);
    const json = await res.json();
    if (json.status !== "OK") throw new Error(json.comment || "Codeforces API error");
    return json.result;
  });

export const getUserInfo = (handle: string) =>
  cfFetch({ data: `/user.info?handles=${encodeURIComponent(handle)}` }).then(
    (r) => (r as CFUser[])[0],
  );

export const getUserSubmissions = (handle: string, count = 1000) =>
  cfFetch({
    data: `/user.status?handle=${encodeURIComponent(handle)}&from=1&count=${count}`,
  }) as Promise<CFSubmission[]>;

export const getUserRating = (handle: string) =>
  cfFetch({ data: `/user.rating?handle=${encodeURIComponent(handle)}` }) as Promise<
    CFRatingChange[]
  >;

// ---------- Analysis ----------

export type Analysis = ReturnType<typeof analyze>;

export function analyze(subs: CFSubmission[]) {
  const solvedKey = new Set<string>();
  const solved: CFSubmission[] = [];
  let acCount = 0;
  for (const s of subs) {
    if (s.verdict === "OK") {
      acCount++;
      const key = `${s.problem.contestId}-${s.problem.index}`;
      if (!solvedKey.has(key)) {
        solvedKey.add(key);
        solved.push(s);
      }
    }
  }
  const accuracy = subs.length ? acCount / subs.length : 0;

  // Tag stats: solved + attempted
  const tagSolved = new Map<string, number>();
  const tagAttempt = new Map<string, number>();
  for (const s of subs) {
    for (const t of s.problem.tags) {
      tagAttempt.set(t, (tagAttempt.get(t) || 0) + 1);
    }
  }
  for (const s of solved) {
    for (const t of s.problem.tags) {
      tagSolved.set(t, (tagSolved.get(t) || 0) + 1);
    }
  }
  const tagStats = Array.from(tagAttempt.entries())
    .map(([tag, attempts]) => {
      const sv = tagSolved.get(tag) || 0;
      return { tag, attempts, solved: sv, accuracy: sv / attempts };
    })
    .sort((a, b) => b.attempts - a.attempts);

  // Difficulty buckets
  const buckets = [800, 1000, 1200, 1400, 1600, 1800, 2000, 2200, 2400, 2600, 2800, 3000];
  const difficulty = buckets.map((r) => ({
    rating: r,
    solved: solved.filter((s) => (s.problem.rating || 0) === r).length,
  }));

  // Activity heatmap (last 180 days)
  const now = Date.now();
  const dayMs = 86_400_000;
  const days = 180;
  const activity: { date: string; count: number }[] = [];
  const map = new Map<string, number>();
  for (const s of subs) {
    if (s.verdict !== "OK") continue;
    const d = new Date(s.creationTimeSeconds * 1000);
    const key = d.toISOString().slice(0, 10);
    map.set(key, (map.get(key) || 0) + 1);
  }
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now - i * dayMs).toISOString().slice(0, 10);
    activity.push({ date, count: map.get(date) || 0 });
  }

  // Streak
  let streak = 0;
  for (let i = activity.length - 1; i >= 0; i--) {
    if (activity[i].count > 0) streak++;
    else break;
  }
  let maxStreak = 0,
    cur = 0;
  for (const a of activity) {
    if (a.count > 0) {
      cur++;
      maxStreak = Math.max(maxStreak, cur);
    } else cur = 0;
  }

  // Average solve time (proxy: timeConsumedMillis on accepted)
  const avgMs = solved.length
    ? solved.reduce((acc, s) => acc + s.timeConsumedMillis, 0) / solved.length
    : 0;

  // Hardest solved
  const hardest = solved.reduce<CFSubmission | null>((max, s) => {
    if (!s.problem.rating) return max;
    if (!max || s.problem.rating > (max.problem.rating || 0)) return s;
    return max;
  }, null);

  // Weak topics (>=5 attempts, accuracy < 0.5), strong (>=5 attempts, >=0.75)
  const weak = tagStats.filter((t) => t.attempts >= 5 && t.accuracy < 0.5).slice(0, 6);
  const strong = tagStats.filter((t) => t.attempts >= 5 && t.accuracy >= 0.75).slice(0, 6);

  return {
    totalSubmissions: subs.length,
    totalSolved: solved.length,
    accuracy,
    tagStats,
    difficulty,
    activity,
    streak,
    maxStreak,
    avgMs,
    hardest,
    weak,
    strong,
    solvedSet: solvedKey,
  };
}

// Recommend problems: target weak tags, slightly above current rating.
export function recommendProblems(
  user: CFUser,
  analysis: Analysis,
  pool: { contestId: number; index: string; name: string; rating?: number; tags: string[] }[],
) {
  const weakTags = new Set(analysis.weak.map((w) => w.tag));
  const target = user.rating || 1200;
  const lo = target - 100;
  const hi = target + 300;

  const scored = pool
    .filter((p) => p.rating && p.rating >= lo && p.rating <= hi)
    .filter((p) => !analysis.solvedSet.has(`${p.contestId}-${p.index}`))
    .map((p) => {
      const tagOverlap = p.tags.filter((t) => weakTags.has(t)).length;
      const ratingFit = 1 - Math.abs((p.rating! - (target + 100)) / 400);
      return { p, score: tagOverlap * 2 + ratingFit };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((x) => x.p);
  return scored;
}

export async function getProblemPool() {
  const result = (await cfFetch({ data: "/problemset.problems" })) as {
    problems: {
      contestId: number;
      index: string;
      name: string;
      rating?: number;
      tags: string[];
    }[];
  };
  return result.problems;
}
