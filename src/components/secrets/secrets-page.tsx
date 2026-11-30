"use client";

import * as React from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "motion/react";
import { KeyRound, Lock, LockOpen, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/app-provider";
import { PageContainer } from "@/components/navigation/app-shell";
import { EmptyState, ErrorState, PageHeader } from "@/components/shared/states";
import { MediaPicker, type PickedMedia } from "@/components/shared/media-picker";
import { PrivateImage, PrivateVideo } from "@/components/shared/media";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { must, useQuery } from "@/hooks/use-query";
import { useRealtimeRefetch } from "@/hooks/use-realtime-refetch";
import { removeMedia } from "@/lib/supabase/media";
import { formatDate } from "@/lib/utils/dates";
import { errorMessage } from "@/lib/utils/errors";
import { cn } from "@/lib/utils";

type Kind = "message" | "letter" | "photo" | "video" | "riddle";
const KINDS: { id: Kind; label: string; emoji: string; hint: string }[] = [
  { id: "message", label: "Nachricht", emoji: "💬", hint: "ein paar geheime Worte" },
  { id: "letter", label: "Brief", emoji: "✉️", hint: "etwas Längeres" },
  { id: "photo", label: "Foto", emoji: "📷", hint: "ein besonderes Bild" },
  { id: "video", label: "Video", emoji: "🎬", hint: "eine Video-Überraschung" },
  { id: "riddle", label: "Rätsel", emoji: "🧩", hint: "die Antwort ist der Code" },
];
const kindOf = (k: string) => KINDS.find((x) => x.id === k) ?? KINDS[0];

type ForMe = { id: string; author_id: string; kind: string; title: string; hint: string | null; body: string | null; media_path: string | null; unlocked_at: string | null; created_at: string; tries_left: number };

function Content({ kind, body, media }: { kind: string; body: string | null; media: string | null }) {
  return (
    <div className="grid gap-3">
      {media ? (
        kind === "video" ? (
          <PrivateVideo path={media} controls className="aspect-video w-full rounded-2xl" />
        ) : (
          <PrivateImage path={media} className="aspect-[4/3] w-full rounded-2xl" alt="" />
        )
      ) : null}
      {body ? <p className={cn("text-[15.5px] whitespace-pre-wrap text-pretty", kind === "letter" && "font-display text-[1.35rem] leading-snug")}>{body}</p> : null}
    </div>
  );
}

function LockedCard({ s, onOpened }: { s: ForMe; onOpened: () => void }) {
  const { supabase, nameOf } = useApp();
  const [code, setCode] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [left, setLeft] = React.useState(s.tries_left);
  const [opened, setOpened] = React.useState<{ body: string | null; media_path: string | null } | null>(s.unlocked_at ? { body: s.body, media_path: s.media_path } : null);
  const shake = useAnimationControls();
  const reduce = useReducedMotion();
  const k = kindOf(s.kind);

  async function unlock(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim() || busy) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("secret_unlock", { p_id: s.id, p_code: code });
    setBusy(false);
    if (error) return toast.error(errorMessage(error));
    const r = data as { ok: boolean; tries_left?: number; locked?: boolean; body?: string | null; media_path?: string | null };
    if (r.ok) {
      setOpened({ body: r.body ?? null, media_path: r.media_path ?? null });
      setCode("");
      onOpened();
      return;
    }
    setLeft(r.tries_left ?? 0);
    if (!reduce) void shake.start({ x: [0, -10, 10, -7, 7, -3, 0], transition: { duration: 0.45 } });
  }

  return (
    <motion.article animate={shake} className={cn("card-surface relative overflow-hidden p-5", !opened && "bg-[linear-gradient(160deg,var(--card),var(--primary-soft))]")}>
      <div className="flex items-start gap-3">
        <motion.span
          key={opened ? "open" : "closed"}
          initial={reduce || !opened ? false : { rotate: -25, scale: 0.6 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 14 }}
          className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", opened ? "bg-primary text-primary-foreground" : "bg-charcoal text-white")}
        >
          {opened ? <LockOpen className="size-5" /> : <Lock className="size-5" />}
        </motion.span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] text-muted-foreground">{k.emoji} {k.label} von {nameOf(s.author_id)} · {formatDate(s.created_at, { day: "numeric", month: "short" })}</p>
          <h3 className="font-display text-[1.7rem] leading-tight">{s.title}</h3>
        </div>
      </div>
      {s.hint ? <p className={cn("mt-3 rounded-xl bg-card/70 px-3 py-2 text-[14.5px]", s.kind === "riddle" && "font-medium")}>{s.kind === "riddle" ? "🧩 " : "💡 "}{s.hint}</p> : null}
      <AnimatePresence mode="wait" initial={false}>
        {opened ? (
          <motion.div key="content" initial={reduce ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="mt-4 overflow-hidden">
            <Content kind={s.kind} body={opened.body} media={opened.media_path} />
          </motion.div>
        ) : left <= 0 ? (
          <motion.p key="locked" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 text-[14px] text-muted-foreground" role="status">
            Fünf falsche Versuche. In einer Stunde kannst du es wieder probieren.
          </motion.p>
        ) : (
          <motion.form key="form" onSubmit={unlock} className="mt-4 grid gap-2" exit={{ opacity: 0 }}>
            <div className="flex gap-2">
              <Input value={code} onChange={(e) => setCode(e.target.value.slice(0, 60))} placeholder={s.kind === "riddle" ? "Deine Antwort" : "Code"} aria-label={s.kind === "riddle" ? `Antwort für ${s.title}` : `Code für ${s.title}`} autoComplete="off" autoCapitalize="none" spellCheck={false} className="min-w-0 flex-1" />
              <Button type="submit" disabled={busy || !code.trim()}><KeyRound /> Öffnen</Button>
            </div>
            <p className="text-[12px] text-muted-foreground" aria-live="polite">{left < 5 ? `Nicht ganz. Noch ${left} ${left === 1 ? "Versuch" : "Versuche"} in dieser Stunde.` : "Groß- und Kleinschreibung ist egal."}</p>
          </motion.form>
        )}
      </AnimatePresence>
    </motion.article>
  );
}

