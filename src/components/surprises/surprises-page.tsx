"use client";

import { LoveHints } from "@/components/couple/love-page";
import * as React from "react";
import { motion } from "motion/react";
import { Archive, CalendarClock, Gift, Mic, Plus, Square, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/app-provider";
import { PageContainer } from "@/components/navigation/app-shell";
import { HeartGlyph } from "@/components/shared/heart";
import { MediaPicker, type PickedMedia } from "@/components/shared/media-picker";
import { EmptyState, ErrorState, PageHeader } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDuration, useVoiceRecorder, type VoiceResult } from "@/components/chat/voice";
import { must, useQuery } from "@/hooks/use-query";
import { useRealtimeRefetch } from "@/hooks/use-realtime-refetch";
import { removeMedia, uploadMedia } from "@/lib/supabase/media";
import { cn } from "@/lib/utils";
import { formatDate, fromLocalInputValue, toLocalInputValue } from "@/lib/utils/dates";
import { errorMessage } from "@/lib/utils/errors";
import type { Surprise } from "@/types/app";
import { GiftBox, WRAPS } from "./gift-box";
import { DropReveal, GIFTS, REVEALS } from "./drop-reveal";

const KINDS = [
  { id: "gift", label: "Geschenk", hint: "Zum Auspacken, mit Animation" },
  { id: "message", label: "Nachricht", hint: "Erscheint zur richtigen Zeit" },
  { id: "hidden", label: "Versteckt", hint: "Ein Herz versteckt sich auf der Startseite" },
] as const;

type When = "now" | "tonight" | "morning" | "custom";

function whenOptions(now: Date): { id: When; label: string; at: Date | null }[] {
  const tonight = new Date(now);
  tonight.setHours(20, 0, 0, 0);
  const morning = new Date(now);
  morning.setDate(morning.getDate() + 1);
  morning.setHours(8, 0, 0, 0);
  return [
    { id: "now", label: "Sofort", at: null },
    ...(tonight > now ? [{ id: "tonight" as const, label: "Heute, 20 Uhr", at: tonight }] : []),
    { id: "morning", label: "Morgen, 8 Uhr", at: morning },
    { id: "custom", label: "Eigene Zeit", at: null },
  ];
}

function VoiceField({ take, onTake }: { take: VoiceResult | null; onTake: (t: VoiceResult | null) => void }) {
  const rec = useVoiceRecorder();
  const [url, setUrl] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!take) return;
    const u = URL.createObjectURL(take.blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- object URL lifecycle is tied to this effect
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [take]);

  if (rec.state === "recording") {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-border p-2.5">
        <span className="relative grid size-10 place-items-center rounded-full bg-danger/15 text-danger">
          <span className="absolute inset-0 rounded-full bg-danger/20" style={{ transform: `scale(${1 + rec.level * 0.6})` }} />
          <Mic className="relative size-4" />
        </span>
        <span className="flex-1 font-medium tabular-nums">{formatDuration(rec.elapsed)}</span>
        <Button type="button" size="icon-sm" variant="ghost" onClick={rec.cancel} aria-label="Aufnahme verwerfen"><X /></Button>
        <Button type="button" size="sm" onClick={async () => onTake(await rec.stop())}><Square /> Stopp</Button>
      </div>
    );
  }
  if (take && url) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-border p-2">
        <audio src={url} controls className="h-10 min-w-0 flex-1" aria-label={`Sprachnachricht, ${formatDuration(take.duration)}`} />
        <Button type="button" size="icon-sm" variant="ghost" onClick={() => onTake(null)} aria-label="Sprachnachricht entfernen"><Trash2 /></Button>
      </div>
    );
  }
  return (
    <Button
      type="button"
      variant="outline"
      className="justify-start"
      disabled={!rec.supported}
      onClick={async () => {
        try {
          await rec.start();
        } catch (e) {
          toast.error(e instanceof DOMException && e.name === "NotAllowedError" ? "Mikrofon nicht erlaubt." : errorMessage(e));
        }
      }}
    >
      <Mic /> {rec.supported ? "Sprachnachricht aufnehmen" : "Aufnehmen geht in diesem Browser nicht"}
    </Button>
  );
}

