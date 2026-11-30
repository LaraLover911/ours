"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { Heart, Lock, Mic, Send, Square, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/app-provider";
import { PageContainer } from "@/components/navigation/app-shell";
import { EmptyState, ErrorState, PageHeader } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VoicePlayer, formatDuration, useVoiceRecorder, type VoiceResult } from "@/components/chat/voice";
import { must, useQuery } from "@/hooks/use-query";
import { useRealtimeRefetch } from "@/hooks/use-realtime-refetch";
import { removeMedia, uploadMedia } from "@/lib/supabase/media";
import { formatDate, timeAgo } from "@/lib/utils/dates";
import { errorMessage } from "@/lib/utils/errors";
import { cn } from "@/lib/utils";
import type { Database } from "@/types/database";

type Note = Database["public"]["Tables"]["voice_notes"]["Row"];

/** Postcard designs. Colors stay readable in light and dark mode. */
export const TEMPLATES: Record<string, { label: string; emoji: string; from: string; to: string; ink: string }> = {
  justbecause: { label: "Einfach so", emoji: "💌", from: "#ffe1ea", to: "#fff3ea", ink: "#2b2140" },
  morning: { label: "Guten Morgen", emoji: "☀️", from: "#ffe8b3", to: "#ffd6c2", ink: "#3a2412" },
  night: { label: "Gute Nacht", emoji: "🌙", from: "#2b2140", to: "#151024", ink: "#f4ecf7" },
  miss: { label: "Vermisse dich", emoji: "🥺", from: "#e7defd", to: "#ffe1ea", ink: "#2b2140" },
  thanks: { label: "Danke", emoji: "🙏", from: "#d9f2e3", to: "#eef7d9", ink: "#173022" },
  proud: { label: "Stolz auf dich", emoji: "🌟", from: "#fff0b8", to: "#ffd9e6", ink: "#3a2412" },
  birthday: { label: "Geburtstag", emoji: "🎂", from: "#ffd6e7", to: "#d6e8ff", ink: "#2b2140" },
  sorry: { label: "Tut mir leid", emoji: "🫶", from: "#dfe9f5", to: "#f1e6f5", ink: "#1d2742" },
};
const SPEEDS = [1, 1.5, 2] as const;

function LiveWave({ level }: { level: number }) {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden className="flex h-12 flex-1 items-center gap-[3px]">
      {Array.from({ length: 28 }).map((_, i) => {
        const shape = 0.35 + 0.65 * Math.abs(Math.sin(i * 0.9 + 1.3));
        const h = reduce ? 30 : Math.max(10, Math.min(100, level * 160 * shape + 8));
        return <span key={i} className="w-[3px] flex-1 rounded-full bg-current transition-[height] duration-100" style={{ height: `${h}%` }} />;
      })}
    </div>
  );
}

function Postcard({ template, title, children, footer, className }: { template: string | null; title?: string | null; children: React.ReactNode; footer?: React.ReactNode; className?: string }) {
  const t = TEMPLATES[template ?? "justbecause"] ?? TEMPLATES.justbecause;
  return (
    <div className={cn("relative overflow-hidden rounded-[1.4rem] p-4 shadow-[0_10px_30px_-18px_rgba(43,33,64,0.45)] sm:p-5", className)} style={{ background: `linear-gradient(140deg, ${t.from}, ${t.to})`, color: t.ink }}>
      <span aria-hidden className="pointer-events-none absolute -top-3 -right-2 rotate-12 text-[64px] opacity-25 select-none">{t.emoji}</span>
      <div className="relative">
        <p className="text-[11px] font-semibold tracking-[0.14em] uppercase opacity-70">{t.emoji} {t.label}</p>
        {title ? <p className="font-display mt-1 text-[1.7rem] leading-tight">{title}</p> : null}
        <div className="mt-2">{children}</div>
        {footer ? <div className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px] opacity-80">{footer}</div> : null}
      </div>
    </div>
  );
}

