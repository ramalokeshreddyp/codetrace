import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  Search,
  Flame,
  Target,
  TrendingUp,
  Award,
  Zap,
  BookOpen,
  ChevronRight,
  Loader2,
  Trophy,
  AlertTriangle,
  Sparkles,
  GitBranch,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  CartesianGrid,
} from "recharts";
import {
  analyze,
  getProblemPool,
  getUserInfo,
  getUserRating,
  getUserSubmissions,
  recommendProblems,
  type Analysis,
  type CFRatingChange,
  type CFUser,
} from "@/lib/codeforces";

export const Route = createFileRoute("/")({ component: Index });

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | {
      kind: "ready";
      user: CFUser;
      analysis: Analysis;
      rating: CFRatingChange[];
      recs: Awaited<ReturnType<typeof recommendProblems>>;
    };

function Index() {
  const [handle, setHandle] = useState("tourist");
  const [state, setState] = useState<State>({ kind: "idle" });

  async function run(h: string) {
    if (!h.trim()) return;
    setState({ kind: "loading" });
    try {
      const [user, subs, rating, pool] = await Promise.all([
        getUserInfo(h),
        getUserSubmissions(h, 1500),
        getUserRating(h).catch(() => []),
        getProblemPool().catch(() => []),
      ]);
      const analysis = analyze(subs);
      const recs = recommendProblems(user, analysis, pool);
      setState({ kind: "ready", user, analysis, rating, recs });
    } catch (e) {
      setState({
        kind: "error",
        message: e instanceof Error ? e.message : "Failed to fetch",
      });
    }
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Ambient background */}
      <div className="absolute inset-0 grid-bg opacity-40 pointer-events-none" />
      <div
        className="absolute -top-40 -left-40 h-[500px] w-[500px] rounded-full blur-3xl opacity-30 pointer-events-none"
        style={{ background: "radial-gradient(circle, var(--primary), transparent 60%)" }}
      />
      <div
        className="absolute top-20 right-0 h-[400px] w-[400px] rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ background: "radial-gradient(circle, var(--accent), transparent 60%)" }}
      />

      <Header />

      <main className="relative max-w-7xl mx-auto px-6 pb-24">
        <Hero
          handle={handle}
          setHandle={setHandle}
          onRun={run}
          loading={state.kind === "loading"}
        />

        <AnimatePresence mode="wait">
          {state.kind === "loading" && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-32 gap-4"
            >
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
              <p className="font-mono text-sm text-muted-foreground">
                Fetching submissions, analyzing patterns…
              </p>
            </motion.div>
          )}
          {state.kind === "error" && (
            <motion.div
              key="err"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="surface p-6 mt-12 text-destructive flex items-start gap-3"
            >
              <AlertTriangle className="h-5 w-5 mt-0.5" />
              <div>
                <p className="font-semibold">Couldn't analyze that handle</p>
                <p className="text-sm text-muted-foreground">{state.message}</p>
              </div>
            </motion.div>
          )}
          {state.kind === "ready" && (
            <motion.div
              key="ready"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-12"
            >
              <Dashboard {...state} />
            </motion.div>
          )}
          {state.kind === "idle" && <Features />}
        </AnimatePresence>
      </main>

      <footer className="relative border-t border-border/50 py-8 text-center text-xs font-mono text-muted-foreground">
        Built with the public Codeforces API · No login required
      </footer>
    </div>
  );
}

function Header() {
  return (
    <header className="relative max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="h-9 w-9 rounded-lg surface flex items-center justify-center glow-primary">
          <GitBranch className="h-5 w-5 text-primary" />
        </div>
        <div>
          <p className="font-display font-bold tracking-tight">codetrace</p>
          <p className="text-[10px] font-mono text-muted-foreground -mt-0.5">
            v0.1 · performance analyzer
          </p>
        </div>
      </div>
      <a
        href="https://codeforces.com"
        target="_blank"
        rel="noreferrer"
        className="text-xs font-mono text-muted-foreground hover:text-primary transition"
      >
        codeforces.com ↗
      </a>
    </header>
  );
}

