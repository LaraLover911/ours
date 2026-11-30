"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Download, Play, X } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/app-provider";
import { PageContainer } from "@/components/navigation/app-shell";
import { EmptyState, ErrorState, PageHeader } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { must, useQuery } from "@/hooks/use-query";
import { useRealtimeRefetch } from "@/hooks/use-realtime-refetch";
import { useNow } from "@/hooks/use-now";
import { GAME_BY_ID, type GameId } from "@/lib/games/catalog";
import { formatDate } from "@/lib/utils/dates";
import { errorMessage } from "@/lib/utils/errors";
import { cn } from "@/lib/utils";

type Wrapped = {
  from: string;
  to: string;
  messages: number;
  voice_messages: number;
  busiest_day: { day: string; messages: number } | null;
  memories: number;
  memory_photos: number;
  memory_videos: number;
  daily_photos: number;
  games: number;
  top_game: string | null;
  date_ideas: number;
  dates_done: number;
  challenges: number;
  letters: number;
  voice_postcards: number;
  drops: number;
  affection: number;
  emojis: { emoji: string; count: number }[];
  first_memory: { id: string; title: string; day: string | null } | null;
};

type CardId = "messages" | "memories" | "photos" | "games" | "dates" | "challenges" | "emojis" | "drops" | "affection";
type Card = { id: CardId; eyebrow: string; big: string; label: string; sub?: string; from: string; to: string; ink: string };

const n = (x: number) => new Intl.NumberFormat("de-DE").format(x);
const plural = (x: number, one: string, many: string) => `${n(x)} ${x === 1 ? one : many}`;
const pretty = (e: string) => (/^[☀-➿]$/.test(e) ? `${e}️` : e);

function cardsOf(w: Wrapped): Card[] {
  const c: Card[] = [];
  if (w.messages) {
    c.push({
      id: "messages", eyebrow: "geschrieben", big: n(w.messages), label: w.messages === 1 ? "Nachricht" : "Nachrichten",
      sub: [w.voice_messages ? plural(w.voice_messages, "Sprachnachricht", "Sprachnachrichten") + " dabei" : "", w.busiest_day ? `am meisten am ${formatDate(w.busiest_day.day, { day: "numeric", month: "long" })}` : ""].filter(Boolean).join(" · "),
      from: "#ffe1ea", to: "#ffd2c2", ink: "#3a1d27",
    });
  }
  if (w.memories) {
    c.push({
      id: "memories", eyebrow: "festgehalten", big: n(w.memories), label: w.memories === 1 ? "Erinnerung" : "Erinnerungen",
      sub: [w.memory_photos ? plural(w.memory_photos, "Foto", "Fotos") : "", w.memory_videos ? plural(w.memory_videos, "Video", "Videos") : "", w.first_memory ? `zuerst: ${w.first_memory.title}` : ""].filter(Boolean).join(" · "),
      from: "#e7defd", to: "#ffe1ea", ink: "#2b2140",
    });
  }
  if (w.daily_photos) c.push({ id: "photos", eyebrow: "jeden Tag ein Bild", big: n(w.daily_photos), label: w.daily_photos === 1 ? "Foto des Tages" : "Fotos des Tages", from: "#fff0b8", to: "#ffd9e6", ink: "#3a2412" });
  if (w.games) {
    const g = w.top_game && GAME_BY_ID[w.top_game as GameId]?.title;
    c.push({ id: "games", eyebrow: "gespielt", big: n(w.games), label: w.games === 1 ? "Spiel" : "Spiele", sub: g ? `am liebsten: ${g}` : undefined, from: "#d9f2e3", to: "#e6f0ff", ink: "#173022" });
  }
  if (w.dates_done || w.date_ideas) {
    c.push({
      id: "dates", eyebrow: "dates", big: n(w.dates_done), label: w.dates_done === 1 ? "Date erlebt" : "Dates erlebt",
      sub: w.date_ideas ? `${plural(w.date_ideas, "neue Idee", "neue Ideen")} gesammelt` : undefined,
      from: "#ffe8b3", to: "#ffd6c2", ink: "#3a2412",
    });
  }
  if (w.challenges) c.push({ id: "challenges", eyebrow: "kleine Challenges", big: n(w.challenges), label: "geschafft", from: "#dfe9f5", to: "#e7defd", ink: "#1d2742" });
  if (w.emojis.length) c.push({ id: "emojis", eyebrow: "eure Emojis", big: w.emojis.slice(0, 3).map((e) => pretty(e.emoji)).join(" "), label: "am häufigsten", sub: w.emojis.map((e) => `${pretty(e.emoji)} ${n(e.count)}×`).join("  "), from: "#2b2140", to: "#151024", ink: "#f4ecf7" });
  const gifts = w.drops + w.voice_postcards + w.letters;
  if (gifts) {
    c.push({
      id: "drops", eyebrow: "füreinander gemacht", big: n(gifts), label: gifts === 1 ? "kleine Überraschung" : "kleine Überraschungen",
      sub: [w.drops ? plural(w.drops, "Daily Drop", "Daily Drops") : "", w.voice_postcards ? plural(w.voice_postcards, "Sprach-Postkarte", "Sprach-Postkarten") : "", w.letters ? plural(w.letters, "Brief", "Briefe") : ""].filter(Boolean).join(" · "),
      from: "#ffd6e7", to: "#d6e8ff", ink: "#2b2140",
    });
  }
  if (w.affection) c.push({ id: "affection", eyebrow: "zwischendurch", big: n(w.affection), label: w.affection === 1 ? "kleiner Gruß" : "kleine Grüße", sub: "Umarmungen, Küsse, an-dich-denken", from: "#ffe1ea", to: "#fff3ea", ink: "#2b2140" });
  return c;
}

