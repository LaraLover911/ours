"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Lock, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/app-provider";
import { PageContainer } from "@/components/navigation/app-shell";
import { ErrorState, PageHeader } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { must, useQuery } from "@/hooks/use-query";
import { useRealtimeRefetch } from "@/hooks/use-realtime-refetch";
import { errorMessage } from "@/lib/utils/errors";
import { cn } from "@/lib/utils";
import type { Database } from "@/types/database";

export type LovePref = Database["public"]["Tables"]["love_prefs"]["Row"];
export type LoveCategory = "compliments" | "activities" | "foods" | "music" | "surprises" | "affection" | "happy";

export const LOVE_CATEGORIES: { id: LoveCategory; emoji: string; label: string; prompt: string; presets?: string[] }[] = [
  { id: "affection", emoji: "🫶", label: "So kommt Liebe bei mir an", prompt: "z. B. eine Sprachnachricht am Morgen", presets: ["Liebe Worte", "Zeit nur für uns", "Kleine Geschenke", "Hilfe im Alltag", "Umarmungen und Nähe", "Sprachnachrichten", "Überraschungen"] },
  { id: "compliments", emoji: "💬", label: "Komplimente, die ich liebe", prompt: "z. B. wenn du sagst, dass ich dich ruhig mache" },
  { id: "happy", emoji: "☀️", label: "Das macht mich glücklich", prompt: "z. B. Sonntagmorgen ohne Wecker" },
  { id: "surprises", emoji: "🎁", label: "Überraschungen, über die ich mich freue", prompt: "z. B. Blumen ohne Anlass" },
  { id: "activities", emoji: "🚲", label: "Lieblingsaktivitäten", prompt: "z. B. Spaziergang am Wasser" },
  { id: "foods", emoji: "🍝", label: "Lieblingsessen", prompt: "z. B. Pasta al limone" },
  { id: "music", emoji: "🎧", label: "Lieblingsmusik", prompt: "z. B. ein Song, eine Band, ein Genre" },
];
const catOf = (id: string) => LOVE_CATEGORIES.find((c) => c.id === id) ?? LOVE_CATEGORIES[0];

export function useLovePrefs() {
  const { supabase } = useApp();
  const q = useQuery(async () => must(await supabase.from("love_prefs").select("*").order("created_at")), [supabase]);
  useRealtimeRefetch(["love_prefs"], () => void q.refetch(), "love-prefs");
  return q;
}

