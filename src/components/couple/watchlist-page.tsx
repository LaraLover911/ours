"use client";

import * as React from "react";
import { CalendarPlus, Clapperboard, ExternalLink, Link2, Plus, Popcorn, Search, Sparkles, Star, ThumbsDown, ThumbsUp, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/app-provider";
import { PageContainer } from "@/components/navigation/app-shell";
import { PageHeader } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/label";
import { formatDate, formatTime, fromLocalInputValue } from "@/lib/utils/dates";
import { useNow } from "@/hooks/use-now";
import { must, useQuery } from "@/hooks/use-query";
import { useRealtimeRefetch } from "@/hooks/use-realtime-refetch";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/utils/errors";
import type { Database } from "@/types/database";

type Item = Database["public"]["Tables"]["watch_items"]["Row"];
type Hit = { id: string; title: string; subtitle?: string | null; thumb: string; meta?: { kind?: string; year?: string | null; overview?: string } };
const STATUS = { want: "Wollen wir sehen", watching: "Schauen wir gerade", watched: "Gesehen" } as const;


/** Where a link goes, as a short label. Links open outside ours; nothing is embedded. */
export function linkLabel(url: string) {
  let host = "";
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Link";
  }
  const known: [RegExp, string][] = [
    [/(^|\.)youtube\.com$|^youtu\.be$/, "YouTube"],
    [/(^|\.)netflix\.com$/, "Netflix"],
    [/(^|\.)disneyplus\.com$/, "Disney+"],
    [/(^|\.)primevideo\.com$|(^|\.)amazon\.[a-z.]+$/, "Prime Video"],
    [/(^|\.)tv\.apple\.com$|^apple\.co$/, "Apple TV"],
    [/(^|\.)wowtv\.de$|(^|\.)sky\.de$/, "WOW / Sky"],
    [/(^|\.)joyn\.de$/, "Joyn"],
    [/(^|\.)ardmediathek\.de$/, "ARD Mediathek"],
    [/(^|\.)zdf\.de$/, "ZDF Mediathek"],
    [/(^|\.)crunchyroll\.com$/, "Crunchyroll"],
    [/(^|\.)paramountplus\.com$/, "Paramount+"],
    [/(^|\.)themoviedb\.org$/, "TMDB"],
  ];
  return known.find(([re]) => re.test(host))?.[1] ?? host;
}

