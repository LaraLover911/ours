"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, FolderHeart, Play, Plus, Shuffle, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/app-provider";
import { PrivateImage, PrivateVideo } from "@/components/shared/media";
import { EmptyState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { must, useQuery } from "@/hooks/use-query";
import { useRealtimeRefetch } from "@/hooks/use-realtime-refetch";
import { useNow } from "@/hooks/use-now";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils/dates";
import { errorMessage } from "@/lib/utils/errors";
import type { MemoryWithMedia } from "./memory-editor";

export type StorySlide = { path: string; kind: "image" | "video"; memoryId: string; title: string; date: string | null };

function slidesOf(memories: MemoryWithMedia[]): StorySlide[] {
  return memories.flatMap((m) =>
    m.memory_media
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((x) => ({ path: x.path, kind: x.kind as "image" | "video", memoryId: m.id, title: m.title, date: m.happened_on })),
  );
}

/** Instagram-style story through your own photos and videos. */
export function StoryViewer({ slides, title, onClose, onOpenMemory }: { slides: StorySlide[] | null; title: string; onClose: () => void; onOpenMemory?: (id: string) => void }) {
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const reduce = useReducedMotion();
  const slide = slides?.[index];
  const total = slides?.length ?? 0;

  const next = React.useCallback(() => {
    setProgress(0);
    setIndex((i) => {
      if (i + 1 >= total) {
        onClose();
        return 0;
      }
      return i + 1;
    });
  }, [total, onClose]);
  const prev = () => {
    setProgress(0);
    setIndex((i) => Math.max(0, i - 1));
  };

  // Photos advance after 5 seconds; videos when they end.
  React.useEffect(() => {
    if (!slide || slide.kind !== "image" || paused) return;
    const started = performance.now() - progress * 5000;
    let raf = 0;
    const tick = () => {
      const p = Math.min(1, (performance.now() - started) / 5000);
      setProgress(p);
      if (p >= 1) next();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only when the slide or pause changes
  }, [slide, paused, next]);

  React.useEffect(() => {
    if (!slides) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slides, next]);

  return (
    <Dialog
      open={!!slides}
      onOpenChange={(o) => {
        if (!o) {
          setIndex(0);
          setProgress(0);
          onClose();
        }
      }}
    >
      <DialogContent variant="full" hideClose className="bg-black">
        <DialogTitle className="sr-only">{title}</DialogTitle>
        {slide ? (
          <div className="relative mx-auto flex h-full w-full max-w-md flex-col">
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-20 h-28 bg-gradient-to-b from-black/60 to-transparent" />
            <div className="absolute inset-x-3 top-[max(env(safe-area-inset-top),0.75rem)] z-20 flex gap-1">
              {slides!.map((s, i) => (
                <span key={`${s.path}-${i}`} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                  <span className="block h-full bg-white" style={{ width: `${i < index ? 100 : i === index ? (slide.kind === "image" ? progress * 100 : 100) : 0}%` }} />
                </span>
              ))}
            </div>
            <div className="absolute inset-x-3 top-[max(calc(env(safe-area-inset-top)+1.5rem),2.25rem)] z-20 flex items-center gap-3 text-white">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold">{slide.title}</p>
                <p className="text-[12px] text-white/70">{slide.date ? formatDate(slide.date, { day: "numeric", month: "long", year: "numeric" }) : title}</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Schließen" className="grid size-10 place-items-center rounded-full bg-white/10">
                <X className="size-5" />
              </button>
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={`${slide.path}-${index}`}
                className="absolute inset-0"
                initial={reduce ? false : { opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
              >
                {slide.kind === "video" ? (
                  <PrivateVideo path={slide.path} className="size-full object-contain" autoPlay playsInline onEnded={next} />
                ) : (
                  <PrivateImage path={slide.path} className="size-full bg-black" style={{ objectFit: "contain", objectPosition: "50% 50%" }} alt="" />
                )}
              </motion.div>
            </AnimatePresence>
            <button type="button" aria-label="Zurück" className="absolute inset-y-0 left-0 z-10 w-1/3" onClick={prev} onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)} />
            <button type="button" aria-label="Weiter" className="absolute inset-y-0 right-0 z-10 w-2/3" onClick={next} onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)} />
            {onOpenMemory ? (
              <div className="absolute inset-x-0 bottom-[max(env(safe-area-inset-bottom),1rem)] z-20 flex justify-center">
                <Button size="sm" variant="ghost" className="bg-white/15 text-white hover:bg-white/25" onClick={() => onOpenMemory(slide.memoryId)}>
                  Erinnerung öffnen
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

type Period = "week" | "month";

function startOf(period: Period, now: Date, offset: number) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === "week") {
    const dow = (d.getDay() + 6) % 7; // Monday first
    d.setDate(d.getDate() - dow + offset * 7);
    return d;
  }
  return new Date(d.getFullYear(), d.getMonth() + offset, 1);
}
function endOf(period: Period, start: Date) {
  return period === "week" ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7) : new Date(start.getFullYear(), start.getMonth() + 1, 1);
}
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** "Rückblick": on this day, a random memory, weekly/monthly recaps, favorite photos. */
export function Recap({ memories, onOpen }: { memories: MemoryWithMedia[]; onOpen: (id: string) => void }) {
  const now = useNow(60_000);
  const [period, setPeriod] = React.useState<Period>("week");
  const [offset, setOffset] = React.useState(0);
  const [story, setStory] = React.useState<{ title: string; slides: StorySlide[] } | null>(null);
  if (now === null) return null;
  const today = new Date(now);

  const md = dayKey(today).slice(5);
  const onThisDay = memories.filter((m) => m.happened_on && m.happened_on.slice(5) === md && m.happened_on.slice(0, 4) < String(today.getFullYear()));

  const start = startOf(period, today, offset);
  const end = endOf(period, start);
  const inRange = memories.filter((m) => {
    const d = m.happened_on ?? m.created_at.slice(0, 10);
    return d >= dayKey(start) && d < dayKey(end);
  });
  const media = slidesOf(inRange);
  const photos = media.filter((s) => s.kind === "image").length;
  const videos = media.length - photos;
  const label =
    period === "week"
      ? `${formatDate(start, { day: "numeric", month: "short" })} – ${formatDate(new Date(end.getTime() - 86400000), { day: "numeric", month: "short", year: "numeric" })}`
      : formatDate(start, { month: "long", year: "numeric" });
  const favSlides = slidesOf(memories.filter((m) => m.is_favorite)).filter((s) => s.kind === "image");

  function random() {
    if (!memories.length) return;
    const pick = memories[Math.floor(Math.random() * memories.length)];
    onOpen(pick.id);
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-4 md:grid-cols-2">
        <section className="card-surface p-5" aria-labelledby="otd">
          <p id="otd" className="eyebrow">on this day</p>
          {onThisDay.length ? (
            <ul className="mt-3 grid gap-2">
              {onThisDay.map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => onOpen(m.id)} className="flex w-full items-center gap-3 rounded-xl p-1.5 text-left hover:bg-muted">
                    <Thumb m={m} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{m.title}</span>
                      <span className="text-[12.5px] text-muted-foreground">vor {today.getFullYear() - Number(m.happened_on!.slice(0, 4))} {today.getFullYear() - Number(m.happened_on!.slice(0, 4)) === 1 ? "Jahr" : "Jahren"}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[14px] text-muted-foreground">An einem {formatDate(today, { day: "numeric", month: "long" })} in einem früheren Jahr habt ihr noch nichts festgehalten.</p>
          )}
        </section>
        <section className="card-surface flex flex-col p-5" aria-labelledby="rnd">
          <p id="rnd" className="eyebrow">random memory</p>
          <p className="font-display mt-3 text-[1.8rem] leading-tight">Lasst euch von einer alten Erinnerung überraschen.</p>
          <Button className="mt-auto self-start" variant="soft" onClick={random} disabled={!memories.length}>
            <Shuffle /> Zufällige Erinnerung
          </Button>
        </section>
      </div>

      <section className="card-surface p-5 sm:p-6" aria-labelledby="recap-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">{period === "week" ? "weekly recap" : "monthly recap"}</p>
            <h3 id="recap-title" className="font-display mt-1 text-[2rem] leading-none">{label}</h3>
          </div>
          <div className="flex items-center gap-1">
            <div className="mr-2 flex rounded-full bg-muted p-1" role="radiogroup" aria-label="Zeitraum">
              {(["week", "month"] as const).map((p) => (
                <button key={p} type="button" role="radio" aria-checked={period === p} onClick={() => { setPeriod(p); setOffset(0); }} className={cn("h-8 rounded-full px-3 text-[13px] font-medium", period === p ? "bg-card shadow-sm" : "text-muted-foreground")}>
                  {p === "week" ? "Woche" : "Monat"}
                </button>
              ))}
            </div>
            <Button size="icon-sm" variant="ghost" aria-label="Früher" onClick={() => setOffset((o) => o - 1)}><ChevronLeft /></Button>
            <Button size="icon-sm" variant="ghost" aria-label="Später" disabled={offset >= 0} onClick={() => setOffset((o) => Math.min(0, o + 1))}><ChevronRight /></Button>
          </div>
        </div>
        {inRange.length ? (
          <>
            <p className="mt-3 text-[14.5px] text-muted-foreground">
              {inRange.length} {inRange.length === 1 ? "Erinnerung" : "Erinnerungen"}
              {photos ? ` · ${photos} ${photos === 1 ? "Foto" : "Fotos"}` : ""}
              {videos ? ` · ${videos} ${videos === 1 ? "Video" : "Videos"}` : ""}
            </p>
            {media.length ? (
              <div className="mt-4 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                {media.slice(0, 6).map((s, i) => (
                  <button key={`${s.path}-${i}`} type="button" onClick={() => setStory({ title: label, slides: media.slice(i).concat(media.slice(0, i)) })} className="relative aspect-square overflow-hidden rounded-xl bg-muted" aria-label={`Story ab ${s.title}`}>
                    {s.kind === "video" ? <span className="absolute inset-0 grid place-items-center bg-charcoal text-white"><Play className="size-5" /></span> : <PrivateImage path={s.path} className="absolute inset-0" alt="" />}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2">
              {media.length ? <Button size="sm" onClick={() => setStory({ title: label, slides: media })}><Play /> Als Story ansehen</Button> : null}
              {inRange.slice(0, 4).map((m) => (
                <Button key={m.id} size="sm" variant="ghost" onClick={() => onOpen(m.id)}>{m.title}</Button>
              ))}
            </div>
          </>
        ) : (
          <p className="mt-3 text-[14.5px] text-muted-foreground">In diesem Zeitraum gibt es keine Erinnerungen.</p>
        )}
      </section>

      <section className="card-surface p-5 sm:p-6" aria-labelledby="favs">
        <div className="flex items-center justify-between gap-3">
          <p id="favs" className="eyebrow">favorite photos</p>
          {favSlides.length ? <Button size="sm" variant="soft" onClick={() => setStory({ title: "Lieblingsfotos", slides: favSlides })}><Play /> Story</Button> : null}
        </div>
        {favSlides.length ? (
          <div className="mt-3 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {favSlides.slice(0, 12).map((s, i) => (
              <button key={`${s.path}-${i}`} type="button" onClick={() => setStory({ title: "Lieblingsfotos", slides: favSlides.slice(i).concat(favSlides.slice(0, i)) })} className="relative aspect-square overflow-hidden rounded-xl bg-muted" aria-label={`Foto aus ${s.title}`}>
                <PrivateImage path={s.path} className="absolute inset-0" alt="" />
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-[14px] text-muted-foreground">Markiert Erinnerungen mit dem Herz, dann sammeln sich ihre Fotos hier.</p>
        )}
      </section>

      <StoryViewer slides={story?.slides ?? null} title={story?.title ?? ""} onClose={() => setStory(null)} onOpenMemory={(id) => { setStory(null); onOpen(id); }} />
    </div>
  );
}

function Thumb({ m }: { m: MemoryWithMedia }) {
  const cover = m.memory_media.slice().sort((a, b) => a.position - b.position).find((x) => x.kind === "image");
  return (
    <span className="relative block size-14 shrink-0 overflow-hidden rounded-xl bg-primary-soft">
      {cover ? <PrivateImage path={cover.path} className="absolute inset-0" alt="" /> : null}
    </span>
  );
}

type Collection = { id: string; name: string; emoji: string | null; created_by: string; items: { memory_id: string }[] };

export function useCollections() {
  const { supabase } = useApp();
  const q = useQuery(async () => must(await supabase.from("memory_collections").select("id, name, emoji, created_by, items:memory_collection_items(memory_id)").order("created_at", { ascending: false })) as Collection[], [supabase]);
  useRealtimeRefetch(["memory_collections", "memory_collection_items"], q.refetch, "collections");
  return q;
}

/** "Sammlungen": your own groupings of memories, each playable as a story. */
export function Collections({ memories, onOpen }: { memories: MemoryWithMedia[]; onOpen: (id: string) => void }) {
  const { supabase } = useApp();
  const cols = useCollections();
  const [name, setName] = React.useState("");
  const [emoji, setEmoji] = React.useState("💞");
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [story, setStory] = React.useState<{ title: string; slides: StorySlide[] } | null>(null);
  const byId = new Map(memories.map((m) => [m.id, m]));
  const open = cols.data?.find((c) => c.id === openId) ?? null;
  const openMemories = open ? open.items.map((i) => byId.get(i.memory_id)).filter((m): m is MemoryWithMedia => !!m) : [];

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const { error } = await supabase.from("memory_collections").insert({ name: name.trim(), emoji });
    if (error) return toast.error(errorMessage(error));
    setName("");
    void cols.refetch();
  }

  return (
    <div className="grid gap-5">
      <form onSubmit={create} className="card-surface flex flex-wrap items-center gap-2 p-4">
        <select aria-label="Symbol" value={emoji} onChange={(e) => setEmoji(e.target.value)} className="h-10 rounded-xl border border-border bg-card px-2 text-lg">
          {["💞", "✈️", "☀️", "🎄", "🍝", "🎉", "🌊", "🏔️", "📸", "🌸"].map((x) => <option key={x}>{x}</option>)}
        </select>
        <Input value={name} onChange={(e) => setName(e.target.value.slice(0, 60))} placeholder="Neue Sammlung, z. B. Urlaub 2026" aria-label="Name der Sammlung" className="min-w-0 flex-1" />
        <Button type="submit" disabled={!name.trim()}><Plus /> Anlegen</Button>
      </form>
      {cols.data?.length ? (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {cols.data.map((c) => {
            const ms = c.items.map((i) => byId.get(i.memory_id)).filter((m): m is MemoryWithMedia => !!m);
            const cover = slidesOf(ms).find((s) => s.kind === "image");
            return (
              <li key={c.id}>
                <button type="button" onClick={() => setOpenId(c.id)} className="card-surface group block w-full overflow-hidden text-left">
                  <span className="relative block aspect-[4/3] bg-[radial-gradient(90%_80%_at_30%_20%,var(--primary-soft),var(--muted))]">
                    {cover ? <PrivateImage path={cover.path} className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.04]" alt="" /> : <span className="absolute inset-0 grid place-items-center text-5xl">{c.emoji ?? "💞"}</span>}
                  </span>
                  <span className="block p-3">
                    <span className="block truncate font-medium">{c.emoji ? `${c.emoji} ` : ""}{c.name}</span>
                    <span className="text-[12.5px] text-muted-foreground">{ms.length} {ms.length === 1 ? "Erinnerung" : "Erinnerungen"}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : cols.loading ? null : (
        <EmptyState icon={<FolderHeart className="size-7" />} title="no collections yet" description="Fasst Erinnerungen zusammen, zum Beispiel eine Reise oder einen Sommer. In jeder Erinnerung gibt es dafür „Zu Sammlung“." />
      )}

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpenId(null)}>
        <DialogContent className="sm:w-[min(44rem,calc(100vw-2rem))]">
          {open ? (
            <>
              <DialogHeader>
                <DialogTitle>{open.emoji ? `${open.emoji} ` : ""}{open.name}</DialogTitle>
                <DialogDescription>{openMemories.length} {openMemories.length === 1 ? "Erinnerung" : "Erinnerungen"}</DialogDescription>
              </DialogHeader>
              <DialogBody>
                <div className="flex flex-wrap gap-2">
                  {slidesOf(openMemories).length ? <Button size="sm" onClick={() => setStory({ title: open.name, slides: slidesOf(openMemories) })}><Play /> Als Story ansehen</Button> : null}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-danger"
                    onClick={async () => {
                      if (!window.confirm(`Sammlung „${open.name}“ löschen? Die Erinnerungen bleiben erhalten.`)) return;
                      const { error } = await supabase.from("memory_collections").delete().eq("id", open.id);
                      if (error) return toast.error(errorMessage(error));
                      setOpenId(null);
                      void cols.refetch();
                    }}
                  >
                    <Trash2 /> Sammlung löschen
                  </Button>
                </div>
                {openMemories.length ? (
                  <ul className="mt-4 grid gap-1">
                    {openMemories.map((m) => (
                      <li key={m.id} className="flex items-center gap-3">
                        <button type="button" onClick={() => { setOpenId(null); onOpen(m.id); }} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1.5 text-left hover:bg-muted">
                          <Thumb m={m} />
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{m.title}</span>
                            <span className="text-[12.5px] text-muted-foreground">{m.happened_on ? formatDate(m.happened_on) : "ohne Datum"}</span>
                          </span>
                        </button>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label="Aus Sammlung entfernen"
                          onClick={async () => {
                            const { error } = await supabase.from("memory_collection_items").delete().eq("collection_id", open.id).eq("memory_id", m.id);
                            if (error) return toast.error(errorMessage(error));
                            void cols.refetch();
                          }}
                        >
                          <X />
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-[14px] text-muted-foreground">Noch leer. Öffne eine Erinnerung und tippe auf „Zu Sammlung“.</p>
                )}
              </DialogBody>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
      <StoryViewer slides={story?.slides ?? null} title={story?.title ?? ""} onClose={() => setStory(null)} onOpenMemory={(id) => { setStory(null); onOpen(id); }} />
    </div>
  );
}

/** In a memory: put it into one or more collections. */
export function AddToCollection({ memoryId }: { memoryId: string }) {
  const { supabase } = useApp();
  const cols = useCollections();
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}><FolderHeart /> Zu Sammlung</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Zu Sammlung</DialogTitle>
            <DialogDescription>Neue Sammlungen legt ihr unter Erinnerungen › Sammlungen an.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            {cols.data?.length ? (
              <ul className="grid gap-1">
                {cols.data.map((c) => {
                  const inIt = c.items.some((i) => i.memory_id === memoryId);
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        aria-pressed={inIt}
                        onClick={async () => {
                          const { error } = inIt
                            ? await supabase.from("memory_collection_items").delete().eq("collection_id", c.id).eq("memory_id", memoryId)
                            : await supabase.from("memory_collection_items").insert({ collection_id: c.id, memory_id: memoryId });
                          if (error) return toast.error(errorMessage(error));
                          void cols.refetch();
                        }}
                        className={cn("flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left", inIt ? "border-primary bg-primary-soft" : "border-border hover:bg-muted")}
                      >
                        <span>{c.emoji ? `${c.emoji} ` : ""}{c.name}</span>
                        <span className="text-[12.5px] text-muted-foreground">{inIt ? "drin ✓" : "hinzufügen"}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-[14px] text-muted-foreground">Noch keine Sammlung angelegt.</p>
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}
