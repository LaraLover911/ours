"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CloudSun, Dices, Gift, MapPin, Plus, Sparkles, ThumbsUp, X } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/app-provider";
import { useLovePrefs } from "@/components/couple/love-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DATE_CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/utils/errors";
import type { DateIdea, DateVote } from "@/types/app";

type Idea = DateIdea & { date_votes: DateVote[] };

export const SETTINGS = [
  { id: "indoor", label: "Drinnen", emoji: "🏠" },
  { id: "outdoor", label: "Draußen", emoji: "🌳" },
  { id: "both", label: "Beides", emoji: "🌤️" },
] as const;
export const BUDGETS = [
  { id: 0, label: "Gratis" },
  { id: 1, label: "€" },
  { id: 2, label: "€€" },
  { id: 3, label: "€€€" },
] as const;
export const DURATIONS = [
  { id: "short", label: "Kurz (1–2 h)" },
  { id: "evening", label: "Ein Abend" },
  { id: "day", label: "Ganzer Tag" },
  { id: "weekend", label: "Wochenende" },
] as const;

export function ideaTags(i: Pick<DateIdea, "setting" | "budget" | "duration">) {
  const t: string[] = [];
  const s = SETTINGS.find((x) => x.id === i.setting);
  if (s) t.push(`${s.emoji} ${s.label}`);
  const b = BUDGETS.find((x) => x.id === i.budget);
  if (b) t.push(b.label);
  const d = DURATIONS.find((x) => x.id === i.duration);
  if (d) t.push(d.label);
  return t;
}

type Place = { name: string; lat: number; lon: number };
type Day = { date: string; code: number; tmax: number; rain: number | null };
const PLACE_KEY = "ours:date-weather-place";

function readPlace(): Place | null {
  try {
    const raw = window.localStorage.getItem(PLACE_KEY);
    return raw ? (JSON.parse(raw) as Place) : null;
  } catch {
    return null;
  }
}
function writePlace(p: Place | null) {
  try {
    if (p) window.localStorage.setItem(PLACE_KEY, JSON.stringify(p));
    else window.localStorage.removeItem(PLACE_KEY);
  } catch {
    /* storage blocked: the place only lasts for this visit */
  }
}

