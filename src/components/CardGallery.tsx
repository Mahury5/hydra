import React, { useState } from 'react';
import {
  ArrowLeft,
  Crosshair,
  Eye,
  EyeOff,
  Gavel,
  Hand,
  RotateCcw,
  Search,
  Shield,
  Skull,
} from 'lucide-react';
import { ROLE_POKER_META } from '../../shared/i18n.ts';
import { ROLES, ROLE_ORDER } from '../../shared/roles.ts';
import type { AbilityEffectType, CardState, RoleId, Team } from '../../shared/types.ts';
import { LanguageToggle, useLanguage } from '../contexts/LanguageContext.tsx';
import { soundEngine } from '../utils/audio.ts';
import { RoleCard } from './RoleCard.tsx';

interface CardGalleryProps {
  onBack: () => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
}

export const CardGallery: React.FC<CardGalleryProps> = ({
  onBack,
  reducedMotion,
  onToggleReducedMotion,
}) => {
  const { t, tRole, tTeam } = useLanguage();
  const [teamFilter, setTeamFilter] = useState<'all' | Team>('all');
  const [selectedRole, setSelectedRole] = useState<RoleId>('detective');
  const [cardState, setCardState] = useState<CardState>('revealed');
  const [activeEffect, setActiveEffect] = useState<AbilityEffectType | null>(null);
  const [replayKey, setReplayKey] = useState(0);

  const visibleRoles = ROLE_ORDER.filter(
    (id) => teamFilter === 'all' || ROLES[id].team === teamFilter
  );

  const roleCopy = tRole(selectedRole);
  const pokerMeta = ROLE_POKER_META[selectedRole];

  const triggerEffect = (fx: AbilityEffectType) => {
    setCardState('revealed');
    setActiveEffect(null);
    requestAnimationFrame(() => {
      setActiveEffect(fx);
      if (fx === 'shield') soundEngine.playShield();
      if (fx === 'arrow') soundEngine.playArrow();
      if (fx === 'gavel') soundEngine.playGavel();
      if (fx === 'lens') soundEngine.playLens();
      if (fx === 'stop') soundEngine.playStop();
    });
    setTimeout(() => setActiveEffect(null), 1300);
  };

  const triggerReveal = () => {
    setActiveEffect(null);
    setCardState('hidden');
    setTimeout(() => {
      setReplayKey((k) => k + 1);
      setCardState('revealed');
      soundEngine.playFlip();
    }, 180);
  };

  const triggerDeath = () => {
    setActiveEffect(null);
    setCardState('revealed');
    setTimeout(() => {
      setCardState('dead');
      soundEngine.playElimination();
    }, 80);
  };

  return (
    <div className="min-h-screen text-[#EDE3D2] pb-12">
      <header className="sticky top-0 z-30 bg-[#0C0E13]/92 backdrop-blur-md border-b border-[#C8A252]/25">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-2 -ms-2 inline-flex items-center gap-2 text-sm font-semibold text-[#E6C987] hover:text-[#EDE3D2] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{t('back')}</span>
          </button>
          <span className="font-display font-bold text-base sm:text-lg tracking-wide text-[#E6C987] whitespace-nowrap truncate">
            {t('galleryTitle')}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
            <button
              type="button"
              onClick={onToggleReducedMotion}
              className="hidden sm:inline-flex items-center justify-center min-h-[38px] px-3 rounded-lg border border-[#C8A252]/25 bg-[#161922] text-xs font-semibold text-[#EDE3D2] hover:bg-[#1E222E] whitespace-nowrap shrink-0"
            >
              {reducedMotion ? t('motionReduced') : t('motionFull')}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start bg-[#161922]/95 border border-[#C8A252]/25 rounded-3xl p-5 sm:p-8 shadow-2xl">
          <div className="lg:col-span-5 flex flex-col items-center justify-center py-2 relative">
            {cardState === 'dead' && !reducedMotion && (
              <div
                key={`vig-${replayKey}`}
                className="pointer-events-none absolute inset-0 rounded-2xl animate-red-vignette"
                style={{
                  background:
                    'radial-gradient(circle, transparent 42%, rgba(168,36,44,0.52) 100%)',
                }}
              />
            )}

            <RoleCard
              roleId={selectedRole}
              state={cardState}
              reducedMotion={reducedMotion}
              activeEffect={activeEffect}
              interactive
              spotlight={cardState !== 'hidden'}
              onFlip={() => {
                soundEngine.playFlip();
                setCardState((s) => (s === 'hidden' ? 'revealed' : 'hidden'));
              }}
              size="lg"
              replayKey={replayKey}
            />

            <p className="mt-4 text-xs text-[#9CA3B5] text-center">{t('tapToggleCard')}</p>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wide text-[#C8A252]">
                <span dir="ltr" className="font-mono-nums text-sm text-[#E6C987]">
                  {pokerMeta.rank}
                  {pokerMeta.suitSymbol}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {roleCopy.teamLabel} · {roleCopy.actionTiming}
                </span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-1 text-[#EDE3D2]">
                {roleCopy.name}
              </h1>
              <p className="text-sm sm:text-base text-[#C8BFA8] mt-2 leading-relaxed">
                {roleCopy.detailedRules}
              </p>
              <p className="text-xs font-medium text-[#9CA3B5] mt-2">
                {t('winConditionLabel')}: {roleCopy.winCondition}
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#C8BFA8]">{t('cardState')}</div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playFlip();
                    setCardState('hidden');
                  }}
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                    cardState === 'hidden'
                      ? 'bg-[#C8A252] text-[#0E0F14]'
                      : 'bg-[#0E1117] border border-[#C8A252]/20 text-[#EDE3D2] hover:bg-[#1C212E]'
                  }`}
                >
                  <EyeOff className="w-4 h-4" />
                  {t('hiddenBack')}
                </button>
                <button
                  type="button"
                  onClick={triggerReveal}
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                    cardState === 'revealed'
                      ? 'bg-[#C8A252] text-[#0E0F14]'
                      : 'bg-[#0E1117] border border-[#C8A252]/20 text-[#EDE3D2] hover:bg-[#1C212E]'
                  }`}
                >
                  <Eye className="w-4 h-4" />
                  {t('replayReveal')}
                </button>
                <button
                  type="button"
                  onClick={triggerDeath}
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                    cardState === 'dead'
                      ? 'bg-[#8C1D24] text-[#EDE3D2] border border-[#E6C987]/50'
                      : 'bg-[#0E1117] border border-[#C8A252]/20 text-[#EDE3D2] hover:bg-[#1C212E]'
                  }`}
                >
                  <Skull className="w-4 h-4" />
                  {t('testDeath')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCardState('revealed');
                    setActiveEffect(null);
                    setReplayKey((k) => k + 1);
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#0E1117] border border-[#C8A252]/20 text-[#EDE3D2] hover:bg-[#1C212E] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t('reset')}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#C8BFA8]">{t('abilityAnimations')}</div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => triggerEffect('shield')}
                  className="min-h-[44px] px-3.5 rounded-xl border border-[#C8A252]/20 bg-[#0E1117] hover:bg-[#1C212E] text-xs font-semibold text-[#EDE3D2] inline-flex items-center justify-center gap-1.5"
                >
                  <Shield className="w-4 h-4 text-teal-400" />
                  {t('shieldAnim')}
                </button>
                <button
                  type="button"
                  onClick={() => triggerEffect('lens')}
                  className="min-h-[44px] px-3.5 rounded-xl border border-[#C8A252]/20 bg-[#0E1117] hover:bg-[#1C212E] text-xs font-semibold text-[#EDE3D2] inline-flex items-center justify-center gap-1.5"
                >
                  <Search className="w-4 h-4 text-sky-400" />
                  {t('lensAnim')}
                </button>
                <button
                  type="button"
                  onClick={() => triggerEffect('arrow')}
                  className="min-h-[44px] px-3.5 rounded-xl border border-[#C8A252]/20 bg-[#0E1117] hover:bg-[#1C212E] text-xs font-semibold text-[#EDE3D2] inline-flex items-center justify-center gap-1.5"
                >
                  <Crosshair className="w-4 h-4 text-emerald-400" />
                  {t('arrowAnim')}
                </button>
                <button
                  type="button"
                  onClick={() => triggerEffect('stop')}
                  className="min-h-[44px] px-3.5 rounded-xl border border-[#C8A252]/20 bg-[#0E1117] hover:bg-[#1C212E] text-xs font-semibold text-[#EDE3D2] inline-flex items-center justify-center gap-1.5"
                >
                  <Hand className="w-4 h-4 text-amber-400" />
                  {t('stopAnim')}
                </button>
                <button
                  type="button"
                  onClick={() => triggerEffect('gavel')}
                  className="min-h-[44px] px-3.5 rounded-xl border border-[#C8A252]/20 bg-[#0E1117] hover:bg-[#1C212E] text-xs font-semibold text-[#EDE3D2] inline-flex items-center justify-center gap-1.5"
                >
                  <Gavel className="w-4 h-4 text-[#E6C987]" />
                  {t('gavelAnim')}
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#EDE3D2]">{t('all14Cards')}</h2>
              <p className="text-xs text-[#9CA3B5]">{t('selectCardHint')}</p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#161922] border border-[#C8A252]/25 rounded-xl w-fit">
              {(['all', 'town', 'mafia', 'neutral'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTeamFilter(tab)}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    teamFilter === tab
                      ? 'bg-[#C8A252] text-[#0E0F14] shadow-sm'
                      : 'text-[#C8BFA8] hover:text-[#EDE3D2]'
                  }`}
                >
                  {tab === 'all' ? t('all') : tTeam(tab)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5 justify-items-center">
            {visibleRoles.map((id) => {
              const isSelected = selectedRole === id;
              return (
                <div
                  key={id}
                  onClick={() => {
                    setSelectedRole(id);
                    setCardState('revealed');
                    setActiveEffect(null);
                    setReplayKey((k) => k + 1);
                    soundEngine.playFlip();
                    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedRole(id);
                      setCardState('revealed');
                    }
                  }}
                  className={`p-1.5 rounded-2xl transition-transform cursor-pointer ${
                    isSelected ? 'ring-2 ring-[#C8A252] scale-[1.02]' : 'hover:-translate-y-1'
                  }`}
                >
                  <RoleCard
                    roleId={id}
                    state="revealed"
                    reducedMotion={reducedMotion}
                    size="sm"
                  />
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
