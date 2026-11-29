import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Trophy } from 'lucide-react';
import type { ClientGameState } from '../../shared/types.ts';
import { LanguageToggle, useLanguage } from '../contexts/LanguageContext.tsx';
import { soundEngine } from '../utils/audio.ts';
import { RoleCard } from './RoleCard.tsx';

interface GameOverViewProps {
  state: ClientGameState;
  reducedMotion: boolean;
  onReturnToLobby: () => void;
  onLeaveRoom: () => void;
}

export const GameOverView: React.FC<GameOverViewProps> = ({
  state,
  reducedMotion,
  onReturnToLobby,
  onLeaveRoom,
}) => {
  const { t, tPhase, formatMsg } = useLanguage();
  const [replayIndex, setReplayIndex] = useState(state.timeline.length);
  const [autoPlaying, setAutoPlaying] = useState(false);

  useEffect(() => {
    soundEngine.playWin();
  }, []);

  useEffect(() => {
    if (!autoPlaying) return;
    if (replayIndex >= state.timeline.length) {
      setAutoPlaying(false);
      return;
    }
    const id = setTimeout(() => {
      setReplayIndex((i) => Math.min(state.timeline.length, i + 1));
    }, 1100);
    return () => clearTimeout(id);
  }, [autoPlaying, replayIndex, state.timeline.length]);

  const activePlayers = state.players.filter((p) => !p.isModeratorOnly && p.roleId);
  const visibleTimeline = state.timeline.slice(0, replayIndex);

  const headline = formatMsg(
    state.winners?.headlineMsg,
    state.winners?.headline || t('matchComplete')
  );
  const subheadline = formatMsg(state.winners?.subheadlineMsg, state.winners?.subheadline || '');

  return (
    <div className="min-h-screen text-[#EDE3D2] pb-16">
      <header className="sticky top-0 z-30 bg-[#0C0E13]/92 backdrop-blur-md border-b border-[#C8A252]/25">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <span className="font-display font-bold text-lg text-[#E6C987] whitespace-nowrap">
            {t('brand')}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
            {state.you.isHost && (
              <button
                type="button"
                onClick={onReturnToLobby}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#8C1D24] border border-[#C8A252]/35 text-[#EDE3D2] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#A8242C] whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t('playAgain')}
              </button>
            )}
            <button
              type="button"
              onClick={onLeaveRoom}
              className="min-h-[38px] px-3 rounded-xl text-xs font-semibold text-[#9CA3B5] hover:text-[#EDE3D2] hover:bg-white/5 whitespace-nowrap"
            >
              {t('exitBtn')}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        <section className="bg-[#161922]/95 border border-[#C8A252]/30 rounded-3xl p-6 sm:p-8 shadow-2xl text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#8C1D24]/30 border border-[#C8A252]/45 text-[#E6C987] flex items-center justify-center mx-auto">
            <Trophy className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#EDE3D2]">
            {headline}
          </h1>
          <p className="text-sm sm:text-base text-[#C8BFA8] max-w-xl mx-auto">{subheadline}</p>
          {state.winners && state.winners.jesterWinnerNames.length > 0 && (
            <p className="text-sm font-semibold text-[#E6C987] pt-1">
              {t('jesterSoloWin')} {state.winners.jesterWinnerNames.join(', ')}
            </p>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#EDE3D2]">{t('allRolesRevealed')}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 justify-items-center">
            {activePlayers.map((p) => (
              <div key={p.id} className="flex flex-col items-center gap-2">
                <RoleCard
                  roleId={p.roleId!}
                  state={p.alive ? 'revealed' : 'dead'}
                  reducedMotion={reducedMotion}
                  size="sm"
                />
                <div className="text-center">
                  <div className="text-xs font-bold text-[#EDE3D2]">{p.name}</div>
                  <div className="text-[11px] text-[#9CA3B5]">
                    {p.alive
                      ? t('survivedTag')
                      : t('eliminatedRoundFull', { n: p.eliminatedRound ?? '?' })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-[#161922]/95 border border-[#C8A252]/25 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#EDE3D2]">
                {t('timelineReplayTitle')}
              </h2>
              <p className="text-xs text-[#9CA3B5]">{t('timelineReplaySub')}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setAutoPlaying(false);
                  setReplayIndex((i) => Math.max(0, i - 1));
                }}
                disabled={replayIndex <= 0}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-[#C8A252]/25 bg-[#0E1117] flex items-center justify-center hover:bg-[#1E2330] disabled:opacity-40"
                aria-label="Previous event"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (replayIndex >= state.timeline.length) {
                    setReplayIndex(0);
                    setAutoPlaying(true);
                  } else {
                    setAutoPlaying((a) => !a);
                  }
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#C8A252] text-[#0E0F14] text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                {autoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {autoPlaying
                  ? t('pauseBtn')
                  : replayIndex >= state.timeline.length
                    ? t('replayAll')
                    : t('playBtn')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoPlaying(false);
                  setReplayIndex((i) => Math.min(state.timeline.length, i + 1));
                }}
                disabled={replayIndex >= state.timeline.length}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-[#C8A252]/25 bg-[#0E1117] flex items-center justify-center hover:bg-[#1E2330] disabled:opacity-40"
                aria-label="Next event"
              >
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#C8A252]/15 max-h-96 overflow-y-auto pe-1">
            {visibleTimeline.length === 0 ? (
              <p className="text-xs text-[#9CA3B5]/75 py-8 text-center">{t('timelineEmpty')}</p>
            ) : (
              visibleTimeline.map((entry, idx) => (
                <div key={entry.id} className="py-3 flex items-start gap-3 text-sm">
                  <span
                    dir="ltr"
                    className="font-mono-nums text-xs font-bold text-[#E6C987] w-7 shrink-0 pt-0.5"
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold text-[#9CA3B5]">
                      {t('roundLabel', { n: entry.round })} · {tPhase(entry.phase, entry.round)}
                    </div>
                    <p className="text-[#E6DDD0] mt-0.5">
                      {formatMsg(entry.summaryMsg, entry.summary)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
