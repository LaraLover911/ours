"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Archive, ArchiveRestore, X } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { HeartGlyph } from "@/components/shared/heart";
import { PrivateImage, PrivateVideo } from "@/components/shared/media";
import { VoicePlayer } from "@/components/chat/voice";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils/dates";
import type { Surprise } from "@/types/app";
import { GiftBox } from "./gift-box";

export const GIFTS: Record<string, { emoji: string; label: string }> = {
  rose: { emoji: "🌹", label: "Eine Rose" },
  bouquet: { emoji: "💐", label: "Ein Blumenstrauß" },
  teddy: { emoji: "🧸", label: "Ein Teddy" },
  chocolate: { emoji: "🍫", label: "Schokolade" },
  cake: { emoji: "🍰", label: "Ein Stück Kuchen" },
  coffee: { emoji: "☕", label: "Ein Kaffee" },
  star: { emoji: "⭐", label: "Ein Stern" },
  moon: { emoji: "🌙", label: "Der Mond" },
  balloon: { emoji: "🎈", label: "Ein Ballon" },
  sun: { emoji: "☀️", label: "Ein bisschen Sonne" },
};

export const REVEALS = [
  { id: "box", label: "Geschenkbox", emoji: "🎁" },
  { id: "envelope", label: "Briefumschlag", emoji: "💌" },
  { id: "confetti", label: "Konfetti", emoji: "🎉" },
  { id: "stars", label: "Sternenhimmel", emoji: "✨" },
] as const;

const CONFETTI = ["#ff6fa0", "#ffd166", "#8a5cff", "#4cc9f0", "#f3dde5", "#6f293e"];

function isVideo(path: string) {
  return /\.(mp4|mov|webm|m4v)$/i.test(path);
}

