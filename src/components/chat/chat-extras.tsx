"use client";

/* eslint-disable @next/next/no-img-element */
import * as React from "react";
import { motion } from "motion/react";
import { BarChart3, CalendarClock, Check, ChevronRight, Images, Pin, Plus, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSignedUrl } from "@/hooks/use-signed-url";
import { cn } from "@/lib/utils";
import { formatTime, relativeDay } from "@/lib/utils/dates";
import { errorMessage } from "@/lib/utils/errors";
import type { Message } from "@/types/app";
import { metaOf, previewText, type ChatMessage } from "./types";

/* ------------------------------------------------------------------ polls */

export function PollBubble({ m, mine, votes, onVote }: { m: ChatMessage; mine: boolean; votes: { user_id: string; option: number }[]; onVote: (option: number) => void }) {
  const { me, partner } = useApp();
  const meta = metaOf(m);
  const options = meta.options ?? [];
  const voters = new Set(votes.map((v) => v.user_id)).size;
  return (
    <div className={cn("w-[17rem] max-w-full rounded-[1.25rem] border px-4 py-3", mine ? "border-primary/30 bg-primary-soft" : "border-border bg-card")}>
      <p className="flex items-center gap-1.5 text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">
        <BarChart3 className="size-3.5" /> Umfrage{meta.multi ? " · mehrere möglich" : ""}
      </p>
      <p className="mt-1 text-[15.5px] leading-snug font-medium">{m.body}</p>
      <ul className="mt-2.5 grid gap-1.5">
        {options.map((o, i) => {
          const who = votes.filter((v) => v.option === i);
          const mineVote = who.some((v) => v.user_id === me.id);
          const pct = voters ? Math.round((who.length / voters) * 100) : 0;
          return (
            <li key={i}>
              <button
                type="button"
                disabled={!!m._local}
                onClick={() => onVote(i)}
                aria-pressed={mineVote}
                className={cn("relative flex min-h-10 w-full items-center gap-2 overflow-hidden rounded-xl border px-3 py-2 text-left text-[14px] transition-colors", mineVote ? "border-primary" : "border-border hover:bg-muted")}
              >
                <motion.span aria-hidden className="absolute inset-y-0 left-0 bg-primary/15" initial={false} animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 200, damping: 26 }} />
                <span className={cn("relative grid size-5 shrink-0 place-items-center rounded-full border", mineVote ? "border-primary bg-primary text-primary-foreground" : "border-border-strong")}>
                  {mineVote ? <Check className="size-3" /> : null}
                </span>
                <span className="relative min-w-0 flex-1">{o}</span>
                <span className="relative flex items-center gap-1 text-[12px] text-muted-foreground tabular-nums">
                  {who.map((v) => (v.user_id === me.id ? "du" : partner?.display_name?.slice(0, 1))).join(" ")}
                  {voters ? ` ${pct}%` : ""}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11.5px] text-muted-foreground">{voters === 0 ? "Noch keine Stimme" : voters === 1 ? "1 Stimme" : "Ihr habt beide abgestimmt"}</p>
    </div>
  );
}

export function PollComposer({ open, onOpenChange, onSend }: { open: boolean; onOpenChange: (o: boolean) => void; onSend: (q: string, options: string[], multi: boolean) => void }) {
  const [q, setQ] = React.useState("");
  const [opts, setOpts] = React.useState(["", ""]);
  const [multi, setMulti] = React.useState(false);
  const clean = opts.map((o) => o.trim()).filter(Boolean);
  const ok = q.trim().length > 0 && clean.length >= 2 && new Set(clean.map((c) => c.toLowerCase())).size === clean.length;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Umfrage</DialogTitle>
          <DialogDescription>Fragt euch was. Ihr seht beide sofort, wer was gewählt hat.</DialogDescription>
        </DialogHeader>
        <DialogBody className="grid gap-2">
          <Input value={q} onChange={(e) => setQ(e.target.value.slice(0, 200))} placeholder="z. B. Was essen wir heute?" aria-label="Frage" autoFocus />
          {opts.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input value={o} onChange={(e) => setOpts((all) => all.map((x, j) => (j === i ? e.target.value.slice(0, 80) : x)))} placeholder={`Antwort ${i + 1}`} aria-label={`Antwort ${i + 1}`} />
              {opts.length > 2 ? (
                <Button size="icon-sm" variant="ghost" aria-label="Antwort entfernen" onClick={() => setOpts((all) => all.filter((_, j) => j !== i))}>
                  <X />
                </Button>
              ) : null}
            </div>
          ))}
          {opts.length < 10 ? (
            <Button size="sm" variant="ghost" className="justify-self-start" onClick={() => setOpts((all) => [...all, ""])}>
              <Plus /> Antwort
            </Button>
          ) : null}
          <label className="mt-1 flex items-center justify-between gap-3 text-[14px]">
            Mehrere Antworten erlaubt
            <Switch checked={multi} onCheckedChange={setMulti} aria-label="Mehrere Antworten erlaubt" />
          </label>
        </DialogBody>
        <DialogFooter>
          <Button
            disabled={!ok}
            onClick={() => {
              onSend(q, clean, multi);
              setQ("");
              setOpts(["", ""]);
              setMulti(false);
              onOpenChange(false);
            }}
          >
            Senden
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------------------------------------------- schedule */

function localInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ScheduleDialog({ open, onOpenChange, text, onSchedule }: { open: boolean; onOpenChange: (o: boolean) => void; text: string; onSchedule: (at: Date, silent: boolean) => Promise<boolean> }) {
  const [at, setAt] = React.useState("");
  const [silent, setSilent] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [now, setNow] = React.useState(() => Date.now());
  const presets = React.useMemo(() => {
    if (!open) return [];
    const now = new Date();
    const tonight = new Date(now);
    tonight.setHours(21, 0, 0, 0);
    const morning = new Date(now);
    morning.setDate(morning.getDate() + 1);
    morning.setHours(8, 0, 0, 0);
    const inHour = new Date(now.getTime() + 3600_000);
    return [
      { label: "in 1 Stunde", d: inHour },
      ...(tonight > now ? [{ label: "heute 21:00", d: tonight }] : []),
      { label: "morgen 8:00", d: morning },
    ];
  }, [open]);
  const date = at ? new Date(at) : null;
  const valid = !!date && !Number.isNaN(date.getTime()) && date.getTime() > now + 30_000;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Später senden</DialogTitle>
          <DialogDescription className="line-clamp-2">„{text.trim()}“</DialogDescription>
        </DialogHeader>
        <DialogBody className="grid gap-3">
          <div className="flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <button key={p.label} type="button" onClick={() => {
                  setNow(Date.now());
                  setAt(localInput(p.d));
                }} className={cn("h-9 rounded-full px-3 text-[13px]", at === localInput(p.d) ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-primary-soft")}>
                {p.label}
              </button>
            ))}
          </div>
          <Input type="datetime-local" value={at} onChange={(e) => {
              setNow(Date.now());
              setAt(e.target.value);
            }} aria-label="Zeitpunkt" />
          <label className="flex items-center justify-between gap-3 text-[14px]">
            Ohne Ton (keine Mitteilung)
            <Switch checked={silent} onCheckedChange={setSilent} aria-label="Ohne Ton" />
          </label>
        </DialogBody>
        <DialogFooter>
          <Button
            disabled={!valid || busy}
            onClick={async () => {
              if (!date) return;
              setBusy(true);
              const ok = await onSchedule(date, silent);
              setBusy(false);
              if (ok) {
                setAt("");
                onOpenChange(false);
              }
            }}
          >
            <CalendarClock /> Planen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ScheduledList({ conversationId, open, onOpenChange }: { conversationId: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { supabase } = useApp();
  const [list, setList] = React.useState<{ id: string; body: string; send_at: string; silent: boolean }[] | null>(null);
  React.useEffect(() => {
    if (!open) return;
    void supabase
      .from("scheduled_messages")
      .select("id, body, send_at, silent")
      .eq("conversation_id", conversationId)
      .is("sent_message_id", null)
      .order("send_at")
      .then(({ data }) => setList(data ?? []));
  }, [open, supabase, conversationId]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent variant="sheet">
        <DialogHeader>
          <DialogTitle>Geplante Nachrichten</DialogTitle>
          <DialogDescription>Nur du siehst sie, bis sie rausgehen.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          {list && !list.length ? <p className="py-8 text-center text-[14px] text-muted-foreground">Nichts geplant. Halte den Senden-Knopf gedrückt, um eine Nachricht später zu senden.</p> : null}
          <ul className="grid gap-2">
            {(list ?? []).map((s) => (
              <li key={s.id} className="flex items-start gap-3 rounded-2xl bg-muted px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] text-muted-foreground">
                    {relativeDay(s.send_at)}, {formatTime(s.send_at)} {s.silent ? "· ohne Ton" : ""}
                  </p>
                  <p className="line-clamp-3 text-[14.5px]">{s.body}</p>
                </div>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Nicht senden"
                  onClick={async () => {
                    const { error } = await supabase.from("scheduled_messages").delete().eq("id", s.id);
                    if (error) return toast.error(errorMessage(error));
                    setList((l) => (l ?? []).filter((x) => x.id !== s.id));
                  }}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------------------------------------------------------- forward */

export function ForwardDialog({ message, onClose, onForward }: { message: ChatMessage | null; onClose: () => void; onForward: (m: ChatMessage, conversationId: string) => Promise<void> }) {
  const { supabase, partner } = useApp();
  const [list, setList] = React.useState<{ id: string; title: string; emoji: string | null; is_default: boolean }[]>([]);
  React.useEffect(() => {
    if (!message) return;
    void supabase
      .from("conversations")
      .select("id, title, emoji, is_default")
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .then(({ data }) => setList(data ?? []));
  }, [message, supabase]);
  return (
    <Dialog open={!!message} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Weiterleiten an…</DialogTitle>
          {message ? <DialogDescription className="line-clamp-2">{previewText(message)}</DialogDescription> : null}
        </DialogHeader>
        <DialogBody>
          <ul className="overflow-hidden rounded-2xl border border-border">
            {list
              .filter((c) => c.id !== message?.conversation_id)
              .map((c) => (
                <li key={c.id} className="border-b border-border last:border-0">
                  <button
                    type="button"
                    className="flex h-12 w-full items-center gap-3 px-4 text-left text-[15px] hover:bg-muted"
                    onClick={async () => {
                      if (!message) return;
                      await onForward(message, c.id);
                      onClose();
                    }}
                  >
                    <span>{c.emoji ?? "💬"}</span>
                    <span className="flex-1 truncate">{c.is_default ? (partner?.display_name ?? c.title) : c.title}</span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </button>
                </li>
              ))}
          </ul>
          {list.length <= 1 ? <p className="mt-3 text-[13px] text-muted-foreground">Leg in der Chat-Übersicht einen zweiten Chat an, dann kannst du dorthin weiterleiten.</p> : null}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

/* ----------------------------------------------------------- pinned bar */

export function PinnedBar({ pinned, onJump, onUnpin }: { pinned: Message[]; onJump: (m: Message) => void; onUnpin: (m: Message) => void }) {
  const [i, setI] = React.useState(0);
  if (!pinned.length) return null;
  const idx = i % pinned.length;
  const m = pinned[idx];
  return (
    <div className="glass relative z-10 flex items-center gap-2 border-b border-border px-3 py-1.5 sm:px-5">
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        onClick={() => {
          onJump(m);
          setI((n) => n + 1);
        }}
        aria-label="Zur angepinnten Nachricht springen"
      >
        <span className="flex flex-col gap-0.5" aria-hidden>
          {pinned.slice(0, 4).map((_, k) => (
            <span key={k} className={cn("h-2 w-[3px] rounded-full", k === idx % 4 ? "bg-primary" : "bg-primary/25")} />
          ))}
        </span>
        <Pin className="size-4 shrink-0 text-primary" />
        <span className="min-w-0 flex-1">
          <span className="block text-[11.5px] font-medium text-primary">Angepinnt{pinned.length > 1 ? ` · ${idx + 1}/${pinned.length}` : ""}</span>
          <span className="block truncate text-[13.5px]">{previewText(m)}</span>
        </span>
      </button>
      <button type="button" onClick={() => onUnpin(m)} className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted" aria-label="Lösen">
        <X className="size-4" />
      </button>
    </div>
  );
}

/* -------------------------------------------------- media + saved lists */

function GridThumb({ m, onOpen }: { m: Message; onOpen: () => void }) {
  const url = useSignedUrl(m.attachment_path);
  return (
    <button type="button" onClick={onOpen} className="relative aspect-square overflow-hidden rounded-lg bg-muted" aria-label={m.kind === "video" ? "Video öffnen" : "Foto öffnen"}>
      {url ? m.kind === "video" ? <video src={url} muted playsInline preload="metadata" className="size-full object-cover" /> : <img src={url} alt="" loading="lazy" className="size-full object-cover" /> : <span className="skeleton absolute inset-0" />}
      {m.kind === "video" ? <span className="absolute right-1 bottom-1 rounded bg-black/50 px-1 text-[10px] text-white">Video</span> : null}
    </button>
  );
}

export function MediaAndSaved({
  conversationId,
  open,
  tab,
  onTab,
  onOpenChange,
  onOpenMedia,
  onJump,
}: {
  conversationId: string;
  open: boolean;
  tab: "media" | "links" | "saved";
  onTab: (t: "media" | "links" | "saved") => void;
  onOpenChange: (o: boolean) => void;
  onOpenMedia: (items: Message[], index: number) => void;
  onJump: (m: Message) => void;
}) {
  const { supabase, nameOf } = useApp();
  const [media, setMedia] = React.useState<Message[] | null>(null);
  const [links, setLinks] = React.useState<Message[] | null>(null);
  const [saved, setSaved] = React.useState<Message[] | null>(null);
  React.useEffect(() => {
    if (!open) return;
    if (tab === "media")
      void supabase.from("messages").select("*").eq("conversation_id", conversationId).in("kind", ["image", "video"]).is("deleted_at", null).order("created_at", { ascending: false }).limit(300).then(({ data }) => setMedia(data ?? []));
    if (tab === "links")
      void supabase.from("messages").select("*").eq("conversation_id", conversationId).is("deleted_at", null).ilike("body", "%http%").order("created_at", { ascending: false }).limit(200).then(({ data }) => setLinks(data ?? []));
    if (tab === "saved")
      void supabase
        .from("message_stars")
        .select("created_at, messages!inner(*)")
        .eq("messages.conversation_id", conversationId)
        .order("created_at", { ascending: false })
        .limit(200)
        .then(({ data }) => setSaved((data ?? []).map((r) => r.messages as unknown as Message).filter((m) => !m.deleted_at)));
  }, [open, tab, supabase, conversationId]);

  const linksIn = (text: string) => text.match(/https?:\/\/[^\s<]+[^\s<.,:;"')\]!?]/g) ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent variant="sheet">
        <DialogHeader>
          <DialogTitle>Medien, Links und Gemerktes</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <div role="tablist" className="mb-3 flex gap-1 rounded-full bg-muted p-1">
            {(
              [
                ["media", "Medien", Images],
                ["links", "Links", ChevronRight],
                ["saved", "Gemerkt", Star],
              ] as const
            ).map(([id, label, Icon]) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => onTab(id)} className={cn("flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-[13.5px]", tab === id ? "bg-card shadow-sm" : "text-muted-foreground")}>
                <Icon className="size-4" /> {label}
              </button>
            ))}
          </div>
          {tab === "media" ? (
            media && !media.length ? (
              <p className="py-8 text-center text-[14px] text-muted-foreground">Noch keine Fotos oder Videos in diesem Chat.</p>
            ) : (
              <div className="grid grid-cols-3 gap-1 sm:grid-cols-4">
                {(media ?? []).map((m, i) => (
                  <GridThumb key={m.id} m={m} onOpen={() => onOpenMedia(media ?? [], i)} />
                ))}
              </div>
            )
          ) : tab === "links" ? (
            <ul className="grid gap-1.5">
              {(links ?? []).flatMap((m) =>
                linksIn(m.body ?? "").map((url, k) => (
                  <li key={`${m.id}-${k}`} className="rounded-xl bg-muted px-3 py-2">
                    <a href={url} target="_blank" rel="noopener noreferrer" className="block truncate text-[14px] text-primary underline-offset-2 hover:underline">
                      {url.replace(/^https?:\/\//, "")}
                    </a>
                    <span className="text-[11.5px] text-muted-foreground">
                      {nameOf(m.sender_id)} · {relativeDay(m.created_at)}
                    </span>
                  </li>
                )),
              )}
              {links && !links.length ? <li className="py-8 text-center text-[14px] text-muted-foreground">Noch keine Links.</li> : null}
            </ul>
          ) : (
            <ul className="grid gap-1.5">
              {(saved ?? []).map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => onJump(m)} className="flex w-full flex-col items-start rounded-xl bg-muted px-3 py-2 text-left hover:bg-primary-soft">
                    <span className="text-[11.5px] text-muted-foreground">
                      {nameOf(m.sender_id)} · {relativeDay(m.created_at)}, {formatTime(m.created_at)}
                    </span>
                    <span className="line-clamp-3 text-[14px]">{previewText(m)}</span>
                  </button>
                </li>
              ))}
              {saved && !saved.length ? <li className="py-8 text-center text-[14px] text-muted-foreground">Noch nichts gemerkt. Halte eine Nachricht gedrückt und tippe auf „Merken“.</li> : null}
            </ul>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