/** WMO weather codes → emoji and whether it is a day to stay in. */
function describe(d: Day) {
  const c = d.code;
  const wet = (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;
  const snow = (c >= 71 && c <= 77) || c === 85 || c === 86;
  const emoji = c === 0 ? "☀️" : c <= 2 ? "🌤️" : c === 3 ? "☁️" : c <= 48 ? "🌫️" : snow ? "❄️" : c >= 95 ? "⛈️" : wet ? "🌧️" : "🌥️";
  const stayIn = wet || snow || (d.rain ?? 0) >= 60 || d.tmax < 4;
  return { emoji, stayIn };
}

function Weather({ onDays }: { onDays: (d: Day[] | null) => void }) {
  const [place, setPlace] = React.useState<Place | null>(null);
  const [days, setDays] = React.useState<Day[] | null>(null);
  const [err, setErr] = React.useState<string | null>(null);
  const [q, setQ] = React.useState("");
  const [hits, setHits] = React.useState<Place[] | null>(null);
  const [editing, setEditing] = React.useState(false);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the stored place lives in this browser only, read after mount
    setPlace(readPlace());
  }, []);

  React.useEffect(() => {
    if (!place) {
      onDays(null);
      return;
    }
    let live = true;
    fetch(`/api/weather?lat=${place.lat}&lon=${place.lon}`)
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!live) return;
        if (!r.ok) throw new Error(j.error ?? "Wetter nicht erreichbar");
        setDays(j.days);
        setErr(null);
        onDays(j.days);
      })
      .catch((e: Error) => {
        if (!live) return;
        setDays(null);
        setErr(e.message);
        onDays(null);
      });
    return () => {
      live = false;
    };
  }, [place, onDays]);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch(`/api/geo/search?q=${encodeURIComponent(q)}`).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (!r?.ok) return toast.error(j.error ?? "Ortssuche nicht erreichbar");
    setHits((j.items as { name: string; region: string | null; lat: number; lon: number }[]).map((h) => ({ name: h.region ? `${h.name}, ${h.region}` : h.name, lat: h.lat, lon: h.lon })));
  }

  if (!place || editing) {
    return (
      <div className="rounded-2xl bg-muted/70 p-3">
        <form onSubmit={search} className="flex gap-2">
          <Input value={q} onChange={(e) => setQ(e.target.value.slice(0, 80))} placeholder="Ort fürs Wetter, z. B. Berlin" aria-label="Ort fürs Wetter" className="min-w-0 flex-1" />
          <Button type="submit" variant="soft" disabled={q.trim().length < 2}>Suchen</Button>
          {editing ? <Button type="button" variant="ghost" size="icon" aria-label="Abbrechen" onClick={() => { setEditing(false); setHits(null); }}><X /></Button> : null}
        </form>
        {hits ? (
          <ul className="mt-2 grid gap-1">
            {hits.length ? hits.map((h) => (
              <li key={`${h.lat},${h.lon}`}>
                <button type="button" className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[14px] hover:bg-card" onClick={() => { writePlace(h); setPlace(h); setEditing(false); setHits(null); setQ(""); }}>
                  <MapPin className="size-3.5 text-primary" /> {h.name}
                </button>
              </li>
            )) : <li className="px-2 text-[13px] text-muted-foreground">Nichts gefunden.</li>}
          </ul>
        ) : (
          <p className="mt-2 text-[12px] text-muted-foreground">Optional. Der Ort bleibt nur in diesem Browser gespeichert, dein Standort wird nie abgefragt.</p>
        )}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-muted/70 px-3 py-2 text-[13.5px]">
      <CloudSun className="size-4 text-primary" />
      <button type="button" className="font-medium hover:underline" onClick={() => setEditing(true)} aria-label={`Ort ändern: ${place.name}`}>{place.name.split(",")[0]}</button>
      {days ? (
        days.slice(0, 2).map((d, i) => {
          const w = describe(d);
          return (
            <span key={d.date} className="rounded-full bg-card px-2.5 py-1">
              {i === 0 ? "Heute" : "Morgen"} {w.emoji} {Math.round(d.tmax)}°{d.rain != null ? ` · ${d.rain}% Regen` : ""}
            </span>
          );
        })
      ) : err ? (
        <span className="text-muted-foreground">Wetter gerade nicht erreichbar</span>
      ) : (
        <span className="text-muted-foreground">lädt…</span>
      )}
      <button type="button" className="ml-auto text-[12px] text-muted-foreground hover:text-foreground" onClick={() => { writePlace(null); setPlace(null); setDays(null); }}>entfernen</button>
    </div>
  );
}

