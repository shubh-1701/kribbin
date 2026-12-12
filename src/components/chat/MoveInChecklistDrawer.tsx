"use client";

import React from "react";
import { CheckCircle2, Circle, ClipboardCheck, Sparkles } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import type { MoveInChecklistItem } from "@/types/kribbin";

interface MoveInChecklistDrawerProps {
  open: boolean;
  onClose: () => void;
  partnerName: string;
  items: MoveInChecklistItem[];
  onToggleItem: (itemId: string) => void;
}

export function MoveInChecklistDrawer({
  open,
  onClose,
  partnerName,
  items,
  onToggleItem,
}: MoveInChecklistDrawerProps) {
  const completedCount = items.filter((i) => i.completed).length;
  const totalCount = items.length || 5;
  const percent = Math.round((completedCount / totalCount) * 100);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      titleId="movein-checklist-title"
      title="Pre-Move-In Readiness Checklist"
      subtitle={`Track key flat-sharing milestones with ${partnerName}`}
    >
      <div className="space-y-4">
        {/* Progress Header */}
        <div className="rounded-2xl bg-gradient-to-br from-emerald-50/80 to-[#FFF1EF]/70 border border-zinc-200 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-zinc-900">
              <ClipboardCheck
                className="w-4 h-4 text-emerald-600"
                aria-hidden="true"
              />
              <span>
                {completedCount} of {totalCount} Milestones Complete
              </span>
            </span>
            <span className="text-xs font-extrabold text-emerald-700">
              {percent}% Ready
            </span>
          </div>

          <div className="h-2 rounded-full bg-white border border-zinc-200/70 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>

          {completedCount === totalCount && (
            <p className="text-xs font-bold text-emerald-800 flex items-center gap-1.5 pt-0.5">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>All 5 milestones verified — ready for smooth move-in!</span>
            </p>
          )}
        </div>

        {/* 5 Milestones List */}
        <div className="space-y-2">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="checkbox"
              aria-checked={item.completed}
              onClick={() => onToggleItem(item.id)}
              className={`w-full text-left rounded-2xl border p-3.5 flex items-start gap-3 transition-colors ${
                item.completed
                  ? "bg-emerald-50/55 border-emerald-200"
                  : "bg-white border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              <span className="mt-0.5 shrink-0">
                {item.completed ? (
                  <CheckCircle2
                    className="w-5 h-5 text-emerald-600"
                    aria-hidden="true"
                  />
                ) : (
                  <Circle
                    className="w-5 h-5 text-zinc-300"
                    aria-hidden="true"
                  />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-xs sm:text-sm font-bold ${
                    item.completed
                      ? "text-emerald-950 line-through decoration-emerald-500/60"
                      : "text-zinc-900"
                  }`}
                >
                  {idx + 1}. {item.label}
                </p>
                <p className="text-[11px] text-zinc-500 mt-0.5">{item.hint}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </Dialog>
  );
}