function DropEditor({ open, onOpenChange, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => void }) {
  const { supabase, me, partner } = useApp();
  const [kind, setKind] = React.useState<string>("gift");
  const [reveal, setReveal] = React.useState<string>("box");
  const [wrap, setWrap] = React.useState("cherry");
  const [gift, setGift] = React.useState<string | null>(null);
  const [media, setMedia] = React.useState<PickedMedia[]>([]);
  const [voice, setVoice] = React.useState<VoiceResult | null>(null);
  const [when, setWhen] = React.useState<When>("now");
  const [custom, setCustom] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const [openedAt] = React.useState(() => new Date());
  const options = whenOptions(openedAt);
  const name = partner?.display_name ?? "deinen Schatz";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!partner) return setError("Dein Schatz hat noch kein Profil.");
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get("title") ?? "").trim();
    const body = String(fd.get("body") ?? "").trim();
    if (!title) return setError("Gib deinem Drop einen Titel.");
    if (!body && !media.length && !voice && !gift) return setError("Schreib etwas, nimm etwas auf oder leg ein Geschenk hinein.");
    const at = when === "custom" ? fromLocalInputValue(custom) : (options.find((o) => o.id === when)?.at?.toISOString() ?? null);
    if (when === "custom" && !at) return setError("Wähle eine Zeit.");
    setPending(true);
    setError(null);
    let voicePath: string | null = null;
    try {
      if (voice) voicePath = (await uploadMedia(voice.blob, "surprises")).path;
      const { error } = await supabase.from("surprises").insert({
        title,
        body,
        kind,
        wrap,
        reveal: kind === "hidden" ? "envelope" : reveal,
        gift,
        media_paths: media.map((m) => m.path),
        voice_path: voicePath,
        voice_ms: voice ? Math.max(300, Math.round(voice.duration * 1000)) : null,
        reveal_at: at ?? new Date().toISOString(),
        recipient_id: partner.id,
        author_id: me.id,
      });
      if (error) throw error;
      toast.success(at && new Date(at) > new Date() ? `Versiegelt bis ${formatDate(at, { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} 🤫` : `${partner.display_name} kann es jetzt auspacken ♡`);
      onSaved();
      onOpenChange(false);
    } catch (err) {
      if (voicePath) void removeMedia([voicePath]);
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:w-[min(40rem,calc(100vw-2rem))]">
        <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>Neuer Daily Drop</DialogTitle>
            <DialogDescription>Nur {name} kann ihn öffnen, und erst ab der Zeit, die du wählst. Vorher verrät auch die Mitteilung nichts.</DialogDescription>
          </DialogHeader>
          <DialogBody className="grid gap-5">
            <fieldset className="grid gap-2 sm:grid-cols-3">
              <legend className="sr-only">Art</legend>
              {KINDS.map((k) => (
                <label key={k.id} className={cn("flex cursor-pointer flex-col gap-0.5 rounded-xl border px-3 py-2.5 text-[13px]", kind === k.id ? "border-primary bg-primary-soft" : "border-border hover:bg-muted")}>
                  <input
                    type="radio"
                    name="kind"
                    value={k.id}
                    checked={kind === k.id}
                    onChange={() => {
                      setKind(k.id);
                      setReveal(k.id === "gift" ? "box" : "envelope");
                    }}
                    className="sr-only"
                  />
                  <span className="font-medium">{k.label}</span>
                  <span className="text-muted-foreground">{k.hint}</span>
                </label>
              ))}
            </fieldset>

            {kind !== "hidden" ? (
              <fieldset>
                <legend className="mb-2 text-[13px] font-medium">So öffnet es sich</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {REVEALS.map((r) => (
                    <button key={r.id} type="button" aria-pressed={reveal === r.id} onClick={() => setReveal(r.id)} className={cn("flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-[13px] transition-colors", reveal === r.id ? "border-primary bg-primary-soft" : "border-border hover:bg-muted")}>
                      <span aria-hidden className="text-2xl">{r.emoji}</span>
                      {r.label}
                    </button>
                  ))}
                </div>
                {reveal === "box" ? (
                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-[12.5px] text-muted-foreground">Papier</span>
                    {Object.entries(WRAPS).map(([id, w]) => (
                      <button key={id} type="button" onClick={() => setWrap(id)} aria-pressed={wrap === id} aria-label={w.label} className={cn("size-9 rounded-lg border-2 transition-transform", wrap === id ? "scale-110 border-primary" : "border-transparent")} style={{ background: `linear-gradient(90deg, ${w.box} 42%, ${w.ribbon} 42% 58%, ${w.box} 58%)` }} />
                    ))}
                  </div>
                ) : null}
              </fieldset>
            ) : null}

            <LoveHints categories={["surprises", "foods", "happy"]} title={`Ideen: darüber freut sich ${name}`} />
            <fieldset>
              <legend className="mb-2 text-[13px] font-medium">Ein kleines Geschenk dazu <span className="font-normal text-muted-foreground">(optional)</span></legend>
              <div className="grid grid-cols-5 gap-2">
                {Object.entries(GIFTS).map(([id, g]) => (
                  <button key={id} type="button" aria-pressed={gift === id} aria-label={g.label} onClick={() => setGift(gift === id ? null : id)} className={cn("grid aspect-square place-items-center rounded-xl border text-[28px] transition-transform hover:scale-105", gift === id ? "border-primary bg-primary-soft" : "border-border")}>
                    {g.emoji}
                  </button>
                ))}
              </div>
            </fieldset>

            <Field label="Titel" htmlFor="sp-title"><Input id="sp-title" name="title" required maxLength={140} placeholder="for you, because…" /></Field>
            <Field label="Nachricht" htmlFor="sp-body" hint="Optional, wenn ein Foto, eine Sprachnachricht oder ein Geschenk drin ist."><Textarea id="sp-body" name="body" maxLength={4000} /></Field>
            <MediaPicker value={media} onChange={setMedia} area="surprises" max={6} label="Fotos oder Videos" />
            <VoiceField take={voice} onTake={setVoice} />

            <fieldset>
              <legend className="mb-2 text-[13px] font-medium">Öffnen ab</legend>
              <div className="flex flex-wrap gap-2" role="radiogroup">
                {options.map((o) => (
                  <button key={o.id} type="button" role="radio" aria-checked={when === o.id} onClick={() => { setWhen(o.id); if (o.id === "custom" && !custom) setCustom(toLocalInputValue(new Date(Date.now() + 3600e3).toISOString())); }} className={cn("h-9 rounded-full px-3.5 text-[13.5px] font-medium transition-colors", when === o.id ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-primary-soft")}>
                    {o.label}
                  </button>
                ))}
              </div>
              {when === "custom" ? <Input className="mt-2" type="datetime-local" aria-label="Eigene Zeit" value={custom} onChange={(e) => setCustom(e.target.value)} /> : null}
            </fieldset>
            {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Abbrechen</Button>
            <Button type="submit" disabled={pending}><Gift /> {when === "now" ? "Jetzt schicken" : "Versiegeln"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DropTile({ s, onOpen }: { s: Surprise; onOpen: () => void }) {
  const gift = s.gift ? GIFTS[s.gift] : null;
  return (
    <motion.button whileHover={{ y: -6, rotate: -1 }} whileTap={{ scale: 0.96 }} onClick={onOpen} className="group text-left">
      <div className="relative">
        {s.reveal === "box" ? (
          <GiftBox wrap={s.wrap} className={cn(!s.opened_at && "animate-[float_6s_ease-in-out_infinite]")} />
        ) : (
          <div className={cn("grid aspect-square place-items-center rounded-[var(--radius-xl)]", s.reveal === "stars" ? "bg-[radial-gradient(circle_at_50%_30%,#2b2140,#0f0b1a)]" : "bg-primary-soft")}>
            <span className="text-5xl" aria-hidden>{s.reveal === "confetti" ? "🎉" : s.reveal === "stars" ? "✨" : "💌"}</span>
          </div>
        )}
        {s.opened_at && gift ? <span aria-hidden className="absolute -right-1 -bottom-1 grid size-11 place-items-center rounded-full bg-card text-2xl shadow-md">{gift.emoji}</span> : null}
      </div>
      <p className="mt-2 truncate font-medium">{s.opened_at ? s.title : "Ein Drop für dich"}</p>
      <p className="text-[12px] text-muted-foreground">{s.opened_at ? `geöffnet ${formatDate(s.opened_at, { day: "numeric", month: "short" })}` : "noch nicht geöffnet ✨"}</p>
    </motion.button>
  );
}

export function SurprisesPage() {
  const { supabase, me, partner } = useApp();
  const [tab, setTab] = React.useState<"forme" | "fromme" | "archive">("forme");
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [opening, setOpening] = React.useState<Surprise | null>(null);

  const { data, loading, error, refetch, setData } = useQuery(async () => {
    const [all, sealed] = await Promise.all([supabase.from("surprises").select("*").order("reveal_at", { ascending: false }), supabase.rpc("sealed_surprises")]);
    return { all: must(all), sealed: must(sealed) ?? [] };
  }, []);
  useRealtimeRefetch(["surprises"], refetch, "surprises");

  React.useEffect(() => {
    const next = data?.sealed[0]?.reveal_at;
    if (!next) return;
    const ms = new Date(next).getTime() - Date.now();
    if (ms > 2 ** 31 - 1) return;
    const t = window.setTimeout(() => void refetch(), Math.max(1000, ms + 1000));
    return () => window.clearTimeout(t);
  }, [data?.sealed, refetch]);

  const mine = (data?.all ?? []).filter((s) => s.recipient_id === me.id);
  const forMe = mine.filter((s) => s.kind !== "hidden" && !s.archived_at);
  const archived = mine.filter((s) => s.archived_at);
  const hiddenForMe = mine.filter((s) => s.kind === "hidden");
  const fromMe = (data?.all ?? []).filter((s) => s.author_id === me.id);

  async function archive(s: Surprise, on: boolean) {
    const { error } = await supabase.rpc("surprise_archive", { p_id: s.id, p_archived: on });
    if (error) return toast.error(errorMessage(error));
    const at = on ? new Date().toISOString() : null;
    setData((d) => (d ? { ...d, all: d.all.map((x) => (x.id === s.id ? { ...x, archived_at: at } : x)) } : d));
    setOpening(null);
    toast.success(on ? "Im Archiv, nur für dich" : "Wieder bei „Für mich“");
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="daily drop"
        title={<>something <em className="text-primary">for you</em></>}
        description="Fotos, Videos, Sprachnachrichten und kleine Geschenke, die sich erst zur gewählten Zeit öffnen lassen."
        actions={<Button size="lg" onClick={() => setEditorOpen(true)}><Plus /> Neuer Drop</Button>}
      />
      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList>
          <TabsTrigger panel={false} value="forme">Für mich</TabsTrigger>
          <TabsTrigger panel={false} value="fromme">Von mir</TabsTrigger>
          <TabsTrigger panel={false} value="archive">Archiv{archived.length ? ` (${archived.length})` : ""}</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-square" />)}</div>
      ) : error ? (
        <ErrorState className="mt-8" message={error} onRetry={refetch} />
      ) : tab === "forme" ? (
        <>
          {data?.sealed.length ? (
            <section className="mt-8" aria-labelledby="cal-title">
              <h2 id="cal-title" className="eyebrow mb-4 flex items-center gap-2"><CalendarClock className="size-3.5" /> Bald für dich</h2>
              <ol className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2">
                {data.sealed.map((s) => (
                  <li key={s.id} className="w-36 shrink-0 text-center">
                    <div className="rounded-2xl border border-border bg-card p-3">
                      <p className="font-display text-4xl leading-none">{formatDate(s.reveal_at, { day: "numeric" })}</p>
                      <p className="text-[12px] text-muted-foreground uppercase">{formatDate(s.reveal_at, { month: "short" })}</p>
                      <GiftBox wrap={s.wrap} locked className="mx-auto mt-2 w-20" />
                    </div>
                    <p className="mt-2 text-[12px] text-muted-foreground">ab {formatDate(s.reveal_at, { hour: "2-digit", minute: "2-digit" })}</p>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
          {forMe.length ? (
            <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
              {forMe.map((s) => <DropTile key={s.id} s={s} onOpen={() => setOpening(s)} />)}
            </div>
          ) : !data?.sealed.length ? (
            <EmptyState className="mt-8" icon={<Gift className="size-7" />} title="nothing here… yet" description={`Wenn ${partner?.display_name ?? "dein Schatz"} dir etwas schickt, wartet es hier auf dich.`} />
          ) : null}
          {hiddenForMe.length ? <p className="mt-8 text-sm text-muted-foreground">🤫 {hiddenForMe.filter((h) => !h.opened_at).length ? "Auf der Startseite versteckt sich gerade etwas für dich…" : `${hiddenForMe.length} versteckte Nachricht(en) gefunden.`}</p> : null}
        </>
      ) : tab === "archive" ? (
        archived.length ? (
          <>
            <p className="mt-6 flex items-center gap-2 text-[13px] text-muted-foreground"><Archive className="size-4" /> Nur du siehst, was hier liegt.</p>
            <div className="mt-4 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
              {archived.map((s) => <DropTile key={s.id} s={s} onOpen={() => setOpening(s)} />)}
            </div>
          </>
        ) : (
          <EmptyState className="mt-8" icon={<Archive className="size-7" />} title="your private archive" description="Geöffnete Drops kannst du hierher legen. Nur du siehst dein Archiv." />
        )
      ) : !fromMe.length ? (
        <EmptyState className="mt-8" icon={<Gift className="size-7" />} title="make their day" description={`Pack etwas Kleines für ${partner?.display_name ?? "deinen Schatz"}.`} action={<Button onClick={() => setEditorOpen(true)}><Plus /> Neuer Drop</Button>} />
      ) : (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {fromMe.map((s) => {
            const pending = new Date(s.reveal_at) > new Date();
            const gift = s.gift ? GIFTS[s.gift] : null;
            const extras = [s.media_paths.length || s.image_path ? `${s.media_paths.length + (s.image_path ? 1 : 0)} Foto/Video` : null, s.voice_path ? "Sprachnachricht" : null, gift?.label ?? null].filter(Boolean).join(" · ");
            return (
              <li key={s.id} className="card-surface flex items-center gap-4 p-4">
                {s.reveal === "box" || s.kind === "hidden" ? (
                  s.kind === "hidden" ? <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary"><HeartGlyph className="size-7" /></span> : <GiftBox wrap={s.wrap} className="w-16 shrink-0" locked={pending} />
                ) : (
                  <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-primary-soft text-3xl">{REVEALS.find((r) => r.id === s.reveal)?.emoji}</span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{gift ? `${gift.emoji} ` : ""}{s.title}</p>
                  <p className="text-[12.5px] text-muted-foreground">
                    {pending ? `öffnet sich ${formatDate(s.reveal_at, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : s.opened_at ? "geöffnet ♡" : "wartet aufs Öffnen"}
                    {extras ? ` · ${extras}` : ""}
                  </p>
                </div>
                <button
                  onClick={async () => {
                    if (!window.confirm("Drop löschen?")) return;
                    const { error } = await supabase.from("surprises").delete().eq("id", s.id);
                    if (error) return toast.error(errorMessage(error));
                    void removeMedia([s.image_path, s.voice_path, ...s.media_paths]);
                    void refetch();
                  }}
                  className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-danger"
                  aria-label="Löschen"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {editorOpen ? <DropEditor open onOpenChange={setEditorOpen} onSaved={() => void refetch()} /> : null}
      <DropReveal surprise={opening} onClose={() => { setOpening(null); void refetch(); }} onArchive={archive} />
    </PageContainer>
  );
}
