import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ROLE_POKER_META } from '../../shared/i18n.ts';
import { ROLES, ROLE_ORDER } from '../../shared/roles.ts';
import type { Team } from '../../shared/types.ts';
import { useLanguage } from '../contexts/LanguageContext.tsx';
import { RoleGlyph } from './RoleCard.tsx';

interface CheatSheetModalProps {
  open: boolean;
  onClose: () => void;
  isNight: boolean;
}

export const CheatSheetModal: React.FC<CheatSheetModalProps> = ({ open, onClose, isNight }) => {
  const { t, tRole, tTeam } = useLanguage();
  const [filter, setFilter] = useState<'all' | Team>('all');

  if (!open) return null;

  const filtered = ROLE_ORDER.map((id) => ROLES[id]).filter(
    (r) => filter === 'all' || r.team === filter
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('dossierTitle')}
    >
      <div
        className={`w-full sm:max-w-2xl max-h-[86vh] flex flex-col rounded-t-3xl sm:rounded-2xl border shadow-2xl overflow-hidden ${
          isNight
            ? 'bg-[#21110B] border-[#D4A853]/35 text-[#F7F0DF]'
            : 'bg-[#F8F1E1] border-[#C4A876] text-[#24160E]'
        }`}
      >
        <div
          className={`flex items-center justify-between px-5 py-4 border-b ${
            isNight ? 'border-[#D4A853]/20' : 'border-[#D6C3A0]'
          }`}
        >
          <div>
            <h2 className="font-display text-lg font-bold">{t('dossierTitle')}</h2>
            <p className={`text-xs ${isNight ? 'text-[#CBBBA0]' : 'text-[#6B503B]'}`}>
              {t('dossierOrder')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
              isNight ? 'hover:bg-white/10 text-[#E5D7BF]' : 'hover:bg-[#E7D8BA] text-[#4A3222]'
            }`}
            aria-label="Close"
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
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                filter === tab
                  ? isNight
                    ? 'bg-[#D4A853] text-[#1A0E09]'
                    : 'bg-[#991B1B] text-[#F7F0DF]'
                  : isNight
                    ? 'bg-[#0B251A] border border-[#D4A853]/20 text-[#E5D7BF] hover:bg-[#113526]'
                    : 'bg-[#EADBC0] text-[#4A3222] hover:bg-[#DECBA8]'
              }`}
            >
              {tab === 'all' ? t('all14RolesTab') : tTeam(tab)}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto px-5 py-3 space-y-2.5">
          {filtered.map((role) => {
            const copy = tRole(role.id);
            const poker = ROLE_POKER_META[role.id];
            return (
              <div
                key={role.id}
                className={`flex items-start gap-3.5 p-3.5 rounded-xl border ${
                  isNight
                    ? 'bg-[#0B251A]/90 border-[#D4A853]/20'
                    : 'bg-[#EFE3CA] border-[#CBB07E]'
                }`}
              >
                <div
                  className="w-12 h-12 rounded-xl flex flex-col items-center justify-center shrink-0 border border-[#D4A853]/30"
                  style={{ backgroundColor: role.cardBg, color: role.cardText }}
                >
                  <RoleGlyph roleId={role.id} className="w-7 h-7" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display font-bold text-sm">{copy.name}</span>
                    <span
                      dir="ltr"
                      className={`font-mono-nums text-[11px] font-bold ${
                        isNight ? 'text-[#E7C679]' : 'text-[#8B1A1A]'
                      }`}
                    >
                      {poker.rank}
                      {poker.suitSymbol}
                    </span>
                    <span className={`text-xs ${isNight ? 'text-[#CBBBA0]' : 'text-[#6B503B]'}`}>
                      {copy.teamLabel} · {copy.actionTiming}
                    </span>
                  </div>
                  <p
                    className={`text-xs mt-1 leading-relaxed ${
                      isNight ? 'text-[#EFE6D2]' : 'text-[#3A2417]'
                    }`}
                  >
                    {copy.detailedRules}
                  </p>
                  <p className={`text-[11px] mt-1 ${isNight ? 'text-[#CBBBA0]' : 'text-[#6B503B]'}`}>
                    {t('winShort')}: {copy.winCondition}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