function WrapCard({ card, period, big = false, className }: { card: Card; period: string; big?: boolean; className?: string }) {
  return (
    <div className={cn("relative flex flex-col overflow-hidden rounded-[1.6rem] p-6", big ? "h-full justify-center p-8" : "min-h-56", className)} style={{ background: `linear-gradient(150deg, ${card.from}, ${card.to})`, color: card.ink }}>
      <span aria-hidden className="pointer-events-none absolute -right-8 -bottom-10 size-44 rounded-full bg-white/25 blur-2xl" />
      <p className="text-[11.5px] font-semibold tracking-[0.16em] uppercase opacity-70">{card.eyebrow} · {period}</p>
      <p className={cn("font-display mt-auto leading-none tabular-nums", big ? (card.id === "emojis" ? "text-[min(20vw,6rem)]" : "text-[min(44vw,12rem)]") : "text-[4.2rem]")}>{card.big}</p>
      <p className={cn("mt-1 font-medium", big ? "text-[1.5rem]" : "text-[1.1rem]")}>{card.label}</p>
      {card.sub ? <p className={cn("mt-2 opacity-75", big ? "text-[15px]" : "text-[13px]")}>{card.sub}</p> : null}
    </div>
  );
}

/** Draws a card as a PNG so you can keep it on your phone. Text only, no photos. */
function downloadCard(card: Card, period: string) {
  const W = 1080;
  const H = 1350;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d");
  if (!g) return;
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, card.from);
  grad.addColorStop(1, card.to);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  g.fillStyle = card.ink;
  g.globalAlpha = 0.7;
  g.font = "600 34px system-ui, sans-serif";
  g.fillText(`${card.eyebrow} · ${period}`.toUpperCase(), 90, 150);
  g.globalAlpha = 1;
  g.font = `400 ${card.id === "emojis" ? 170 : 260}px Georgia, serif`;
  g.fillText(card.big, 80, 820);
  g.font = "500 64px system-ui, sans-serif";
  g.fillText(card.label, 90, 920);
  if (card.sub) {
    g.globalAlpha = 0.75;
    g.font = "400 38px system-ui, sans-serif";
    const words = card.sub.split(" ");
    let line = "";
    let y = 1000;
    for (const w of words) {
      const t = line ? `${line} ${w}` : w;
      if (g.measureText(t).width > W - 180) {
        g.fillText(line, 90, y);
        line = w;
        y += 52;
      } else line = t;
    }
    if (line) g.fillText(line, 90, y);
    g.globalAlpha = 1;
  }
  g.globalAlpha = 0.6;
  g.font = "italic 400 44px Georgia, serif";
  g.fillText("ours.", 90, H - 90);
  cv.toBlob((b) => {
    if (!b) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = `ours-wrapped-${period.replace(/\s+/g, "-").toLowerCase()}-${card.id}.png`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, "image/png");
}

