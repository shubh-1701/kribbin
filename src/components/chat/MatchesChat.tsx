"use client";

import React, { useState } from "react";
import {
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  Send,
  Video,
} from "lucide-react";
import {
  createDefaultMoveInChecklist,
  useKribbin,
} from "@/components/KribbinProvider";
import { Dialog } from "@/components/ui/Dialog";
import { MoveInChecklistDrawer } from "@/components/chat/MoveInChecklistDrawer";

const DAY_OPTIONS = [
  "Sat, 13 Dec",
  "Sun, 14 Dec",
  "Mon, 15 Dec",
  "Tue, 16 Dec",
  "Wed, 17 Dec",
];

const TIME_OPTIONS = [
  "10:30 AM",
  "11:30 AM",
  "2:00 PM",
  "4:30 PM",
  "6:30 PM",
  "8:00 PM",
];

export function MatchesChat() {
  const {
    currentUser,
    matches,
    sendMessage,
    confirmVisitSlot,
    toggleChecklistItem,
  } = useKribbin();
  const [selectedMatchId, setSelectedMatchId] = useState<string>(
    matches[0]?.id ?? ""
  );
  const [draft, setDraft] = useState("");
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [showChecklist, setShowChecklist] = useState(false);

  // 2-slot scheduler form state
  const [tourMode, setTourMode] = useState<"in_person" | "video_tour">(
    "video_tour"
  );
  const [slot1Date, setSlot1Date] = useState("Sat, 13 Dec");
  const [slot1Time, setSlot1Time] = useState("11:30 AM");
  const [slot2Date, setSlot2Date] = useState("Sun, 14 Dec");
  const [slot2Time, setSlot2Time] = useState("4:30 PM");

  const activeMatch =
    matches.find((m) => m.id === selectedMatchId) ?? matches[0];

  const checklistItems =
    activeMatch?.move_in_checklist ??
    createDefaultMoveInChecklist(
      Boolean(activeMatch?.partner.verification.linkedin_verified)
    );
  const checklistDoneCount = checklistItems.filter((i) => i.completed).length;

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMatch || !draft.trim()) return;
    sendMessage(activeMatch.id, draft.trim(), "text");
    setDraft("");
  };

  const handleProposeVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMatch) return;
    sendMessage(
      activeMatch.id,
      tourMode === "video_tour"
        ? "Proposed 2 slots for a Live Video Walkthrough"
        : "Proposed 2 slots for an In-Person Visit",
      "visit_invite",
      {
        tour_mode: tourMode,
        proposed_slots: [
          { date_label: slot1Date, time_slot: slot1Time },
          { date_label: slot2Date, time_slot: slot2Time },
        ],
        locality:
          activeMatch.listing?.locality ?? activeMatch.partner.locality,
        status: "pending",
      }
    );
    setShowVisitModal(false);
  };

  if (!activeMatch) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-zinc-200 p-8 text-center">
        <h1 className="text-lg font-extrabold text-zinc-900">
          No matches yet
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          Like a prompt or room on the Discover feed to unlock real-time chat.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-[280px_1fr] gap-4">
      {/* Match Thread Sidebar */}
      <aside className="bg-white rounded-2xl border border-zinc-200 p-3 space-y-2 h-fit">
        <h1 className="text-sm font-extrabold text-zinc-900 px-2 py-1">
          Matches ({matches.length})
        </h1>
        <div className="space-y-1.5">
          {matches.map((match) => {
            const isSelected = match.id === activeMatch.id;
            const lastMsg = match.messages[match.messages.length - 1];
            return (
              <button
                key={match.id}
                type="button"
                onClick={() => setSelectedMatchId(match.id)}
                className={`w-full text-left rounded-xl p-2.5 flex items-center gap-3 transition-colors ${
                  isSelected
                    ? "bg-[#FFF1EF] border border-[#F9C6BE]"
                    : "hover:bg-zinc-50 border border-transparent"
                }`}
              >
                <img
                  src={match.partner.avatar_url}
                  alt={match.partner.full_name}
                  className="w-11 h-11 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-zinc-900 truncate">
                      {match.partner.full_name}
                    </span>
                    <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full">
                      {match.compatibility_score}%
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                    {lastMsg?.body ?? match.seed_icebreaker_comment}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Active Chat Panel */}
      <section
        aria-label="Conversation"
        className="bg-white rounded-2xl border border-zinc-200 flex flex-col min-h-[70dvh] overflow-hidden shadow-2xs"
      >
        {/* Chat Header */}
        <div className="p-4 border-b border-zinc-100 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3">
            <img
              src={activeMatch.partner.avatar_url}
              alt={activeMatch.partner.full_name}
              className="w-10 h-10 rounded-xl object-cover"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-extrabold text-zinc-900">
                  {activeMatch.partner.full_name}
                </h2>
                {activeMatch.partner.verification.linkedin_verified && (
                  <BadgeCheck
                    className="w-4 h-4 text-emerald-600"
                    aria-hidden="true"
                  />
                )}
              </div>
              <p className="text-[11px] text-zinc-500">
                {activeMatch.partner.verification.linkedin_company_or_college} ·{" "}
                {activeMatch.partner.locality} ·{" "}
                <span className="font-bold text-emerald-700">
                  {activeMatch.compatibility_score}% Match
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Move-In Checklist Header Toggle */}
            <button
              type="button"
              onClick={() => setShowChecklist(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-10 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold transition-colors"
            >
              <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
              <span>Move-In Checklist</span>
              <span className="px-1.5 py-0.2 rounded-full bg-white text-emerald-700 text-[10px] font-extrabold border border-emerald-200">
                {checklistDoneCount}/{checklistItems.length}
              </span>
            </button>

            {/* 1-Tap Visit / Video Tour Scheduler Toolbar Button */}
            <button
              type="button"
              onClick={() => setShowVisitModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold transition-colors"
            >
              <CalendarClock
                className="w-4 h-4 text-[#E85D4A]"
                aria-hidden="true"
              />
              <span>Schedule Visit / Video Tour</span>
            </button>
          </div>
        </div>

        {/* Seeded Prompt Context Card */}
        <div className="px-4 pt-3">
          <div className="rounded-xl bg-[#FAFAFA] border border-zinc-200/90 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Matched on prompt · {activeMatch.seed_prompt_question}
            </p>
            <p className="text-xs font-semibold text-zinc-800 mt-1">
              “{activeMatch.seed_prompt_answer}”
            </p>
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 p-4 space-y-3 scrollable-region">
          {activeMatch.messages.map((msg) => {
            const isMine = msg.sender_id === currentUser.id;

            if (
              msg.message_type === "visit_request" ||
              msg.message_type === "visit_invite" ||
              msg.message_type === "visit_confirmed"
            ) {
              const confirmed = msg.message_type === "visit_confirmed";
              const slots = msg.metadata?.proposed_slots ?? (
                msg.metadata?.date_label && msg.metadata?.time_slot
                  ? [
                      {
                        date_label: msg.metadata.date_label,
                        time_slot: msg.metadata.time_slot,
                      },
                    ]
                  : []
              );

              return (
                <div
                  key={msg.id}
                  className="mx-auto max-w-md rounded-2xl border border-zinc-200 bg-gradient-to-br from-white to-emerald-50/40 p-3.5 shadow-2xs space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-900">
                      {msg.metadata?.tour_mode === "video_tour" ? (
                        <Video
                          className="w-4 h-4 text-[#E85D4A]"
                          aria-hidden="true"
                        />
                      ) : (
                        <MapPin
                          className="w-4 h-4 text-[#E85D4A]"
                          aria-hidden="true"
                        />
                      )}
                      {msg.metadata?.tour_mode === "video_tour"
                        ? "Live Video Walkthrough"
                        : "In-Person Flat Visit"}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        confirmed
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {confirmed ? "Slot Accepted ✓" : "Pick a Slot"}
                    </span>
                  </div>

                  {msg.metadata?.locality && (
                    <p className="text-[11px] text-zinc-500">
                      Location: <strong className="text-zinc-800">{msg.metadata.locality}</strong>
                    </p>
                  )}

                  <div className="space-y-1.5">
                    {slots.map((slot, idx) => {
                      const isAcceptedSlot =
                        confirmed &&
                        (msg.metadata?.accepted_slot_index ?? 0) === idx;
                      return (
                        <div
                          key={`${slot.date_label}-${slot.time_slot}-${idx}`}
                          className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                            isAcceptedSlot
                              ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                              : confirmed
                                ? "bg-zinc-50 border-zinc-200/70 text-zinc-400"
                                : "bg-white border-zinc-200 text-zinc-800"
                          }`}
                        >
                          <div>
                            <span className="text-[10px] font-bold uppercase text-zinc-400 mr-1.5">
                              Option {idx + 1}:
                            </span>
                            <strong className="font-bold">
                              {slot.date_label}
                            </strong>{" "}
                            at <strong>{slot.time_slot}</strong>
                          </div>

                          {!confirmed ? (
                            <button
                              type="button"
                              onClick={() =>
                                confirmVisitSlot(activeMatch.id, msg.id, idx)
                              }
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shrink-0"
                            >
                              Accept Slot
                            </button>
                          ) : (
                            isAcceptedSlot && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 shrink-0">
                                <CheckCircle2
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                Confirmed
                              </span>
                            )
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`flex ${isMine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    isMine
                      ? "bg-[#E85D4A] text-white rounded-br-sm"
                      : "bg-zinc-100 text-zinc-900 rounded-bl-sm"
                  }`}
                >
                  {msg.body}
                </div>
              </div>
            );
          })}
        </div>

        {/* Message Composer */}
        <form
          onSubmit={handleSendText}
          className="p-3 border-t border-zinc-100 bg-white flex items-center gap-2"
        >
          <label htmlFor="chat-input" className="visually-hidden">
            Write a message
          </label>
          <input
            id="chat-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Message ${activeMatch.partner.full_name.split(" ")[0]}...`}
            className="flex-1 h-11 rounded-xl border border-zinc-200 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E85D4A]"
          />
          <button
            type="submit"
            aria-label="Send message"
            className="h-11 px-4 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white font-bold text-xs inline-flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </section>

      {/* 2-Slot Schedule Visit / Video Tour Modal */}
      <Dialog
        open={showVisitModal}
        onClose={() => setShowVisitModal(false)}
        titleId="schedule-visit-title"
        title="Schedule Visit / Video Tour"
        subtitle={`Propose 2 convenient slots for ${activeMatch.partner.full_name}`}
      >
        <form onSubmit={handleProposeVisit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            {[
              {
                mode: "video_tour" as const,
                label: "Live Video Walkthrough",
                desc: "15-min live room & hall call",
              },
              {
                mode: "in_person" as const,
                label: "In-Person Visit",
                desc: "Inspect flat & locality",
              },
            ].map((item) => (
              <button
                key={item.mode}
                type="button"
                onClick={() => setTourMode(item.mode)}
                className={`text-left p-3 rounded-xl border ${
                  tourMode === item.mode
                    ? "border-[#E85D4A] bg-[#FFF1EF]"
                    : "border-zinc-200"
                }`}
              >
                <p className="text-xs font-bold text-zinc-900">{item.label}</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">{item.desc}</p>
              </button>
            ))}
          </div>

          {/* Slot 1 */}
          <div className="rounded-xl bg-[#FAFAFA] border border-zinc-200 p-3 space-y-2">
            <p className="text-xs font-bold text-zinc-900">Proposed Slot 1</p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="slot1-date"
                  className="block text-[11px] font-semibold text-zinc-600 mb-1"
                >
                  Day
                </label>
                <select
                  id="slot1-date"
                  value={slot1Date}
                  onChange={(e) => setSlot1Date(e.target.value)}
                  className="w-full h-10 rounded-xl border border-zinc-200 px-2.5 text-xs bg-white"
                >
                  {DAY_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="slot1-time"
                  className="block text-[11px] font-semibold text-zinc-600 mb-1"
                >
                  Time
                </label>
                <select
                  id="slot1-time"
                  value={slot1Time}
                  onChange={(e) => setSlot1Time(e.target.value)}
                  className="w-full h-10 rounded-xl border border-zinc-200 px-2.5 text-xs bg-white"
                >
                  {TIME_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Slot 2 */}
          <div className="rounded-xl bg-[#FAFAFA] border border-zinc-200 p-3 space-y-2">
            <p className="text-xs font-bold text-zinc-900">Proposed Slot 2</p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="slot2-date"
                  className="block text-[11px] font-semibold text-zinc-600 mb-1"
                >
                  Day
                </label>
                <select
                  id="slot2-date"
                  value={slot2Date}
                  onChange={(e) => setSlot2Date(e.target.value)}
                  className="w-full h-10 rounded-xl border border-zinc-200 px-2.5 text-xs bg-white"
                >
                  {DAY_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="slot2-time"
                  className="block text-[11px] font-semibold text-zinc-600 mb-1"
                >
                  Time
                </label>
                <select
                  id="slot2-time"
                  value={slot2Time}
                  onChange={(e) => setSlot2Time(e.target.value)}
                  className="w-full h-10 rounded-xl border border-zinc-200 px-2.5 text-xs bg-white"
                >
                  {TIME_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-xs font-bold"
          >
            Send 2-Slot Scheduling Card
          </button>
        </form>
      </Dialog>

      {/* Pre-Move-In Readiness Checklist Drawer */}
      <MoveInChecklistDrawer
        open={showChecklist}
        onClose={() => setShowChecklist(false)}
        partnerName={activeMatch.partner.full_name}
        items={checklistItems}
        onToggleItem={(itemId) => toggleChecklistItem(activeMatch.id, itemId)}
      />
    </div>
  );
}
