"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/app-provider";
import { useCall } from "@/components/call/call-provider";
import { useQuery } from "@/hooks/use-query";
import { useRealtimeRefetch } from "@/hooks/use-realtime-refetch";
import { useNow } from "@/hooks/use-now";
import { uniqueTopic } from "@/lib/realtime";
import { timeAgo } from "@/lib/utils/dates";
import { errorMessage } from "@/lib/utils/errors";
import { cn } from "@/lib/utils";

export type AffectionKind = "miss" | "hug" | "kiss" | "thinking" | "morning" | "night" | "love";
type Ping = { id: string; sender_id: string; recipient_id: string; kind: AffectionKind; reaction: string | null; reacted_at: string | null; created_at: string };

export const AFFECTION: { kind: AffectionKind; emoji: string; label: string; sent: string; received: string }[] = [
  { kind: "miss", emoji: "🥺", label: "Vermisse dich", sent: "Ich vermisse dich", received: "vermisst dich" },
  { kind: "hug", emoji: "🤗", label: "Umarmung", sent: "Umarmung", received: "umarmt dich" },
  { kind: "kiss", emoji: "😘", label: "Kuss", sent: "Kuss", received: "schickt dir einen Kuss" },
  { kind: "thinking", emoji: "💭", label: "Denk an dich", sent: "Ich denk an dich", received: "denkt gerade an dich" },
  { kind: "morning", emoji: "☀️", label: "Guten Morgen", sent: "Guten Morgen", received: "wünscht dir einen guten Morgen" },
  { kind: "night", emoji: "🌙", label: "Gute Nacht", sent: "Gute Nacht", received: "wünscht dir eine gute Nacht" },
  { kind: "love", emoji: "💗", label: "Liebe", sent: "Liebe", received: "schickt dir ganz viel Liebe" },
];
const BY_KIND = Object.fromEntries(AFFECTION.map((a) => [a.kind, a])) as Record<AffectionKind, (typeof AFFECTION)[number]>;
export const REACTIONS = ["❤️", "🥰", "🥹", "😘", "🤗"] as const;

function berlinHour(now: number) {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", hourCycle: "h23" }).format(now));
}

/** Morning greeting first in the morning, good night first in the evening. */
function ordered(now: number | null) {
  if (now === null) return AFFECTION;
  const h = berlinHour(now);
  const first: AffectionKind | null = h >= 5 && h < 11 ? "morning" : h >= 20 || h < 3 ? "night" : null;
  return first ? [BY_KIND[first], ...AFFECTION.filter((a) => a.kind !== first)] : AFFECTION;
}

type Burst = { id: number; emoji: string; x: number; y: number };

function EmojiBurst({ bursts }: { bursts: Burst[] }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[60]">
      <AnimatePresence>
        {bursts.flatMap((b) =>
          [0, 1, 2, 3, 4, 5].map((i) => (
            <motion.span
              key={`${b.id}-${i}`}
              className="absolute text-2xl"
              style={{ left: b.x, top: b.y }}
              initial={{ opacity: 0, scale: 0.3, x: -12, y: -12 }}
              animate={{ opacity: [0, 1, 0], scale: [0.3, 1.2 - i * 0.1, 0.7], x: -12 + (i - 2.5) * 22, y: -12 - 70 - (i % 3) * 26, rotate: (i - 2.5) * 14 }}
              transition={{ duration: 1 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
            >
              {b.emoji}
            </motion.span>
          )),
        )}
      </AnimatePresence>
    </div>
  );
}

/** The row of little greetings on "Heute", plus the latest one each way. */
export function AffectionBar() {
  const { supabase, me, partner } = useApp();
  const now = useNow(60_000);
  const reduce = useReducedMotion();
  const [bursts, setBursts] = React.useState<Burst[]>([]);
  const [sending, setSending] = React.useState<AffectionKind | null>(null);
  const seq = React.useRef(0);
  const name = partner?.display_name ?? "deinen Schatz";

  const latest = useQuery(async () => {
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { data, error } = await supabase.from("affection_pings").select("*").gte("created_at", since).order("created_at", { ascending: false }).limit(20);
    if (error) throw error;
    const rows = (data ?? []) as Ping[];
    return { received: rows.find((p) => p.recipient_id === me.id) ?? null, sent: rows.find((p) => p.sender_id === me.id) ?? null };
  }, [supabase, me.id]);
  useRealtimeRefetch(["affection_pings"], latest.refetch, "today-affection");

  async function send(kind: AffectionKind, e: React.MouseEvent<HTMLButtonElement>) {
    if (sending) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setSending(kind);
    const { error } = await supabase.rpc("send_affection", { p_kind: kind });
    setSending(null);
    if (error) return toast(errorMessage(error));
    if ("vibrate" in navigator) navigator.vibrate?.(12);
    if (!reduce) {
      const id = ++seq.current;
      setBursts((b) => [...b, { id, emoji: BY_KIND[kind].emoji, x: rect.left + rect.width / 2, y: rect.top + rect.height / 3 }]);
      window.setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1400);
    }
    toast.success(`${BY_KIND[kind].sent} an ${name} ♡`);
    void latest.refetch();
  }

  async function react(p: Ping, emoji: string) {
    const next = p.reaction === emoji ? null : emoji;
    latest.setData((d) => (d ? { ...d, received: d.received ? { ...d.received, reaction: next } : null } : d));
    const { error } = await supabase.rpc("react_affection", { p_id: p.id, p_reaction: next ?? undefined });
    if (error) {
      toast.error(errorMessage(error));
      void latest.refetch();
    }
  }

  const received = latest.data?.received;
  const sent = latest.data?.sent;

  return (
    <div data-reveal className="card-surface relative overflow-hidden p-4 sm:p-5">
      <div aria-hidden className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-primary-soft opacity-70 blur-2xl" />
      <div className="relative flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="eyebrow">send a little something</p>
        <p className="text-[12.5px] text-muted-foreground">an {name}</p>
      </div>
      <ul className="relative -mx-4 mt-3 flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
        {ordered(now).map((a) => (
          <li key={a.kind} className="snap-start">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              transition={{ type: "spring", stiffness: 500, damping: 22 }}
              disabled={sending !== null}
              onClick={(e) => void send(a.kind, e)}
              className={cn(
                "flex h-11 items-center gap-2 rounded-full border border-border bg-card/80 pr-4 pl-2.5 text-[14px] font-medium whitespace-nowrap shadow-[0_1px_0_rgba(0,0,0,0.03)] transition-colors hover:border-primary/40 hover:bg-primary-soft disabled:opacity-60",
                sending === a.kind && "bg-primary-soft",
              )}
            >
              <span aria-hidden className="text-[20px] leading-none">{a.emoji}</span>
              {a.label}
            </motion.button>
          </li>
        ))}
      </ul>
      {received || sent ? (
        <div className="relative mt-3 flex flex-col gap-2 border-t border-border pt-3 text-[13.5px] sm:flex-row sm:items-center sm:justify-between">
          {received ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span>
                <span aria-hidden className="mr-1.5">{BY_KIND[received.kind].emoji}</span>
                {partner?.display_name} {BY_KIND[received.kind].received}
                <span className="text-muted-foreground"> · {timeAgo(received.created_at)}</span>
              </span>
              <span className="flex gap-1" role="group" aria-label="Reagieren">
                {REACTIONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => void react(received, r)}
                    aria-pressed={received.reaction === r}
                    aria-label={`Mit ${r} reagieren`}
                    className={cn("grid size-8 place-items-center rounded-full text-[16px] transition-transform hover:scale-110", received.reaction === r ? "bg-primary-soft ring-1 ring-primary/40" : "bg-muted/60")}
                  >
                    {r}
                  </button>
                ))}
              </span>
            </div>
          ) : (
            <span />
          )}
          {sent ? (
            <span className="text-muted-foreground">
              Du: {BY_KIND[sent.kind].emoji} {timeAgo(sent.created_at)}
              {sent.reaction ? <span className="text-foreground"> · {partner?.display_name} {sent.reaction}</span> : null}
            </span>
          ) : null}
        </div>
      ) : null}
      <EmojiBurst bursts={bursts} />
    </div>
  );
}

