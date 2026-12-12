"use client";

import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Heart,
  Image as ImageIcon,
  Play,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

interface VideoTourPlayerProps {
  photos: string[];
  videoUrl?: string;
  durationSec?: number;
  title: string;
  monthlyRentInr: number;
  roomTypeLabel: string;
  bhkType: string;
  onSendPhotoReply?: (photoIndex: number, comment: string) => void;
}

export function VideoTourPlayer({
  photos,
  videoUrl,
  durationSec = 52,
  title,
  monthlyRentInr,
  roomTypeLabel,
  bhkType,
  onSendPhotoReply,
}: VideoTourPlayerProps) {
  const [mode, setMode] = useState<"photos" | "video">("photos");
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [muted, setMuted] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState("");

  const openPhotoReply = () => {
    setReplyText(
      `Love photo ${activePhotoIdx + 1} of "${title}" — when is a good time to visit?`
    );
    setReplyOpen(true);
  };

  const handlePhotoReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !onSendPhotoReply) return;
    onSendPhotoReply(activePhotoIdx, replyText.trim());
    setReplyOpen(false);
    setReplyText("");
  };

  const prevPhoto = () => {
    setActivePhotoIdx((idx) => (idx - 1 + photos.length) % photos.length);
  };

  const nextPhoto = () => {
    setActivePhotoIdx((idx) => (idx + 1) % photos.length);
  };

  return (
    <div className="space-y-2">
      <div className="relative rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-200">
        {/* Top-left toggle pill: Photos vs 60s Raw Walkthrough */}
        <div className="absolute top-3 left-3 z-20 flex items-center gap-1 bg-zinc-950/70 backdrop-blur-md p-1 rounded-full border border-white/15">
          <button
            type="button"
            onClick={() => setMode("photos")}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
              mode === "photos"
                ? "bg-white text-zinc-900"
                : "text-white/85 hover:text-white"
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Photos ({photos.length})</span>
          </button>
          {videoUrl && (
            <button
              type="button"
              onClick={() => {
                setReplyOpen(false);
                setMode("video");
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                mode === "video"
                  ? "bg-[#E85D4A] text-white"
                  : "text-white/85 hover:text-white"
              }`}
            >
              <Film className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{durationSec}s Video Tour</span>
            </button>
          )}
        </div>

        {/* Top-right photo dots indicator */}
        {mode === "photos" && photos.length > 1 && (
          <div className="absolute top-3.5 right-3 z-20 flex items-center gap-1.5 bg-zinc-950/60 backdrop-blur-md px-2.5 py-1.5 rounded-full border border-white/15">
            {photos.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`View photo ${idx + 1}`}
                onClick={() => setActivePhotoIdx(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === activePhotoIdx
                    ? "w-5 bg-white"
                    : "w-1.5 bg-white/55 hover:bg-white/90"
                }`}
              />
            ))}
          </div>
        )}

        {mode === "photos" || !videoUrl ? (
          <div className="relative aspect-[4/3] w-full bg-zinc-200">
            <img
              src={photos[activePhotoIdx] || photos[0]}
              alt={`${title} photo ${activePhotoIdx + 1}`}
              className="w-full h-full object-cover"
            />

            {/* Bottom readability gradient */}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 via-black/25 to-transparent"
              aria-hidden="true"
            />

            {/* Optional Prev/Next chevrons on hover/tap */}
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevPhoto}
                  aria-label="Previous photo"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-zinc-950/50 hover:bg-zinc-950/75 text-white flex items-center justify-center backdrop-blur-xs transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={nextPhoto}
                  aria-label="Next photo"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-zinc-950/50 hover:bg-zinc-950/75 text-white flex items-center justify-center backdrop-blur-xs transition-colors"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            )}

            {/* Upgrade 1: Above-the-Fold Bottom-Left Dark-Glass Rent + Room Type + BHK Pill */}
            <div className="absolute bottom-3 left-3 z-20 max-w-[72%] px-3 py-1.5 rounded-xl bg-zinc-950/75 backdrop-blur-md border border-white/15 text-white shadow-md">
              <span className="text-xs sm:text-[13px] font-extrabold tracking-tight">
                ₹{monthlyRentInr.toLocaleString("en-IN")}/mo · {roomTypeLabel} ·{" "}
                {bhkType}
              </span>
            </div>

            {/* Upgrade 4: Bottom-Right Per-Photo Heart/Reply Button */}
            {onSendPhotoReply && (
              <button
                type="button"
                onClick={openPhotoReply}
                aria-label={`Like and reply to room photo ${activePhotoIdx + 1}`}
                className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-2 min-h-10 rounded-full bg-white/95 hover:bg-[#FFF1EF] text-[#E85D4A] border border-zinc-200/80 shadow-md text-xs font-bold transition-colors"
              >
                <Heart className="w-4 h-4 fill-current" aria-hidden="true" />
                <span className="hidden sm:inline">Like &amp; Reply</span>
              </button>
            )}
          </div>
        ) : (
          <div className="relative aspect-[4/3] w-full bg-zinc-950">
            {!videoFailed ? (
              <>
                <video
                  src={videoUrl}
                  controls
                  playsInline
                  muted={muted}
                  preload="metadata"
                  onError={() => setVideoFailed(true)}
                  className="w-full h-full object-cover"
                >
                  <track
                    kind="captions"
                    srcLang="en"
                    label="English"
                    default
                  />
                </video>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? "Unmute walkthrough" : "Mute walkthrough"}
                  className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-zinc-950/70 text-white flex items-center justify-center border border-white/15"
                >
                  {muted ? (
                    <VolumeX className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-white p-6 text-center bg-gradient-to-br from-zinc-900 to-zinc-800">
                <Play
                  className="w-10 h-10 text-[#E85D4A] mb-2"
                  aria-hidden="true"
                />
                <p className="text-sm font-bold">
                  {durationSec}s Unedited Flat Walkthrough
                </p>
                <p className="text-xs text-zinc-300 mt-1 max-w-xs">
                  Covers Living Hall → Balcony → Vacant Bedroom → Attached
                  Washroom → Kitchen setup.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Inline Photo Reply Composer */}
      {replyOpen && (
        <form
          onSubmit={handlePhotoReplySubmit}
          className="rounded-2xl bg-[#FFF1EF]/70 border border-[#F9C6BE] p-3 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#B93927]">
              Replying to: Room Photo {activePhotoIdx + 1} ({title})
            </span>
            <button
              type="button"
              onClick={() => setReplyOpen(false)}
              aria-label="Close photo reply"
              className="text-zinc-500 hover:text-zinc-900 p-1 rounded-full"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="flex gap-2">
            <label htmlFor={`photo-reply-${activePhotoIdx}`} className="visually-hidden">
              Icebreaker note for photo {activePhotoIdx + 1}
            </label>
            <input
              id={`photo-reply-${activePhotoIdx}`}
              type="text"
              required
              autoFocus
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Add a quick note about this room..."
              className="flex-1 h-10 rounded-xl border border-zinc-200 bg-white px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E85D4A]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3.5 h-10 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-xs font-bold shrink-0"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Send Like</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