/** Voice postcards: to your partner, or private memos only you can hear. Recording starts only when you tap. */
export function VoicePage() {
  const { supabase, me, partner } = useApp();
  const notes = useQuery(async () => {
    const [n, f] = await Promise.all([supabase.from("voice_notes").select("*").order("created_at", { ascending: false }).limit(200), supabase.from("voice_favorites").select("note_id")]);
    return { notes: must(n), favs: new Set((must(f) ?? []).map((x) => x.note_id)) };
  }, [supabase]);
  useRealtimeRefetch(["voice_notes"], () => void notes.refetch());
  const rec = useVoiceRecorder();
  const [take, setTake] = React.useState<VoiceResult | null>(null);
  const [title, setTitle] = React.useState("");
  const [template, setTemplate] = React.useState("justbecause");
  const [busy, setBusy] = React.useState(false);
  const [tab, setTab] = React.useState<"forme" | "sent" | "memos" | "favs">("forme");
  const [speed, setSpeed] = React.useState<number>(1);

  const start = async () => {
    try {
      setTake(null);
      await rec.start();
    } catch (e) {
      toast.error(e instanceof DOMException && e.name === "NotAllowedError" ? "Mikrofon nicht erlaubt. Du kannst es in den Website-Einstellungen freigeben." : errorMessage(e));
    }
  };
  const send = async (to: string | null) => {
    if (!take) return;
    setBusy(true);
    try {
      const up = await uploadMedia(take.blob, "voice", { private: to === null });
      const { error } = await supabase.from("voice_notes").insert({
        recipient_id: to,
        path: up.path,
        duration_ms: Math.round(take.duration * 1000),
        waveform: take.waveform.map((w) => Math.round(w * 100)),
        title: title.trim() || null,
        template,
      });
      if (error) {
        await removeMedia([up.path]);
        throw error;
      }
      setTake(null);
      setTitle("");
      toast.success(to ? `Postkarte an ${partner?.display_name ?? "deinen Schatz"} ♡` : "Gespeichert, nur für dich");
      setTab(to ? "sent" : "memos");
      void notes.refetch();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const remove = async (n: Note) => {
    if (!window.confirm("Diese Postkarte löschen?")) return;
    const { error } = await supabase.from("voice_notes").delete().eq("id", n.id);
    if (error) return toast.error(errorMessage(error));
    await removeMedia([n.path]);
    void notes.refetch();
  };
  const toggleFav = async (n: Note) => {
    const on = !notes.data?.favs.has(n.id);
    notes.setData((d) => {
      if (!d) return d;
      const favs = new Set(d.favs);
      if (on) favs.add(n.id);
      else favs.delete(n.id);
      return { ...d, favs };
    });
    const { error } = on ? await supabase.from("voice_favorites").insert({ note_id: n.id }) : await supabase.from("voice_favorites").delete().eq("note_id", n.id);
    if (error) {
      toast.error(errorMessage(error));
      void notes.refetch();
    }
  };

  const all = notes.data?.notes ?? [];
  const favs = notes.data?.favs ?? new Set<string>();
  const lists = {
    forme: all.filter((n) => n.recipient_id === me.id),
    sent: all.filter((n) => n.author_id === me.id && n.recipient_id),
    memos: all.filter((n) => n.author_id === me.id && !n.recipient_id),
    favs: all.filter((n) => favs.has(n.id)),
  };
  const partnerName = partner?.display_name ?? "dein Schatz";
  const tpl = TEMPLATES[template];
  const shown = lists[tab];
  const unheard = lists.forme.filter((n) => !n.listened_at).length;

  return (
    <PageContainer className="max-w-3xl">
      <PageHeader
        eyebrow="voice postcards"
        title={<>just your <em className="text-primary">voice</em></>}
        description={`Kleine Postkarten mit deiner Stimme für ${partnerName}, oder private Notizen nur für dich. Das Mikrofon läuft nur, während du aufnimmst.`}
      />

      <section aria-label="Postkarte aufnehmen">
        <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1" role="radiogroup" aria-label="Motiv">
          {Object.entries(TEMPLATES).map(([id, t]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={template === id}
              onClick={() => setTemplate(id)}
              className={cn("flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13.5px] font-medium whitespace-nowrap transition-colors", template === id ? "border-primary bg-primary-soft" : "border-border bg-card hover:bg-muted")}
            >
              <span aria-hidden>{t.emoji}</span> {t.label}
            </button>
          ))}
        </div>
        <Postcard template={template} title={take ? title || tpl.label : null}>
          {rec.state === "recording" ? (
            <div className="flex items-center gap-3">
              <span className="relative grid size-12 shrink-0 place-items-center rounded-full bg-[#e5484d]/90 text-white">
                <span className="absolute inset-0 rounded-full bg-[#e5484d]/30" style={{ transform: `scale(${1 + rec.level * 0.7})` }} />
                <Mic className="relative size-5" />
              </span>
              <LiveWave level={rec.level} />
              <span className="w-12 text-right font-display text-2xl tabular-nums">{formatDuration(rec.elapsed)}</span>
              <button type="button" onClick={rec.cancel} aria-label="Verwerfen" className="grid size-10 place-items-center rounded-full bg-black/10"><X className="size-4" /></button>
              <button type="button" onClick={async () => setTake(await rec.stop())} aria-label="Stopp" className="grid size-10 place-items-center rounded-full bg-black/80 text-white"><Square className="size-4 fill-current" /></button>
            </div>
          ) : take ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <LocalPreview take={take} />
                <button type="button" onClick={() => setTake(null)} aria-label="Verwerfen" className="grid size-9 shrink-0 place-items-center rounded-full bg-black/10"><Trash2 className="size-4" /></button>
              </div>
              <Input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 80))} placeholder="Titel (optional)" aria-label="Titel" className="bg-white/70 text-[#2b2140]" />
              <div className="flex flex-wrap gap-2">
                {partner ? (
                  <Button onClick={() => send(partner.id)} disabled={busy}>
                    <Send /> An {partnerName}
                  </Button>
                ) : null}
                <Button variant="outline" onClick={() => send(null)} disabled={busy}>
                  <Lock /> Nur für mich
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-3 text-center">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={start}
                disabled={!rec.supported}
                aria-label="Aufnehmen"
                className="grid size-16 place-items-center rounded-full bg-[#e5484d] text-white shadow-[0_10px_24px_-8px_rgba(229,72,77,0.7)] disabled:opacity-50"
              >
                <Mic className="size-6" />
              </motion.button>
              <p className="text-[12.5px] opacity-75">{rec.supported ? "Tippen zum Aufnehmen, bis zu 5 Minuten" : "Dieser Browser kann nicht aufnehmen."}</p>
            </div>
          )}
        </Postcard>
      </section>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList>
            <TabsTrigger panel={false} value="forme">Für dich{unheard ? ` (${unheard} neu)` : ""}</TabsTrigger>
            <TabsTrigger panel={false} value="sent">Gesendet</TabsTrigger>
            <TabsTrigger panel={false} value="memos">Nur für mich</TabsTrigger>
            <TabsTrigger panel={false} value="favs">Favoriten</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Abspieltempo">
          {SPEEDS.map((s) => (
            <button key={s} type="button" role="radio" aria-checked={speed === s} onClick={() => setSpeed(s)} className={cn("h-8 rounded-full px-2.5 text-[12.5px] font-semibold tabular-nums", speed === s ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground")}>
              {s}×
            </button>
          ))}
        </div>
      </div>

      {notes.error ? (
        <ErrorState className="mt-5" message={notes.error} onRetry={notes.refetch} />
      ) : notes.loading ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">{[0, 1].map((i) => <Skeleton key={i} className="h-40 rounded-[1.4rem]" />)}</div>
      ) : shown.length ? (
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {shown.map((n) => {
            const t = TEMPLATES[n.template ?? "justbecause"] ?? TEMPLATES.justbecause;
            const dark = n.template === "night";
            const fav = favs.has(n.id);
            const fromMe = n.author_id === me.id;
            return (
              <li key={n.id} onClickCapture={() => n.recipient_id === me.id && !n.listened_at && void supabase.rpc("voice_listened", { p_id: n.id }).then(() => notes.refetch())}>
                <Postcard
                  template={n.template}
                  title={n.title}
                  footer={
                    <>
                      <span>{fromMe ? (n.recipient_id ? `an ${partnerName}` : "nur für dich") : `von ${partnerName}`} · {formatDate(n.created_at, { day: "numeric", month: "short" })}</span>
                      {n.recipient_id === me.id && !n.listened_at ? <span className="rounded-full bg-[#e5484d] px-2 py-0.5 text-[11px] font-semibold text-white">neu</span> : null}
                      {fromMe && n.recipient_id ? <span>{n.listened_at ? `angehört ${timeAgo(n.listened_at)}` : "noch nicht angehört"}</span> : null}
                      <span className="ml-auto flex gap-1">
                        <button type="button" onClick={() => void toggleFav(n)} aria-pressed={fav} aria-label={fav ? "Aus Favoriten entfernen" : "Zu Favoriten"} className="grid size-8 place-items-center rounded-full hover:bg-black/10">
                          <Heart className={cn("size-4", fav && "fill-current")} />
                        </button>
                        {fromMe ? (
                          <button type="button" onClick={() => void remove(n)} aria-label="Löschen" className="grid size-8 place-items-center rounded-full hover:bg-black/10">
                            <Trash2 className="size-4" />
                          </button>
                        ) : null}
                      </span>
                    </>
                  }
                >
                  <VoicePlayer path={n.path} duration={n.duration_ms / 1000} waveform={n.waveform.map((w) => w / 100)} rate={speed} mine={dark} className="w-full sm:w-full" />
                  <span className="sr-only">{t.label}</span>
                </Postcard>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          className="mt-5"
          icon={<Mic className="size-7" />}
          title={tab === "favs" ? "no favorites yet" : "nothing here yet"}
          description={
            tab === "forme" ? `Wenn ${partnerName} dir eine Postkarte schickt, landet sie hier.` : tab === "sent" ? "Deine gesendeten Postkarten landen hier." : tab === "memos" ? "Private Notizen landen hier. Niemand sonst kann sie hören." : "Tippe auf das Herz einer Postkarte, um sie hier zu sammeln."
          }
        />
      )}
    </PageContainer>
  );
}

/** Preview of a fresh recording before it is uploaded. */
function LocalPreview({ take }: { take: VoiceResult }) {
  const [url, setUrl] = React.useState<string | null>(null);
  React.useEffect(() => {
    const u = URL.createObjectURL(take.blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- object URL lifecycle is tied to this effect
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [take.blob]);
  return url ? <audio src={url} controls className="h-10 min-w-0 flex-1" aria-label={`Vorschau, ${formatDuration(take.duration)}`} /> : null;
}
