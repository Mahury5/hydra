import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ROLES, ROLE_ORDER } from '../../shared/roles.ts';
import type { Team } from '../../shared/types.ts';
import { RoleGlyph } from './RoleCard.tsx';

interface CheatSheetModalProps {
  open: boolean;
  onClose: () => void;
  isNight: boolean;
}

export const CheatSheetModal: React.FC<CheatSheetModalProps> = ({ open, onClose, isNight }) => {
  const [filter, setFilter] = useState<'all' | Team>('all');

  if (!open) return null;

  const filtered = ROLE_ORDER.map((id) => ROLES[id]).filter(
    (r) => filter === 'all' || r.team === filter
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Role Cheat Sheet"
    >
      <div
        className={`w-full sm:max-w-2xl max-h-[86vh] flex flex-col rounded-t-3xl sm:rounded-2xl border shadow-2xl overflow-hidden ${
          isNight
            ? 'bg-[#121622] border-amber-200/20 text-[#F3EFE6]'
            : 'bg-[#FBF8F1] border-[#D8CCB8] text-[#1F1813]'
        }`}
      >
        <div
          className={`flex items-center justify-between px-5 py-4 border-b ${
            isNight ? 'border-white/10' : 'border-[#E4D8C3]'
          }`}
        >
          <div>
            <h2 className="font-display text-lg font-bold">Syndicate Role Dossier</h2>
            <p className={`text-xs ${isNight ? 'text-stone-400' : 'text-[#6E5D4F]'}`}>
              Night order: Blocks · Framing · Protections · Kills · Investigations
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
              isNight ? 'hover:bg-white/10 text-stone-300' : 'hover:bg-[#EFE6D5] text-[#4A3C31]'
            }`}
            aria-label="Close cheat sheet"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-3 pb-2 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {(['all', 'town', 'mafia', 'neutral'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold capitalize whitespace-nowrap shrink-0 transition-colors ${
                filter === tab
                  ? isNight
                    ? 'bg-[#D4A853] text-[#14110B]'
                    : 'bg-[#991B1B] text-white'
                  : isNight
                    ? 'bg-white/5 text-stone-300 hover:bg-white/10'
                    : 'bg-[#EFE6D5] text-[#4A3C31] hover:bg-[#E4D8C3]'
              }`}
            >
              {tab === 'all' ? 'All 14 Roles' : tab}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto px-5 py-3 space-y-2.5">
          {filtered.map((role) => (
            <div
              key={role.id}
              className={`flex items-start gap-3.5 p-3.5 rounded-xl border ${
                isNight ? 'bg-[#0B0E16] border-white/10' : 'bg-[#F3EBDC] border-[#D8CCB8]'
              }`}
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: role.cardBg, color: role.cardText }}
              >
                <RoleGlyph roleId={role.id} className="w-8 h-8" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display font-bold text-sm">{role.name}</span>
                  <span className={`text-xs ${isNight ? 'text-stone-400' : 'text-[#6E5D4F]'}`}>
                    {role.teamLabel} · {role.actionTiming}
                  </span>
                </div>
                <p className={`text-xs mt-1 leading-relaxed ${isNight ? 'text-stone-300' : 'text-[#3A2E25]'}`}>
                  {role.detailedRules}
                </p>
                <p className={`text-[11px] mt-1 ${isNight ? 'text-stone-400' : 'text-[#6E5D4F]'}`}>
                  Win: {role.winCondition}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