function Composer({ open, onOpenChange, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => void }) {
  const { supabase, partner } = useApp();
  const [kind, setKind] = React.useState<Kind>("message");
  const [title, setTitle] = React.useState("");
  const [hint, setHint] = React.useState("");
  const [code, setCode] = React.useState("");
  const [body, setBody] = React.useState("");
  const [media, setMedia] = React.useState<PickedMedia[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const name = partner?.display_name ?? "deinen Schatz";
  const needsMedia = kind === "photo" || kind === "video";

  function reset() {
    setTitle("");
    setHint("");
    setCode("");
    setBody("");
    setMedia([]);
    setError(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) return setError("Gib dem Geheimnis einen Titel.");
    if (kind === "riddle" && !hint.trim()) return setError("Schreib die Rätselfrage.");
    if (code.trim().length < 3) return setError(kind === "riddle" ? "Die Antwort braucht mindestens 3 Zeichen." : "Der Code braucht mindestens 3 Zeichen.");
    if (needsMedia && !media.length) return setError(kind === "video" ? "Wähle ein Video." : "Wähle ein Foto.");
    if (!needsMedia && !body.trim()) return setError("Schreib, was sich hinter dem Code verbirgt.");
    const file = media[0];
    if (needsMedia && file.kind !== (kind === "video" ? "video" : "image")) return setError(kind === "video" ? "Das ist kein Video." : "Das ist kein Foto.");
    setBusy(true);
    const { error: err } = await supabase.rpc("secret_create", {
      p_kind: kind,
      p_title: title.trim(),
      p_code: code,
      p_hint: hint.trim() || undefined,
      p_body: body.trim() || undefined,
      p_media_path: file?.path,
    });
    setBusy(false);
    if (err) return setError(errorMessage(err));
    toast.success(`Verschlossen. ${name} braucht jetzt den Code ♡`);
    reset();
    onSaved();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { void removeMedia(media.map((m) => m.path)); reset(); } onOpenChange(o); }}>
      <DialogContent>
        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>Etwas verschließen</DialogTitle>
            <DialogDescription>{name} sieht nur den Titel und deinen Tipp. Der Inhalt öffnet sich erst mit dem richtigen Code.</DialogDescription>
          </DialogHeader>
          <DialogBody className="grid gap-4">
            <div role="radiogroup" aria-label="Art" className="grid grid-cols-5 gap-1.5">
              {KINDS.map((x) => (
                <button key={x.id} type="button" role="radio" aria-checked={kind === x.id} onClick={() => { setKind(x.id); if ((x.id === "photo" || x.id === "video") !== needsMedia) { void removeMedia(media.map((m) => m.path)); setMedia([]); } }} className={cn("flex flex-col items-center gap-0.5 rounded-xl border px-1 py-2 text-[12px]", kind === x.id ? "border-primary bg-primary-soft" : "border-border hover:bg-muted")}>
                  <span className="text-[22px]" aria-hidden>{x.emoji}</span>
                  {x.label}
                </button>
              ))}
            </div>
            <Field label="Titel (sieht man vorher)" htmlFor="sc-title">
              <Input id="sc-title" value={title} onChange={(e) => setTitle(e.target.value.slice(0, 80))} placeholder={kind === "riddle" ? "Ein Rätsel für dich" : "Nur für dich"} />
            </Field>
            <Field label={kind === "riddle" ? "Rätselfrage" : "Tipp (optional, sieht man vorher)"} htmlFor="sc-hint">
              <Input id="sc-hint" value={hint} onChange={(e) => setHint(e.target.value.slice(0, 200))} placeholder={kind === "riddle" ? "Wo haben wir uns zum ersten Mal geküsst?" : "unser Jahrestag als TTMMJJ"} />
            </Field>
            <Field label={kind === "riddle" ? "Antwort (ist der Code)" : "Code"} htmlFor="sc-code" hint="Groß- und Kleinschreibung ist egal. Gespeichert wird nur ein Hash, auch du siehst ihn danach nicht mehr.">
              <Input id="sc-code" value={code} onChange={(e) => setCode(e.target.value.slice(0, 60))} autoComplete="off" autoCapitalize="none" spellCheck={false} />
            </Field>
            {needsMedia ? (
              <MediaPicker value={media} onChange={setMedia} area="secrets" max={1} accept={kind === "video" ? "video/mp4,video/quicktime,video/webm" : "image/*"} label={kind === "video" ? "Video wählen" : "Foto wählen"} />
            ) : null}
            <Field label={needsMedia ? "Ein paar Worte dazu (optional)" : kind === "letter" ? "Dein Brief" : "Die geheime Nachricht"} htmlFor="sc-body">
              <Textarea id="sc-body" value={body} onChange={(e) => setBody(e.target.value.slice(0, 4000))} rows={kind === "letter" ? 8 : 3} />
            </Field>
            {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Abbrechen</Button>
            <Button type="submit" disabled={busy}><Lock /> Verschließen</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SecretsPage() {
  const { supabase, me, partner } = useApp();
  const [composer, setComposer] = React.useState(false);
  const forMe = useQuery(async () => must(await supabase.rpc("secrets_for_me")) as ForMe[], [supabase]);
  const mine = useQuery(async () => must(await supabase.from("secrets").select("id, kind, title, hint, media_path, unlocked_at, created_at").eq("author_id", me.id).order("created_at", { ascending: false })), [supabase, me.id]);
  // The recipient cannot read the table itself; changes still show on focus and via push.
  useRealtimeRefetch(["secrets"], () => { void forMe.refetch(); void mine.refetch(); }, "secrets");
  const name = partner?.display_name ?? "deinem Schatz";
  const waiting = (forMe.data ?? []).filter((s) => !s.unlocked_at).length;

  return (
    <PageContainer>
      <PageHeader
        eyebrow="secret codes"
        title={<>only with the <em className="text-primary">right code</em></>}
        description="Nachrichten, Briefe, Fotos, Videos und Rätsel, die sich erst mit eurem Code öffnen. Geprüft wird auf dem Server, mit höchstens fünf Versuchen pro Stunde."
        actions={partner ? <Button size="lg" onClick={() => setComposer(true)}><Plus /> Verschließen</Button> : null}
      />
      <Tabs defaultValue="forme" className="mt-2">
        <TabsList>
          <TabsTrigger value="forme">Für dich{waiting ? ` (${waiting} zu)` : ""}</TabsTrigger>
          <TabsTrigger value="mine">Von dir</TabsTrigger>
        </TabsList>
        <TabsContent value="forme">
          {forMe.error ? (
            <ErrorState message={forMe.error} onRetry={forMe.refetch} />
          ) : !forMe.data ? (
            <div className="grid gap-4 md:grid-cols-2">{[0, 1].map((i) => <Skeleton key={i} className="h-48 rounded-[1.4rem]" />)}</div>
          ) : !forMe.data.length ? (
            <EmptyState icon={<Lock className="size-7" />} title="nothing locked yet" description={`Wenn ${name} etwas für dich verschließt, wartet es hier auf den richtigen Code.`} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {forMe.data.map((s) => <LockedCard key={s.id} s={s} onOpened={() => void forMe.refetch()} />)}
            </div>
          )}
        </TabsContent>
        <TabsContent value="mine">
          {mine.error ? (
            <ErrorState message={mine.error} onRetry={mine.refetch} />
          ) : !mine.data ? (
            <Skeleton className="h-40 rounded-[1.4rem]" />
          ) : !mine.data.length ? (
            <EmptyState icon={<KeyRound className="size-7" />} title="no secrets yet" description="Verschließe eine Nachricht, ein Foto oder ein Rätsel. Den Code verrätst du, wann und wie du willst." action={partner ? <Button onClick={() => setComposer(true)}><Plus /> Verschließen</Button> : undefined} />
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {mine.data.map((s) => (
                <li key={s.id} className="card-surface flex items-start gap-3 p-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-lg" aria-hidden>{kindOf(s.kind).emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{s.title}</p>
                    <p className="text-[12.5px] text-muted-foreground">
                      {s.unlocked_at ? `geöffnet am ${formatDate(s.unlocked_at, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "noch verschlossen"}
                      {s.hint ? ` · ${s.kind === "riddle" ? "Frage" : "Tipp"}: ${s.hint}` : ""}
                    </p>
                  </div>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`${s.title} löschen`}
                    onClick={async () => {
                      if (!window.confirm(`„${s.title}“ löschen? Das geht nicht rückgängig.`)) return;
                      const { error } = await supabase.from("secrets").delete().eq("id", s.id);
                      if (error) return toast.error(errorMessage(error));
                      await removeMedia([s.media_path]);
                      void mine.refetch();
                    }}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
      <Composer open={composer} onOpenChange={setComposer} onSaved={() => void mine.refetch()} />
    </PageContainer>
  );
}