function Hero({
  handle,
  setHandle,
  onRun,
  loading,
}: {
  handle: string;
  setHandle: (s: string) => void;
  onRun: (h: string) => void;
  loading: boolean;
}) {
  return (
    <section className="relative pt-12 pb-8 max-w-3xl mx-auto text-center">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="inline-flex items-center gap-2 px-3 py-1 rounded-full surface text-xs font-mono mb-6"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
        Personalized · Topic-aware · Free
      </motion.div>
      <h1 className="text-5xl md:text-6xl font-bold tracking-tight leading-[1.05]">
        Stop guessing your <span className="text-gradient">weak spots.</span>
      </h1>
      <p className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto">
        Codetrace analyzes your Codeforces submissions to surface hidden weaknesses, track contest
        trends, and recommend the right problems — not random ones.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onRun(handle);
        }}
        className="mt-8 flex gap-2 max-w-md mx-auto surface p-1.5 glow-primary"
      >
        <div className="flex items-center pl-3 text-muted-foreground">
          <Search className="h-4 w-4" />
        </div>
        <input
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          placeholder="codeforces handle"
          className="flex-1 bg-transparent outline-none font-mono text-sm py-2 placeholder:text-muted-foreground"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 rounded-md bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition disabled:opacity-50 flex items-center gap-1.5"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
          Analyze
        </button>
      </form>
      <p className="mt-3 text-xs font-mono text-muted-foreground">
        try:{" "}
        <button onClick={() => onRun("tourist")} className="text-primary hover:underline">
          tourist
        </button>
        {" · "}
        <button onClick={() => onRun("Petr")} className="text-primary hover:underline">
          Petr
        </button>
        {" · "}
        <button onClick={() => onRun("jiangly")} className="text-primary hover:underline">
          jiangly
        </button>
      </p>
    </section>
  );
}

function Features() {
  const items = [
    {
      icon: Target,
      title: "Weakness detection",
      body: "Tag-level accuracy reveals which topics drag your rating.",
    },
    {
      icon: TrendingUp,
      title: "Contest trends",
      body: "See momentum, drops and breakthrough contests at a glance.",
    },
    {
      icon: BookOpen,
      title: "Adaptive practice",
      body: "Recommended problems target your weak tags at the right rating.",
    },
    {
      icon: Flame,
      title: "Streak & consistency",
      body: "180-day activity heatmap with current and best streak.",
    },
  ];
  return (
    <section className="mt-20 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((it, i) => (
        <motion.div
          key={it.title}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          className="surface p-5 hover:border-primary/40 transition group"
        >
          <it.icon className="h-5 w-5 text-primary mb-3 group-hover:scale-110 transition" />
          <p className="font-semibold">{it.title}</p>
          <p className="text-sm text-muted-foreground mt-1">{it.body}</p>
        </motion.div>
      ))}
    </section>
  );
}

