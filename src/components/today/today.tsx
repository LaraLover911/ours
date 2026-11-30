"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarHeart, Check, Eye, MessageCircleQuestion, Settings2, Sparkles, Target } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PrivateImage } from "@/components/shared/media";
import { Mochi2D } from "@/components/pet/mochi-2d";
import { must, useQuery } from "@/hooks/use-query";
import { useRealtimeRefetch } from "@/hooks/use-realtime-refetch";
import { useNow } from "@/hooks/use-now";
import { MOOD_TEXT, STAT_LABEL, type Mood, type Stats } from "@/lib/pet/catalog";
import { formatDate, timeAgo } from "@/lib/utils/dates";
import { errorMessage } from "@/lib/utils/errors";
import { cn } from "@/lib/utils";
import { AffectionBar } from "./affection";
import { ComplimentCard, type ComplimentToday } from "./compliments";

export const TODAY_CARDS = [
  { id: "affection", label: "Kleine Grüße", hint: "Umarmung, Kuss, Ich vermisse dich" },
  { id: "compliment", label: "Kompliment des Tages", hint: "Aus dem Glas, das dein Schatz füllt" },
  { id: "question", label: "Frage des Tages", hint: "Die gemeinsame Tagesfrage" },
  { id: "memory", label: "Erinnerung", hint: "An diesem Tag, sonst eine aus eurem Album" },
  { id: "challenge", label: "Mini-Challenge", hint: "Die Challenge des Tages" },
  { id: "pet", label: "Mochi", hint: "Wie es Mochi gerade geht" },
  { id: "idea", label: "Date-Vorschlag", hint: "Eine eurer offenen Date-Ideen" },
  { id: "feed", label: "Bei euch neu", hint: "Was dein Schatz mit dir teilt" },
] as const;
export type TodayCard = (typeof TODAY_CARDS)[number]["id"];
export type TodayPrefs = { enabled: boolean; hidden: TodayCard[] };
const DEFAULT_PREFS: TodayPrefs = { enabled: true, hidden: [] };

/** Which cards "Heute" shows. The dashboard needs it to know where the question goes. */
export function useTodayPrefs() {
  const { supabase, me } = useApp();
  const q = useQuery(async () => {
    const { data: row, error } = await supabase.from("today_prefs").select("enabled, hidden").eq("user_id", me.id).maybeSingle();
    if (error) throw error;
    return row ? ({ enabled: row.enabled, hidden: row.hidden as TodayCard[] } satisfies TodayPrefs) : DEFAULT_PREFS;
  }, [supabase, me.id]);
  const save = React.useCallback(
    async (next: TodayPrefs) => {
      q.setData(() => next);
      const { error } = await supabase.from("today_prefs").upsert({ user_id: me.id, enabled: next.enabled, hidden: next.hidden, updated_at: new Date().toISOString() });
      if (error) {
        toast.error(errorMessage(error));
        void q.refetch();
      }
    },
    [supabase, me.id, q],
  );
  return { prefs: q.data, loading: q.loading, save };
}

type Picks = { memory_id: string | null; years_ago: number | null; idea_id: string | null; day: string };
type PetSummary = { pet: { name: string; stage: number; sleeping: boolean }; stats: Stats; mood: Mood };

function useTodayData(prefs: TodayPrefs) {
  const { supabase, partner } = useApp();
  const show = (c: TodayCard) => prefs.enabled && !prefs.hidden.includes(c);
  const want = { compliment: show("compliment"), memory: show("memory"), idea: show("idea"), challenge: show("challenge"), pet: show("pet"), feed: show("feed") };
  const key = JSON.stringify(want);
  const q = useQuery(async () => {
    const day = formatBerlinDay();
    const [compliment, picks, challenge, done, pet, feed] = await Promise.all([
      want.compliment ? supabase.rpc("compliment_today") : null,
      want.memory || want.idea ? supabase.rpc("today_picks") : null,
      want.challenge ? supabase.rpc("challenge_today") : null,
      want.challenge ? supabase.from("challenge_done").select("user_id").eq("day", day) : null,
      want.pet ? supabase.rpc("pet_state") : null,
      want.feed && partner
        ? supabase.from("activity_events").select("id, kind, summary, created_at").eq("user_id", partner.id).neq("kind", "online").gte("created_at", new Date(Date.now() - 48 * 3600 * 1000).toISOString()).order("created_at", { ascending: false }).limit(4)
        : null,
    ]);
    const p = picks ? (must(picks) as unknown as Picks) : null;
    const [memory, idea] = await Promise.all([
      want.memory && p?.memory_id ? supabase.from("memories").select("id, title, happened_on, location, memory_media(path, kind, position)").eq("id", p.memory_id).maybeSingle() : null,
      want.idea && p?.idea_id ? supabase.from("date_ideas").select("id, title, category, location, description").eq("id", p.idea_id).maybeSingle() : null,
    ]);
    return {
      compliment: compliment ? (must(compliment) as unknown as ComplimentToday) : null,
      yearsAgo: p?.years_ago ?? null,
      memory: memory ? must(memory) : null,
      idea: idea ? must(idea) : null,
      challenge: challenge ? must(challenge) : null,
      done: done ? (must(done) ?? []).map((d) => d.user_id) : [],
      pet: pet ? (must(pet) as unknown as PetSummary) : null,
      feed: feed ? (must(feed) ?? []) : [],
    };
  }, [supabase, partner?.id, key]);
  useRealtimeRefetch(["compliments", "challenge_done", "activity_events", "pet_stats"], q.refetch, "today");
  return { ...q, show };
}