function Seg<T extends string | number>({ label, value, options, onChange }: { label: string; value: T | "any"; options: readonly { id: T; label: string }[]; onChange: (v: T | "any") => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 w-14 text-[12.5px] text-muted-foreground">{label}</span>
      {[{ id: "any" as const, label: "Egal" }, ...options].map((o) => (
        <button key={String(o.id)} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id as T | "any")} className={cn("h-8 rounded-full px-3 text-[13px] transition-colors", value === o.id ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-primary-soft")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Rolls one of your own saved ideas, filtered by place, budget, time and the weather. */
export function DateGenerator({ ideas, onPlan, onCreate, onChanged }: { ideas: Idea[]; onPlan: (i: Idea) => void; onCreate: (preset: Partial<DateIdea>) => void; onChanged: () => void }) {
  const { supabase, me, partner } = useApp();
  const love = useLovePrefs();
  const reduce = useReducedMotion();
  const [setting, setSetting] = React.useState<"indoor" | "outdoor" | "any">("any");
  const [budget, setBudget] = React.useState<0 | 1 | 2 | 3 | "any">("any");
  const [duration, setDuration] = React.useState<"short" | "evening" | "day" | "weekend" | "any">("any");
  const [surprise, setSurprise] = React.useState(false);
  const [days, setDays] = React.useState<Day[] | null>(null);
  const [result, setResult] = React.useState<{ idea: Idea; sealed: boolean } | null>(null);
  const [spinning, setSpinning] = React.useState<string | null>(null);
  const spinRef = React.useRef(0);
  const onDays = React.useCallback((d: Day[] | null) => setDays(d), []);

  const stayIn = days ? describe(days[0]).stayIn : false;
  const open = ideas.filter((i) => i.status === "idee");
  const pool = open.filter((i) => {
    if (setting !== "any" && i.setting !== setting && i.setting !== "both") return false;
    if (budget !== "any" && (i.budget == null || i.budget > budget)) return false;
    if (duration !== "any" && i.duration !== duration) return false;
    return true;
  });
  const weatherPool = setting === "any" && stayIn ? pool.filter((i) => i.setting !== "outdoor") : pool;
  const finalPool = weatherPool.length ? weatherPool : pool;
  const untagged = open.filter((i) => i.setting == null || i.budget == null || i.duration == null).length;

  const weightOf = (i: Idea) => {
    const ups = i.date_votes.filter((v) => v.value === 1).length;
    const downs = i.date_votes.filter((v) => v.value === -1).length;
    return Math.max(0.2, 1 + ups * 1.5 + (ups === 2 ? 2 : 0) + (i.is_favorite ? 1 : 0) - downs * 0.8);
  };

  function roll() {
    if (!finalPool.length) return;
    const total = finalPool.reduce((s, i) => s + weightOf(i), 0);
    let r = Math.random() * total;
    let pick = finalPool[0];
    for (const i of finalPool) {
      r -= weightOf(i);
      if (r <= 0) {
        pick = i;
        break;
      }
    }
    const run = ++spinRef.current;
    if (reduce || surprise) {
      setResult({ idea: pick, sealed: surprise });
      return;
    }
    setResult(null);
    let n = 0;
    const tick = () => {
      if (run !== spinRef.current) return;
      if (n++ < 9) {
        setSpinning(finalPool[Math.floor(Math.random() * finalPool.length)].title);
        window.setTimeout(tick, 60 + n * 12);
      } else {
        setSpinning(null);
        setResult({ idea: pick, sealed: false });
      }
    };
    tick();
  }

  async function voteYes(i: Idea) {
    const { error } = await supabase.from("date_votes").upsert({ idea_id: i.id, user_id: me.id, value: 1 });
    if (error) return toast.error(errorMessage(error));
    toast.success("Ja! gespeichert");
    onChanged();
  }

  async function sendAsDrop(i: Idea) {
    if (!partner) return;
    const { error } = await supabase.from("surprises").insert({
      title: "Ein Date mit mir 💌",
      body: `${i.title}${i.location ? ` · ${i.location}` : ""}${i.description ? `\n\n${i.description}` : ""}`.slice(0, 4000),
      kind: "message",
      reveal: "envelope",
      reveal_at: new Date().toISOString(),
      recipient_id: partner.id,
      author_id: me.id,
    });
    if (error) return toast.error(errorMessage(error));
    toast.success(`Als Daily Drop an ${partner.display_name} geschickt ♡`);
    setResult(null);
  }

  const titles = new Set(ideas.map((i) => i.title.trim().toLowerCase()));
  const fromLove = (love.data ?? []).filter((p) => (p.category === "activities" || p.category === "foods") && !titles.has(p.body.trim().toLowerCase())).slice(0, 8);

  return (
    <section className="card-surface relative overflow-hidden p-5 sm:p-6" aria-labelledby="gen-title">
      <span aria-hidden className="pointer-events-none absolute -top-10 -right-10 size-48 rounded-full bg-[radial-gradient(circle,var(--primary-soft),transparent_70%)]" />
      <div className="relative flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">date generator</p>
          <h2 id="gen-title" className="font-display mt-1 text-[2.2rem] leading-none">Was machen wir?</h2>
        </div>
        <p className="text-[13px] text-muted-foreground">{finalPool.length} von {open.length} Ideen passen</p>
      </div>

      <div className="relative mt-4 grid gap-2.5">
        <Seg label="Wo" value={setting} options={[{ id: "indoor", label: "🏠 Drinnen" }, { id: "outdoor", label: "🌳 Draußen" }] as const} onChange={setSetting} />
        <Seg label="Budget" value={budget} options={BUDGETS} onChange={setBudget} />
        <Seg label="Zeit" value={duration} options={DURATIONS} onChange={setDuration} />
        <Weather onDays={onDays} />
        {stayIn && setting === "any" ? <p className="text-[12.5px] text-muted-foreground">Heute eher Wetter für drinnen, deshalb kommen Draußen-Ideen erst dran, wenn nichts anderes passt.</p> : null}
        {untagged && (setting !== "any" || budget !== "any" || duration !== "any") ? (
          <p className="text-[12.5px] text-muted-foreground">{untagged} {untagged === 1 ? "Idee hat" : "Ideen haben"} noch keine Angaben zu Ort, Budget oder Zeit und {untagged === 1 ? "fällt" : "fallen"} beim Filtern raus. Ergänzen geht über „Bearbeiten“.</p>
        ) : null}
      </div>

      <div className="relative mt-4 flex flex-wrap items-center gap-2">
        <Button onClick={roll} disabled={!finalPool.length || !!spinning}>
          <Dices /> {result ? "Nochmal würfeln" : "Würfeln"}
        </Button>
        <label className="flex cursor-pointer items-center gap-2 rounded-full bg-muted px-3 py-2 text-[13px]">
          <input type="checkbox" checked={surprise} onChange={(e) => setSurprise(e.target.checked)} className="accent-[var(--primary)]" />
          <Sparkles className="size-3.5 text-primary" /> Überraschungsmodus
        </label>
      </div>

      <div className="relative mt-4 min-h-[4.5rem]" aria-live="polite">
        <AnimatePresence mode="wait">
          {spinning ? (
            <motion.p key="spin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="font-display truncate text-[1.9rem] text-muted-foreground blur-[0.5px]">
              {spinning}
            </motion.p>
          ) : result ? (
            <motion.div key={result.idea.id + String(result.sealed)} initial={reduce ? false : { opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 22 }} className="rounded-2xl border border-primary/30 bg-primary-soft/50 p-4">
              {result.sealed ? (
                <>
                  <p className="text-[12.5px] font-medium text-muted-foreground">Überraschung gezogen</p>
                  <p className="font-display mt-1 text-[1.9rem] leading-tight">🤫 Verrate ich nicht</p>
                  <p className="mt-1 text-[13px] text-muted-foreground">{ideaTags(result.idea).join(" · ") || "ohne Angaben"}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {partner ? <Button size="sm" onClick={() => void sendAsDrop(result.idea)}><Gift /> Als Daily Drop an {partner.display_name}</Button> : null}
                    <Button size="sm" variant="ghost" onClick={() => setResult({ ...result, sealed: false })}>Selbst aufdecken</Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-[12.5px] font-medium text-muted-foreground">{DATE_CATEGORIES.find((c) => c.id === result.idea.category)?.emoji} Wie wär’s mit</p>
                  <p className="font-display mt-1 text-[2rem] leading-tight">{result.idea.title}</p>
                  {ideaTags(result.idea).length ? <p className="mt-1 text-[13px] text-muted-foreground">{ideaTags(result.idea).join(" · ")}</p> : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => onPlan(result.idea)}>Planen</Button>
                    <Button size="sm" variant="soft" onClick={() => void voteYes(result.idea)}><ThumbsUp /> ja!</Button>
                  </div>
                </>
              )}
            </motion.div>
          ) : !open.length ? (
            <p className="text-[14px] text-muted-foreground">Noch keine offenen Ideen. Legt eure ersten an, dann würfelt der Generator daraus.</p>
          ) : !finalPool.length ? (
            <p className="text-[14px] text-muted-foreground">Mit diesen Filtern passt gerade keine Idee.</p>
          ) : null}
        </AnimatePresence>
      </div>

      {fromLove.length ? (
        <div className="relative mt-4 border-t border-border pt-4">
          <p className="text-[12.5px] font-medium text-muted-foreground">Aus eurer Love Language, noch keine Date-Idee</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {fromLove.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => onCreate({ title: p.body, category: p.category === "foods" ? "restaurant" : "aktivitaet" })} className="flex items-center gap-1 rounded-full bg-muted px-3 py-1.5 text-[13px] hover:bg-primary-soft">
                  <Plus className="size-3.5" /> {p.body}
                  <span className="text-muted-foreground"> · {p.user_id === me.id ? "du" : partner?.display_name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
