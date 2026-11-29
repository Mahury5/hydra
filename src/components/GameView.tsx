import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Crosshair,
  Crown,
  Eye,
  EyeOff,
  Gavel,
  Hand,
  Megaphone,
  MessageSquare,
  Pause,
  Play,
  Search,
  Shield,
  SkipForward,
  Skull,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ROLES } from '../../shared/roles.ts';
import type {
  AbilityEffectType,
  ChatChannel,
  ClientGameState,
  Phase,
  PublicPlayerView,
  TargetChoice,
  VisualEffectEvent,
} from '../../shared/types.ts';
import { RoleCard } from './RoleCard.tsx';
import { TimerRing } from './TimerRing.tsx';
import { soundEngine } from '../utils/audio.ts';

interface GameViewProps {
  state: ClientGameState;
  muted: boolean;
  reducedMotion: boolean;
  onToggleMute: () => void;
  onToggleReducedMotion: () => void;
  onOpenCheatSheet: () => void;
  onTogglePause: () => void;
  onSkipPhase: () => void;
  onKickPlayer: (targetId: string) => void;
  onMarkRevealReady: () => void;
  onSubmitNightAction: (targetId: TargetChoice) => void;
  onSubmitMafiaKillVote: (targetId: TargetChoice) => void;
  onMayorReveal: () => void;
  onSubmitVote: (targetId: TargetChoice) => void;
  onSubmitHunterShot: (targetId: string) => void;
  onSendChat: (channel: ChatChannel, text: string) => void;
}