function LinkDialog({ item, onClose }: { item: Item | null; onClose: () => void }) {
  const { supabase } = useApp();
  const [url, setUrl] = React.useState("");
  const [err, setErr] = React.useState<string | null>(null);
  const [last, setLast] = React.useState<string | null>(null);
  if (item && item.id !== last) {
    setLast(item.id);
    setUrl(item.link ?? "");
    setErr(null);
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const v = url.trim();
    if (v && !/^https:\/\/[^\s/]+\.[^\s/]+/.test(v)) return setErr("Bitte einen https://-Link einfügen.");
    const { error } = await supabase.from("watch_items").update({ link: v || null }).eq("id", item!.id);
    if (error) return setErr(errorMessage(error));
    onClose();
  }
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>Wo schauen wir {item?.title}?</DialogTitle>
            <DialogDescription>Ein Link zu YouTube, Netflix, Disney+ oder einer Mediathek. Er öffnet sich dort, ours spielt nichts selbst ab.</DialogDescription>
          </DialogHeader>
          <DialogBody className="grid gap-2">
            <Input value={url} onChange={(e) => setUrl(e.target.value.slice(0, 500))} type="url" inputMode="url" placeholder="https://…" aria-label="Link zum Anschauen" />
            {url.trim() && /^https:\/\//.test(url.trim()) ? <p className="text-[12.5px] text-muted-foreground">öffnet {linkLabel(url.trim())}</p> : null}
            {err ? <p role="alert" className="text-sm text-danger">{err}</p> : null}
          </DialogBody>
          <DialogFooter>
            {item?.link ? <Button type="button" variant="ghost" onClick={() => setUrl("")}>Link entfernen</Button> : null}
            <Button type="submit">Speichern</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function NightDialog({ item, onClose }: { item: Item | null; onClose: () => void }) {
  const { supabase, partner } = useApp();
  const [when, setWhen] = React.useState("");
  const [err, setErr] = React.useState<string | null>(null);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const at = fromLocalInputValue(when);
    if (!at) return setErr("Wann soll der Filmabend sein?");
    const { error } = await supabase.from("calendar_events").insert({ title: `🍿 Filmabend: ${item!.title}`.slice(0, 140), starts_at: at, color: "lavender", watch_item_id: item!.id, note: item!.link ?? null });
    if (error) return setErr(errorMessage(error));
    toast.success(`Filmabend steht im Kalender${partner ? ` für dich und ${partner.display_name}` : ""} 🍿`);
    setWhen("");
    onClose();
  }
  return (
    <Dialog open={!!item} onOpenChange={(o) => { if (!o) { setWhen(""); setErr(null); onClose(); } }}>
      <DialogContent>
        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>Filmabend planen</DialogTitle>
            <DialogDescription>{item?.title} landet in eurem gemeinsamen Kalender.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Field label="Wann?" htmlFor="mn-when">
              <Input id="mn-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
            </Field>
            {err ? <p role="alert" className="mt-2 text-sm text-danger">{err}</p> : null}
          </DialogBody>
          <DialogFooter>
            <Button type="submit"><CalendarPlus /> Eintragen</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Shared watchlist. Search uses TMDB through the server when it is set up; otherwise titles are typed in. */
export function WatchlistPage() {
  const { supabase, me, partner } = useApp();
  const items = useQuery(async () => must(await supabase.from("watch_items").select("*").order("created_at", { ascending: false })), [supabase]);
  const ratings = useQuery(async () => must(await supabase.from("watch_ratings").select("*")), [supabase]);
  const votes = useQuery(async () => must(await supabase.from("watch_votes").select("*")), [supabase]);
  const nights = useQuery(async () => must(await supabase.from("calendar_events").select("id, title, starts_at, watch_item_id").not("watch_item_id", "is", null).order("starts_at")), [supabase]);
  useRealtimeRefetch(["watch_items", "watch_ratings", "watch_votes", "calendar_events"], () => {
    void items.refetch();
    void ratings.refetch();
    void votes.refetch();
    void nights.refetch();
  });
  const now = useNow(60_000);
  const [linkFor, setLinkFor] = React.useState<Item | null>(null);
  const [nightFor, setNightFor] = React.useState<Item | null>(null);
  const [recs, setRecs] = React.useState<{ base: string; items: Hit[]; notice?: string } | null>(null);
  const [recsOff, setRecsOff] = React.useState(false);
  const scoreOf = (id: string) => (votes.data ?? []).filter((v) => v.item_id === id).reduce((a, v) => a + v.value, 0);
  const myVote = (id: string) => (votes.data ?? []).find((v) => v.item_id === id && v.user_id === me.id)?.value ?? 0;
  const theirVote = (id: string) => (votes.data ?? []).find((v) => v.item_id === id && v.user_id !== me.id)?.value ?? 0;
  const [tab, setTab] = React.useState<keyof typeof STATUS>("want");
  const [q, setQ] = React.useState("");
  const [hits, setHits] = React.useState<Hit[] | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [tmdb, setTmdb] = React.useState<boolean | null>(null);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch(`/api/media/search?provider=tmdb&q=${encodeURIComponent(q)}`).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (r?.status === 503) {
      setTmdb(false);
      return addManual();
    }
    if (!r?.ok) return toast.error(j.error ?? "Suche nicht erreichbar");
    setTmdb(true);
    setHits(j.items);
    setNotice(j.notice);
  };
  const addManual = async () => {
    if (!q.trim()) return;
    const { error } = await supabase.from("watch_items").insert({ title: q.trim().slice(0, 200), kind: "other" });
    if (error) return toast.error(errorMessage(error));
    setQ("");
    void items.refetch();
  };
  const addHit = async (h: Hit) => {
    const { error } = await supabase.from("watch_items").insert({
      title: h.title,
      kind: h.meta?.kind === "tv" ? "tv" : "movie",
      tmdb_id: h.id,
      poster_url: h.thumb,
      year: h.meta?.year ?? null,
      overview: h.meta?.overview?.slice(0, 600) || null,
    });
    if (error) return toast.error(error.code === "23505" ? "Steht schon auf eurer Liste." : errorMessage(error));
    setHits(null);
    setQ("");
    void items.refetch();
  };
  const setStatus = async (it: Item, status: keyof typeof STATUS) => {
    const { error } = await supabase.from("watch_items").update({ status, watched_at: status === "watched" ? new Date().toISOString() : null }).eq("id", it.id);
    if (error) toast.error(errorMessage(error));
  };
  const vote = async (it: Item, value: 1 | -1) => {
    const res = myVote(it.id) === value
      ? await supabase.from("watch_votes").delete().match({ item_id: it.id, user_id: me.id })
      : await supabase.from("watch_votes").upsert({ item_id: it.id, user_id: me.id, value });
    if (res.error) return toast.error(errorMessage(res.error));
    void votes.refetch();
  };
  const loadRecs = async (it: Item) => {
    if (!it.tmdb_id) return;
    const r = await fetch(`/api/media/recommend?id=${encodeURIComponent(it.tmdb_id)}`).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (r?.status === 503) return setRecsOff(true);
    if (!r?.ok) return toast.error(j.error ?? "Empfehlungen nicht erreichbar");
    setRecs({ base: it.title, items: j.items, notice: j.notice });
  };
  const rate = async (it: Item, stars: number) => {
    const { error } = await supabase.from("watch_ratings").upsert({ item_id: it.id, user_id: me.id, stars });
    if (error) toast.error(errorMessage(error));
    else void ratings.refetch();
  };

  const list = (items.data ?? []).filter((i) => i.status === tab).sort((a, b) => (tab === "want" ? scoreOf(b.id) - scoreOf(a.id) : 0));
  const want = (items.data ?? []).filter((i) => i.status === "want");
  const tonight = want.filter((i) => myVote(i.id) === 1 && theirVote(i.id) === 1).sort((a, b) => Number(!!b.link) - Number(!!a.link))[0] ?? null;
  const upcoming = now ? (nights.data ?? []).filter((n) => new Date(n.starts_at).getTime() > now - 3 * 3600e3).slice(0, 3) : [];
  const loved = (items.data ?? []).filter((i) => i.status === "watched" && i.tmdb_id && (ratings.data ?? []).some((r) => r.item_id === i.id && r.stars >= 4));
  const inList = new Set((items.data ?? []).map((i) => i.tmdb_id).filter(Boolean));
  return (
    <PageContainer className="max-w-5xl">
      <PageHeader
        eyebrow="watchlist"
        title={
          <>
            movie night, <em className="text-primary">sorted</em>
          </>
        }
        description="Filme, Serien und YouTube-Videos, die ihr zusammen sehen wollt. Abstimmen, Filmabend planen, danach bewerten. Links öffnen beim jeweiligen Anbieter."
      />
      {upcoming.length ? (
        <div className="mb-4 flex flex-col gap-1 rounded-2xl bg-primary-soft px-4 py-3 text-primary-soft-foreground">
          {upcoming.map((n) => (
            <p key={n.id} className="flex items-center gap-2 text-[14px]"><Popcorn className="size-4 shrink-0" /> <strong className="truncate">{n.title.replace(/^🍿 Filmabend: /, "")}</strong> <span className="shrink-0">{formatDate(n.starts_at, { weekday: "short", day: "numeric", month: "short" })}, {formatTime(n.starts_at)}</span></p>
          ))}
        </div>
      ) : null}
      {tonight ? (
        <section className="card-surface mb-4 flex items-center gap-4 overflow-hidden p-4" aria-label="Vorschlag für den nächsten Filmabend">
          {tonight.poster_url ? (
            // eslint-disable-next-line @next/next/no-img-element -- TMDB poster
            <img src={tonight.poster_url} alt="" referrerPolicy="no-referrer" className="h-24 w-16 shrink-0 rounded-lg object-cover" />
          ) : <span className="grid h-24 w-16 shrink-0 place-items-center rounded-lg bg-muted"><Popcorn /></span>}
          <div className="min-w-0 flex-1">
            <p className="eyebrow">it&apos;s a match</p>
            <p className="font-display truncate text-[1.7rem] leading-tight">{tonight.title}</p>
            <p className="text-[12.5px] text-muted-foreground">Ihr wollt ihn beide sehen.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setNightFor(tonight)}><CalendarPlus /> Filmabend planen</Button>
              {tonight.link ? <Button size="sm" variant="soft" asChild><a href={tonight.link} target="_blank" rel="noopener noreferrer"><ExternalLink /> {linkLabel(tonight.link)}</a></Button> : null}
            </div>
          </div>
        </section>
      ) : null}
      <form onSubmit={search} className="card-surface mb-4 flex gap-2 p-3">
        <Input value={q} onChange={(e) => setQ(e.target.value.slice(0, 100))} placeholder="Film oder Serie" aria-label="Film oder Serie suchen" className="min-w-0 flex-1" />
        <Button type="submit" disabled={!q.trim()}>
          {tmdb === false ? <Plus /> : <Search />} {tmdb === false ? "Hinzufügen" : "Suchen"}
        </Button>
      </form>
      {tmdb === false ? <p className="-mt-2 mb-4 text-[12.5px] text-muted-foreground">TMDB ist nicht eingerichtet, deshalb wird der Titel so übernommen, wie du ihn eintippst.</p> : null}
      {hits ? (
        <div className="card-surface mb-5 p-3">
          {hits.length ? (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {hits.map((h) => (
                <li key={h.id}>
                  <button type="button" onClick={() => addHit(h)} className="block w-full text-left">
                    {/* eslint-disable-next-line @next/next/no-img-element -- TMDB poster */}
                    <img src={h.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-[2/3] w-full rounded-lg bg-muted object-cover" />
                    <p className="mt-1 truncate text-[12.5px] font-medium">{h.title}</p>
                    <p className="text-[11.5px] text-muted-foreground">{h.subtitle}</p>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-muted-foreground">
              Nichts gefunden.{" "}
              <button type="button" className="underline" onClick={addManual}>
                „{q}“ trotzdem hinzufügen
              </button>
            </p>
          )}
          {notice ? <p className="mt-2 text-[11px] text-muted-foreground">{notice}</p> : null}
        </div>
      ) : null}
      <Tabs value={tab} onValueChange={(v) => setTab(v as keyof typeof STATUS)} className="mb-4">
        <TabsList>
          {(Object.keys(STATUS) as (keyof typeof STATUS)[]).map((s) => (
            <TabsTrigger key={s} value={s} panel={false}>
              {STATUS[s]} <span className="text-muted-foreground">{(items.data ?? []).filter((i) => i.status === s).length}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {items.loading ? (
        <Skeleton className="h-40" />
      ) : list.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.map((it) => {
            const rs = (ratings.data ?? []).filter((r) => r.item_id === it.id);
            const my = rs.find((r) => r.user_id === me.id)?.stars ?? 0;
            const theirs = rs.find((r) => r.user_id !== me.id)?.stars ?? 0;
            return (
              <li key={it.id} className="card-surface flex gap-3 p-3">
                {it.poster_url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- TMDB poster
                  <img src={it.poster_url} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-28 w-[4.7rem] shrink-0 rounded-lg bg-muted object-cover" />
                ) : (
                  <span className="grid h-28 w-[4.7rem] shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                    <Clapperboard />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-medium break-words">{it.title}</p>
                  <p className="text-[12px] text-muted-foreground">{[it.year, it.kind === "tv" ? "Serie" : it.kind === "movie" ? "Film" : null].filter(Boolean).join(" · ")}</p>
                  {it.overview ? <p className="mt-1 line-clamp-2 text-[12.5px] text-muted-foreground">{it.overview}</p> : null}
                  {it.status !== "watched" ? (
                    <div className="mt-2 flex flex-wrap items-center gap-1" role="group" aria-label={`Abstimmung ${it.title}`}>
                      <button type="button" onClick={() => vote(it, 1)} aria-pressed={myVote(it.id) === 1} aria-label="Will ich sehen" className={cn("flex h-7 items-center gap-1 rounded-full border px-2.5 text-[12px]", myVote(it.id) === 1 ? "border-primary bg-primary-soft text-primary-soft-foreground" : "border-border hover:bg-muted")}>
                        <ThumbsUp className="size-3.5" /> ja
                      </button>
                      <button type="button" onClick={() => vote(it, -1)} aria-pressed={myVote(it.id) === -1} aria-label="Eher nicht" className={cn("grid h-7 place-items-center rounded-full border px-2.5", myVote(it.id) === -1 ? "border-border-strong bg-muted" : "border-border hover:bg-muted")}>
                        <ThumbsDown className="size-3.5" />
                      </button>
                      {theirVote(it.id) ? <span className="text-[12px] text-muted-foreground">{partner?.display_name}: {theirVote(it.id) === 1 ? "👍" : "👎"}</span> : null}
                      {myVote(it.id) === 1 && theirVote(it.id) === 1 ? <span className="text-[12px] font-medium text-primary">match ♡</span> : null}
                    </div>
                  ) : null}
                  <div className="mt-2 flex flex-wrap gap-1">
                    {it.link ? (
                      <a href={it.link} target="_blank" rel="noopener noreferrer" className="flex h-7 items-center gap-1 rounded-full bg-charcoal px-2.5 text-[12px] text-white hover:opacity-90">
                        <ExternalLink className="size-3.5" /> {linkLabel(it.link)}
                      </a>
                    ) : null}
                    <button type="button" onClick={() => setLinkFor(it)} className="flex h-7 items-center gap-1 rounded-full border border-border px-2.5 text-[12px] hover:bg-muted">
                      <Link2 className="size-3.5" /> {it.link ? "Link ändern" : "Wo schauen?"}
                    </button>
                    {it.status !== "watched" ? (
                      <button type="button" onClick={() => setNightFor(it)} className="flex h-7 items-center gap-1 rounded-full border border-border px-2.5 text-[12px] hover:bg-muted">
                        <CalendarPlus className="size-3.5" /> Filmabend
                      </button>
                    ) : null}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {(Object.keys(STATUS) as (keyof typeof STATUS)[])
                      .filter((s) => s !== it.status)
                      .map((s) => (
                        <Button key={s} size="sm" variant="soft" className="h-7 px-2 text-[12px]" onClick={() => setStatus(it, s)}>
                          {s === "want" ? "Auf die Liste" : s === "watching" ? "Schauen gerade" : "Gesehen"}
                        </Button>
                      ))}
                    <Button size="icon-sm" variant="ghost" className="size-7" aria-label="Entfernen" onClick={async () => {
                      const { error } = await supabase.from("watch_items").delete().eq("id", it.id);
                      if (error) toast.error(errorMessage(error));
                    }}>
                      <Trash2 />
                    </Button>
                  </div>
                  {it.status === "watched" ? (
                    <div className="mt-2 text-[12.5px]">
                      <div className="flex items-center gap-1">
                        Du:
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button key={n} type="button" aria-label={`${n} Sterne`} onClick={() => rate(it, n)}>
                            <Star className={cn("size-4", n <= my ? "fill-primary text-primary" : "text-muted-foreground")} />
                          </button>
                        ))}
                      </div>
                      <p className="text-muted-foreground">{partner?.display_name ?? "Dein Schatz"}: {theirs ? "★".repeat(theirs) : "noch nicht bewertet"}</p>
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-[14px] text-muted-foreground">Hier ist noch nichts.</p>
      )}

      {loved.length && !recsOff ? (
        <section className="mt-8" aria-labelledby="recs-title">
          <h2 id="recs-title" className="font-display text-[2rem]">mehr davon</h2>
          <p className="text-[13.5px] text-muted-foreground">Ähnliche Titel zu dem, was ihr gut bewertet habt.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {loved.slice(0, 6).map((i) => (
              <Button key={i.id} size="sm" variant={recs?.base === i.title ? "default" : "soft"} onClick={() => void loadRecs(i)}>
                <Sparkles /> wie {i.title}
              </Button>
            ))}
          </div>
          {recs ? (
            <div className="card-surface mt-3 p-3">
              {recs.items.length ? (
                <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {recs.items.map((h) => (
                    <li key={h.id}>
                      <button type="button" disabled={inList.has(h.id)} onClick={() => addHit(h)} className="block w-full text-left disabled:opacity-50" aria-label={`${h.title} auf die Liste`}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- TMDB poster */}
                        <img src={h.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-[2/3] w-full rounded-lg bg-muted object-cover" />
                        <p className="mt-1 truncate text-[12.5px] font-medium">{h.title}</p>
                        <p className="text-[11.5px] text-muted-foreground">{inList.has(h.id) ? "schon auf der Liste" : h.subtitle}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-[14px] text-muted-foreground">TMDB kennt dazu keine Empfehlungen.</p>}
              {recs.notice ? <p className="mt-2 text-[11px] text-muted-foreground">{recs.notice}</p> : null}
            </div>
          ) : null}
        </section>
      ) : null}
      <LinkDialog item={linkFor} onClose={() => setLinkFor(null)} />
      <NightDialog item={nightFor} onClose={() => setNightFor(null)} />
    </PageContainer>
  );
}
