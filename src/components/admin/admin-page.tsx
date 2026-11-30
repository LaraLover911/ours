"use client";

import * as React from "react";
import { Coins, HeartPulse, Megaphone, MessageCircleQuestion, ScrollText, Send, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/app-provider";
import { PageContainer } from "@/components/navigation/app-shell";
import { ErrorState, PageHeader } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { must, useQuery } from "@/hooks/use-query";
import { useRealtimeRefetch } from "@/hooks/use-realtime-refetch";
import { timeAgo } from "@/lib/utils/dates";
import { errorMessage } from "@/lib/utils/errors";
import { RIGHTS, rightLabel } from "./rights";

type Overview = {
  counts: Record<string, number>;
  members: { id: string; name: string; role: string; push_devices: number; push_ok: string | null; rights: Record<string, boolean>; unseen: number }[];
  pet: { name: string; coins: number; xp: number; stage: number } | null;
};

const COUNT_LABEL: Record<string, string> = { messages: "Nachrichten", memories: "Erinnerungen", clips: "Clips", photos: "Fotos", letters: "Briefe", voice: "Postkarten", games: "Spiele", dates: "Date-Ideen", drops: "Drops" };

function Card({ icon: Icon, title, hint, children }: { icon: React.ComponentType<{ className?: string }>; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="card-surface p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <Icon className="size-5 text-primary" />
        <h2 className="font-display text-[1.7rem] leading-none">{title}</h2>
      </div>
      {hint ? <p className="mt-1.5 text-[13.5px] text-muted-foreground">{hint}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function AdminPage() {
  const { supabase, me, partner, nameOf } = useApp();
  const isAdmin = me.role === "abdullah";
  const ov = useQuery(async () => (isAdmin ? ((await supabase.rpc("admin_overview")).data as Overview | null) : null), [supabase, isAdmin]);
  const items = useQuery(async () => must(await supabase.from("pet_items").select("id, name, emoji, kind").order("sort")), [supabase]);
  const log = useQuery(async () => must(await supabase.from("admin_log").select("*").order("created_at", { ascending: false }).limit(30)), [supabase]);
  const ann = useQuery(async () => must(await supabase.from("announcements").select("*").gt("until", new Date().toISOString()).order("created_at", { ascending: false })), [supabase]);
  useRealtimeRefetch(["announcements"], () => void ann.refetch(), "admin-ann");

  const [busy, setBusy] = React.useState<string | null>(null);
  const [coins, setCoins] = React.useState(100);
  const [xp, setXp] = React.useState(0);
  const [item, setItem] = React.useState("");
  const [qty, setQty] = React.useState(1);
  const [annBody, setAnnBody] = React.useState("");
  const [annEmoji, setAnnEmoji] = React.useState("📣");
  const [annHours, setAnnHours] = React.useState(24);
  const [ping, setPing] = React.useState("");
  const [question, setQuestion] = React.useState("");
  const [qDay, setQDay] = React.useState<"today" | "tomorrow">("tomorrow");

  if (!isAdmin) {
    return (
      <PageContainer>
        <PageHeader eyebrow="admin" title="Nur für Admin" description="Diese Seite gibt es nur für Abdullah. Welche Rechte du hast, siehst du in den Einstellungen." />
      </PageContainer>
    );
  }

  async function run(key: string, fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string, after?: () => void) {
    setBusy(key);
    const { error } = await fn();
    setBusy(null);
    if (error) return toast.error(errorMessage(error));
    toast.success(ok);
    after?.();
    void ov.refetch();
    void log.refetch();
  }

  const other = ov.data?.members.find((m) => m.id !== me.id);
  const berlinDay = (offset: number) => {
    const d = new Date(Date.now() + offset * 864e5);
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(d);
  };

  return (
    <PageContainer>
      <PageHeader
        eyebrow="admin"
        title={<>Admin-<em className="text-primary">Zentrale</em></>}
        description={`Alles hier sieht ${partner?.display_name ?? "dein Schatz"} auch: welche Rechte gelten, und was du geändert hast. Private Inhalte kann Admin nicht lesen.`}
      />

      {ov.error ? <ErrorState message={ov.error} onRetry={ov.refetch} className="mt-6" /> : null}

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card icon={ShieldCheck} title="Rechte" hint={`Was ${other?.name ?? partner?.display_name ?? "dein Schatz"} in ours. darf. Jede Änderung bekommt ${partner?.display_name ?? "sie"} als Mitteilung.`}>
          {!ov.data ? (
            <Skeleton className="h-64" />
          ) : !other ? (
            <p className="text-[14px] text-muted-foreground">Noch niemand außer dir angemeldet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {RIGHTS.map((r) => {
                const allowed = other.rights[r.id] !== false;
                return (
                  <li key={r.id} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-[14.5px] font-medium">{r.label}</p>
                      <p className="text-[12.5px] text-muted-foreground">{r.hint}</p>
                    </div>
                    <Switch
                      checked={allowed}
                      disabled={busy === r.id}
                      aria-label={r.label}
                      onCheckedChange={(v) => void run(r.id, () => supabase.rpc("admin_set_right", { p_user: other.id, p_right: r.id, p_allowed: v }), v ? `${r.label}: wieder erlaubt` : `${r.label}: entzogen`)}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card icon={Coins} title="Mochi" hint={ov.data?.pet ? `${ov.data.pet.name}: ${ov.data.pet.coins} Münzen, ${ov.data.pet.xp} EP, Stufe ${ov.data.pet.stage}` : undefined}>
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 text-[13px] text-muted-foreground">Münzen</span>
              {[50, 100, 500, 1000].map((n) => (
                <button key={n} type="button" onClick={() => setCoins(n)} className={`h-8 rounded-full px-3 text-[13px] ${coins === n ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-primary-soft"}`}>
                  +{n}
                </button>
              ))}
              <Input type="number" value={coins} onChange={(e) => setCoins(Number(e.target.value) || 0)} className="h-8 w-24" aria-label="Münzen" />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 text-[13px] text-muted-foreground">EP</span>
              {[0, 50, 200, 1000].map((n) => (
                <button key={n} type="button" onClick={() => setXp(n)} className={`h-8 rounded-full px-3 text-[13px] ${xp === n ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-primary-soft"}`}>
                  {n ? `+${n}` : "keine"}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 text-[13px] text-muted-foreground">Item</span>
              <NativeSelect value={item} onChange={(e) => setItem(e.target.value)} className="h-9 max-w-[16rem] flex-1" aria-label="Item">
                <option value="">kein Item</option>
                {(items.data ?? []).map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.emoji} {i.name} ({i.kind})
                  </option>
                ))}
              </NativeSelect>
              {item ? <Input type="number" min={1} max={99} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(99, Number(e.target.value) || 1)))} className="h-9 w-16" aria-label="Menge" /> : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={busy === "grant" || (!coins && !xp && !item)}
                onClick={() => void run("grant", () => supabase.rpc("admin_pet_grant", { p_coins: coins, p_xp: xp, p_item: item || undefined, p_qty: qty }), "Geschenkt ♡")}
              >
                <Sparkles /> Schenken
              </Button>
              <Button variant="soft" disabled={busy === "care"} onClick={() => void run("care", () => supabase.rpc("admin_pet_care"), "Mochi ist satt, sauber und glücklich")}>
                <HeartPulse /> Alles auf 100
              </Button>
            </div>
          </div>
        </Card>

        <Card icon={Megaphone} title="Ansage auf Home" hint="Ein Banner oben in der App für euch beide, mit Mitteilung.">
          <div className="grid gap-2">
            <div className="flex gap-2">
              <Input value={annEmoji} onChange={(e) => setAnnEmoji(e.target.value.slice(0, 8))} className="w-16 text-center" aria-label="Emoji" />
              <Input value={annBody} onChange={(e) => setAnnBody(e.target.value.slice(0, 280))} placeholder="z. B. Heute Abend Filmabend, 20 Uhr 🍿" aria-label="Ansage" />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[13px] text-muted-foreground">sichtbar für</span>
              {[3, 24, 72, 168].map((h) => (
                <button key={h} type="button" onClick={() => setAnnHours(h)} className={`h-8 rounded-full px-3 text-[13px] ${annHours === h ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-primary-soft"}`}>
                  {h < 24 ? `${h} Std.` : h === 24 ? "1 Tag" : h === 72 ? "3 Tage" : "1 Woche"}
                </button>
              ))}
            </div>
            <Button
              className="justify-self-start"
              disabled={!annBody.trim() || busy === "ann"}
              onClick={() => void run("ann", () => supabase.rpc("admin_announce", { p_body: annBody, p_emoji: annEmoji, p_hours: annHours }), "Ansage ist drin", () => { setAnnBody(""); void ann.refetch(); })}
            >
              <Megaphone /> Ansagen
            </Button>
            {(ann.data ?? []).length ? (
              <ul className="mt-2 grid gap-1.5">
                {(ann.data ?? []).map((a) => (
                  <li key={a.id} className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-[13.5px]">
                    <span className="min-w-0 flex-1 truncate">{a.emoji} {a.body}</span>
                    <span className="text-[12px] text-muted-foreground">bis {new Date(a.until).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" })}</span>
                    <Button size="icon-sm" variant="ghost" aria-label="Ansage beenden" onClick={() => void run("end", () => supabase.rpc("admin_announce_end", { p_id: a.id }), "Beendet", () => void ann.refetch())}>
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </Card>

        <Card icon={Send} title="Durchsage" hint={`Eine Mitteilung direkt auf ${partner?.display_name ? `${partner.display_name}s` : "ihr"} Handy. Höchstens 5 am Tag.`}>
          <div className="flex gap-2">
            <Input value={ping} onChange={(e) => setPing(e.target.value.slice(0, 160))} placeholder="z. B. Schau mal in den Chat 👀" aria-label="Durchsage" />
            <Button disabled={!ping.trim() || busy === "ping"} onClick={() => void run("ping", () => supabase.rpc("admin_ping", { p_title: ping }), "Durchsage geschickt", () => setPing(""))}>
              <Send /> Senden
            </Button>
          </div>
        </Card>

        <Card icon={MessageCircleQuestion} title="Frage des Tages" hint="Eure eigene Frage für heute oder morgen, statt der aus dem Pool.">
          <div className="grid gap-2">
            <Textarea value={question} onChange={(e) => setQuestion(e.target.value.slice(0, 240))} rows={2} placeholder="z. B. Was war dein schönster Moment mit mir diese Woche?" aria-label="Frage" />
            <div className="flex flex-wrap items-center gap-2">
              {(["today", "tomorrow"] as const).map((d) => (
                <button key={d} type="button" onClick={() => setQDay(d)} className={`h-8 rounded-full px-3 text-[13px] ${qDay === d ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-primary-soft"}`}>
                  {d === "today" ? "heute" : "morgen"}
                </button>
              ))}
              <Button
                size="sm"
                disabled={question.trim().length < 3 || busy === "q"}
                onClick={() => void run("q", () => supabase.rpc("admin_set_question", { p_question: question, p_day: berlinDay(qDay === "today" ? 0 : 1) }), "Frage gesetzt", () => setQuestion(""))}
              >
                Festlegen
              </Button>
            </div>
          </div>
        </Card>

        <Card icon={ScrollText} title="Überblick" hint="Nur Zahlen, keine Inhalte.">
          {ov.data ? (
            <>
              <dl className="grid grid-cols-3 gap-2">
                {Object.entries(ov.data.counts).map(([k, n]) => (
                  <div key={k} className="rounded-xl bg-muted px-3 py-2">
                    <dt className="text-[11.5px] text-muted-foreground">{COUNT_LABEL[k] ?? k}</dt>
                    <dd className="font-display text-[1.5rem] leading-none tabular-nums">{n}</dd>
                  </div>
                ))}
              </dl>
              <ul className="mt-3 grid gap-1 text-[13px] text-muted-foreground">
                {ov.data.members.map((m) => (
                  <li key={m.id}>
                    <strong className="text-foreground">{m.name}</strong>: {m.push_devices} Gerät{m.push_devices === 1 ? "" : "e"} mit Push
                    {m.push_ok ? `, zuletzt zugestellt ${timeAgo(m.push_ok)}` : ""}, {m.unseen} ungelesene Neuigkeiten
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <Skeleton className="h-32" />
          )}
        </Card>
      </div>

      <section className="card-surface mt-5 p-5 sm:p-6">
        <h2 className="font-display text-[1.7rem] leading-none">Protokoll</h2>
        <p className="mt-1.5 text-[13.5px] text-muted-foreground">Was Admin getan hat. Das sieht ihr beide.</p>
        <ul className="mt-3 grid gap-1.5">
          {(log.data ?? []).map((l) => (
            <li key={l.id} className="text-[13.5px]">
              <span className="text-muted-foreground">{timeAgo(l.created_at)} · </span>
              <LogLine action={l.action} detail={l.detail as Record<string, unknown>} target={l.target_id ? nameOf(l.target_id) : null} />
            </li>
          ))}
          {log.data && !log.data.length ? <li className="text-[13.5px] text-muted-foreground">Noch nichts.</li> : null}
        </ul>
      </section>
    </PageContainer>
  );
}

export function LogLine({ action, detail, target }: { action: string; detail: Record<string, unknown>; target: string | null }) {
  switch (action) {
    case "right_off":
      return <>{target}: „{rightLabel(String(detail.right))}“ entzogen</>;
    case "right_on":
      return <>{target}: „{rightLabel(String(detail.right))}“ wieder erlaubt</>;
    case "pet_grant":
      return <>Mochi beschenkt{detail.coins ? `: ${detail.coins} Münzen` : ""}{detail.xp ? `, ${detail.xp} EP` : ""}{detail.item ? `, ${detail.qty}× ${detail.item}` : ""}</>;
    case "pet_care":
      return <>Mochi rundum versorgt</>;
    case "announce":
      return <>Ansage gemacht ({String(detail.hours)} Std.)</>;
    case "announce_end":
      return <>Ansage beendet</>;
    case "question":
      return <>Frage des Tages für {String(detail.day)} festgelegt</>;
    case "ping":
      return <>Durchsage an {target}: „{String(detail.title)}“</>;
    default:
      return <>{action}</>;
  }
}
