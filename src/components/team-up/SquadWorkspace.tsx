"use client";

import React, { useState } from "react";
import {
  ArrowBigDown,
  ArrowBigUp,
  BadgeCheck,
  Building2,
  ExternalLink,
  Link2,
  MapPin,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useKribbin } from "@/components/KribbinProvider";
import type { ShortlistStatus, TeamUpSquad } from "@/types/kribbin";

const STATUS_META: Record<
  ShortlistStatus,
  { label: string; badgeClass: string }
> = {
  to_visit: {
    label: "To Visit",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  visited: {
    label: "Visited",
    badgeClass: "bg-zinc-100 text-zinc-700 border-zinc-200",
  },
  top_pick: {
    label: "Top Pick",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

export function SquadWorkspace({
  squad,
  onCloseWorkspace,
}: {
  squad: TeamUpSquad;
  onCloseWorkspace?: () => void;
}) {
  const {
    currentUser,
    sendSquadMessage,
    addShortlistedFlat,
    voteShortlistedFlat,
    updateShortlistedFlatStatus,
    addShortlistedFlatComment,
  } = useKribbin();

  const [activeTab, setActiveTab] = useState<"chat" | "shortlist">("chat");
  const [chatDraft, setChatDraft] = useState("");

  // Add shortlisted flat form
  const [showAddFlat, setShowAddFlat] = useState(false);
  const [flatLink, setFlatLink] = useState("");
  const [flatTitle, setFlatTitle] = useState("");
  const [flatLocality, setFlatLocality] = useState(
    squad.target_localities[0] ?? "HSR Layout"
  );
  const [flatTotalRent, setFlatTotalRent] = useState(
    squad.combined_budget_inr || 54000
  );
  const [flatSource, setFlatSource] = useState<"owner" | "broker">("owner");
  const [flatStatus, setFlatStatus] = useState<ShortlistStatus>("to_visit");

  // Per-flat comment draft map
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const memberCount = Math.max(1, squad.members.length);
  const messages = squad.messages ?? [];
  const flats = squad.shortlisted_flats ?? [];

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatDraft.trim()) return;
    sendSquadMessage(squad.id, chatDraft);
    setChatDraft("");
  };

  const handleAddFlat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!flatTitle.trim()) return;
    addShortlistedFlat(squad.id, {
      title: flatTitle.trim(),
      locality: flatLocality.trim() || squad.target_localities[0] || squad.city,
      link_url: flatLink.trim() || undefined,
      total_rent_inr: Math.max(8000, Number(flatTotalRent) || 45000),
      listing_source: flatSource,
      status: flatStatus,
    });
    setFlatTitle("");
    setFlatLink("");
    setShowAddFlat(false);
  };

  const handleAddComment = (e: React.FormEvent, flatId: string) => {
    e.preventDefault();
    const text = commentDrafts[flatId];
    if (!text?.trim()) return;
    addShortlistedFlatComment(squad.id, flatId, text);
    setCommentDrafts((prev) => ({ ...prev, [flatId]: "" }));
  };

  return (
    <section
      aria-label="Squad Workspace"
      className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden"
    >
      {/* Workspace Header */}
      <div className="p-4 sm:p-5 border-b border-zinc-100 bg-gradient-to-r from-[#FFF1EF]/70 via-white to-emerald-50/50 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                <span>Squad Workspace Active</span>
              </span>
              <span className="text-xs font-semibold text-zinc-500">
                {squad.members.length}/{squad.max_members} Verified Members ·{" "}
                {squad.target_bhk}
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-zinc-900 mt-1">
              {squad.squad_name}
            </h2>
            <p className="text-xs text-zinc-600">
              Combined Pool:{" "}
              <strong className="text-zinc-900">
                ₹{squad.combined_budget_inr.toLocaleString("en-IN")}/mo
              </strong>{" "}
              · Target: {squad.target_localities.join(", ")}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              {squad.members.map(({ user }) => (
                <img
                  key={user.id}
                  src={user.avatar_url}
                  alt={user.full_name}
                  className="w-8 h-8 rounded-full object-cover ring-2 ring-white"
                />
              ))}
            </div>
            {onCloseWorkspace && (
              <button
                type="button"
                onClick={onCloseWorkspace}
                className="px-3 py-1.5 rounded-xl border border-zinc-200 bg-white text-xs font-bold text-zinc-700 hover:bg-zinc-50"
              >
                All Squads
              </button>
            )}
          </div>
        </div>

        {/* Workspace 2-Tab Switcher */}
        <div
          role="tablist"
          aria-label="Squad Workspace Views"
          className="grid grid-cols-2 gap-1.5 bg-zinc-100/90 p-1 rounded-xl border border-zinc-200/70"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "chat"}
            onClick={() => setActiveTab("chat")}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
              activeTab === "chat"
                ? "bg-white text-zinc-900 shadow-xs"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            <Users className="w-3.5 h-3.5 text-[#E85D4A]" aria-hidden="true" />
            <span>Squad Group Chat</span>
            <span className="px-1.5 py-0.2 rounded-full bg-zinc-100 text-zinc-700 text-[10px]">
              {messages.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "shortlist"}
            onClick={() => setActiveTab("shortlist")}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
              activeTab === "shortlist"
                ? "bg-white text-zinc-900 shadow-xs"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            <Building2
              className="w-3.5 h-3.5 text-emerald-600"
              aria-hidden="true"
            />
            <span>Shortlisted Flats Board</span>
            <span className="px-1.5 py-0.2 rounded-full bg-emerald-50 text-emerald-700 text-[10px]">
              {flats.length}
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: SQUAD GROUP CHAT */}
      {activeTab === "chat" && (
        <div className="flex flex-col h-[430px]">
          <div className="flex-1 p-4 space-y-3 scrollable-region bg-[#FAFAFA]/60">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 p-4">
                <MessageSquare
                  className="w-8 h-8 text-zinc-300 mb-2"
                  aria-hidden="true"
                />
                <p className="text-xs font-semibold">
                  Kick off your squad hunt! Share locality preferences or visit timings.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMine = msg.sender_id === currentUser.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2 ${
                      isMine ? "justify-end" : "justify-start"
                    }`}
                  >
                    {!isMine && msg.sender_avatar && (
                      <img
                        src={msg.sender_avatar}
                        alt={msg.sender_name}
                        className="w-7 h-7 rounded-full object-cover shrink-0"
                      />
                    )}
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm ${
                        isMine
                          ? "bg-[#E85D4A] text-white rounded-br-sm"
                          : "bg-white border border-zinc-200 text-zinc-900 rounded-bl-sm"
                      }`}
                    >
                      {!isMine && (
                        <p className="text-[10px] font-bold text-emerald-700 mb-0.5">
                          {msg.sender_name}
                        </p>
                      )}
                      <p className="leading-relaxed">{msg.body}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={handleSendChat}
            className="p-3 border-t border-zinc-100 bg-white flex items-center gap-2"
          >
            <label htmlFor="squad-chat-input" className="visually-hidden">
              Message squad group chat
            </label>
            <input
              id="squad-chat-input"
              type="text"
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              placeholder="Coordinate flat visits, Splitwise deposits, or areas..."
              className="flex-1 h-11 rounded-xl border border-zinc-200 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E85D4A]"
            />
            <button
              type="submit"
              className="h-11 px-4 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>Send</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: SHORTLISTED FLATS BOARD */}
      {activeTab === "shortlist" && (
        <div className="p-4 sm:p-5 space-y-4 bg-[#FAFAFA]/50">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-zinc-900">
                Collaborative Flat Shortlist ({flats.length})
              </h3>
              <p className="text-[11px] text-zinc-500">
                Paste any Kribbin / NoBroker / WhatsApp listing to compare splits &amp; vote.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddFlat((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showAddFlat ? "Close Form" : "Add Flat / Link"}</span>
            </button>
          </div>

          {/* Add Shortlisted Flat Form */}
          {showAddFlat && (
            <form
              onSubmit={handleAddFlat}
              className="rounded-2xl bg-white border border-zinc-200 p-4 space-y-3 shadow-2xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="sf-link"
                    className="block text-[11px] font-semibold text-zinc-600 mb-1"
                  >
                    Listing Link (optional)
                  </label>
                  <div className="relative">
                    <Link2
                      className="w-4 h-4 text-zinc-400 absolute left-3 top-3"
                      aria-hidden="true"
                    />
                    <input
                      id="sf-link"
                      type="url"
                      value={flatLink}
                      onChange={(e) => setFlatLink(e.target.value)}
                      placeholder="https://kribbin.app/card/... or owner listing URL"
                      className="w-full h-10 rounded-xl border border-zinc-200 pl-9 pr-3 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="sf-title"
                    className="block text-[11px] font-semibold text-zinc-600 mb-1"
                  >
                    Flat Title
                  </label>
                  <input
                    id="sf-title"
                    type="text"
                    required
                    value={flatTitle}
                    onChange={(e) => setFlatTitle(e.target.value)}
                    placeholder="e.g., Bright 3BHK near 27th Main"
                    className="w-full h-10 rounded-xl border border-zinc-200 px-3 text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sf-locality"
                    className="block text-[11px] font-semibold text-zinc-600 mb-1"
                  >
                    Locality
                  </label>
                  <input
                    id="sf-locality"
                    type="text"
                    required
                    value={flatLocality}
                    onChange={(e) => setFlatLocality(e.target.value)}
                    className="w-full h-10 rounded-xl border border-zinc-200 px-3 text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sf-rent"
                    className="block text-[11px] font-semibold text-zinc-600 mb-1"
                  >
                    Total Monthly Rent (₹) · Split:{" "}
                    <strong className="text-[#E85D4A]">
                      ₹
                      {Math.round(
                        (Number(flatTotalRent) || 0) / memberCount
                      ).toLocaleString("en-IN")}
                      /person
                    </strong>
                  </label>
                  <input
                    id="sf-rent"
                    type="number"
                    min={8000}
                    step={500}
                    required
                    value={flatTotalRent}
                    onChange={(e) => setFlatTotalRent(Number(e.target.value))}
                    className="w-full h-10 rounded-xl border border-zinc-200 px-3 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="sf-source"
                      className="block text-[11px] font-semibold text-zinc-600 mb-1"
                    >
                      Source Tag
                    </label>
                    <select
                      id="sf-source"
                      value={flatSource}
                      onChange={(e) =>
                        setFlatSource(e.target.value as "owner" | "broker")
                      }
                      className="w-full h-10 rounded-xl border border-zinc-200 px-2.5 text-xs bg-white"
                    >
                      <option value="owner">Owner Direct</option>
                      <option value="broker">Broker</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="sf-status"
                      className="block text-[11px] font-semibold text-zinc-600 mb-1"
                    >
                      Status
                    </label>
                    <select
                      id="sf-status"
                      value={flatStatus}
                      onChange={(e) =>
                        setFlatStatus(e.target.value as ShortlistStatus)
                      }
                      className="w-full h-10 rounded-xl border border-zinc-200 px-2.5 text-xs bg-white"
                    >
                      <option value="to_visit">To Visit</option>
                      <option value="visited">Visited</option>
                      <option value="top_pick">Top Pick</option>
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-xs font-bold"
              >
                Add to Shortlist Board
              </button>
            </form>
          )}

          {/* Shortlisted Flat Cards */}
          <div className="space-y-3">
            {flats.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center text-xs text-zinc-500">
                No flats shortlisted yet. Click <strong>Add Flat / Link</strong> above to paste your first option.
              </div>
            ) : (
              flats.map((flat) => {
                const netScore = flat.upvotes.length - flat.downvotes.length;
                const userUp = flat.upvotes.includes(currentUser.id);
                const userDown = flat.downvotes.includes(currentUser.id);
                const statusInfo = STATUS_META[flat.status];

                return (
                  <article
                    key={flat.id}
                    className="rounded-2xl bg-white border border-zinc-200 p-4 space-y-3 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              flat.listing_source === "owner"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                            }`}
                          >
                            {flat.listing_source === "owner" ? (
                              <>
                                <ShieldCheck
                                  className="w-3 h-3"
                                  aria-hidden="true"
                                />
                                <span>Owner Direct</span>
                              </>
                            ) : (
                              <span>Broker Listed</span>
                            )}
                          </span>

                          <select
                            aria-label={`Change status for ${flat.title}`}
                            value={flat.status}
                            onChange={(e) =>
                              updateShortlistedFlatStatus(
                                squad.id,
                                flat.id,
                                e.target.value as ShortlistStatus
                              )
                            }
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border cursor-pointer ${statusInfo.badgeClass}`}
                          >
                            <option value="to_visit">To Visit</option>
                            <option value="visited">Visited</option>
                            <option value="top_pick">Top Pick</option>
                          </select>
                        </div>

                        <h4 className="text-sm font-extrabold text-zinc-900">
                          {flat.title}
                        </h4>

                        <p className="text-xs text-zinc-500 flex items-center gap-1 flex-wrap">
                          <MapPin
                            className="w-3.5 h-3.5 text-[#E85D4A]"
                            aria-hidden="true"
                          />
                          <span>{flat.locality}</span>
                          <span>· Added by {flat.added_by_name}</span>
                          {flat.link_url && (
                            <a
                              href={flat.link_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-[#E85D4A] font-semibold hover:underline ml-1"
                            >
                              <span>Open Link</span>
                              <ExternalLink
                                className="w-3 h-3"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                        </p>
                      </div>

                      {/* Upvote / Downvote Column */}
                      <div className="flex flex-col items-center rounded-xl border border-zinc-200 bg-[#FAFAFA] px-2 py-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            voteShortlistedFlat(squad.id, flat.id, "up")
                          }
                          aria-label={`Upvote ${flat.title}`}
                          aria-pressed={userUp}
                          className={`p-1 rounded-lg transition-colors ${
                            userUp
                              ? "text-emerald-600 bg-emerald-50"
                              : "text-zinc-400 hover:text-zinc-800"
                          }`}
                        >
                          <ArrowBigUp
                            className={`w-5 h-5 ${userUp ? "fill-current" : ""}`}
                            aria-hidden="true"
                          />
                        </button>
                        <span className="text-xs font-extrabold text-zinc-900">
                          {netScore}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            voteShortlistedFlat(squad.id, flat.id, "down")
                          }
                          aria-label={`Downvote ${flat.title}`}
                          aria-pressed={userDown}
                          className={`p-1 rounded-lg transition-colors ${
                            userDown
                              ? "text-red-600 bg-red-50"
                              : "text-zinc-400 hover:text-zinc-800"
                          }`}
                        >
                          <ArrowBigDown
                            className={`w-5 h-5 ${userDown ? "fill-current" : ""}`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>

                    {/* Rent & Per-Person Split Strip */}
                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-zinc-50 border border-zinc-200/70 p-2.5 text-xs">
                      <div>
                        <span className="block text-[10px] text-zinc-500">
                          Total Flat Rent
                        </span>
                        <span className="font-extrabold text-zinc-900">
                          ₹{flat.total_rent_inr.toLocaleString("en-IN")}/mo
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] text-zinc-500">
                          Per-Person Split ({memberCount} members)
                        </span>
                        <span className="font-extrabold text-[#E85D4A]">
                          ₹{flat.per_person_split_inr.toLocaleString("en-IN")}
                          /mo
                        </span>
                      </div>
                    </div>

                    {/* Comments Thread + Inline Comment Form */}
                    <div className="space-y-2 pt-1 border-t border-zinc-100">
                      {flat.comments.map((c) => (
                        <div
                          key={c.id}
                          className="text-xs bg-[#FAFAFA] rounded-xl px-3 py-2 border border-zinc-200/60"
                        >
                          <span className="font-bold text-zinc-900">
                            {c.author_name}:{" "}
                          </span>
                          <span className="text-zinc-700">{c.body}</span>
                        </div>
                      ))}

                      <form
                        onSubmit={(e) => handleAddComment(e, flat.id)}
                        className="flex gap-2"
                      >
                        <label
                          htmlFor={`flat-comment-${flat.id}`}
                          className="visually-hidden"
                        >
                          Add comment on {flat.title}
                        </label>
                        <input
                          id={`flat-comment-${flat.id}`}
                          type="text"
                          value={commentDrafts[flat.id] ?? ""}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({
                              ...prev,
                              [flat.id]: e.target.value,
                            }))
                          }
                          placeholder="Add a squad comment (e.g. water pressure, parking, deposit)..."
                          className="flex-1 h-9 rounded-xl border border-zinc-200 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E85D4A]"
                        />
                        <button
                          type="submit"
                          className="px-3 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold shrink-0"
                        >
                          Comment
                        </button>
                      </form>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}
    </section>
  );
}
