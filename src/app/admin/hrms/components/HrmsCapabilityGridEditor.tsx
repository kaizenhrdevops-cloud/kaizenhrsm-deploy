// src/app/admin/hrms/components/HrmsCapabilityGridEditor.tsx
"use client";

import React from "react";
import { Plus, Trash2, X } from "lucide-react";
import {
  CARD_ACCENT_STYLES,
  type CapabilityCardItem,
  type HrmsCardAccent,
} from "@/lib/hrms-template-schema";
import HrmsIconPicker from "./HrmsIconPicker";

const INPUT_CLS =
  "w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500";

function makeCardId() {
  return `card-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Reusable 2x2 / multi-column editor for Capability Pillar Cards.
 * Shared by both Step 3 of the Blueprint Wizard and HrmsSectionBuilder.
 */
export default function HrmsCapabilityGridEditor({
  eyebrow,
  sectionHeading,
  columns = 2,
  cards,
  onChange,
  showSectionHeaderFields = true,
}: {
  eyebrow?: string;
  sectionHeading?: string;
  columns?: 2 | 3 | 4;
  cards: CapabilityCardItem[];
  onChange: (patch: {
    eyebrow?: string;
    sectionHeading?: string;
    columns?: 2 | 3 | 4;
    cards?: CapabilityCardItem[];
  }) => void;
  showSectionHeaderFields?: boolean;
}) {
  const updateCard = (idx: number, patch: Partial<CapabilityCardItem>) => {
    onChange({
      cards: cards.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    });
  };

  const handleAddCard = () => {
    const accents: HrmsCardAccent[] = ["blue", "amber", "indigo", "sky"];
    const nextCard: CapabilityCardItem = {
      id: makeCardId(),
      kicker: "",
      icon: "Sparkles",
      accent: accents[cards.length % accents.length],
      title: "",
      description: "",
      bullets: ["Key capability benefit or workflow outcome"],
    };
    onChange({ cards: [...cards, nextCard] });
  };

  return (
    <div className="space-y-4">
      {showSectionHeaderFields && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Section Tag (Optional)
            </span>
            <input
              type="text"
              value={eyebrow || ""}
              onChange={(e) => onChange({ eyebrow: e.target.value })}
              placeholder="Leave blank for clean look"
              className={INPUT_CLS}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Section Heading (Optional)
            </span>
            <input
              type="text"
              value={sectionHeading || ""}
              onChange={(e) => onChange({ sectionHeading: e.target.value })}
              placeholder="Leave blank for Personnel Hub style"
              className={INPUT_CLS}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Cards Per Row (Desktop)
            </span>
            <select
              value={columns}
              onChange={(e) =>
                onChange({ columns: Number(e.target.value) as 2 | 3 | 4 })
              }
              className={INPUT_CLS}
            >
              <option value={2}>2 Columns (2×2 Blueprint Grid)</option>
              <option value={3}>3 Columns</option>
              <option value={4}>4 Columns</option>
            </select>
          </label>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Capability Cards ({cards.length})
        </span>
        <button
          type="button"
          onClick={handleAddCard}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
        >
          <Plus size={14} /> Add Card
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {cards.map((card, cIdx) => {
          const numLabel = String(cIdx + 1).padStart(2, "0");
          return (
            <div
              key={card.id || cIdx}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/40 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Card {numLabel}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({ cards: cards.filter((_, i) => i !== cIdx) })
                  }
                  className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded cursor-pointer"
                  title="Remove card"
                  aria-label={`Remove card ${numLabel}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300 block">
                    Card Icon
                  </span>
                  <HrmsIconPicker
                    value={card.icon}
                    onChange={(icon) => updateCard(cIdx, { icon })}
                    ariaLabel={`Choose icon for card ${numLabel}`}
                  />
                </div>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Icon &amp; Bullet Accent
                  </span>
                  <select
                    value={card.accent}
                    onChange={(e) =>
                      updateCard(cIdx, {
                        accent: e.target.value as HrmsCardAccent,
                      })
                    }
                    className={INPUT_CLS}
                  >
                    {Object.entries(CARD_ACCENT_STYLES).map(([key, st]) => (
                      <option key={key} value={key}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Card Heading *
                </span>
                <input
                  type="text"
                  value={card.title}
                  onChange={(e) => updateCard(cIdx, { title: e.target.value })}
                  placeholder="e.g. Centralized Employee Records"
                  className={INPUT_CLS}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Card Description
                </span>
                <textarea
                  rows={3}
                  value={card.description}
                  onChange={(e) =>
                    updateCard(cIdx, { description: e.target.value })
                  }
                  placeholder="Explain how this feature helps HR teams..."
                  className={INPUT_CLS}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Card Top-Right Label (Optional)
                </span>
                <input
                  type="text"
                  value={card.kicker || ""}
                  onChange={(e) => updateCard(cIdx, { kicker: e.target.value })}
                  placeholder="e.g. UNIFIED PROFILE (leave blank to show number only)"
                  className={INPUT_CLS}
                />
              </label>

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Highlight Bullet Points
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateCard(cIdx, {
                        bullets: [...(card.bullets || []), ""],
                      })
                    }
                    className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                  >
                    + Add Bullet
                  </button>
                </div>
                {(card.bullets || []).map((b, bIdx) => (
                  <div key={bIdx} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={b}
                      onChange={(e) => {
                        const nextBullets = [...(card.bullets || [])];
                        nextBullets[bIdx] = e.target.value;
                        updateCard(cIdx, { bullets: nextBullets });
                      }}
                      placeholder="Short highlight or compliance benefit..."
                      className={INPUT_CLS}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateCard(cIdx, {
                          bullets: (card.bullets || []).filter(
                            (_, i) => i !== bIdx
                          ),
                        })
                      }
                      className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer"
                      aria-label="Remove bullet"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