function phaseLabel(phase: Phase, round: number): string {
  switch (phase) {
    case 'ROLE_REVEAL':
      return 'Deal & Reveal';
    case 'NIGHT':
      return `Night ${round}`;
    case 'DAWN_REPORT':
      return `Dawn · Day ${round}`;
    case 'DAY_DISCUSSION':
      return `Day ${round} Council`;
    case 'DAY_VOTING':
      return `Day ${round} Trial`;
    case 'REVOTE':
      return 'Sudden-Death Revote';
    case 'LAST_WORDS':
      return 'Last Words';
    case 'HUNTER_REVENGE':
      return "Hunter's Parting Shot";
    default:
      return 'Match';
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export const GameView: React.FC<GameViewProps> = ({
  state,
  muted,
  reducedMotion,
  onToggleMute,
  onToggleReducedMotion,
  onOpenCheatSheet,
  onTogglePause,
  onSkipPhase,
  onKickPlayer,
  onMarkRevealReady,
  onSubmitNightAction,
  onSubmitMafiaKillVote,
  onMayorReveal,
  onSubmitVote,
  onSubmitHunterShot,
  onSendChat,
}) => {
  const isNight = state.isNightAtmosphere;
  const [cardRevealed, setCardRevealed] = useState(false);
  const [mobileTab, setMobileTab] = useState<'stage' | 'players' | 'chat'>('stage');
  const [activeChannel, setActiveChannel] = useState<ChatChannel>('day');
  const [chatInput, setChatInput] = useState('');
  const [lastWordsInput, setLastWordsInput] = useState('');
  const [lastWordsSent, setLastWordsSent] = useState(false);
  const [deathOverlayActive, setDeathOverlayActive] = useState(false);
  const [showEliminatedBanner, setShowEliminatedBanner] = useState(false);
  const [bannerInfo, setBannerInfo] = useState<{
    key: string;
    title: string;
    subtitle: string;
    tone: 'night' | 'dawn';
  } | null>(null);

  const prevAliveRef = useRef<boolean>(state.you.alive);
  const prevPhaseRef = useRef<Phase>(state.phase);
  const lastEffectIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (state.settings.inPersonMode && mobileTab === 'chat') {
      setMobileTab('stage');
    }
  }, [state.settings.inPersonMode, mobileTab]);

  useEffect(() => {
    if (state.allowedChatChannels.length > 0 && !state.allowedChatChannels.includes(activeChannel)) {
      setActiveChannel(state.allowedChatChannels[0]);
    }
  }, [state.allowedChatChannels, activeChannel]);

  useEffect(() => {
    if (prevPhaseRef.current !== state.phase) {
      if (state.phase === 'NIGHT') {
        soundEngine.playNightChime();
        setCardRevealed(false);
        setBannerInfo({
          key: `${state.phase}-${state.round}`,
          title: `Night ${state.round} Falls`,
          subtitle: 'The city sleeps — covert operatives move in darkness.',
          tone: 'night',
        });
      } else if (state.phase === 'DAWN_REPORT') {
        soundEngine.playDawnBell();
        setBannerInfo({
          key: `${state.phase}-${state.round}`,
          title: 'The Morning Gazette',
          subtitle: `Day ${state.round} Dispatch · City Hall Bulletin`,
          tone: 'dawn',
        });
      } else if (state.phase === 'DAY_DISCUSSION') {
        soundEngine.playDawnBell();
      }
      prevPhaseRef.current = state.phase;
    }
  }, [state.phase, state.round]);

  useEffect(() => {
    if (!bannerInfo) return;
    const timer = setTimeout(() => setBannerInfo(null), reducedMotion ? 1100 : 2850);
    return () => clearTimeout(timer);
  }, [bannerInfo, reducedMotion]);

  useEffect(() => {
    if (prevAliveRef.current && !state.you.alive && !state.you.isModeratorOnly) {
      setDeathOverlayActive(true);
      setShowEliminatedBanner(false);
      setLastWordsSent(false);
      soundEngine.playElimination();
      const t1 = setTimeout(() => setShowEliminatedBanner(true), reducedMotion ? 250 : 1200);
      return () => clearTimeout(t1);
    }
    prevAliveRef.current = state.you.alive;
  }, [state.you.alive, state.you.isModeratorOnly, reducedMotion]);

  useEffect(() => {
    for (const fx of state.pendingEffects) {
      if (!lastEffectIdsRef.current.has(fx.id)) {
        lastEffectIdsRef.current.add(fx.id);
        if (fx.type === 'shield') soundEngine.playShield();
        if (fx.type === 'gavel') soundEngine.playGavel();
        if (fx.type === 'arrow') soundEngine.playArrow();
      }
    }
  }, [state.pendingEffects]);

  const myRole = state.you.roleId ? ROLES[state.you.roleId] : null;
  const isMafia = myRole?.team === 'mafia';
  const seatedPlayers = useMemo(
    () => state.players.filter((p) => !p.isModeratorOnly),
    [state.players]
  );
  const livingPlayers = useMemo(
    () => seatedPlayers.filter((p) => p.alive),
    [seatedPlayers]
  );
  const playerById = useMemo(
    () => new Map(seatedPlayers.map((p) => [p.id, p])),
    [seatedPlayers]
  );
  const isSpectatorOrMod = state.you.isModeratorOnly || !state.you.alive;

  const selfEffect: AbilityEffectType | null =
    state.pendingEffects.find((fx) => fx.targetPlayerId === state.you.id)?.type || null;

  // Vintage Parlor Day vs Midnight Noir Night surfaces
  const surfaceCard = isNight
    ? 'bg-[#111520]/95 border-amber-200/15 text-[#F3EFE6]'
    : 'bg-[#FBF8F1]/95 border-[#D8CCB8] text-[#1F1813]';

  const subtlePanel = isNight
    ? 'bg-[#0B0E16]/80 border-white/10 text-stone-200'
    : 'bg-[#EFE6D5] border-[#D8CCB8] text-[#2A2018]';

  const mutedText = isNight ? 'text-stone-400' : 'text-[#6E5D4F]';

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || state.allowedChatChannels.length === 0) return;
    onSendChat(activeChannel, chatInput);
    setChatInput('');
  };

  const handleLastWordsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lastWordsInput.trim()) return;
    onSendChat('day', lastWordsInput);
    setLastWordsInput('');
    setLastWordsSent(true);
  };

  const renderEffectIcon = (fx: VisualEffectEvent) => {
    switch (fx.type) {
      case 'shield':
        return <Shield className="w-4 h-4 text-teal-500 shrink-0" />;
      case 'gavel':
        return <Gavel className="w-4 h-4 text-amber-600 shrink-0" />;
      case 'arrow':
        return <Crosshair className="w-4 h-4 text-emerald-500 shrink-0" />;
      case 'stop':
        return <Hand className="w-4 h-4 text-amber-500 shrink-0" />;
      case 'lens':
        return <Search className="w-4 h-4 text-sky-500 shrink-0" />;
      case 'death':
        return <Skull className="w-4 h-4 text-red-500 shrink-0" />;
    }
  };

  const voteByTarget = useMemo(() => {
    const map = new Map<string, { weight: number; voterIds: string[] }>();
    for (const v of state.votes) {
      map.set(v.targetId, { weight: v.weight, voterIds: v.voterIds });
    }
    return map;
  }, [state.votes]);

  const totalLivingWeight = useMemo(
    () => livingPlayers.reduce((sum, p) => sum + (p.revealedMayor ? 2 : 1), 0),
    [livingPlayers]
  );
  const majorityNeeded = Math.floor(totalLivingWeight / 2) + 1;
  const showVoteStacks = state.settings.openBallots || state.you.isModeratorOnly;

  const isVotingPhase = state.phase === 'DAY_VOTING' || state.phase === 'REVOTE';
  const isSpeakingLastWords =
    state.phase === 'LAST_WORDS' && state.lastWordsSpeakerId === state.you.id;

  const seatActionMode: 'vote' | 'hunter' | 'night_ability' | 'night_kill' | null = useMemo(() => {
    if (isVotingPhase && state.you.alive && !state.you.isModeratorOnly) return 'vote';
    if (state.phase === 'HUNTER_REVENGE' && state.hunterPendingPlayerId === state.you.id) {
      return 'hunter';
    }
    if (state.phase === 'NIGHT' && state.you.alive && !state.you.isModeratorOnly && myRole) {
      if (myRole.hasNightAction) {
        if (myRole.id === 'vigilante' && state.you.vigilanteShotsLeft <= 0) return null;
        return 'night_ability';
      }
      if (isMafia) return 'night_kill';
    }
    return null;
  }, [
    isVotingPhase,
    state.phase,
    state.you.alive,
    state.you.isModeratorOnly,
    state.you.vigilanteShotsLeft,
    state.hunterPendingPlayerId,
    state.you.id,
    myRole,
    isMafia,
  ]);

  const isSeatTargetable = (p: PublicPlayerView): boolean => {
    if (!p.alive || !seatActionMode) return false;
    if (seatActionMode === 'vote') {
      return state.phase !== 'REVOTE' || state.revoteCandidates.includes(p.id);
    }
    if (seatActionMode === 'hunter') {
      return p.id !== state.you.id;
    }
    if (seatActionMode === 'night_kill') {
      return !state.mafiaTeamIds.includes(p.id);
    }
    if (seatActionMode === 'night_ability' && myRole) {
      if (myRole.id !== 'doctor' && p.id === state.you.id) return false;
      if (myRole.id === 'consigliere' && state.mafiaTeamIds.includes(p.id)) return false;
      return true;
    }
    return false;
  };

  const isSeatSelected = (p: PublicPlayerView): boolean => {
    if (seatActionMode === 'vote') return state.you.voteTargetId === p.id;
    if (seatActionMode === 'night_kill') return state.you.mafiaKillTargetId === p.id;
    if (seatActionMode === 'night_ability') return state.you.nightTargetId === p.id;
    return false;
  };

  const handleSeatTap = (p: PublicPlayerView) => {
    if (!isSeatTargetable(p)) return;
    soundEngine.playTap();
    if (seatActionMode === 'vote') {
      onSubmitVote(state.you.voteTargetId === p.id ? null : p.id);
    } else if (seatActionMode === 'hunter') {
      onSubmitHunterShot(p.id);
    } else if (seatActionMode === 'night_kill') {
      onSubmitMafiaKillVote(state.you.mafiaKillTargetId === p.id ? null : p.id);
    } else if (seatActionMode === 'night_ability') {
      onSubmitNightAction(state.you.nightTargetId === p.id ? null : p.id);
    }
  };

  const seatHintText =
    seatActionMode === 'vote'
      ? 'Tap a seat to cast ballot'
      : seatActionMode === 'hunter'
        ? 'Tap a seat to fire final shot'
        : seatActionMode === 'night_kill'
          ? 'Tap a seat to mark hit'
          : seatActionMode === 'night_ability' && myRole
            ? `Tap a seat for ${myRole.name}`
            : null;

  return (
    <div
      className={`min-h-screen transition-colors duration-[1500ms] pb-20 lg:pb-8 ${
        isNight ? 'text-[#F3EFE6]' : 'text-[#1F1813]'
      }`}
    >
      {/* Brief Non-Blocking Cinematic Phase Banner */}
      {bannerInfo && (
        <div
          key={bannerInfo.key}
          className="pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center px-4"
          aria-live="polite"
        >
          <div
            className={`animate-phase-banner max-w-md w-full rounded-2xl border px-5 py-3.5 text-center shadow-2xl backdrop-blur-md ${
              bannerInfo.tone === 'night'
                ? 'bg-[#090B12]/92 border-[#D4A853]/40 text-[#F5EFE6]'
                : 'bg-[#F8F1E3]/95 border-[#8B1A1A]/35 text-[#1F1813]'
            }`}
          >
            <div
              className={`font-display text-lg sm:text-xl font-bold tracking-wide ${
                bannerInfo.tone === 'night' ? 'text-[#E7C679]' : 'text-[#8B1A1A]'
              }`}
            >
              {bannerInfo.title}
            </div>
            <div
              className={`text-xs mt-0.5 ${
                bannerInfo.tone === 'night' ? 'text-stone-300' : 'text-[#5A4A3E]'
              }`}
            >
              {bannerInfo.subtitle}
            </div>
          </div>
        </div>
      )}

      {/* Death Dramatic Fullscreen Sequence */}
      {deathOverlayActive && state.you.roleId && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/88 backdrop-blur-md p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Elimination notification"
        >
          {!reducedMotion && (
            <div
              className="pointer-events-none fixed inset-0 animate-red-vignette"
              style={{
                background:
                  'radial-gradient(circle, transparent 35%, rgba(220,38,38,0.68) 100%)',
              }}
            />
          )}
          <RoleCard
            roleId={state.you.roleId}
            state="dead"
            reducedMotion={reducedMotion}
            size="lg"
          />
          <div
            className={`mt-6 text-center space-y-3 transition-opacity duration-500 w-full max-w-sm ${
              showEliminatedBanner ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              You were eliminated
            </h2>

            {isSpeakingLastWords && !lastWordsSent && !state.settings.inPersonMode ? (
              <form onSubmit={handleLastWordsSubmit} className="space-y-2 pt-1">
                <p className="text-xs text-amber-200">
                  Last Words are open — leave a final message for the table:
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={lastWordsInput}
                    onChange={(e) => setLastWordsInput(e.target.value)}
                    placeholder="Your final words..."
                    maxLength={240}
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#161923] border border-amber-200/25 text-sm text-white focus:outline-none focus:border-[#D4A853]"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 rounded-xl bg-[#D4A853] text-[#14110B] text-xs font-bold"
                  >
                    Speak
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-sm text-stone-300">
                {state.settings.inPersonMode
                  ? 'You now enter Spectator Mode and can view all roles on the tabletop.'
                  : 'You now enter Spectator Mode. You can see all roles and speak in Dead Chat, but cannot talk in Day chat or vote.'}
              </p>
            )}

            <button
              type="button"
              onClick={() => setDeathOverlayActive(false)}
              className="mt-2 min-h-[48px] px-6 rounded-xl bg-[#991B1B] text-white font-semibold text-sm hover:bg-[#B91C1C] transition-colors"
            >
              Enter Spectator Mode
            </button>
          </div>
        </div>
      )}

      {/* Compact Sticky Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors duration-[1500ms] ${
          isNight
            ? 'bg-[#070910]/88 border-amber-200/15'
            : 'bg-[#F3EBDC]/90 border-[#D8CCB8]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <TimerRing
              phaseEndsAt={state.phaseEndsAt}
              phaseDurationSec={state.phaseDurationSec}
              paused={state.paused}
              remainingMsWhenPaused={state.remainingMsWhenPaused}
              isNight={isNight}
              reducedMotion={reducedMotion}
            />
            <div className="min-w-0">
              <div className="font-display font-bold text-sm sm:text-base truncate">
                {phaseLabel(state.phase, state.round)}
              </div>
              <div className={`text-[11px] truncate ${mutedText}`}>
                Table {state.roomCode}
                {state.settings.inPersonMode ? ' · In-Person' : ''}
                {state.paused ? ' · Paused' : ''}
                {state.you.isModeratorOnly
                  ? ' · Moderator'
                  : !state.you.alive
                    ? ' · Spectator'
                    : ''}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {state.you.isHost && (
              <>
                <button
                  type="button"
                  onClick={onTogglePause}
                  className={`min-h-[40px] min-w-[40px] px-2.5 rounded-lg inline-flex items-center justify-center gap-1 text-xs font-semibold ${
                    isNight ? 'hover:bg-white/10 text-stone-200' : 'hover:bg-[#E4D8C3] text-[#2A2018]'
                  }`}
                  title={state.paused ? 'Resume timer' : 'Pause timer'}
                  aria-label={state.paused ? 'Resume timer' : 'Pause timer'}
                >
                  {state.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={onSkipPhase}
                  className={`min-h-[40px] min-w-[40px] px-2.5 rounded-lg inline-flex items-center justify-center gap-1 text-xs font-semibold ${
                    isNight ? 'hover:bg-white/10 text-stone-200' : 'hover:bg-[#E4D8C3] text-[#2A2018]'
                  }`}
                  title="Skip phase"
                  aria-label="Skip phase"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onOpenCheatSheet}
              className={`min-h-[40px] min-w-[40px] px-2.5 rounded-lg inline-flex items-center justify-center gap-1 text-xs font-semibold ${
                isNight ? 'hover:bg-white/10 text-stone-200' : 'hover:bg-[#E4D8C3] text-[#2A2018]'
              }`}
              title="Role Cheat Sheet"
              aria-label="Open role cheat sheet"
            >
              <BookOpen className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className={`min-h-[40px] min-w-[40px] rounded-lg inline-flex items-center justify-center ${
                isNight ? 'hover:bg-white/10 text-stone-200' : 'hover:bg-[#E4D8C3] text-[#2A2018]'
              }`}
              title={muted ? 'Unmute audio' : 'Mute audio'}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleReducedMotion}
              className={`hidden sm:inline-flex min-h-[38px] px-2.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 ${
                isNight
                  ? 'border-white/15 text-stone-300 hover:bg-white/10'
                  : 'border-[#CBBBA0] text-[#4A3C31] hover:bg-[#E4D8C3]'
              }`}
            >
              {reducedMotion ? 'Reduced' : 'Motion'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 pt-4 sm:pt-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* STAGE COLUMN */}
        <section
          className={`lg:col-span-5 space-y-4 ${
            mobileTab !== 'stage' ? 'hidden lg:block' : ''
          }`}
        >
          {/* Anonymous Readiness Bar (ROLE_REVEAL & DAY_VOTING/REVOTE only; never at NIGHT) */}
          {state.readiness && (
            <div className={`rounded-2xl border px-4 py-3 shadow-sm ${surfaceCard}`}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">
                  {state.phase === 'ROLE_REVEAL'
                    ? `${state.readiness.ready} / ${state.readiness.total} seated players ready`
                    : `${state.readiness.ready} / ${state.readiness.total} ballots cast`}
                </span>
                <span className={`font-mono-nums text-[11px] ${mutedText}`}>
                  {Math.round(
                    (state.readiness.ready / Math.max(1, state.readiness.total)) * 100
                  )}
                  %
                </span>
              </div>
              <div
                className={`mt-2 h-1.5 rounded-full overflow-hidden ${
                  isNight ? 'bg-white/10' : 'bg-[#E4D8C3]'
                }`}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      (state.readiness.ready / Math.max(1, state.readiness.total)) * 100
                    )}%`,
                    backgroundColor: isNight ? '#D4A853' : '#991B1B',
                  }}
                />
              </div>
            </div>
          )}

          {/* Morning Gazette / Public Announcements */}
          {state.publicAnnouncements.length > 0 && (
            <div className={`rounded-2xl border p-4 shadow-md space-y-2.5 ${surfaceCard}`}>
              {(state.phase === 'DAWN_REPORT' || state.phase === 'DAY_DISCUSSION') && (
                <div
                  className={`pb-2 border-b flex items-baseline justify-between gap-2 ${
                    isNight ? 'border-white/15' : 'border-[#D8CCB8]'
                  }`}
                >
                  <span className="font-display font-bold text-sm tracking-wide uppercase">
                    The Morning Gazette
                  </span>
                  <span className={`font-mono-nums text-[11px] ${mutedText}`}>
                    Day {state.round} Edition
                  </span>
                </div>
              )}

              {state.publicAnnouncements.map((line, i) => (
                <p key={i} className="text-sm font-medium leading-relaxed">
                  {line}
                </p>
              ))}

              {state.pendingEffects.length > 0 && (
                <div className="pt-1 flex flex-wrap gap-2">
                  {state.pendingEffects.map((fx) => (
                    <div
                      key={fx.id}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold ${subtlePanel}`}
                    >
                      {renderEffectIcon(fx)}
                      <span>{fx.label}</span>
                    </div>
                  ))}
                </div>
              )}

              {state.pendingEffects.some((fx) => fx.type === 'death' && fx.revealedRoleId) && (
                <div className="pt-3 flex flex-wrap justify-center gap-4">
                  {state.pendingEffects
                    .filter((fx) => fx.type === 'death' && fx.revealedRoleId)
                    .map((fx) => (
                      <div key={fx.id} className="flex flex-col items-center gap-1.5">
                        <RoleCard
                          roleId={fx.revealedRoleId!}
                          state="dead"
                          reducedMotion={reducedMotion}
                          size="sm"
                        />
                        <span className="text-xs font-semibold">{fx.targetPlayerName}</span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {state.you.abilityResult && (
            <div
              className={`rounded-2xl border p-4 text-sm font-semibold flex items-start gap-2.5 ${
                state.you.blockedThisNight
                  ? 'bg-amber-950/80 border-amber-600/50 text-amber-100'
                  : isNight
                    ? 'bg-[#171E30] border-[#D4A853]/40 text-amber-100'
                    : 'bg-[#261D17] border-[#4A3A2E] text-[#F5EFE6]'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-[#D4A853]" />
              <span>{state.you.abilityResult}</span>
            </div>
          )}

          {state.you.wonAsJester && (
            <div className="rounded-2xl border border-amber-500/60 bg-amber-950/80 text-amber-100 p-4 text-sm font-semibold">
              You fooled the town—your Jester solo victory is locked in!
            </div>
          )}

          {state.you.isModeratorOnly ? (
            <div className={`rounded-2xl border p-5 shadow-md space-y-2 ${surfaceCard}`}>
              <h2 className="font-display font-bold text-lg">Moderator Control Screen</h2>
              <p className={`text-xs leading-relaxed ${mutedText}`}>
                You are narrating this match. View every role on the tabletop, monitor votes,
                and pause or skip phases anytime.
              </p>
            </div>
          ) : (
            myRole && (
              <div
                className={`rounded-2xl border p-5 shadow-md flex flex-col items-center overflow-hidden ${surfaceCard}`}
              >
                <RoleCard
                  roleId={myRole.id}
                  state={!state.you.alive ? 'dead' : cardRevealed ? 'revealed' : 'hidden'}
                  reducedMotion={reducedMotion}
                  activeEffect={selfEffect}
                  interactive={state.you.alive}
                  spotlight={cardRevealed || !state.you.alive}
                  onFlip={() => {
                    soundEngine.playFlip();
                    setCardRevealed((v) => !v);
                  }}
                  size={state.phase === 'ROLE_REVEAL' ? 'lg' : 'md'}
                />

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {state.you.alive && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playFlip();
                        setCardRevealed((v) => !v);
                      }}
                      className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border ${
                        isNight
                          ? 'border-white/15 bg-[#1B2030] hover:bg-[#242B40] text-stone-100'
                          : 'border-[#CBBBA0] bg-[#EFE6D5] hover:bg-[#E5D9C3] text-[#1F1813]'
                      }`}
                    >
                      {cardRevealed ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                      {cardRevealed ? 'Tap to Hide' : 'Reveal My Role'}
                    </button>
                  )}

                  {state.phase === 'ROLE_REVEAL' && !state.you.readyForNight && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        onMarkRevealReady();
                      }}
                      className="min-h-[42px] px-4 rounded-xl bg-[#991B1B] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#B91C1C]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Ready for Night 1
                    </button>
                  )}
                </div>

                {isMafia && state.mafiaTeamIds.length > 1 && (
                  <div className={`mt-3 text-xs text-center ${mutedText}`}>
                    Syndicate Allies:{' '}
                    <span className="font-semibold">
                      {seatedPlayers
                        .filter((p) => state.mafiaTeamIds.includes(p.id) && p.id !== state.you.id)
                        .map((p) => `${p.name} (${p.roleId ? ROLES[p.roleId].name : ''})`)
                        .join(', ')}
                    </span>
                  </div>
                )}
              </div>
            )
          )}

          {/* Night Actions */}
          {state.phase === 'NIGHT' && state.you.alive && !state.you.isModeratorOnly && myRole && (
            <div className={`rounded-2xl border p-4 shadow-md space-y-4 ${surfaceCard}`}>
              {isMafia && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-sm text-[#E7C679]">
                      Syndicate Hit{' '}
                      {state.settings.mafiaKillRule === 'GODFATHER_OVERRIDE' &&
                      myRole.id === 'godfather'
                        ? '(Final Say)'
                        : ''}
                    </h3>
                    <span className={`text-xs ${mutedText}`}>
                      {state.settings.mafiaKillRule === 'GODFATHER_OVERRIDE'
                        ? 'Godfather Override'
                        : 'Shared Vote'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {livingPlayers
                      .filter((p) => !state.mafiaTeamIds.includes(p.id))
                      .map((p) => {
                        const selected = state.you.mafiaKillTargetId === p.id;
                        const allyPickers = Object.entries(state.mafiaKillVotes)
                          .filter(([, target]) => target === p.id)
                          .map(([voterId]) => playerById.get(voterId)?.name)
                          .filter(Boolean);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playTap();
                              onSubmitMafiaKillVote(selected ? null : p.id);
                            }}
                            className={`min-h-[46px] px-3 py-2 rounded-xl border text-left transition-colors ${
                              selected
                                ? 'bg-[#991B1B] border-red-400 text-white'
                                : 'bg-[#0B0E16] border-white/10 text-stone-200 hover:bg-[#1A2030]'
                            }`}
                          >
                            <div className="text-xs font-bold truncate">{p.name}</div>
                            {allyPickers.length > 0 && (
                              <div className="text-[10px] opacity-85 truncate">
                                Marked: {allyPickers.join(', ')}
                              </div>
                            )}
                          </button>
                        );
                      })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      onSubmitMafiaKillVote('SKIP');
                    }}
                    className={`w-full min-h-[40px] rounded-xl border text-xs font-semibold ${
                      state.you.mafiaKillTargetId === 'SKIP'
                        ? 'bg-stone-700 border-stone-500 text-white'
                        : 'bg-[#0B0E16] border-white/10 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    Hold Fire Tonight
                  </button>
                </div>
              )}

              {myRole.hasNightAction && (
                <div className="space-y-2.5 pt-2 border-t border-white/10 first:border-t-0 first:pt-0">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-sm text-[#E7C679]">
                      {myRole.name} Ability
                    </h3>
                    {myRole.id === 'vigilante' && (
                      <span className="font-mono-nums text-xs text-cyan-300">
                        {state.you.vigilanteShotsLeft} bullet left
                      </span>
                    )}
                  </div>
                  {myRole.id === 'vigilante' && state.you.vigilanteShotsLeft <= 0 ? (
                    <p className="text-xs text-stone-400">
                      You have already fired your single bullet.
                    </p>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        {livingPlayers
                          .filter((p) => {
                            if (myRole.id !== 'doctor' && p.id === state.you.id) return false;
                            if (myRole.id === 'consigliere' && state.mafiaTeamIds.includes(p.id)) {
                              return false;
                            }
                            return true;
                          })
                          .map((p) => {
                            const selected = state.you.nightTargetId === p.id;
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  soundEngine.playTap();
                                  onSubmitNightAction(selected ? null : p.id);
                                }}
                                className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs font-bold text-left truncate transition-colors ${
                                  selected
                                    ? 'bg-[#D4A853] border-amber-300 text-[#14110B]'
                                    : 'bg-[#0B0E16] border-white/10 text-stone-200 hover:bg-[#1A2030]'
                                }`}
                              >
                                {p.name}
                                {p.id === state.you.id ? ' (Self)' : ''}
                              </button>
                            );
                          })}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playTap();
                          onSubmitNightAction('SKIP');
                        }}
                        className={`w-full min-h-[40px] rounded-xl border text-xs font-semibold ${
                          state.you.nightTargetId === 'SKIP'
                            ? 'bg-stone-700 border-stone-500 text-white'
                            : 'bg-[#0B0E16] border-white/10 text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        Skip Night Action
                      </button>
                    </>
                  )}
                </div>
              )}

              {!isMafia && !myRole.hasNightAction && (
                <p className="text-xs text-stone-400 text-center py-2">
                  No night action required. Wait quietly until dawn.
                </p>
              )}
            </div>
          )}

          {/* Mayor Reveal */}
          {state.you.alive &&
            state.you.roleId === 'mayor' &&
            !state.you.revealedMayor &&
            (state.phase === 'DAY_DISCUSSION' || isVotingPhase) && (
              <button
                type="button"
                onClick={onMayorReveal}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#0E4D7B] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#115E96] shadow-md"
              >
                <Megaphone className="w-4 h-4" />
                Reveal as Mayor (2× Vote Weight)
              </button>
            )}

          {/* Day Voting */}
          {isVotingPhase && state.you.alive && !state.you.isModeratorOnly && (
            <div className={`rounded-2xl border p-4 shadow-md space-y-3 ${surfaceCard}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-sm">
                  {state.phase === 'REVOTE' ? 'Sudden-Death Revote' : 'Cast Your Verdict'}
                </h3>
                <span className={`text-xs ${mutedText}`}>
                  {state.you.voteTargetId === 'SKIP'
                    ? 'Abstained'
                    : state.you.voteTargetId
                      ? 'Vote locked'
                      : 'Select suspect'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {livingPlayers
                  .filter(
                    (p) => state.phase !== 'REVOTE' || state.revoteCandidates.includes(p.id)
                  )
                  .map((p) => {
                    const selected = state.you.voteTargetId === p.id;
                    const tally = voteByTarget.get(p.id);
                    const weight = tally?.weight || 0;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playTap();
                          onSubmitVote(selected ? null : p.id);
                        }}
                        className={`min-h-[48px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                          selected
                            ? 'bg-[#991B1B] border-[#7F1D1D] text-white'
                            : 'bg-[#EFE6D5] border-[#D8CCB8] text-[#1F1813] hover:bg-[#E5D9C3]'
                        }`}
                      >
                        <span className="text-xs font-bold truncate">{p.name}</span>
                        {showVoteStacks && weight > 0 && (
                          <span
                            className={`font-mono-nums text-xs font-bold px-1.5 py-0.5 rounded shrink-0 ${
                              selected
                                ? 'bg-black/25 text-amber-200'
                                : 'bg-amber-700/15 text-amber-900'
                            }`}
                          >
                            {weight}
                          </span>
                        )}
                      </button>
                    );
                  })}
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  onSubmitVote('SKIP');
                }}
                className={`w-full min-h-[42px] rounded-xl border text-xs font-semibold transition-colors ${
                  state.you.voteTargetId === 'SKIP'
                    ? 'bg-[#261D17] border-[#261D17] text-[#F5EFE6]'
                    : 'bg-white/70 border-[#D8CCB8] text-[#5B4B3E] hover:bg-[#EFE6D5]'
                }`}
              >
                Skip / Abstain Vote
              </button>
            </div>
          )}

          {/* Hunter Revenge */}
          {state.phase === 'HUNTER_REVENGE' && (
            <div className={`rounded-2xl border p-4 shadow-md space-y-3 ${surfaceCard}`}>
              {state.hunterPendingPlayerId === state.you.id ? (
                <>
                  <h3 className="font-display font-bold text-base text-red-600">
                    Hunter&apos;s Final Shot
                  </h3>
                  <p className={`text-xs ${mutedText}`}>
                    You were eliminated—choose one living player to take down with you!
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {livingPlayers.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playTap();
                          onSubmitHunterShot(p.id);
                        }}
                        className="min-h-[46px] px-3 rounded-xl border border-red-400 bg-red-900 text-white hover:bg-red-800 text-xs font-bold truncate"
                      >
                        Shoot {p.name}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-sm font-medium text-center py-2">
                  The fallen Hunter is aiming their parting shot...
                </p>
              )}
            </div>
          )}
        </section>

        {/* INTERACTIVE TABLETOP SEATING GRID */}
        <section
          className={`${
            state.settings.inPersonMode ? 'lg:col-span-7' : 'lg:col-span-3'
          } rounded-2xl border p-4 shadow-md space-y-3 ${surfaceCard} ${
            mobileTab !== 'players' ? 'hidden lg:block' : ''
          }`}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-sm">
                Tabletop ({livingPlayers.length} alive)
              </h2>
              {seatHintText && (
                <p className={`text-[11px] font-medium ${mutedText}`}>{seatHintText}</p>
              )}
            </div>
            <div className={`text-[11px] font-medium ${mutedText}`}>
              {isVotingPhase
                ? showVoteStacks
                  ? `Majority: ${majorityNeeded}${state.you.isModeratorOnly && !state.settings.openBallots ? ' · Mod View' : ''}`
                  : 'Secret ballots'
                : isSpectatorOrMod
                  ? 'All roles visible'
                  : ''}
            </div>
          </div>

          <div
            className={`grid gap-2.5 ${
              state.settings.inPersonMode
                ? 'grid-cols-2 sm:grid-cols-3'
                : 'grid-cols-2 lg:grid-cols-1'
            }`}
          >
            {seatedPlayers.map((p) => {
              const knownRole = p.roleId ? ROLES[p.roleId] : null;
              const tally = voteByTarget.get(p.id);
              const voteWeight = tally?.weight || 0;
              const voterIds = tally?.voterIds || [];
              const targetable = isSeatTargetable(p);
              const selected = isSeatSelected(p);
              const hasMajority = showVoteStacks && isVotingPhase && voteWeight >= majorityNeeded;

              const seatClasses = selected
                ? isNight
                  ? 'bg-[#7F1D1D]/65 border-[#D4A853] ring-1 ring-[#D4A853]'
                  : 'bg-[#991B1B]/12 border-[#991B1B] ring-1 ring-[#991B1B]'
                : hasMajority
                  ? isNight
                    ? 'bg-[#1D1824] border-amber-400/70'
                    : 'bg-[#F3E5D0] border-[#991B1B]/60'
                  : isNight
                    ? 'bg-[#0C101A]/90 border-white/10'
                    : 'bg-[#F4ECE0] border-[#D8CCB8]';

              return (
                <div
                  key={p.id}
                  onClick={() => handleSeatTap(p)}
                  role={targetable ? 'button' : undefined}
                  tabIndex={targetable ? 0 : undefined}
                  onKeyDown={
                    targetable
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSeatTap(p);
                          }
                        }
                      : undefined
                  }
                  className={`rounded-xl border p-2.5 transition-all ${seatClasses} ${
                    !p.alive ? 'opacity-60' : ''
                  } ${
                    targetable
                      ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0'
                      : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`relative w-8 h-8 rounded-lg flex items-center justify-center font-mono-nums text-[11px] font-bold shrink-0 border ${
                          !p.alive
                            ? 'bg-red-950/70 border-red-700/60 text-red-200'
                            : selected
                              ? 'bg-[#991B1B] border-red-300 text-white'
                              : isNight
                                ? 'bg-[#192033] border-amber-200/20 text-[#E7C679]'
                                : 'bg-[#261D17] border-[#4A3A2E] text-[#F3EBDC]'
                        }`}
                      >
                        {!p.alive ? <Skull className="w-3.5 h-3.5" /> : getInitials(p.name)}
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border ${
                            isNight ? 'border-[#0C101A]' : 'border-[#F4ECE0]'
                          } ${
                            !p.alive
                              ? 'bg-red-600'
                              : p.connected
                                ? 'bg-emerald-500'
                                : 'bg-stone-400'
                          }`}
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            className={`text-xs font-bold truncate ${
                              !p.alive ? 'line-through' : ''
                            }`}
                          >
                            {p.name}
                          </span>
                          {p.id === state.you.id && (
                            <span className={`text-[10px] font-medium shrink-0 ${mutedText}`}>
                              (You)
                            </span>
                          )}
                        </div>
                        <div className={`text-[10px] truncate ${mutedText}`}>
                          {knownRole
                            ? `${knownRole.name} · ${knownRole.teamLabel}`
                            : !p.alive
                              ? `Eliminated${p.eliminatedRound ? ` R${p.eliminatedRound}` : ''}`
                              : p.revealedMayor
                                ? 'Mayor · 2× Vote'
                                : p.wonAsJester
                                  ? 'Jester Won'
                                  : p.connected
                                    ? 'Seated'
                                    : 'Reconnecting'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {p.revealedMayor && (
                        <Crown
                          className="w-3.5 h-3.5 text-sky-500"
                          aria-label="Revealed Mayor"
                        />
                      )}
                      {showVoteStacks && isVotingPhase && voteWeight > 0 && (
                        <span
                          className={`font-mono-nums text-[11px] font-bold px-1.5 py-0.5 rounded ${
                            hasMajority
                              ? 'bg-[#991B1B] text-white'
                              : isNight
                                ? 'bg-amber-400/20 text-amber-200'
                                : 'bg-amber-700/15 text-amber-900'
                          }`}
                        >
                          {voteWeight}/{majorityNeeded}
                        </span>
                      )}
                      {state.you.isHost && p.id !== state.you.id && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onKickPlayer(p.id);
                          }}
                          className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-red-500 hover:bg-red-500/15"
                          aria-label={`Kick ${p.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Live Stacked Voter Chips (Open Ballots / Mod View) */}
                  {showVoteStacks && isVotingPhase && voterIds.length > 0 && (
                    <div className="mt-2 pt-1.5 border-t border-black/10 dark:border-white/10 flex flex-wrap gap-1">
                      {voterIds.map((vid) => {
                        const voter = playerById.get(vid);
                        if (!voter) return null;
                        return (
                          <span
                            key={vid}
                            title={`${voter.name}${voter.revealedMayor ? ' (2× Mayor)' : ''}`}
                            className={`animate-vote-chip inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded font-mono-nums text-[10px] font-bold ${
                              isNight
                                ? 'bg-amber-300/15 text-amber-200 border border-amber-300/25'
                                : 'bg-[#261D17]/10 text-[#261D17] border border-[#261D17]/20'
                            }`}
                          >
                            {getInitials(voter.name)}
                            {voter.revealedMayor ? '·2×' : ''}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* CHAT COLUMN (Hidden in In-Person Mode) */}
        {!state.settings.inPersonMode && (
          <section
            className={`lg:col-span-4 rounded-2xl border p-4 shadow-md flex flex-col h-[62vh] lg:h-[72vh] ${surfaceCard} ${
              mobileTab !== 'chat' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div
              className={`flex items-center justify-between gap-2 pb-3 border-b shrink-0 ${
                isNight ? 'border-white/10' : 'border-[#E4D8C3]'
              }`}
            >
              <div className="flex items-center gap-1">
                {(['day', 'mafia', 'dead'] as const)
                  .filter((ch) => {
                    if (ch === 'day') return true;
                    if (ch === 'mafia') return isMafia || isSpectatorOrMod;
                    return isSpectatorOrMod;
                  })
                  .map((ch) => {
                    const canWrite = state.allowedChatChannels.includes(ch);
                    const labels: Record<ChatChannel, string> = {
                      day: 'Day',
                      mafia: 'Mafia',
                      dead: 'Dead',
                    };
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setActiveChannel(ch)}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          activeChannel === ch
                            ? ch === 'mafia'
                              ? 'bg-[#991B1B] text-white'
                              : ch === 'dead'
                                ? 'bg-violet-800 text-white'
                                : isNight
                                  ? 'bg-[#D4A853] text-[#14110B]'
                                  : 'bg-[#261D17] text-[#F5EFE6]'
                            : isNight
                              ? 'text-stone-400 hover:bg-white/5'
                              : 'text-[#6E5D4F] hover:bg-[#EFE6D5]'
                        }`}
                      >
                        {labels[ch]}
                        {!canWrite ? ' (Read)' : ''}
                      </button>
                    );
                  })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-2 text-xs pr-1">
              {state.chatMessages.filter((m) => m.channel === activeChannel).length === 0 ? (
                <p className={`text-center py-8 ${mutedText}`}>
                  No messages in {activeChannel} chat yet.
                </p>
              ) : (
                state.chatMessages
                  .filter((m) => m.channel === activeChannel)
                  .map((m) => (
                    <div key={m.id} className="leading-relaxed">
                      <span className="font-bold">{m.senderName}: </span>
                      <span className={isNight ? 'text-stone-300' : 'text-[#3A2E25]'}>
                        {m.text}
                      </span>
                    </div>
                  ))
              )}
            </div>

            {state.allowedChatChannels.includes(activeChannel) ? (
              <form onSubmit={handleChatSubmit} className="pt-2 flex gap-2 shrink-0">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Message ${activeChannel} chat...`}
                  maxLength={280}
                  className={`flex-1 min-h-[44px] px-3.5 rounded-xl border text-sm focus:outline-none ${
                    isNight
                      ? 'bg-[#0B0E16] border-white/10 text-white focus:border-[#D4A853]'
                      : 'bg-[#F3EBDC] border-[#CBBBA0] text-[#1F1813] focus:border-[#7F1D1D]'
                  }`}
                />
                <button
                  type="submit"
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-bold ${
                    isNight
                      ? 'bg-[#D4A853] text-[#14110B] hover:bg-[#E2BA6A]'
                      : 'bg-[#991B1B] text-white hover:bg-[#B91C1C]'
                  }`}
                >
                  Send
                </button>
              </form>
            ) : (
              <div className={`pt-2 text-[11px] text-center ${mutedText}`}>
                {state.phase === 'NIGHT' && !isMafia && state.you.alive
                  ? 'Day chat is silenced while the city sleeps.'
                  : 'Read-only in this channel right now.'}
              </div>
            )}
          </section>
        )}
      </main>

      <nav
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t backdrop-blur-md grid h-16 ${
          state.settings.inPersonMode ? 'grid-cols-2' : 'grid-cols-3'
        } ${
          isNight
            ? 'bg-[#070910]/95 border-amber-200/15 text-stone-400'
            : 'bg-[#F3EBDC]/95 border-[#D8CCB8] text-[#6E5D4F]'
        }`}
        aria-label="Match sections"
      >
        <button
          type="button"
          onClick={() => setMobileTab('stage')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
            mobileTab === 'stage' ? (isNight ? 'text-[#D4A853]' : 'text-[#991B1B]') : ''
          }`}
        >
          <Sparkles className="w-5 h-5" />
          <span>Table</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('players')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
            mobileTab === 'players' ? (isNight ? 'text-[#D4A853]' : 'text-[#991B1B]') : ''
          }`}
        >
          <Users className="w-5 h-5" />
          <span>Seats ({livingPlayers.length})</span>
        </button>
        {!state.settings.inPersonMode && (
          <button
            type="button"
            onClick={() => setMobileTab('chat')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              mobileTab === 'chat' ? (isNight ? 'text-[#D4A853]' : 'text-[#991B1B]') : ''
            }`}
          >
            <MessageSquare className="w-5 h-5" />
            <span>Chat</span>
          </button>
        )}
      </nav>
    </div>
  );
};