function formatBerlinDay() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(new Date());
}

/** Each card eases in once when it scrolls into view (none with reduced motion). */
function Cell({ className, children }: { className?: string; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={cn("min-w-0", className)}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -6% 0px" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Tile({ children, className, href, label }: { children: React.ReactNode; className?: string; href?: string; label?: string }) {
  const inner = (
    <div data-reveal className={cn("card-surface group relative flex h-full flex-col overflow-hidden p-5 transition-shadow duration-300 sm:p-6", href && "hover:shadow-lift", className)}>
      {children}
      {href ? <ArrowUpRight aria-hidden className="absolute top-5 right-5 size-4 text-muted-foreground transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" /> : null}
    </div>
  );
  return href ? (
    <Link href={href} aria-label={label} className="block h-full rounded-[var(--radius-xl)]">
      {inner}
    </Link>
  ) : (
    inner
  );
}

export type QuestionInfo = { question: string | null; iAnswered: boolean; partnerAnswered: boolean; loading: boolean };

/** "Heute — your little world": the dashboard's daily layer. */
export function Today({ prefs, save, question }: { prefs: TodayPrefs; save: (p: TodayPrefs) => Promise<void>; question: QuestionInfo }) {
  const { me, partner } = useApp();
  const now = useNow(60_000);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const data = useTodayData(prefs);
  const d = data.data;
  const name = partner?.display_name ?? "dein Schatz";

  if (!prefs.enabled) {
    return (
      <section aria-label="Heute" className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-xl)] border border-dashed border-border px-5 py-4 md:mt-14">
        <p className="text-[14px] text-muted-foreground">„Heute“ ist ausgeblendet.</p>
        <div className="flex gap-2">
          <Button size="sm" variant="soft" onClick={() => void save({ ...prefs, enabled: true })}>
            <Eye /> Wieder zeigen
          </Button>
        </div>
      </section>
    );
  }

  const memoryCover = d?.memory?.memory_media?.slice().sort((a, b) => a.position - b.position).find((m) => m.kind === "image");
  const loading = data.loading && !d;

  return (
    <section aria-labelledby="today-title" className="mt-10 md:mt-14">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="eyebrow">your little world</p>
          <h2 id="today-title" className="font-display mt-1 text-[2.6rem] leading-none sm:text-5xl">
            Heute
            <span className="ml-3 align-middle text-base font-normal text-muted-foreground sm:text-lg" suppressHydrationWarning>
              {now ? formatDate(new Date(now), { weekday: "long", day: "numeric", month: "long" }) : ""}
            </span>
          </h2>
        </div>
        <Button size="icon" variant="ghost" aria-label="Heute anpassen" onClick={() => setSettingsOpen(true)}>
          <Settings2 />
        </Button>
      </div>

      {data.error ? (
        <div className="card-surface flex items-center justify-between gap-3 p-4 text-[14px]">
          <span className="text-muted-foreground">Heute konnte nicht geladen werden: {data.error}</span>
          <Button size="sm" variant="soft" onClick={() => void data.refetch()}>Nochmal</Button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
        {data.show("affection") ? (
          <Cell className="md:col-span-6">
            <AffectionBar />
          </Cell>
        ) : null}

        {data.show("compliment") ? (
          <Cell className={cn(data.show("question") ? "md:col-span-3" : "md:col-span-6")}>
            <ComplimentCard today={loading ? null : (d?.compliment ?? { compliment: null, left: 0, mine_waiting: 0 })} onChanged={() => void data.refetch()} />
          </Cell>
        ) : null}

        {data.show("question") ? (
          <Cell className={cn(data.show("compliment") ? "md:col-span-3" : "md:col-span-6")}>
            <Tile href="/questions" label="Frage des Tages" className="min-h-64 bg-charcoal text-cream [--muted-foreground:#c9bcc2] dark:bg-card">
              <p className="eyebrow flex items-center gap-2 !text-dusty-rose"><MessageCircleQuestion className="size-3.5" /> today&apos;s question</p>
              <p className="font-display mt-3 text-[2rem] leading-[1.02] text-pretty sm:text-[2.4rem]">{question.question ?? (question.loading ? "…" : "Noch keine Fragen vorhanden")}</p>
              <div className="mt-auto flex flex-wrap gap-2 pt-5 text-[13px]">
                <span className={cn("rounded-full px-3 py-1", question.iAnswered ? "bg-dusty-rose text-charcoal" : "bg-white/10")}>{question.iAnswered ? "Du hast geantwortet ✓" : "Du: noch offen"}</span>
                <span className={cn("rounded-full px-3 py-1", question.partnerAnswered ? "bg-dusty-rose text-charcoal" : "bg-white/10")}>{partner?.display_name ?? "…"}: {question.partnerAnswered ? "geantwortet ✓" : "noch offen"}</span>
              </div>
            </Tile>
          </Cell>
        ) : null}

        {data.show("memory") ? (
          <Cell className="md:col-span-2">
            {loading ? (
              <Skeleton className="h-64 rounded-[var(--radius-xl)]" />
            ) : d?.memory ? (
              <Link href={`/memories?open=${d.memory.id}`} data-reveal className="card-surface group relative block h-full min-h-64 overflow-hidden">
                {memoryCover ? (
                  <PrivateImage path={memoryCover.path} className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.03]" alt="" />
                ) : (
                  <div className="absolute inset-0 bg-[radial-gradient(110%_80%_at_20%_0%,var(--primary-soft),transparent)]" />
                )}
                <div className={cn("absolute inset-0", memoryCover && "bg-gradient-to-t from-black/75 via-black/10 to-transparent")} />
                <div className={cn("absolute inset-x-0 bottom-0 p-5", memoryCover && "text-white")}>
                  <p className={cn("eyebrow", memoryCover && "!text-white/80")}>
                    {d.yearsAgo ? `on this day · vor ${d.yearsAgo} ${d.yearsAgo === 1 ? "Jahr" : "Jahren"}` : "from your album"}
                  </p>
                  <h3 className="font-display mt-1.5 line-clamp-2 text-[2rem] leading-none">{d.memory.title}</h3>
                  <p className={cn("mt-1.5 text-[13px]", memoryCover ? "text-white/80" : "text-muted-foreground")}>
                    {d.memory.happened_on ? formatDate(d.memory.happened_on) : "ohne Datum"}
                    {d.memory.location ? ` · ${d.memory.location}` : ""}
                  </p>
                </div>
              </Link>
            ) : (
              <Tile href="/memories" label="Erinnerung anlegen" className="min-h-64">
                <p className="eyebrow">memory of the day</p>
                <p className="font-display mt-3 text-[1.8rem] leading-tight">Hier taucht jeden Tag eine eurer Erinnerungen auf.</p>
                <p className="mt-auto pt-4 text-[13px] text-muted-foreground">Leg die erste an, mit Datum, damit „An diesem Tag“ funktioniert.</p>
              </Tile>
            )}
          </Cell>
        ) : null}

        {data.show("challenge") ? (
          <Cell className="md:col-span-2">
            <ChallengeTile loading={loading} challenge={d?.challenge ?? null} done={d?.done ?? []} onDone={() => void data.refetch()} meId={me.id} partnerId={partner?.id} partnerName={name} />
          </Cell>
        ) : null}

        {data.show("pet") ? (
          <Cell className="md:col-span-2">
            <PetTile loading={loading} pet={d?.pet ?? null} />
          </Cell>
        ) : null}

        {data.show("idea") ? (
          <Cell className={cn(data.show("feed") ? "md:col-span-3" : "md:col-span-6")}>
            <Tile href="/dates" label="Date-Ideen" className="min-h-48">
              <p className="eyebrow flex items-center gap-2"><CalendarHeart className="size-3.5" /> idea for you two</p>
              {loading ? (
                <Skeleton className="mt-4 h-14" />
              ) : d?.idea ? (
                <>
                  <p className="font-display mt-3 line-clamp-2 text-[2rem] leading-[1.02]">{d.idea.title}</p>
                  {d.idea.description ? <p className="mt-2 line-clamp-2 text-[14px] text-muted-foreground">{d.idea.description}</p> : null}
                  <p className="mt-auto pt-4 text-[13px] text-muted-foreground">Aus euren Ideen{d.idea.location ? ` · ${d.idea.location}` : ""} · morgen gibt es eine andere</p>
                </>
              ) : (
                <>
                  <p className="font-display mt-3 text-[1.8rem] leading-tight">Noch keine offenen Date-Ideen.</p>
                  <p className="mt-auto pt-4 text-[13px] text-muted-foreground">Sammelt Ideen, dann schlägt euch „Heute“ jeden Tag eine vor.</p>
                </>
              )}
            </Tile>
          </Cell>
        ) : null}

        {data.show("feed") ? (
          <Cell className={cn(data.show("idea") ? "md:col-span-3" : "md:col-span-6")}>
            <Tile className="min-h-48">
              <p className="eyebrow flex items-center gap-2"><Sparkles className="size-3.5" /> new with {name}</p>
              {loading ? (
                <Skeleton className="mt-4 h-20" />
              ) : !partner?.share_activity_feed ? (
                <p className="mt-3 text-[14.5px] text-muted-foreground">{name} teilt gerade keine Momente. Jeder von euch entscheidet das selbst unter „Heute anpassen“.</p>
              ) : d?.feed.length ? (
                <ul className="mt-3 grid gap-2.5">
                  {d.feed.map((e) => (
                    <li key={e.id} className="flex items-baseline justify-between gap-3 text-[14.5px]">
                      <span className="min-w-0 truncate">{name} {e.summary}</span>
                      <span className="shrink-0 text-[12.5px] text-muted-foreground">{timeAgo(e.created_at)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-[14.5px] text-muted-foreground">In den letzten zwei Tagen nichts Neues.</p>
              )}
            </Tile>
          </Cell>
        ) : null}
      </div>

      <TodaySettings open={settingsOpen} onOpenChange={setSettingsOpen} prefs={prefs} save={save} />
    </section>
  );
}

function ChallengeTile({ loading, challenge, done, onDone, meId, partnerId, partnerName }: { loading: boolean; challenge: { id: number; body: string } | null; done: string[]; onDone: () => void; meId: string; partnerId?: string; partnerName: string }) {
  const { supabase } = useApp();
  const [busy, setBusy] = React.useState(false);
  const mine = done.includes(meId);
  const theirs = !!partnerId && done.includes(partnerId);

  async function complete() {
    setBusy(true);
    const { error } = await supabase.rpc("challenge_complete", {});
    setBusy(false);
    if (error) return toast.error(errorMessage(error));
    toast.success("Geschafft ♡");
    onDone();
  }

  return (
    <Tile className="min-h-64">
      <p className="eyebrow flex items-center gap-2"><Target className="size-3.5" /> mini challenge</p>
      {loading ? (
        <Skeleton className="mt-4 h-20" />
      ) : challenge ? (
        <>
          <p className="mt-3 text-[17px] leading-snug font-medium text-pretty">{challenge.body}</p>
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
            {mine ? (
              <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary-soft px-3 text-[13px] text-primary-soft-foreground"><Check className="size-3.5" /> Du hast es geschafft</span>
            ) : (
              <Button size="sm" onClick={() => void complete()} disabled={busy}>Geschafft</Button>
            )}
            <span className="text-[12.5px] text-muted-foreground">{partnerName}: {theirs ? "geschafft ✓" : "noch offen"}</span>
            <Link href="/challenge" className="ml-auto text-[12.5px] text-muted-foreground underline-offset-4 hover:underline">mit Notiz</Link>
          </div>
        </>
      ) : (
        <p className="mt-3 text-[14.5px] text-muted-foreground">Heute gibt es keine Challenge.</p>
      )}
    </Tile>
  );
}

function PetTile({ loading, pet }: { loading: boolean; pet: PetSummary | null }) {
  const needs = pet ? (Object.entries(pet.stats) as [keyof Stats, number][]).sort((a, b) => a[1] - b[1])[0] : null;
  return (
    <Link href="/pet" aria-label="Zu Mochi" data-reveal className="group relative block h-full min-h-64 overflow-hidden rounded-[var(--radius-xl)] border-[3px] border-white bg-gradient-to-br from-[#bfe5ff] via-[#ffe1ea] to-[#fff3ea] p-5 text-[#2b2140] shadow-[0_4px_0_rgba(43,33,64,.10)] transition-transform hover:-translate-y-0.5 dark:border-white/10 dark:from-[#1d2742] dark:via-[#2b2140] dark:to-[#241b33] dark:text-white">
      <p className="text-[11px] font-bold tracking-[0.14em] uppercase opacity-70">Mochi</p>
      {loading || !pet ? (
        <Skeleton className="mt-4 h-28 bg-white/50" />
      ) : (
        <div className="mt-2 flex items-center gap-4">
          <Mochi2D mood={pet.pet.sleeping ? "sleeping" : pet.mood} stage={pet.pet.stage} className="w-24 shrink-0 text-[#2b2140] transition-transform duration-500 group-hover:scale-105" />
          <div className="min-w-0">
            <p className="text-[17px] leading-snug font-semibold">{pet.pet.name} {MOOD_TEXT[pet.pet.sleeping ? "sleeping" : pet.mood]}</p>
            {needs && needs[1] < 45 ? <p className="mt-1 text-[13px] opacity-75">{STAT_LABEL[needs[0]]}: {needs[1]} %</p> : null}
          </div>
        </div>
      )}
      {pet ? (
        <div className="absolute inset-x-5 bottom-5 grid grid-cols-4 gap-2">
          {(Object.entries(pet.stats) as [keyof Stats, number][]).map(([k, v]) => (
            <div key={k}>
              <div className="h-2 overflow-hidden rounded-full bg-white/70 dark:bg-white/10">
                <div className="h-full rounded-full bg-[#ff6fa0]" style={{ width: `${v}%` }} />
              </div>
              <p className="mt-1 text-[10.5px] font-semibold opacity-70">{STAT_LABEL[k]}</p>
            </div>
          ))}
        </div>
      ) : null}
    </Link>
  );
}

function TodaySettings({ open, onOpenChange, prefs, save }: { open: boolean; onOpenChange: (o: boolean) => void; prefs: TodayPrefs; save: (p: TodayPrefs) => Promise<void> }) {
  const { me, updateMe } = useApp();
  const toggle = (id: TodayCard, on: boolean) => void save({ ...prefs, hidden: on ? prefs.hidden.filter((h) => h !== id) : [...prefs.hidden, id] });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Heute anpassen</DialogTitle>
          <DialogDescription>Nur für dich. Dein Schatz sieht „Heute“ so, wie es für sich eingestellt ist.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <ul className="divide-y divide-border">
            <li className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium">„Heute“ anzeigen</p>
                <p className="text-[13px] text-muted-foreground">Aus: die Startseite zeigt keine Tagesinhalte</p>
              </div>
              <Switch checked={prefs.enabled} onCheckedChange={(v) => void save({ ...prefs, enabled: v })} aria-label="Heute anzeigen" />
            </li>
            {TODAY_CARDS.map((c) => (
              <li key={c.id} className={cn("flex items-center gap-3 py-3", !prefs.enabled && "opacity-50")}>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium">{c.label}</p>
                  <p className="text-[13px] text-muted-foreground">{c.hint}</p>
                </div>
                <Switch checked={!prefs.hidden.includes(c.id)} disabled={!prefs.enabled} onCheckedChange={(v) => toggle(c.id, v)} aria-label={c.label} />
              </li>
            ))}
            <li className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium">Meine Momente teilen</p>
                <p className="text-[13px] text-muted-foreground">Zeigt deinem Schatz unter „Bei euch neu“, was du in ours. machst. Tagebuch und Privates nie.</p>
              </div>
              <Switch
                checked={me.share_activity_feed}
                onCheckedChange={async (v) => {
                  const { error } = await updateMe({ share_activity_feed: v });
                  if (error) toast.error(error);
                }}
                aria-label="Meine Momente teilen"
              />
            </li>
          </ul>
          <p className="mt-3 text-[12.5px] text-muted-foreground">
            Mitteilungen für Grüße, Ruhezeiten und Limits stellst du unter <Link href="/notifications" className="underline underline-offset-4">Mitteilungen</Link> ein.
          </p>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