/** The partner's shared entries for some categories, as small tappable suggestions. */
export function LoveHints({ categories, onPick, className, title }: { categories: LoveCategory[]; onPick?: (text: string) => void; className?: string; title?: string }) {
  const { partner } = useApp();
  const prefs = useLovePrefs();
  if (!partner) return null;
  const items = (prefs.data ?? []).filter((p) => p.user_id === partner.id && categories.includes(p.category as LoveCategory));
  if (!items.length) return null;
  return (
    <div className={cn("rounded-2xl bg-primary-soft/60 p-3", className)}>
      <p className="text-[12.5px] font-medium text-muted-foreground">{title ?? `${partner.display_name} mag`}</p>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {items.slice(0, 12).map((p) => (
          <li key={p.id}>
            {onPick ? (
              <button type="button" onClick={() => onPick(p.body)} className="rounded-full bg-card px-3 py-1.5 text-left text-[13px] shadow-sm hover:bg-primary-soft">
                {catOf(p.category).emoji} {p.body}
              </button>
            ) : (
              <span className="inline-block rounded-full bg-card px-3 py-1.5 text-[13px] shadow-sm">{catOf(p.category).emoji} {p.body}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Chip({ pref, mine, onEdit }: { pref: LovePref; mine: boolean; onEdit?: () => void }) {
  const content = (
    <>
      {mine && !pref.shared ? <Lock className="size-3.5 shrink-0 opacity-60" aria-label="nur für mich" /> : null}
      <span className="min-w-0 break-words">{pref.body}</span>
    </>
  );
  const cls = cn(
    "inline-flex max-w-full items-center gap-1.5 rounded-full px-3.5 py-2 text-left text-[14px] transition-colors",
    mine ? (pref.shared ? "bg-card shadow-sm hover:bg-primary-soft" : "border border-dashed border-border-strong bg-transparent hover:bg-muted") : "bg-card shadow-sm",
  );
  return mine ? (
    <button type="button" onClick={onEdit} className={cls} aria-label={`${pref.body} bearbeiten`}>
      {content}
    </button>
  ) : (
    <span className={cls}>{content}</span>
  );
}

function AddRow({ category, existing }: { category: (typeof LOVE_CATEGORIES)[number]; existing: LovePref[] }) {
  const { supabase } = useApp();
  const [text, setText] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  async function add(body: string) {
    const b = body.trim();
    if (!b) return;
    if (existing.some((p) => p.body.trim().toLowerCase() === b.toLowerCase())) return toast("Steht schon drin.");
    setBusy(true);
    const { error } = await supabase.from("love_prefs").insert({ category: category.id, body: b });
    setBusy(false);
    if (error) return toast.error(errorMessage(error));
    setText("");
  }
  const presets = (category.presets ?? []).filter((x) => !existing.some((p) => p.body === x));
  return (
    <div className="mt-3 grid gap-2">
      {presets.length ? (
        <div className="flex flex-wrap gap-1.5">
          {presets.map((x) => (
            <button key={x} type="button" disabled={busy} onClick={() => void add(x)} className="rounded-full border border-dashed border-border-strong px-3 py-1.5 text-[13px] text-muted-foreground hover:border-primary hover:text-foreground">
              + {x}
            </button>
          ))}
        </div>
      ) : null}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void add(text);
        }}
      >
        <Input value={text} onChange={(e) => setText(e.target.value.slice(0, 140))} placeholder={category.prompt} aria-label={`${category.label}: neuer Eintrag`} className="min-w-0 flex-1" />
        <Button type="submit" size="icon" disabled={busy || !text.trim()} aria-label="Hinzufügen">
          <Plus />
        </Button>
      </form>
    </div>
  );
}

function EditDialog({ pref, onClose }: { pref: LovePref | null; onClose: () => void }) {
  const { supabase } = useApp();
  const [body, setBody] = React.useState("");
  const [shared, setShared] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [lastId, setLastId] = React.useState<string | null>(null);
  if (pref && pref.id !== lastId) {
    setLastId(pref.id);
    setBody(pref.body);
    setShared(pref.shared);
  }
  async function save() {
    if (!pref || !body.trim()) return;
    setBusy(true);
    const { error } = await supabase.from("love_prefs").update({ body: body.trim(), shared }).eq("id", pref.id);
    setBusy(false);
    if (error) return toast.error(errorMessage(error));
    onClose();
  }
  async function remove() {
    if (!pref) return;
    setBusy(true);
    const { error } = await supabase.from("love_prefs").delete().eq("id", pref.id);
    setBusy(false);
    if (error) return toast.error(errorMessage(error));
    onClose();
  }
  return (
    <Dialog open={!!pref} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{pref ? catOf(pref.category).label : ""}</DialogTitle>
          <DialogDescription>Nur du kannst deine Einträge ändern.</DialogDescription>
        </DialogHeader>
        <DialogBody className="grid gap-4">
          <Input value={body} onChange={(e) => setBody(e.target.value.slice(0, 140))} aria-label="Eintrag" />
          <label className="flex items-center justify-between gap-3">
            <span>
              <span className="block text-[14.5px] font-medium">Mit meinem Schatz teilen</span>
              <span className="block text-[12.5px] text-muted-foreground">Aus heißt: nur du siehst diesen Eintrag.</span>
            </span>
            <Switch checked={shared} onCheckedChange={setShared} aria-label="Mit meinem Schatz teilen" />
          </label>
        </DialogBody>
        <DialogFooter className="justify-between">
          <Button variant="ghost" className="text-danger" onClick={() => void remove()} disabled={busy}>
            <Trash2 /> Löschen
          </Button>
          <Button onClick={() => void save()} disabled={busy || !body.trim()}>
            Speichern
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Love Language: each of you writes down what you like. Shared entries help the other with ideas. */
export function LovePage() {
  const { me, partner } = useApp();
  const prefs = useLovePrefs();
  const [who, setWho] = React.useState<"me" | "partner">("me");
  const [editing, setEditing] = React.useState<LovePref | null>(null);
  const reduce = useReducedMotion();
  const ownerId = who === "me" ? me.id : partner?.id;
  const rows = (prefs.data ?? []).filter((p) => p.user_id === ownerId);
  const partnerName = partner?.display_name ?? "Partner";

  return (
    <PageContainer>
      <PageHeader eyebrow="love language" title={<>what makes <em className="text-primary">us</em> happy</>} description="Was jede und jeder von euch mag, in euren eigenen Worten. Geteilte Einträge geben dem anderen Ideen für Überraschungen, Dates und Komplimente." />
      <div className="mt-6 flex items-center gap-3">
        <div className="flex rounded-full bg-muted p-1" role="radiogroup" aria-label="Wessen Liste">
          {(["me", "partner"] as const).map((w) => (
            <button key={w} type="button" role="radio" aria-checked={who === w} onClick={() => setWho(w)} disabled={w === "partner" && !partner} className={cn("h-9 rounded-full px-4 text-[14px] font-medium transition-colors", who === w ? "bg-card shadow-sm" : "text-muted-foreground")}>
              {w === "me" ? "Meine" : partnerName}
            </button>
          ))}
        </div>
        <p className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
          {who === "me" ? <><Lock className="size-3.5" /> gestrichelt = nur für dich</> : <><Users className="size-3.5" /> nur, was {partnerName} teilt</>}
        </p>
      </div>

      {prefs.error ? (
        <ErrorState message={prefs.error} onRetry={prefs.refetch} className="mt-6" />
      ) : !prefs.data ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-40 rounded-[1.4rem]" />)}</div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {LOVE_CATEGORIES.map((c, i) => {
            const items = rows.filter((p) => p.category === c.id);
            if (who === "partner" && !items.length) return null;
            return (
              <motion.section
                key={`${who}-${c.id}`}
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04, duration: 0.35 }}
                className={cn("card-surface min-w-0 p-5", c.id === "affection" && "md:col-span-2")}
                aria-labelledby={`love-${c.id}`}
              >
                <h2 id={`love-${c.id}`} className="flex items-center gap-2 text-[15.5px] font-semibold">
                  <span aria-hidden className="text-[20px]">{c.emoji}</span> {c.label}
                </h2>
                {items.length ? (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    <AnimatePresence initial={false}>
                      {items.map((p) => (
                        <motion.li key={p.id} layout={!reduce} initial={reduce ? false : { scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.85, opacity: 0 }} className="max-w-full">
                          <Chip pref={p} mine={who === "me"} onEdit={() => setEditing(p)} />
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                ) : who === "me" ? (
                  <p className="mt-2 text-[13.5px] text-muted-foreground">Noch leer.</p>
                ) : null}
                {who === "me" ? <AddRow category={c} existing={items} /> : null}
              </motion.section>
            );
          })}
          {who === "partner" && !rows.length ? (
            <p className="card-surface p-6 text-[14.5px] text-muted-foreground md:col-span-2">{partnerName} hat noch nichts geteilt.</p>
          ) : null}
        </div>
      )}
      <EditDialog pref={editing} onClose={() => setEditing(null)} />
    </PageContainer>
  );
}