/** The big moment: a drop opens full screen in the style its author chose. */
export function DropReveal({ surprise, onClose, onArchive }: { surprise: Surprise | null; onClose: () => void; onArchive?: (s: Surprise, archived: boolean) => void }) {
  const { supabase, me, nameOf } = useApp();
  const reduce = useReducedMotion();
  const [stage, setStage] = React.useState<{ id: string; open: boolean } | null>(null);
  const open = !!surprise && stage?.id === surprise.id && stage.open;
  const style = surprise?.kind === "hidden" ? "envelope" : (surprise?.reveal ?? "box");

  React.useEffect(() => {
    if (!surprise) return;
    if (!surprise.opened_at && surprise.recipient_id === me.id) void supabase.rpc("mark_surprise_opened", { surprise_id: surprise.id }).then();
    const t = window.setTimeout(() => setStage({ id: surprise.id, open: true }), reduce ? 0 : style === "box" ? 1100 : style === "envelope" ? 1300 : 700);
    return () => window.clearTimeout(t);
  }, [surprise, supabase, me.id, reduce, style]);

  const media = surprise ? [...(surprise.image_path ? [surprise.image_path] : []), ...surprise.media_paths] : [];
  const gift = surprise?.gift ? GIFTS[surprise.gift] : null;
  const dark = style === "stars";

  return (
    <Dialog open={!!surprise} onOpenChange={(o) => !o && onClose()}>
      <DialogContent variant="full" hideClose className={cn("overflow-hidden", dark ? "bg-[radial-gradient(120%_90%_at_50%_0%,#2b2140,#0f0b1a_70%)]" : "bg-[radial-gradient(120%_90%_at_50%_0%,var(--primary-soft),var(--background)_70%)] text-foreground")}>
        <DialogTitle className="sr-only">{surprise?.title ?? "Überraschung"}</DialogTitle>
        {surprise ? (
          <>
            <button
              type="button"
              onClick={onClose}
              aria-label="Schließen"
              className={cn("absolute top-[max(env(safe-area-inset-top),1rem)] right-4 z-20 grid size-11 place-items-center rounded-full backdrop-blur", dark ? "bg-white/10 text-white" : "bg-card/80 text-foreground shadow-sm")}
            >
              <X className="size-5" />
            </button>

            {/* Backdrop effects */}
            {!reduce && style === "stars" ? <Stars /> : null}
            {!reduce && style === "confetti" && open ? <Confetti /> : null}
            {!reduce && open && (style === "box" || style === "envelope") ? <HeartBurst /> : null}

            <div data-lenis-prevent className="relative z-10 h-full overflow-y-auto overscroll-contain px-5 pt-[max(env(safe-area-inset-top),3.5rem)] pb-[max(env(safe-area-inset-bottom),2rem)]">
              <div className="mx-auto flex min-h-full max-w-lg flex-col items-center justify-center text-center">
                {/* The wrapping */}
                <AnimatePresence>
                  {!open && style === "box" ? (
                    <motion.div key="box" className="w-52" exit={{ y: 60, scale: 0.7, opacity: 0, transition: { duration: 0.45 } }} animate={reduce ? undefined : { rotate: [0, -5, 5, -4, 4, -2, 0] }} transition={{ duration: 0.9 }}>
                      <GiftBox wrap={surprise.wrap} />
                    </motion.div>
                  ) : null}
                  {!open && style === "envelope" ? (
                    <motion.div key="env" exit={{ y: 80, opacity: 0, transition: { duration: 0.45 } }}>
                      <Envelope />
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                {open ? (
                  <motion.div
                    initial={reduce ? false : { opacity: 0, y: 36, scale: 0.94, filter: "blur(6px)" }}
                    animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                    transition={{ type: "spring", stiffness: 120, damping: 18 }}
                    className="w-full"
                  >
                    {gift ? (
                      <motion.div
                        className="relative mx-auto mb-4 grid size-36 place-items-center"
                        initial={reduce ? false : { scale: 0.3, rotate: -20 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.1 }}
                      >
                        <span aria-hidden className={cn("absolute inset-0 rounded-full blur-2xl", dark ? "bg-[#ffd166]/30" : "bg-primary/20")} />
                        <span className="relative text-[88px] leading-none drop-shadow-[0_10px_20px_rgba(0,0,0,0.18)]" role="img" aria-label={gift.label}>{gift.emoji}</span>
                      </motion.div>
                    ) : null}
                    <p className={cn("eyebrow", dark && "!text-white/70")}>
                      {gift ? `${gift.label} · ` : ""}von {nameOf(surprise.author_id)}, für dich
                    </p>
                    <h2 className="font-display mt-2 text-[3rem] leading-[0.95] text-balance sm:text-6xl">{surprise.title}</h2>
                    {surprise.body.trim() ? <p className={cn("mx-auto mt-5 max-w-md text-[17px] leading-relaxed whitespace-pre-wrap", dark ? "text-white/90" : "")}>{surprise.body}</p> : null}
                    {surprise.voice_path ? (
                      <div className={cn("mx-auto mt-6 w-full max-w-sm rounded-2xl p-3", dark ? "bg-white/10" : "bg-card shadow-sm")}>
                        <VoicePlayer path={surprise.voice_path} duration={(surprise.voice_ms ?? 0) / 1000} mine={dark} />
                      </div>
                    ) : null}
                    {media.length ? (
                      <div className={cn("mt-6 grid gap-2", media.length === 1 ? "grid-cols-1" : "grid-cols-2")}>
                        {media.map((p, i) => (
                          <motion.div
                            key={p}
                            initial={reduce ? false : { opacity: 0, y: 20, rotate: i % 2 ? 2 : -2 }}
                            animate={{ opacity: 1, y: 0, rotate: 0 }}
                            transition={{ delay: 0.25 + i * 0.08, type: "spring", stiffness: 140, damping: 16 }}
                            className={cn("overflow-hidden rounded-2xl bg-black/5", media.length === 1 ? "aspect-[4/5]" : "aspect-square", media.length === 3 && i === 0 && "col-span-2 aspect-[16/10]")}
                          >
                            {isVideo(p) ? <PrivateVideo path={p} className="size-full object-cover" controls playsInline /> : <PrivateImage path={p} className="size-full" alt="" />}
                          </motion.div>
                        ))}
                      </div>
                    ) : null}
                    <p className={cn("mt-6 text-[12.5px]", dark ? "text-white/55" : "text-muted-foreground")}>
                      {formatDate(surprise.reveal_at, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
                    </p>
                    {onArchive && surprise.recipient_id === me.id ? (
                      <Button variant={dark ? "ghost" : "soft"} size="sm" className={cn("mt-4", dark && "text-white hover:bg-white/10")} onClick={() => onArchive(surprise, !surprise.archived_at)}>
                        {surprise.archived_at ? <ArchiveRestore /> : <Archive />}
                        {surprise.archived_at ? "Zurück zu „Für mich“" : "Ins Archiv"}
                      </Button>
                    ) : null}
                  </motion.div>
                ) : null}
              </div>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function Envelope() {
  return (
    <div className="relative h-44 w-64 [perspective:800px]">
      <div className="absolute inset-0 rounded-xl bg-[#f3dde5] shadow-[0_24px_48px_-20px_rgba(111,41,62,0.45)]" />
      <motion.div
        className="absolute inset-x-6 top-6 bottom-4 rounded-md bg-white shadow-sm"
        initial={{ y: 0 }}
        animate={{ y: -70 }}
        transition={{ delay: 0.6, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mx-auto mt-5 h-1.5 w-28 rounded-full bg-[#6f293e]/20" />
        <div className="mx-auto mt-2 h-1.5 w-20 rounded-full bg-[#6f293e]/15" />
      </motion.div>
      <div className="absolute inset-0 rounded-xl bg-[linear-gradient(to_top_right,#f6e6ec_50%,transparent_50%),linear-gradient(to_top_left,#f6e6ec_50%,transparent_50%)] [background-position:left,right] [background-repeat:no-repeat] [background-size:51%_100%]" />
      <motion.div
        className="absolute inset-x-0 top-0 h-[55%] origin-top [clip-path:polygon(0_0,100%_0,50%_100%)] bg-[#e8c5d2]"
        initial={{ rotateX: 0 }}
        animate={{ rotateX: 180 }}
        transition={{ delay: 0.15, duration: 0.5, ease: "easeInOut" }}
        style={{ backfaceVisibility: "hidden" }}
      />
      <motion.span className="absolute top-[42%] left-1/2 -translate-x-1/2 text-[#6f293e]" animate={{ scale: [1, 1.2, 0], opacity: [1, 1, 0] }} transition={{ duration: 0.35 }}>
        <HeartGlyph className="size-7" />
      </motion.span>
    </div>
  );
}

function HeartBurst() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-0">
      {Array.from({ length: 16 }).map((_, i) => (
        <motion.span
          key={i}
          className="absolute top-[38%] left-1/2 text-primary"
          initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
          animate={{ x: Math.cos((i / 16) * Math.PI * 2) * (120 + (i % 3) * 40), y: Math.sin((i / 16) * Math.PI * 2) * (90 + (i % 4) * 26) - 40, opacity: 0, scale: 1, rotate: i * 25 }}
          transition={{ duration: 1.4, ease: "easeOut" }}
        >
          <HeartGlyph className={i % 2 ? "size-3" : "size-5"} />
        </motion.span>
      ))}
    </div>
  );
}

function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {Array.from({ length: 48 }).map((_, i) => {
        const left = (i * 37) % 100;
        const delay = (i % 12) * 0.05;
        return (
          <motion.span
            key={i}
            className="absolute -top-6 block rounded-[2px]"
            style={{ left: `${left}%`, width: 7 + (i % 3) * 3, height: 10 + (i % 4) * 3, background: CONFETTI[i % CONFETTI.length] }}
            initial={{ y: -40, rotate: 0, opacity: 1 }}
            animate={{ y: "110vh", rotate: 360 + i * 40, x: ((i % 5) - 2) * 30, opacity: [1, 1, 0.8] }}
            transition={{ duration: 2.4 + (i % 5) * 0.35, delay, ease: [0.3, 0.6, 0.6, 1] }}
          />
        );
      })}
    </div>
  );
}

function Stars() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {Array.from({ length: 60 }).map((_, i) => (
        <motion.span
          key={i}
          className="absolute block rounded-full bg-white"
          style={{ left: `${(i * 53) % 100}%`, top: `${(i * 29) % 100}%`, width: i % 7 === 0 ? 3 : 2, height: i % 7 === 0 ? 3 : 2 }}
          animate={{ opacity: [0.15, 0.9, 0.15] }}
          transition={{ duration: 2 + (i % 5) * 0.6, repeat: Infinity, delay: (i % 10) * 0.2 }}
        />
      ))}
      <motion.span
        className="absolute top-[12%] left-[10%] block h-[2px] w-28 rounded-full bg-gradient-to-r from-transparent via-white to-white"
        initial={{ x: -80, y: -20, opacity: 0, rotate: 18 }}
        animate={{ x: 380, y: 110, opacity: [0, 1, 0] }}
        transition={{ duration: 1.2, delay: 0.3, ease: "easeOut" }}
      />
    </div>
  );
}