function Story({ cards, period, open, onClose }: { cards: Card[]; period: string; open: boolean; onClose: () => void }) {
  const [i, setI] = React.useState(0);
  const [p, setP] = React.useState(0);
  const reduce = useReducedMotion();
  const card = cards[i];
  const next = React.useCallback(() => {
    setP(0);
    setI((x) => {
      if (x + 1 >= cards.length) {
        onClose();
        return 0;
      }
      return x + 1;
    });
  }, [cards.length, onClose]);

  React.useEffect(() => {
    if (!open) return;
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      const v = Math.min(1, (performance.now() - start) / 4500);
      setP(v);
      if (v >= 1) next();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open, i, next]);

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { setI(0); setP(0); onClose(); } }}>
      <DialogContent variant="full" hideClose className="bg-black">
        <DialogTitle className="sr-only">Wrapped {period}</DialogTitle>
        {card ? (
          <div className="relative mx-auto flex h-full w-full max-w-md flex-col p-3 pt-[max(env(safe-area-inset-top),0.75rem)]">
            <div className="z-20 flex gap-1">
              {cards.map((c, k) => (
                <span key={c.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                  <span className="block h-full bg-white" style={{ width: `${k < i ? 100 : k === i ? p * 100 : 0}%` }} />
                </span>
              ))}
            </div>
            <div className="z-20 mt-2 flex items-center justify-between text-white">
              <p className="text-[13px] font-medium">ours. wrapped · {period}</p>
              <button type="button" onClick={onClose} aria-label="Schließen" className="grid size-10 place-items-center rounded-full bg-white/10"><X className="size-5" /></button>
            </div>
            <div className="relative mt-3 flex-1">
              <AnimatePresence mode="wait">
                <motion.div key={card.id} className="absolute inset-0" initial={reduce ? false : { opacity: 0, y: 30, rotate: -1.5, scale: 0.96 }} animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }} exit={{ opacity: 0, y: -20 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
                  <WrapCard card={card} period={period} big className="h-full" />
                </motion.div>
              </AnimatePresence>
              <button type="button" aria-label="Zurück" className="absolute inset-y-0 left-0 z-10 w-1/3" onClick={() => { setP(0); setI((x) => Math.max(0, x - 1)); }} />
              <button type="button" aria-label="Weiter" className="absolute inset-y-0 right-0 z-10 w-2/3" onClick={next} />
            </div>
            <p className="z-20 mt-3 text-center text-[12px] text-white/60 pb-[max(env(safe-area-inset-bottom),0.5rem)]">Was ihr in ours gemacht habt. Keine Wertung.</p>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function WrappedPage() {
  const { supabase, me, nameOf } = useApp();
  const now = useNow(3_600_000);
  const [mode, setMode] = React.useState<"month" | "year">("month");
  const [offset, setOffset] = React.useState(0);
  const [story, setStory] = React.useState(false);
  const base = now ? new Date(now) : null;
  const target = base ? (mode === "month" ? new Date(base.getFullYear(), base.getMonth() + offset, 1) : new Date(base.getFullYear() + offset, 0, 1)) : null;
  const year = target?.getFullYear() ?? 0;
  const month = mode === "month" ? (target?.getMonth() ?? 0) + 1 : null;
  const key = month ? `${year}-${String(month).padStart(2, "0")}` : String(year);
  const period = target ? (mode === "month" ? formatDate(target, { month: "long", year: "numeric" }) : String(year)) : "";

  const q = useQuery(async () => (year ? ((must(await supabase.rpc("couple_wrapped", { p_year: year, p_month: month ?? undefined })) as unknown) as Wrapped) : null), [supabase, year, month]);
  const saved = useQuery(async () => must(await supabase.from("wrapped_cards").select("*").order("created_at", { ascending: false })), [supabase]);
  useRealtimeRefetch(["wrapped_cards"], () => void saved.refetch(), "wrapped-cards");

  const cards = q.data ? cardsOf(q.data) : [];
  const savedHere = new Set((saved.data ?? []).filter((s) => s.period === key).map((s) => s.card));

  async function keep(c: Card) {
    if (savedHere.has(c.id)) {
      const { error } = await supabase.from("wrapped_cards").delete().eq("period", key).eq("card", c.id);
      if (error) return toast.error(errorMessage(error));
    } else {
      const { error } = await supabase.from("wrapped_cards").insert({ period: key, card: c.id, value: { ...c, periodLabel: period } });
      if (error) return toast.error(errorMessage(error));
      toast.success("Behalten. Ihr seht die Karte beide unten.");
    }
    void saved.refetch();
  }

  return (
    <PageContainer>
      <PageHeader eyebrow="couple wrapped" title={<>our <em className="text-primary">{mode === "month" ? "month" : "year"}</em>, wrapped</>} description="Was ihr zusammen in ours gemacht habt, als kleine Geschichte. Die Zahlen beschreiben eure Nutzung der App, nicht eure Beziehung." />

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-muted p-1" role="radiogroup" aria-label="Zeitraum">
          {(["month", "year"] as const).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => { setMode(m); setOffset(0); }} className={cn("h-9 rounded-full px-4 text-[14px] font-medium", mode === m ? "bg-card shadow-sm" : "text-muted-foreground")}>
              {m === "month" ? "Monat" : "Jahr"}
            </button>
          ))}
        </div>
        <Button size="icon-sm" variant="ghost" aria-label="Früher" onClick={() => setOffset((o) => o - 1)}><ChevronLeft /></Button>
        <span className="min-w-36 text-center font-display text-[1.6rem] leading-none">{period}</span>
        <Button size="icon-sm" variant="ghost" aria-label="Später" disabled={offset >= 0} onClick={() => setOffset((o) => Math.min(0, o + 1))}><ChevronRight /></Button>
        {cards.length ? <Button className="ml-auto" onClick={() => setStory(true)}><Play /> Als Story abspielen</Button> : null}
      </div>

      <div className="mt-6">
        {q.error ? (
          <ErrorState message={q.error} onRetry={q.refetch} />
        ) : !q.data ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-56 rounded-[1.6rem]" />)}</div>
        ) : !cards.length ? (
          <EmptyState title="noch nichts zu erzählen" description={`Für ${period} gibt es in ours noch keine Nachrichten, Erinnerungen oder Spiele.`} />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c, i) => (
              <motion.li key={`${key}-${c.id}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="min-w-0">
                <WrapCard card={c} period={period} />
                <div className="mt-2 flex gap-1">
                  <Button size="sm" variant="ghost" aria-pressed={savedHere.has(c.id)} onClick={() => void keep(c)}>
                    {savedHere.has(c.id) ? <BookmarkCheck className="text-primary" /> : <Bookmark />} {savedHere.has(c.id) ? "Behalten ✓" : "Behalten"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => downloadCard(c, period)} aria-label={`${c.label} als Bild speichern`}>
                    <Download /> Bild
                  </Button>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </div>

      {saved.data?.length ? (
        <section className="mt-10" aria-labelledby="kept">
          <h2 id="kept" className="font-display text-[2rem]">behalten</h2>
          <p className="text-[13.5px] text-muted-foreground">Nur ihr zwei seht diese Karten.</p>
          <ul className="no-scrollbar -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
            {saved.data.map((s) => {
              const v = s.value as unknown as Card & { periodLabel?: string };
              return (
                <li key={s.id} className="w-60 shrink-0 snap-start">
                  <WrapCard card={v} period={v.periodLabel ?? s.period} />
                  <p className="mt-1 text-[12px] text-muted-foreground">behalten von {s.saved_by === me.id ? "dir" : nameOf(s.saved_by)}</p>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <Story cards={cards} period={period} open={story} onClose={() => setStory(false)} />
    </PageContainer>
  );
}