/** Shows a greeting the moment it arrives while the app is open. */
export function AffectionReceiver() {
  const { supabase, me, nameOf } = useApp();
  const { busy } = useCall();
  const reduce = useReducedMotion();
  const [ping, setPing] = React.useState<Ping | null>(null);
  const [reacted, setReacted] = React.useState<string | null>(null);

  React.useEffect(() => {
    const channel = supabase
      .channel(uniqueTopic(`ours:affection:${me.id}`))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "affection_pings", filter: `recipient_id=eq.${me.id}` }, (payload) => {
        if (document.visibilityState !== "visible") return;
        setReacted(null);
        setPing(payload.new as Ping);
      })
      .subscribe();
    return () => void supabase.removeChannel(channel);
  }, [supabase, me.id]);

  React.useEffect(() => {
    if (!ping) return;
    const t = window.setTimeout(() => setPing(null), reacted ? 1200 : 7000);
    return () => window.clearTimeout(t);
  }, [ping, reacted]);

  async function react(emoji: string) {
    if (!ping) return;
    setReacted(emoji);
    const { error } = await supabase.rpc("react_affection", { p_id: ping.id, p_reaction: emoji });
    if (error) toast.error(errorMessage(error));
  }

  const a = ping ? BY_KIND[ping.kind] : null;
  return (
    <AnimatePresence>
      {ping && a && !busy ? (
        <motion.div
          key={ping.id}
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 top-0 z-[70] flex justify-center px-4 pt-[max(env(safe-area-inset-top),1rem)]"
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20, transition: { duration: 0.2 } }}
          transition={{ type: "spring", stiffness: 380, damping: 28 }}
        >
          <div className="card-surface flex w-full max-w-sm items-center gap-3 p-3 pr-2 shadow-lift">
            <motion.span
              aria-hidden
              className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary-soft text-[32px]"
              animate={reduce ? undefined : { scale: [0.6, 1.18, 1], rotate: [0, -8, 6, 0] }}
              transition={{ duration: 0.7, ease: "easeOut" }}
            >
              {a.emoji}
            </motion.span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] leading-tight font-semibold">{nameOf(ping.sender_id)}</p>
              <p className="text-[13.5px] leading-snug text-muted-foreground">{a.received}</p>
              <div className="mt-1.5 flex gap-1">
                {REACTIONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => void react(r)}
                    aria-label={`Mit ${r} reagieren`}
                    className={cn("grid size-8 place-items-center rounded-full text-[16px] transition-transform hover:scale-110", reacted === r ? "bg-primary-soft ring-1 ring-primary/40" : "bg-muted/60")}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <button type="button" onClick={() => setPing(null)} className="self-start rounded-full px-2 py-1 text-[12px] text-muted-foreground hover:bg-muted" aria-label="Schließen">
              ✕
            </button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
