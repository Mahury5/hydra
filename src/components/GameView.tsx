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
  ScrollText,
  Search,
  Shield,
  SkipForward,
  Skull,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ROLE_POKER_META } from '../../shared/i18n.ts';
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
import { LanguageToggle, useLanguage } from '../contexts/LanguageContext.tsx';
import { soundEngine } from '../utils/audio.ts';
import { RoleCard } from './RoleCard.tsx';
import { TimerRing } from './TimerRing.tsx';

interface GameViewProps {
  state: ClientGameState;
  muted: boolean;
  reducedMotion: boolean;
  onToggleMute: () => void;
  onToggleReducedMotion: () => void;
  onOpenCheatSheet: () => void;
  onTogglePause: () => void;
  onSkipPhase: () => void;
  onToggleRevealOnDeath: () => void;
  onKickPlayer: (targetId: string) => void;
  onMarkRevealReady: () => void;
  onSubmitNightAction: (targetId: TargetChoice) => void;
  onSubmitMafiaKillVote: (targetId: TargetChoice) => void;
  onMayorReveal: () => void;
  onSubmitVote: (targetId: TargetChoice) => void;
  onSubmitHunterShot: (targetId: string) => void;
  onSendChat: (channel: ChatChannel, text: string) => void;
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
  onToggleRevealOnDeath,
  onKickPlayer,
  onMarkRevealReady,
  onSubmitNightAction,
  onSubmitMafiaKillVote,
  onMayorReveal,
  onSubmitVote,
  onSubmitHunterShot,
  onSendChat,
}) => {
  const { t, tRole, tPhase, formatMsg } = useLanguage();
  const isNight = state.isNightAtmosphere;

  const [cardRevealed, setCardRevealed] = useState(false);
  const [mobileTab, setMobileTab] = useState<'stage' | 'players'>('stage');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'comms' | 'dispatches'>(
    state.settings.inPersonMode ? 'dispatches' : 'comms'
  );
  const [unreadCount, setUnreadCount] = useState(0);
  const [nightDualMode, setNightDualMode] = useState<'kill' | 'ability'>('kill');
  const [activeChannel, setActiveChannel] = useState<ChatChannel>('day');
  const [chatInput, setChatInput] = useState('');
  const [lastWordsInput, setLastWordsInput] = useState('');
  const [lastWordsSent, setLastWordsSent] = useState(false);
  const [deathOverlayActive, setDeathOverlayActive] = useState(false);
  const [showEliminatedBanner, setShowEliminatedBanner] = useState(false);
  const [bannerInfo, setBannerInfo] = useState<{
    key: string;
    round: number;
    tone: 'night' | 'dawn';
  } | null>(null);

  const prevAliveRef = useRef<boolean>(state.you.alive);
  const prevPhaseRef = useRef<Phase>(state.phase);
  const lastEffectIdsRef = useRef<Set<string>>(new Set());
  const prevChatCountRef = useRef<number>(state.chatMessages.length);
  const prevAnnounceSigRef = useRef<string>(state.publicAnnouncements.join('|'));

  useEffect(() => {
    if (state.settings.inPersonMode && drawerTab === 'comms') {
      setDrawerTab('dispatches');
    }
  }, [state.settings.inPersonMode, drawerTab]);

  useEffect(() => {
    if (state.allowedChatChannels.length > 0 && !state.allowedChatChannels.includes(activeChannel)) {
      setActiveChannel(state.allowedChatChannels[0]);
    }
  }, [state.allowedChatChannels, activeChannel]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  useEffect(() => {
    const newChatCount = state.chatMessages.length;
    const chatDelta = Math.max(0, newChatCount - prevChatCountRef.current);
    prevChatCountRef.current = newChatCount;

    const sig = state.publicAnnouncements.join('|');
    const hasNewDispatch = sig.length > 0 && sig !== prevAnnounceSigRef.current;
    prevAnnounceSigRef.current = sig;

    if (drawerOpen) {
      setUnreadCount(0);
    } else if (chatDelta > 0 || hasNewDispatch) {
      setUnreadCount((c) => c + chatDelta + (hasNewDispatch ? 1 : 0));
    }
  }, [state.chatMessages.length, state.publicAnnouncements, drawerOpen]);

  useEffect(() => {
    if (prevPhaseRef.current !== state.phase) {
      if (state.phase === 'NIGHT') {
        soundEngine.playNightChime();
        setCardRevealed(false);
        setBannerInfo({
          key: `${state.phase}-${state.round}`,
          round: state.round,
          tone: 'night',
        });
      } else if (state.phase === 'DAWN_REPORT') {
        soundEngine.playDawnBell();
        setBannerInfo({
          key: `${state.phase}-${state.round}`,
          round: state.round,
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
        if (fx.type === 'lens') soundEngine.playLens();
        if (fx.type === 'stop') soundEngine.playStop();
      }
    }
  }, [state.pendingEffects]);

  const myRole = state.you.roleId ? ROLES[state.you.roleId] : null;
  const myRoleCopy = state.you.roleId ? tRole(state.you.roleId) : null;
  const isMafia = myRole?.team === 'mafia';
  const hasDualNightActions = Boolean(isMafia && myRole?.hasNightAction);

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

  // Seamless Charcoal Slate (Night) <-> Warm Candlelit Charcoal (Day)
  const surfaceCard = isNight
    ? 'bg-[#161922]/92 border-[#C8A252]/25 text-[#EDE3D2]'
    : 'bg-[#191614]/92 border-[#D99B38]/35 text-[#EDE3D2]';

  const subtlePanel = isNight
    ? 'bg-[#0E1117]/90 border-[#C8A252]/20 text-[#E6DDD0]'
    : 'bg-[#12100E]/90 border-[#D99B38]/25 text-[#EDE3D2]';

  const mutedText = isNight ? 'text-[#9CA3B5]' : 'text-[#B5A895]';
  const accentText = isNight ? 'text-[#E6C987]' : 'text-[#E8B153]';

  const resolvedAnnouncements =
    state.publicAnnouncementMsgs && state.publicAnnouncementMsgs.length > 0
      ? state.publicAnnouncementMsgs.map((m) => formatMsg(m, m.text))
      : state.publicAnnouncements;

  const resolvedAbilityResult = state.you.abilityResultMsg
    ? formatMsg(state.you.abilityResultMsg, state.you.abilityResult || '')
    : state.you.abilityResult;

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

  const openDrawer = (tab?: 'comms' | 'dispatches') => {
    if (tab) {
      setDrawerTab(tab === 'comms' && state.settings.inPersonMode ? 'dispatches' : tab);
    }
    setDrawerOpen(true);
    setUnreadCount(0);
  };

  const renderEffectIcon = (fx: VisualEffectEvent) => {
    switch (fx.type) {
      case 'shield':
        return <Shield className="w-4 h-4 text-teal-400 shrink-0" />;
      case 'gavel':
        return <Gavel className="w-4 h-4 text-[#E6C987] shrink-0" />;
      case 'arrow':
        return <Crosshair className="w-4 h-4 text-emerald-400 shrink-0" />;
      case 'stop':
        return <Hand className="w-4 h-4 text-amber-400 shrink-0" />;
      case 'lens':
        return <Search className="w-4 h-4 text-sky-400 shrink-0" />;
      case 'death':
        return <Skull className="w-4 h-4 text-[#E04D55] shrink-0" />;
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
      if (hasDualNightActions) {
        return nightDualMode === 'ability' ? 'night_ability' : 'night_kill';
      }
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
    hasDualNightActions,
    nightDualMode,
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
    if (seatActionMode === 'vote') {
      soundEngine.playChipPlace();
      onSubmitVote(state.you.voteTargetId === p.id ? null : p.id);
    } else if (seatActionMode === 'hunter') {
      soundEngine.playArrow();
      onSubmitHunterShot(p.id);
    } else if (seatActionMode === 'night_kill') {
      soundEngine.playTap();
      onSubmitMafiaKillVote(state.you.mafiaKillTargetId === p.id ? null : p.id);
    } else if (seatActionMode === 'night_ability') {
      soundEngine.playTap();
      onSubmitNightAction(state.you.nightTargetId === p.id ? null : p.id);
    }
  };

  const seatHintText =
    seatActionMode === 'vote'
      ? t('tapSeatVote')
      : seatActionMode === 'hunter'
        ? t('tapSeatHunter')
        : seatActionMode === 'night_kill'
          ? t('tapSeatKill')
          : seatActionMode === 'night_ability' && myRoleCopy
            ? t('tapSeatAbility', { role: myRoleCopy.name })
            : null;

  const channelLabel = (ch: ChatChannel) => {
    if (ch === 'day') return t('chatDay');
    if (ch === 'mafia') return t('chatMafia');
    return t('chatDead');
  };

  // Anchor `you` at bottom-center (angle = Math.PI/2) for the Oval Poker Table
  const ovalSeats = useMemo(() => {
    const total = seatedPlayers.length;
    if (total === 0) return [];
    const myIdx = seatedPlayers.findIndex((p) => p.id === state.you.id);
    const offset = myIdx >= 0 ? myIdx : 0;
    const rx = total > 12 ? 45 : 43.5;
    const ry = total > 12 ? 43 : 41.5;

    return seatedPlayers.map((p, idx) => {
      const rel = (idx - offset + total) % total;
      const angle = Math.PI / 2 + (2 * Math.PI * rel) / total;
      const leftPct = 50 + rx * Math.cos(angle);
      const topPct = 50 + ry * Math.sin(angle);
      return { player: p, leftPct, topPct };
    });
  }, [seatedPlayers, state.you.id]);

  const renderSeatChip = (p: PublicPlayerView, compactOval: boolean) => {
    const knownRoleCopy = p.roleId ? tRole(p.roleId) : null;
    const knownPoker = p.roleId ? ROLE_POKER_META[p.roleId] : null;
    const tally = voteByTarget.get(p.id);
    const voteWeight = tally?.weight || 0;
    const voterIds = tally?.voterIds || [];
    const targetable = isSeatTargetable(p);
    const selected = isSeatSelected(p);
    const hasMajority = showVoteStacks && isVotingPhase && voteWeight >= majorityNeeded;

    const allyPickers =
      seatActionMode === 'night_kill' && isMafia
        ? Object.entries(state.mafiaKillVotes)
            .filter(([, target]) => target === p.id)
            .map(([voterId]) => playerById.get(voterId)?.name)
            .filter(Boolean)
        : [];

    const seatClasses = selected
      ? 'bg-[#5A151B]/95 border-[#E6C987] ring-2 ring-[#C8A252]/70 shadow-[0_0_24px_-4px_rgba(200,162,82,0.5)]'
      : hasMajority
        ? 'bg-[#3D1419]/95 border-[#A8242C] ring-1 ring-[#A8242C]/60'
        : isNight
          ? 'bg-[#12151E]/95 border-[#C8A252]/25'
          : 'bg-[#181513]/95 border-[#D99B38]/30';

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
        className={`rounded-xl border transition-all text-[#EDE3D2] shadow-lg ${
          compactOval ? 'p-2 w-[132px] lg:w-[146px]' : 'p-2.5'
        } ${seatClasses} ${!p.alive ? 'opacity-55' : ''} ${
          targetable
            ? 'cursor-pointer hover:border-[#C8A252]/70 hover:-translate-y-0.5 active:translate-y-0'
            : ''
        }`}
      >
        <div className="flex items-start justify-between gap-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center font-mono-nums text-[10px] sm:text-[11px] font-bold shrink-0 border ${
                !p.alive
                  ? 'bg-[#3B1015] border-[#8C1D24] text-[#F4B8BC]'
                  : selected
                    ? 'bg-[#8C1D24] border-[#E6C987] text-[#EDE3D2]'
                    : 'bg-[#0C0E13] border-[#C8A252]/35 text-[#E6C987]'
              }`}
            >
              {!p.alive ? <Skull className="w-3.5 h-3.5" /> : getInitials(p.name)}
              <span
                className={`absolute -bottom-0.5 -end-0.5 w-2.5 h-2.5 rounded-full border border-[#0C0E13] ${
                  !p.alive
                    ? 'bg-[#A8242C]'
                    : p.connected
                      ? 'bg-emerald-500'
                      : 'bg-stone-500'
                }`}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1 min-w-0">
                <span className={`text-xs font-bold truncate ${!p.alive ? 'line-through' : ''}`}>
                  {p.name}
                </span>
                {p.id === state.you.id && (
                  <span className={`text-[10px] font-medium shrink-0 ${mutedText}`}>
                    {t('youTag')}
                  </span>
                )}
              </div>
              <div className={`text-[10px] truncate ${mutedText}`}>
                {knownRoleCopy && knownPoker
                  ? `${knownPoker.rank}${knownPoker.suitSymbol} ${knownRoleCopy.name}`
                  : !p.alive
                    ? p.eliminatedRound
                      ? t('eliminatedRoundTag', { n: p.eliminatedRound })
                      : t('eliminatedTitle')
                    : p.revealedMayor
                      ? t('mayorDoubleTag')
                      : p.wonAsJester
                        ? t('jesterWonTag')
                        : p.connected
                          ? t('seatedTag')
                          : t('reconnectingTag')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {p.revealedMayor && (
              <Crown className="w-3.5 h-3.5 text-[#E6C987]" aria-label={t('mayorDoubleTag')} />
            )}
            {showVoteStacks && isVotingPhase && voteWeight > 0 && (
              <span
                dir="ltr"
                className={`font-mono-nums text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  hasMajority
                    ? 'bg-[#8C1D24] text-[#EDE3D2]'
                    : 'bg-[#C8A252]/20 text-[#E6C987]'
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
                className="min-h-[28px] min-w-[28px] rounded-md flex items-center justify-center text-[#9CA3B5] hover:text-red-400 hover:bg-red-950/50"
                aria-label={`Kick ${p.name}`}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {allyPickers.length > 0 && (
          <div className="mt-1 text-[10px] text-[#E6C987] truncate">
            {t('markedBy')} {allyPickers.join(', ')}
          </div>
        )}

        {/* Poker-Chip Vote Tokens */}
        {showVoteStacks && isVotingPhase && voterIds.length > 0 && (
          <div className="mt-1.5 pt-1.5 border-t border-[#C8A252]/15 flex flex-wrap gap-1">
            {voterIds.map((vid) => {
              const voter = playerById.get(vid);
              if (!voter) return null;
              return (
                <span
                  key={vid}
                  dir="ltr"
                  title={`${voter.name}${voter.revealedMayor ? ' (2×)' : ''}`}
                  className={`poker-chip animate-vote-chip relative w-6 h-6 rounded-full border-2 border-dashed inline-flex items-center justify-center font-mono-nums text-[9px] font-bold select-none ${
                    voter.revealedMayor
                      ? 'bg-[#C8A252] border-[#0E0F14] text-[#0E0F14]'
                      : 'bg-[#8C1D24] border-[#EDE3D2]/80 text-[#EDE3D2]'
                  }`}
                >
                  {getInitials(voter.name)}
                  {voter.revealedMayor && (
                    <span className="absolute -top-1 -right-1 px-0.5 rounded-full bg-[#0E0F14] text-[#E6C987] text-[8px] leading-tight font-bold">
                      2×
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderCenterStage = (compactOval: boolean) => (
    <div className={`flex flex-col items-center gap-3 w-full ${compactOval ? 'max-w-[390px]' : ''}`}>
      {/* Anonymous Readiness Bar */}
      {state.readiness && (
        <div className={`w-full rounded-2xl border px-3.5 py-2.5 shadow-sm ${surfaceCard}`}>
          <div className="flex items-center justify-between text-xs gap-2">
            <span className="font-semibold truncate">
              {state.phase === 'ROLE_REVEAL'
                ? t('readinessReady', {
                    ready: state.readiness.ready,
                    total: state.readiness.total,
                  })
                : t('readinessBallots', {
                    ready: state.readiness.ready,
                    total: state.readiness.total,
                  })}
            </span>
            <span dir="ltr" className={`font-mono-nums text-[11px] shrink-0 ${mutedText}`}>
              {Math.round(
                (state.readiness.ready / Math.max(1, state.readiness.total)) * 100
              )}
              %
            </span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full overflow-hidden bg-[#0C0E13]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(
                  100,
                  (state.readiness.ready / Math.max(1, state.readiness.total)) * 100
                )}%`,
                backgroundColor: isNight ? '#C8A252' : '#D99B38',
              }}
            />
          </div>
        </div>
      )}

      {/* Morning Gazette / Public Announcements */}
      {resolvedAnnouncements.length > 0 && (
        <div className={`w-full rounded-2xl border p-3.5 shadow-md space-y-2 ${surfaceCard}`}>
          {(state.phase === 'DAWN_REPORT' || state.phase === 'DAY_DISCUSSION') && (
            <div className="pb-1.5 border-b border-[#D99B38]/25 flex items-baseline justify-between gap-2">
              <span className="font-display font-bold text-xs sm:text-sm tracking-wide text-[#E8B153]">
                {t('gazetteTitle')}
              </span>
              <span className={`font-mono-nums text-[10px] ${mutedText}`}>
                {t('gazetteEdition', { round: state.round })}
              </span>
            </div>
          )}

          {resolvedAnnouncements.map((line, i) => (
            <p key={i} className="text-xs sm:text-sm font-medium leading-relaxed text-[#EDE3D2]">
              {line}
            </p>
          ))}

          {state.pendingEffects.length > 0 && (
            <div className="pt-0.5 flex flex-wrap gap-1.5">
              {state.pendingEffects.map((fx) => (
                <div
                  key={fx.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${subtlePanel}`}
                >
                  {renderEffectIcon(fx)}
                  <span>{formatMsg(fx.labelMsg, fx.label)}</span>
                </div>
              ))}
            </div>
          )}

          {state.pendingEffects.some((fx) => fx.type === 'death' && fx.revealedRoleId) && (
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              {state.pendingEffects
                .filter((fx) => fx.type === 'death' && fx.revealedRoleId)
                .map((fx) => (
                  <div key={fx.id} className="flex flex-col items-center gap-1">
                    <RoleCard
                      roleId={fx.revealedRoleId!}
                      state="dead"
                      reducedMotion={reducedMotion}
                      size="sm"
                    />
                    <span className="text-[11px] font-semibold text-[#EDE3D2]">
                      {fx.targetPlayerName}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {resolvedAbilityResult && (
        <div
          className={`w-full rounded-2xl border p-3 text-xs sm:text-sm font-semibold flex items-start gap-2.5 ${
            state.you.blockedThisNight
              ? 'bg-[#3D161A]/90 border-[#C8A252]/55 text-[#F6DFC4]'
              : 'bg-[#121621]/95 border-[#C8A252]/50 text-[#EDE3D2]'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-[#E6C987]" />
          <span>{resolvedAbilityResult}</span>
        </div>
      )}

      {state.you.wonAsJester && (
        <div className="w-full rounded-2xl border border-[#C8A252]/65 bg-[#3A2711]/90 text-[#F8E2B0] p-3 text-xs sm:text-sm font-semibold text-center">
          {t('jesterVictoryLock')}
        </div>
      )}

      {/* Your Role Card or Moderator Screen */}
      {state.you.isModeratorOnly ? (
        <div className={`w-full rounded-2xl border p-4 shadow-md space-y-1.5 text-center ${surfaceCard}`}>
          <h2 className={`font-display font-bold text-base ${accentText}`}>
            {t('modControlTitle')}
          </h2>
          <p className={`text-xs leading-relaxed ${mutedText}`}>{t('modControlDesc')}</p>
        </div>
      ) : (
        myRole && (
          <div
            className={`w-full rounded-2xl border p-4 shadow-xl flex flex-col items-center overflow-hidden ${surfaceCard}`}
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
              size={compactOval ? 'sm' : state.phase === 'ROLE_REVEAL' ? 'lg' : 'md'}
            />

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {state.you.alive && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playFlip();
                    setCardRevealed((v) => !v);
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border border-[#C8A252]/30 bg-[#0E1117] hover:bg-[#1B202C] text-[#EDE3D2]"
                >
                  {cardRevealed ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  {cardRevealed ? t('tapHide') : t('revealMyRole')}
                </button>
              )}

              {state.phase === 'ROLE_REVEAL' && !state.you.readyForNight && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    onMarkRevealReady();
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#8C1D24] border border-[#C8A252]/40 text-[#EDE3D2] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#A8242C]"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {t('readyForNight')}
                </button>
              )}
            </div>

            {isMafia && state.mafiaTeamIds.length > 1 && (
              <div className={`mt-2.5 text-[11px] text-center ${mutedText}`}>
                {t('syndicateAllies')}{' '}
                <span className="font-semibold text-[#EDE3D2]">
                  {seatedPlayers
                    .filter((p) => state.mafiaTeamIds.includes(p.id) && p.id !== state.you.id)
                    .map((p) => `${p.name} (${p.roleId ? tRole(p.roleId).name : ''})`)
                    .join(' · ')}
                </span>
              </div>
            )}
          </div>
        )
      )}

      {/* Mayor Reveal */}
      {state.you.alive &&
        state.you.roleId === 'mayor' &&
        !state.you.revealedMayor &&
        (state.phase === 'DAY_DISCUSSION' || isVotingPhase) && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playMayorReveal();
              onMayorReveal();
            }}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#8C1D24] border border-[#C8A252]/45 text-[#EDE3D2] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 hover:bg-[#A8242C] shadow-md"
          >
            <Megaphone className="w-4 h-4 shrink-0" />
            <span>{t('mayorRevealBtn')}</span>
          </button>
        )}

      {/* Contextual Action Bar (Night / Voting / Hunter) */}
      {(seatActionMode ||
        (state.phase === 'NIGHT' && state.you.alive && !state.you.isModeratorOnly && myRole) ||
        state.phase === 'HUNTER_REVENGE') && (
        <div className={`w-full rounded-2xl border p-3 shadow-md space-y-2.5 ${surfaceCard}`}>
          {hasDualNightActions && state.phase === 'NIGHT' && state.you.alive && myRoleCopy && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0C0E13] border border-[#C8A252]/20">
              <button
                type="button"
                onClick={() => setNightDualMode('kill')}
                className={`min-h-[36px] px-2 rounded-lg text-[11px] font-bold transition-colors ${
                  nightDualMode === 'kill'
                    ? 'bg-[#8C1D24] text-[#EDE3D2]'
                    : 'text-[#9CA3B5] hover:text-[#EDE3D2]'
                }`}
              >
                {t('syndicateHit')}
              </button>
              <button
                type="button"
                onClick={() => setNightDualMode('ability')}
                className={`min-h-[36px] px-2 rounded-lg text-[11px] font-bold transition-colors ${
                  nightDualMode === 'ability'
                    ? 'bg-[#C8A252] text-[#0E0F14]'
                    : 'text-[#9CA3B5] hover:text-[#EDE3D2]'
                }`}
              >
                {myRoleCopy.name}
              </button>
            </div>
          )}

          {seatHintText && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className={`font-semibold ${accentText}`}>{seatHintText}</span>
              {seatActionMode === 'night_ability' && myRole?.id === 'vigilante' && (
                <span className="font-mono-nums text-[11px] text-[#E6C987] shrink-0">
                  {t('bulletsLeft', { n: state.you.vigilanteShotsLeft })}
                </span>
              )}
              {isVotingPhase && (
                <span className={`text-[11px] shrink-0 ${mutedText}`}>
                  {state.you.voteTargetId === 'SKIP'
                    ? t('abstained')
                    : state.you.voteTargetId
                      ? t('voteLocked')
                      : t('selectSuspect')}
                </span>
              )}
            </div>
          )}

          {/* Mobile quick-target chips inside Table tab so user doesn't even have to switch tabs */}
          {!compactOval && seatActionMode && (
            <div className="grid grid-cols-2 gap-2">
              {livingPlayers
                .filter((p) => isSeatTargetable(p))
                .map((p) => {
                  const selected = isSeatSelected(p);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSeatTap(p)}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold text-start truncate transition-colors ${
                        selected
                          ? 'bg-[#8C1D24] border-[#E6C987] text-[#EDE3D2]'
                          : 'bg-[#0E1117] border-[#C8A252]/25 text-[#EDE3D2] hover:bg-[#1B202C]'
                      }`}
                    >
                      {seatActionMode === 'hunter' ? `${t('shootPrefix')} ${p.name}` : p.name}
                      {p.id === state.you.id ? ` ${t('selfTag')}` : ''}
                    </button>
                  );
                })}
            </div>
          )}

          {seatActionMode === 'vote' && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playChipPlace();
                onSubmitVote('SKIP');
              }}
              className={`w-full min-h-[40px] rounded-xl border text-xs font-semibold transition-colors ${
                state.you.voteTargetId === 'SKIP'
                  ? 'bg-[#8C1D24] border-[#E6C987] text-[#EDE3D2]'
                  : 'bg-[#0E1117] border-[#C8A252]/25 text-[#C8BFA8] hover:text-[#EDE3D2]'
              }`}
            >
              {t('skipVote')}
            </button>
          )}

          {seatActionMode === 'night_kill' && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                onSubmitMafiaKillVote('SKIP');
              }}
              className={`w-full min-h-[40px] rounded-xl border text-xs font-semibold transition-colors ${
                state.you.mafiaKillTargetId === 'SKIP'
                  ? 'bg-[#8C1D24] border-[#E6C987] text-[#EDE3D2]'
                  : 'bg-[#0E1117] border-[#C8A252]/25 text-[#C8BFA8] hover:text-[#EDE3D2]'
              }`}
            >
              {t('holdFire')}
            </button>
          )}

          {seatActionMode === 'night_ability' && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                onSubmitNightAction('SKIP');
              }}
              className={`w-full min-h-[40px] rounded-xl border text-xs font-semibold transition-colors ${
                state.you.nightTargetId === 'SKIP'
                  ? 'bg-[#C8A252] border-[#E6C987] text-[#0E0F14]'
                  : 'bg-[#0E1117] border-[#C8A252]/25 text-[#C8BFA8] hover:text-[#EDE3D2]'
              }`}
            >
              {t('skipNightAction')}
            </button>
          )}

          {state.phase === 'NIGHT' &&
            state.you.alive &&
            myRole &&
            !isMafia &&
            !myRole.hasNightAction && (
              <p className={`text-xs text-center py-1 ${mutedText}`}>{t('noNightWait')}</p>
            )}

          {state.phase === 'NIGHT' &&
            state.you.alive &&
            myRole?.id === 'vigilante' &&
            state.you.vigilanteShotsLeft <= 0 && (
              <p className={`text-xs text-center py-1 ${mutedText}`}>{t('bulletSpent')}</p>
            )}

          {state.phase === 'HUNTER_REVENGE' && state.hunterPendingPlayerId !== state.you.id && (
            <p className={`text-xs font-medium text-center py-1 ${mutedText}`}>
              {t('hunterAimingWait')}
            </p>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen text-[#EDE3D2] transition-colors duration-[1350ms] pb-20 md:pb-8">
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
                ? 'bg-[#0C0E13]/95 border-[#C8A252]/45 text-[#EDE3D2]'
                : 'bg-[#1A1613]/95 border-[#D99B38]/55 text-[#EDE3D2]'
            }`}
          >
            <div
              className={`font-display text-lg sm:text-xl font-bold tracking-wide ${
                bannerInfo.tone === 'night' ? 'text-[#E6C987]' : 'text-[#E8B153]'
              }`}
            >
              {bannerInfo.tone === 'night'
                ? t('nightFallsTitle', { round: bannerInfo.round })
                : t('gazetteTitle')}
            </div>
            <div className="text-xs mt-0.5 text-[#C8BFA8]">
              {bannerInfo.tone === 'night'
                ? t('nightFallsSub')
                : t('gazetteSub', { round: bannerInfo.round })}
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
          aria-label={t('eliminatedTitle')}
        >
          {!reducedMotion && (
            <div
              className="pointer-events-none fixed inset-0 animate-red-vignette"
              style={{
                background:
                  'radial-gradient(circle, transparent 35%, rgba(168,36,44,0.72) 100%)',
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
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#EDE3D2]">
              {t('eliminatedTitle')}
            </h2>

            {isSpeakingLastWords && !lastWordsSent && !state.settings.inPersonMode ? (
              <form onSubmit={handleLastWordsSubmit} className="space-y-2 pt-1">
                <p className="text-xs text-[#E6C987]">{t('lastWordsOpenPrompt')}</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={lastWordsInput}
                    onChange={(e) => setLastWordsInput(e.target.value)}
                    placeholder={t('lastWordsPlaceholder')}
                    maxLength={240}
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#0E1117] border border-[#C8A252]/30 text-sm text-[#EDE3D2] focus:outline-none focus:border-[#C8A252]"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 rounded-xl bg-[#C8A252] text-[#0E0F14] text-xs font-bold"
                  >
                    {t('speakBtn')}
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-sm text-[#C8BFA8]">
                {state.settings.inPersonMode
                  ? t('spectatorDescInPerson')
                  : t('spectatorDescChat')}
              </p>
            )}

            <button
              type="button"
              onClick={() => setDeathOverlayActive(false)}
              className="mt-2 min-h-[48px] px-6 rounded-xl bg-[#8C1D24] border border-[#C8A252]/40 text-[#EDE3D2] font-semibold text-sm hover:bg-[#A8242C] transition-colors"
            >
              {t('enterSpectator')}
            </button>
          </div>
        </div>
      )}

      {/* Compact Sticky Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors duration-[1350ms] ${
          isNight
            ? 'bg-[#0C0E13]/92 border-[#C8A252]/25'
            : 'bg-[#14110F]/92 border-[#D99B38]/35'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <TimerRing
              phaseEndsAt={state.phaseEndsAt}
              phaseDurationSec={state.phaseDurationSec}
              paused={state.paused}
              remainingMsWhenPaused={state.remainingMsWhenPaused}
              isNight={isNight}
              reducedMotion={reducedMotion}
            />
            <div className="min-w-0">
              <div className="font-display font-bold text-sm sm:text-base truncate text-[#EDE3D2]">
                {tPhase(state.phase, state.round)}
              </div>
              <div className={`text-[11px] truncate ${mutedText}`}>
                {t('tableLabel')}{' '}
                <span dir="ltr" className="font-mono-nums">
                  {state.roomCode}
                </span>
                {state.settings.inPersonMode ? ` · ${t('inPersonBadge')}` : ''}
                {state.paused ? ` · ${t('pausedBadge')}` : ''}
                {state.you.isModeratorOnly
                  ? ` · ${t('modBadge')}`
                  : !state.you.alive
                    ? ` · ${t('spectatorBadge')}`
                    : ''}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {state.you.isHost && (
              <>
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="min-h-[36px] min-w-[36px] sm:min-h-[38px] sm:min-w-[38px] rounded-lg inline-flex items-center justify-center hover:bg-white/10 text-[#EDE3D2]"
                  title={state.paused ? 'Resume timer' : 'Pause timer'}
                  aria-label={state.paused ? 'Resume timer' : 'Pause timer'}
                >
                  {state.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={onSkipPhase}
                  className="min-h-[36px] min-w-[36px] sm:min-h-[38px] sm:min-w-[38px] rounded-lg inline-flex items-center justify-center hover:bg-white/10 text-[#EDE3D2]"
                  title="Skip phase"
                  aria-label="Skip phase"
                >
                  <SkipForward className="w-4 h-4 rtl:rotate-180" />
                </button>
              </>
            )}
            <LanguageToggle lightMode={!isNight} />
            <button
              type="button"
              onClick={onOpenCheatSheet}
              className="min-h-[36px] min-w-[36px] sm:min-h-[38px] sm:min-w-[38px] rounded-lg inline-flex items-center justify-center hover:bg-white/10 text-[#EDE3D2]"
              title={t('roleGuide')}
              aria-label={t('roleGuide')}
            >
              <BookOpen className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="min-h-[36px] min-w-[36px] sm:min-h-[38px] sm:min-w-[38px] rounded-lg inline-flex items-center justify-center hover:bg-white/10 text-[#EDE3D2]"
              title={muted ? 'Unmute audio' : 'Mute audio'}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleReducedMotion}
              className={`hidden md:inline-flex items-center justify-center min-h-[36px] px-2.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 hover:bg-white/10 ${
                isNight
                  ? 'border-[#C8A252]/25 text-[#EDE3D2]'
                  : 'border-[#D99B38]/35 text-[#EDE3D2]'
              }`}
            >
              {reducedMotion ? t('reducedShort') : t('motionShort')}
            </button>
            <button
              type="button"
              onClick={() => openDrawer()}
              className={`relative min-h-[36px] px-2.5 sm:px-3 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                isNight
                  ? 'border-[#C8A252]/35 bg-[#161922] text-[#E6C987] hover:bg-[#1E2330]'
                  : 'border-[#D99B38]/40 bg-[#1B1714] text-[#E8B153] hover:bg-[#26201B]'
              }`}
              aria-label={t('openDrawer')}
            >
              {state.settings.inPersonMode ? (
                <ScrollText className="w-3.5 h-3.5" />
              ) : (
                <MessageSquare className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">{t('openDrawer')}</span>
              {unreadCount > 0 && (
                <span
                  dir="ltr"
                  className="font-mono-nums min-w-[18px] h-[18px] px-1 rounded-full bg-[#8C1D24] text-[#EDE3D2] text-[10px] font-bold inline-flex items-center justify-center"
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 pt-4 sm:pt-6">
        {/* DESKTOP & TABLET INTERACTIVE OVAL POKER TABLE (md+) */}
        <section className="hidden md:block">
          <div className="flex items-center justify-between text-xs mb-3 px-2">
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-sm text-[#EDE3D2]">
                {t('tabletopTitle')} ({t('aliveCount', { n: livingPlayers.length })})
              </span>
              {seatHintText && (
                <>
                  <span aria-hidden="true" className={mutedText}>
                    ·
                  </span>
                  <span className={`font-semibold ${accentText}`}>{seatHintText}</span>
                </>
              )}
            </div>
            <div className={`text-xs font-medium ${mutedText}`}>
              {isVotingPhase
                ? showVoteStacks
                  ? `${t('majorityLabel', { n: majorityNeeded })}${
                      state.you.isModeratorOnly && !state.settings.openBallots
                        ? ` · ${t('modViewTag')}`
                        : ''
                    }`
                  : t('secretBallotsTag')
                : isSpectatorOrMod
                  ? t('allRolesVisible')
                  : ''}
            </div>
          </div>

          <div
            className={`relative mx-auto w-full max-w-[1060px] ${
              seatedPlayers.length > 12 ? 'min-h-[760px]' : 'min-h-[670px]'
            } flex items-center justify-center`}
          >
            {/* Oval Poker Felt & Brass Rail */}
            <div
              className="absolute inset-x-10 inset-y-8 rounded-[280px] border-2 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)] transition-all duration-[1350ms]"
              style={{
                borderColor: isNight ? 'rgba(200,162,82,0.38)' : 'rgba(217,155,56,0.45)',
                background: isNight
                  ? 'radial-gradient(ellipse at center, #181C26 0%, #10131B 68%, #0B0D12 100%)'
                  : 'radial-gradient(ellipse at center, #261F17 0%, #171412 68%, #100E0D 100%)',
              }}
            >
              {/* Inner Dashed Betting Ring */}
              <div
                className="absolute inset-6 rounded-[240px] border border-dashed pointer-events-none"
                style={{
                  borderColor: isNight ? 'rgba(200,162,82,0.18)' : 'rgba(217,155,56,0.22)',
                }}
              />
            </div>

            {/* Center Felt Stage */}
            <div className="relative z-10 w-full flex items-center justify-center px-4 py-6">
              {renderCenterStage(true)}
            </div>

            {/* Perimeter Seat Chips */}
            {ovalSeats.map(({ player, leftPct, topPct }) => (
              <div
                key={player.id}
                className="absolute z-20"
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {renderSeatChip(player, true)}
              </div>
            ))}
          </div>
        </section>

        {/* MOBILE VIEW (< md): Clean Tabbed Stage + 2-Column Seats */}
        <section className="md:hidden space-y-4">
          {mobileTab === 'stage' ? (
            renderCenterStage(false)
          ) : (
            <div className={`rounded-2xl border p-4 shadow-md space-y-3 ${surfaceCard}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-sm">
                    {t('tabletopTitle')} ({t('aliveCount', { n: livingPlayers.length })})
                  </h2>
                  {seatHintText && (
                    <p className={`text-[11px] font-medium ${accentText}`}>{seatHintText}</p>
                  )}
                </div>
                <div className={`text-[11px] font-medium ${mutedText}`}>
                  {isVotingPhase
                    ? showVoteStacks
                      ? `${t('majorityLabel', { n: majorityNeeded })}${
                          state.you.isModeratorOnly && !state.settings.openBallots
                            ? ` · ${t('modViewTag')}`
                            : ''
                        }`
                      : t('secretBallotsTag')
                    : isSpectatorOrMod
                      ? t('allRolesVisible')
                      : ''}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {seatedPlayers.map((p) => renderSeatChip(p, false))}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* SLIDE-OUT DRAWER (Comms & Dispatches) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={t('openDrawer')}
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className={`w-full max-w-md h-full border-s shadow-2xl flex flex-col text-[#EDE3D2] ${
              isNight
                ? 'bg-[#12151D] border-[#C8A252]/30'
                : 'bg-[#171412] border-[#D99B38]/35'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`px-4 py-3 border-b flex items-center justify-between gap-2 shrink-0 ${
                isNight ? 'border-[#C8A252]/20' : 'border-[#D99B38]/25'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {!state.settings.inPersonMode && (
                  <button
                    type="button"
                    onClick={() => setDrawerTab('comms')}
                    className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                      drawerTab === 'comms'
                        ? isNight
                          ? 'bg-[#C8A252] text-[#0E0F14]'
                          : 'bg-[#D99B38] text-[#14110F]'
                        : 'text-[#9CA3B5] hover:text-[#EDE3D2] hover:bg-white/5'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    {t('drawerComms')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDrawerTab('dispatches')}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    drawerTab === 'dispatches'
                      ? isNight
                        ? 'bg-[#C8A252] text-[#0E0F14]'
                        : 'bg-[#D99B38] text-[#14110F]'
                      : 'text-[#9CA3B5] hover:text-[#EDE3D2] hover:bg-white/5'
                  }`}
                >
                  <ScrollText className="w-3.5 h-3.5" />
                  {t('drawerDispatches')}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#C8BFA8] hover:bg-white/10"
                aria-label={t('closeDrawer')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {drawerTab === 'comms' && !state.settings.inPersonMode ? (
              <div className="flex-1 flex flex-col min-h-0 p-4">
                <div className="flex items-center gap-1 pb-3 border-b border-[#C8A252]/15 shrink-0">
                  {(['day', 'mafia', 'dead'] as const)
                    .filter((ch) => {
                      if (ch === 'day') return true;
                      if (ch === 'mafia') return isMafia || isSpectatorOrMod;
                      return isSpectatorOrMod;
                    })
                    .map((ch) => {
                      const canWrite = state.allowedChatChannels.includes(ch);
                      return (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => setActiveChannel(ch)}
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            activeChannel === ch
                              ? ch === 'mafia'
                                ? 'bg-[#8C1D24] text-[#EDE3D2]'
                                : ch === 'dead'
                                  ? 'bg-[#3D1C2B] text-[#EDE3D2]'
                                  : isNight
                                    ? 'bg-[#C8A252] text-[#0E0F14]'
                                    : 'bg-[#D99B38] text-[#14110F]'
                              : 'text-[#9CA3B5] hover:bg-white/5 hover:text-[#EDE3D2]'
                          }`}
                        >
                          {channelLabel(ch)}
                          {!canWrite ? ` ${t('readOnlyTag')}` : ''}
                        </button>
                      );
                    })}
                </div>

                <div className="flex-1 overflow-y-auto py-3 space-y-2 text-xs pe-1">
                  {state.chatMessages.filter((m) => m.channel === activeChannel).length === 0 ? (
                    <p className={`text-center py-8 ${mutedText}`}>
                      {t('noMessagesYet', { channel: channelLabel(activeChannel) })}
                    </p>
                  ) : (
                    state.chatMessages
                      .filter((m) => m.channel === activeChannel)
                      .map((m) => (
                        <div key={m.id} className="leading-relaxed">
                          <span className={`font-bold ${accentText}`}>{m.senderName}: </span>
                          <span className="text-[#E6DDD0]">{m.text}</span>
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
                      placeholder={t('messagePlaceholder', {
                        channel: channelLabel(activeChannel),
                      })}
                      maxLength={280}
                      className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#C8A252]/25 bg-[#0C0E13] text-sm text-[#EDE3D2] focus:outline-none focus:border-[#C8A252]"
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] px-4 rounded-xl bg-[#8C1D24] text-[#EDE3D2] text-xs font-bold hover:bg-[#A8242C] whitespace-nowrap"
                    >
                      {t('send')}
                    </button>
                  </form>
                ) : (
                  <div className={`pt-2 text-[11px] text-center ${mutedText}`}>
                    {state.phase === 'NIGHT' && !isMafia && state.you.alive
                      ? t('dayChatSilenced')
                      : t('readOnlyNow')}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {resolvedAbilityResult && (
                  <div className="rounded-xl border border-[#C8A252]/40 bg-[#0E1117] p-3.5 text-xs font-semibold flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-[#E6C987]" />
                    <span>{resolvedAbilityResult}</span>
                  </div>
                )}

                {resolvedAnnouncements.length > 0 ? (
                  <div className="space-y-2">
                    <h3 className={`font-display font-bold text-sm ${accentText}`}>
                      {t('gazetteTitle')}
                    </h3>
                    <div className="space-y-2">
                      {resolvedAnnouncements.map((line, i) => (
                        <p
                          key={i}
                          className={`p-3 rounded-xl border text-xs leading-relaxed ${subtlePanel}`}
                        >
                          {line}
                        </p>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className={`text-xs text-center py-8 ${mutedText}`}>
                    {t('noDispatchesYet')}
                  </p>
                )}

                {state.pendingEffects.length > 0 && (
                  <div className="space-y-2">
                    {state.pendingEffects.map((fx) => (
                      <div
                        key={fx.id}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-semibold ${subtlePanel}`}
                      >
                        {renderEffectIcon(fx)}
                        <span>{formatMsg(fx.labelMsg, fx.label)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {state.you.isHost && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={state.settings.revealOnDeath}
                    onClick={onToggleRevealOnDeath}
                    className={`w-full min-h-[50px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-start transition-colors ${
                      state.settings.revealOnDeath
                        ? 'bg-[#191F29] border-[#C8A252]/40 text-[#EDE3D2]'
                        : 'bg-[#2A1317]/90 border-[#A8242C]/60 text-[#EDE3D2]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#E6C987]">
                        {t('revealKilledTitle')}
                      </div>
                      <div className="text-[11px] text-[#C8BFA8] mt-0.5">
                        {state.settings.revealOnDeath
                          ? t('revealKilledOnDesc')
                          : t('revealKilledOffDesc')}
                      </div>
                    </div>
                    <span
                      dir="ltr"
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                        state.settings.revealOnDeath
                          ? 'bg-[#C8A252] border-[#E6C987]'
                          : 'bg-[#0E1117] border-[#A8242C]/70'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full transition-transform ${
                          state.settings.revealOnDeath
                            ? 'translate-x-5.5 bg-[#0E0F14]'
                            : 'translate-x-1 bg-[#EDE3D2]'
                        }`}
                      />
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenCheatSheet();
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-[#C8A252]/30 bg-[#0E1117] hover:bg-[#1B202C] text-xs font-semibold inline-flex items-center justify-center gap-2 text-[#E6C987]"
                >
                  <BookOpen className="w-4 h-4" />
                  {t('roleGuide')}
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Compact Mobile Bottom Nav (<= 15% height) */}
      <nav
        className={`md:hidden fixed bottom-0 left-0 right-0 z-30 border-t backdrop-blur-md grid grid-cols-3 h-16 transition-colors duration-[1350ms] ${
          isNight
            ? 'bg-[#0C0E13]/95 border-[#C8A252]/25 text-[#9CA3B5]'
            : 'bg-[#14110F]/95 border-[#D99B38]/35 text-[#B5A895]'
        }`}
        aria-label="Match sections"
      >
        <button
          type="button"
          onClick={() => setMobileTab('stage')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
            mobileTab === 'stage' ? accentText : ''
          }`}
        >
          <Sparkles className="w-5 h-5" />
          <span>{t('tabTable')}</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('players')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
            mobileTab === 'players' ? accentText : ''
          }`}
        >
          <Users className="w-5 h-5" />
          <span>
            {t('tabSeats')} ({livingPlayers.length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => openDrawer()}
          className="relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold"
        >
          {state.settings.inPersonMode ? (
            <ScrollText className="w-5 h-5" />
          ) : (
            <MessageSquare className="w-5 h-5" />
          )}
          <span>{state.settings.inPersonMode ? t('drawerDispatches') : t('tabChat')}</span>
          {unreadCount > 0 && (
            <span
              dir="ltr"
              className="absolute top-1.5 end-6 font-mono-nums min-w-[16px] h-[16px] px-1 rounded-full bg-[#8C1D24] text-[#EDE3D2] text-[9px] font-bold inline-flex items-center justify-center"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </nav>
    </div>
  );
};
