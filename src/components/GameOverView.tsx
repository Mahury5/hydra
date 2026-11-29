import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Trophy } from 'lucide-react';
import type { ClientGameState } from '../../shared/types.ts';
import { RoleCard } from './RoleCard.tsx';
import { soundEngine } from '../utils/audio.ts';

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

  return (
    <div className="min-h-screen text-[#F5EFE6] pb-16">
      <header className="sticky top-0 z-30 bg-[#0B0D12]/90 backdrop-blur-md border-b border-amber-200/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <span className="font-display font-bold text-lg text-[#E7C679]">Mafia 3ZZ0</span>
          <div className="flex items-center gap-2">
            {state.you.isHost && (
              <button
                type="button"
                onClick={onReturnToLobby}
                className="min-h-[40px] px-4 rounded-xl bg-[#991B1B] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#B91C1C]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Play Again
              </button>
            )}
            <button
              type="button"
              onClick={onLeaveRoom}
              className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-stone-400 hover:text-white hover:bg-white/5"
            >
              Exit
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        <section className="bg-[#141720]/95 border border-amber-200/20 rounded-3xl p-6 sm:p-8 shadow-2xl text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#D4A853]/15 border border-[#D4A853]/30 text-[#E7C679] flex items-center justify-center mx-auto">
            <Trophy className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8F3EA]">
            {state.winners?.headline || 'Match Complete'}
          </h1>
          <p className="text-sm sm:text-base text-stone-300 max-w-xl mx-auto">
            {state.winners?.subheadline}
          </p>
          {state.winners && state.winners.jesterWinnerNames.length > 0 && (
            <p className="text-sm font-semibold text-[#E7C679] pt-1">
              Jester Solo Victory: {state.winners.jesterWinnerNames.join(', ')}
            </p>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#F8F3EA]">All Roles Revealed</h2>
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
                  <div className="text-xs font-bold text-stone-100">{p.name}</div>
                  <div className="text-[11px] text-stone-400">
                    {p.alive
                      ? 'Survived'
                      : `Eliminated Round ${p.eliminatedRound ?? '?'}`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-[#141720]/95 border border-amber-200/15 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#F8F3EA]">Match Timeline Replay</h2>
              <p className="text-xs text-stone-400">
                Step through every night block, frame, save, kill, and day vote.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setAutoPlaying(false);
                  setReplayIndex((i) => Math.max(0, i - 1));
                }}
                disabled={replayIndex <= 0}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-white/10 bg-[#1B1F2B] flex items-center justify-center hover:bg-[#242938] disabled:opacity-40"
                aria-label="Previous event"
              >
                <ChevronLeft className="w-4 h-4" />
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
                className="min-h-[40px] px-3.5 rounded-xl bg-[#D4A853] text-[#14110B] text-xs font-bold inline-flex items-center gap-1.5"
              >
                {autoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {autoPlaying ? 'Pause' : replayIndex >= state.timeline.length ? 'Replay All' : 'Play'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoPlaying(false);
                  setReplayIndex((i) => Math.min(state.timeline.length, i + 1));
                }}
                disabled={replayIndex >= state.timeline.length}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-white/10 bg-[#1B1F2B] flex items-center justify-center hover:bg-[#242938] disabled:opacity-40"
                aria-label="Next event"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="divide-y divide-white/5 max-h-96 overflow-y-auto pr-1">
            {visibleTimeline.length === 0 ? (
              <p className="text-xs text-stone-500 py-8 text-center">
                Press Play or Next to begin replaying the match timeline.
              </p>
            ) : (
              visibleTimeline.map((entry, idx) => (
                <div key={entry.id} className="py-3 flex items-start gap-3 text-sm">
                  <span className="font-mono-nums text-xs font-bold text-[#D4A853] w-7 shrink-0 pt-0.5">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold text-stone-400">
                      Round {entry.round} · {entry.phase.replace('_', ' ')}
                    </div>
                    <p className="text-stone-200 mt-0.5">{entry.summary}</p>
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