function Dashboard({
  user,
  analysis,
  rating,
  recs,
}: {
  user: CFUser;
  analysis: Analysis;
  rating: CFRatingChange[];
  recs: Awaited<ReturnType<typeof recommendProblems>>;
}) {
  return (
    <div className="space-y-6">
      <ProfileCard user={user} analysis={analysis} />

      <div className="grid lg:grid-cols-3 gap-6">
        <Stat
          icon={<Trophy className="h-4 w-4" />}
          label="Problems solved"
          value={analysis.totalSolved.toString()}
        />
        <Stat
          icon={<Target className="h-4 w-4" />}
          label="Accuracy"
          value={`${(analysis.accuracy * 100).toFixed(1)}%`}
        />
        <Stat
          icon={<Flame className="h-4 w-4" />}
          label="Current / best streak"
          value={`${analysis.streak} / ${analysis.maxStreak} days`}
        />
      </div>

      {rating.length > 0 && (
        <Panel title="Contest rating trend" icon={<TrendingUp className="h-4 w-4" />}>
          <div className="h-64">
            <ResponsiveContainer>
              <AreaChart
                data={rating.map((r) => ({
                  name: r.contestName.slice(0, 18),
                  rating: r.newRating,
                  date: new Date(r.ratingUpdateTimeSeconds * 1000).toLocaleDateString(),
                }))}
              >
                <defs>
                  <linearGradient id="g1" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.6} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                <XAxis dataKey="date" stroke="var(--muted-foreground)" tick={{ fontSize: 10 }} />
                <YAxis stroke="var(--muted-foreground)" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="rating"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  fill="url(#g1)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <Panel title="Topic mastery" icon={<Sparkles className="h-4 w-4" />}>
          <div className="h-72">
            <ResponsiveContainer>
              <RadarChart
                data={analysis.tagStats.slice(0, 8).map((t) => ({
                  tag: t.tag,
                  accuracy: Math.round(t.accuracy * 100),
                }))}
              >
                <PolarGrid stroke="var(--border)" />
                <PolarAngleAxis
                  dataKey="tag"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                />
                <PolarRadiusAxis
                  stroke="var(--border)"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 9 }}
                />
                <Radar
                  dataKey="accuracy"
                  stroke="var(--accent)"
                  fill="var(--accent)"
                  fillOpacity={0.3}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Difficulty distribution" icon={<Award className="h-4 w-4" />}>
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={analysis.difficulty}>
                <CartesianGrid stroke="var(--border)" strokeOpacity={0.4} vertical={false} />
                <XAxis dataKey="rating" stroke="var(--muted-foreground)" tick={{ fontSize: 10 }} />
                <YAxis stroke="var(--muted-foreground)" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="solved" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <Panel title="Activity · last 180 days" icon={<Activity className="h-4 w-4" />}>
        <Heatmap activity={analysis.activity} />
      </Panel>

      <div className="grid lg:grid-cols-2 gap-6">
        <Panel title="Weak topics" icon={<AlertTriangle className="h-4 w-4 text-warning" />}>
          {analysis.weak.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No glaring weaknesses detected — solid coverage.
            </p>
          ) : (
            <ul className="space-y-2">
              {analysis.weak.map((w) => (
                <li
                  key={w.tag}
                  className="flex items-center justify-between p-3 rounded-md bg-secondary/40 border border-border"
                >
                  <div>
                    <p className="font-mono text-sm">{w.tag}</p>
                    <p className="text-xs text-muted-foreground">
                      {w.solved} / {w.attempts} solved
                    </p>
                  </div>
                  <span className="font-mono text-sm text-destructive">
                    {(w.accuracy * 100).toFixed(0)}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Strong topics" icon={<Sparkles className="h-4 w-4 text-success" />}>
          {analysis.strong.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Build up some focused practice to unlock strengths.
            </p>
          ) : (
            <ul className="space-y-2">
              {analysis.strong.map((w) => (
                <li
                  key={w.tag}
                  className="flex items-center justify-between p-3 rounded-md bg-secondary/40 border border-border"
                >
                  <div>
                    <p className="font-mono text-sm">{w.tag}</p>
                    <p className="text-xs text-muted-foreground">
                      {w.solved} / {w.attempts} solved
                    </p>
                  </div>
                  <span className="font-mono text-sm text-success">
                    {(w.accuracy * 100).toFixed(0)}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {recs.length > 0 && (
        <Panel title="Recommended for you" icon={<BookOpen className="h-4 w-4 text-primary" />}>
          <p className="text-sm text-muted-foreground mb-4">
            Targeted at your weak tags · slightly above your current rating.
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            {recs.map((p) => (
              <a
                key={`${p.contestId}-${p.index}`}
                href={`https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`}
                target="_blank"
                rel="noreferrer"
                className="group p-4 rounded-md border border-border bg-secondary/40 hover:border-primary/60 hover:bg-secondary/70 transition flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{p.name}</p>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {p.tags.slice(0, 3).map((t: string) => (
                      <span
                        key={t}
                        className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-background/60 text-muted-foreground"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-primary">{p.rating}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition" />
                </div>
              </a>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

function ProfileCard({ user, analysis }: { user: CFUser; analysis: Analysis }) {
  return (
    <div className="surface p-6 flex flex-col md:flex-row md:items-center gap-5 relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          background: "radial-gradient(600px circle at 0% 0%, var(--primary), transparent 40%)",
        }}
      />
      {user.titlePhoto && (
        <img
          src={user.titlePhoto}
          alt={user.handle}
          className="relative h-20 w-20 rounded-lg border border-border object-cover"
        />
      )}
      <div className="relative flex-1">
        <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
          {user.rank || "unrated"}
        </p>
        <h2 className="text-2xl font-bold mt-1">{user.handle}</h2>
        {user.organization && <p className="text-sm text-muted-foreground">{user.organization}</p>}
      </div>
      <div className="relative flex gap-4 md:gap-8">
        <Mini label="Rating" value={user.rating?.toString() || "—"} />
        <Mini label="Max" value={user.maxRating?.toString() || "—"} />
        {analysis.hardest?.problem.rating && (
          <Mini label="Hardest" value={analysis.hardest.problem.rating.toString()} />
        )}
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-mono uppercase text-muted-foreground tracking-wider">
        {label}
      </p>
      <p className="text-2xl font-bold font-mono text-gradient">{value}</p>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="surface p-5">
      <div className="flex items-center gap-2 text-muted-foreground text-xs font-mono uppercase tracking-wider">
        {icon} {label}
      </div>
      <p className="text-3xl font-bold font-mono mt-2">{value}</p>
    </div>
  );
}

function Panel({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="surface p-6">
      <div className="flex items-center gap-2 mb-4">
        {icon}
        <h3 className="font-semibold">{title}</h3>
      </div>
      {children}
    </section>
  );
}

function Heatmap({ activity }: { activity: { date: string; count: number }[] }) {
  const max = Math.max(1, ...activity.map((a) => a.count));
  // Group into 26 weeks of 7 days from oldest to newest
  const weeks: { date: string; count: number }[][] = [];
  for (let i = 0; i < activity.length; i += 7) weeks.push(activity.slice(i, i + 7));
  return (
    <div className="overflow-x-auto">
      <div className="flex gap-[3px] min-w-max">
        {weeks.map((w, wi) => (
          <div key={wi} className="flex flex-col gap-[3px]">
            {w.map((d) => {
              const intensity = d.count === 0 ? 0 : Math.min(1, d.count / max);
              return (
                <div
                  key={d.date}
                  title={`${d.date}: ${d.count}`}
                  className="h-3 w-3 rounded-[3px] border border-border/40"
                  style={{
                    background:
                      d.count === 0
                        ? "color-mix(in oklab, var(--secondary) 70%, transparent)"
                        : `color-mix(in oklab, var(--primary) ${20 + intensity * 80}%, var(--background))`,
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
