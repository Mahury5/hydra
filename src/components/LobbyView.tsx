import React, { useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  Crown,
  Minus,
  Play,
  Plus,
  Shuffle,
  Trash2,
  Users,
} from 'lucide-react';
import { ROLE_POKER_META } from '../../shared/i18n.ts';
import { ROLES, ROLE_ORDER } from '../../shared/roles.ts';
import type { ClientGameState, GameSettings, RoleId } from '../../shared/types.ts';
import { LanguageToggle, useLanguage } from '../contexts/LanguageContext.tsx';
import { RoleGlyph } from './RoleCard.tsx';

interface LobbyViewProps {
  state: ClientGameState;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onApplyPreset: (preset: 'classic' | 'chaos' | 'minimal') => void;
  onRandomizeRoles: () => void;
  onStartGame: () => void;
  onKickPlayer: (targetId: string) => void;
  onSendChat: (text: string) => void;
  onOpenGallery: () => void;
  onLeaveRoom: () => void;
}

function InlineQrSvg({ url }: { url: string }) {
  const matrix = useMemo(() => {
    try {
      const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
      const size = qr.modules.size;
      const cells: Array<{ x: number; y: number }> = [];
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (qr.modules.get(x, y)) {
            cells.push({ x, y });
          }
        }
      }
      return { size, cells };
    } catch {
      return { size: 21, cells: [] };
    }
  }, [url]);

  return (
    <svg
      viewBox={`-2 -2 ${matrix.size + 4} ${matrix.size + 4}`}
      className="w-36 h-36 rounded-xl bg-[#F7F0DF] p-2 border border-[#D4A853]/45 shrink-0"
      role="img"
      aria-label="QR code to join room"
    >
      <rect x="-2" y="-2" width={matrix.size + 4} height={matrix.size + 4} fill="#F7F0DF" />
      {matrix.cells.map((c, idx) => (
        <rect key={idx} x={c.x} y={c.y} width={1} height={1} fill="#1A0E09" />
      ))}
    </svg>
  );
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  state,
  onUpdateSettings,
  onApplyPreset,
  onRandomizeRoles,
  onStartGame,
  onKickPlayer,
  onSendChat,
  onOpenGallery,
  onLeaveRoom,
}) => {
  const { t, tRole, formatMsg } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [chatText, setChatText] = useState('');

  const joinUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?room=${state.roomCode}`
      : `?room=${state.roomCode}`;

  const isHost = state.you.isHost;
  const activeCount = state.players.filter((p) => !p.isModeratorOnly).length;
  const assignedCount = ROLE_ORDER.reduce(
    (sum, id) => sum + (state.settings.roleCounts[id] || 0),
    0
  );

  const resolvedErrors =
    state.validationErrorMsgs && state.validationErrorMsgs.length > 0
      ? state.validationErrorMsgs.map((m) => formatMsg(m, m.text))
      : state.validationErrors;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback
    }
  };

  const adjustRole = (roleId: RoleId, delta: number) => {
    if (!isHost) return;
    const current = state.settings.roleCounts[roleId] || 0;
    const next = Math.max(0, Math.min(20, current + delta));
    onUpdateSettings({
      roleCounts: {
        ...state.settings.roleCounts,
        [roleId]: next,
      },
    });
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText);
    setChatText('');
  };

  const presetLabel = (preset: 'classic' | 'chaos' | 'minimal') => {
    if (preset === 'classic') return t('presetClassic');
    if (preset === 'chaos') return t('presetChaos');
    return t('presetMinimal');
  };

  return (
    <div className="min-h-screen text-[#F7F0DF] pb-24 lg:pb-12">
      <header className="sticky top-0 z-30 bg-[#1B0E09]/92 backdrop-blur-md border-b border-[#D4A853]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display font-bold text-lg tracking-wide text-[#E7C679] whitespace-nowrap shrink-0">
              {t('brand')}
            </span>
            <span className="text-xs font-semibold text-[#CBBBA0] whitespace-nowrap truncate">
              {t('tableLabel')}{' '}
              <span dir="ltr" className="font-mono-nums text-[#E7C679]">
                {state.roomCode}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
            <button
              type="button"
              onClick={onOpenGallery}
              className="min-h-[38px] px-3 rounded-lg border border-[#D4A853]/25 bg-[#0B251A] text-xs font-semibold text-[#F7F0DF] hover:bg-[#113526] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#D4A853]" />
              <span className="hidden sm:inline">{t('roleGuide')}</span>
            </button>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="min-h-[38px] px-3 rounded-lg text-xs font-semibold text-[#CBBBA0] hover:text-white hover:bg-white/5 whitespace-nowrap"
            >
              {t('leave')}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-[#21110B]/95 border border-[#D4A853]/25 rounded-2xl p-5 shadow-xl">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              <InlineQrSvg url={joinUrl} />
              <div className="flex-1 min-w-0 text-center sm:text-start space-y-2.5 w-full">
                <div>
                  <p className="text-xs font-medium text-[#CBBBA0]">{t('secretTableCode')}</p>
                  <p
                    dir="ltr"
                    className="font-mono-nums text-3xl font-bold tracking-widest text-[#E7C679]"
                  >
                    {state.roomCode}
                  </p>
                </div>
                <p dir="ltr" className="text-xs text-[#CBBBA0] break-all">
                  {joinUrl}
                </p>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl bg-[#991B1B] border border-[#D4A853]/30 text-[#F7F0DF] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#B91C1C] transition-colors"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                  {copied ? t('inviteCopied') : t('copyTableLink')}
                </button>
              </div>
            </div>
          </section>

          <section className="bg-[#21110B]/95 border border-[#D4A853]/25 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#D4A853]" />
                <h2 className="font-display font-bold text-base text-[#F7F0DF]">
                  {t('seatedPlayers')} ({activeCount})
                </h2>
              </div>
              {isHost && (
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ hostPlays: !state.settings.hostPlays })}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                    state.settings.hostPlays
                      ? 'bg-[#0B251A] border-[#D4A853]/25 text-[#EFE6D2]'
                      : 'bg-amber-950/70 border-[#D4A853]/50 text-[#E7C679]'
                  }`}
                >
                  {state.settings.hostPlays ? t('hostPlaying') : t('hostModerator')}
                </button>
              )}
            </div>

            <div className="divide-y divide-[#D4A853]/15">
              {state.players.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        p.connected ? 'bg-emerald-400' : 'bg-stone-500'
                      }`}
                      title={p.connected ? 'Connected' : 'Disconnected'}
                    />
                    <span className="font-medium text-sm truncate text-[#F7F0DF]">{p.name}</span>
                    {p.isHost && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#E7C679] shrink-0">
                        <Crown className="w-3.5 h-3.5" />
                        {t('bossLabel')}
                        {p.isModeratorOnly ? ` ${t('modShort')}` : ''}
                      </span>
                    )}
                    {p.id === state.you.id && (
                      <span className="text-xs text-[#CBBBA0] shrink-0">{t('youTag')}</span>
                    )}
                  </div>
                  {isHost && p.id !== state.you.id && (
                    <button
                      type="button"
                      onClick={() => onKickPlayer(p.id)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#CBBBA0] hover:text-red-400 hover:bg-red-950/40 transition-colors"
                      aria-label={`Kick ${p.name}`}
                      title={`Kick ${p.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="bg-[#21110B]/95 border border-[#D4A853]/25 rounded-2xl p-5 shadow-xl space-y-3">
            <h2 className="font-display font-bold text-sm text-[#E7C679]">{t('parlorChat')}</h2>
            <div className="h-36 overflow-y-auto space-y-1.5 pe-1 text-xs">
              {state.chatMessages.length === 0 ? (
                <p className="text-[#CBBBA0]/75 py-6 text-center">{t('parlorQuiet')}</p>
              ) : (
                state.chatMessages.map((m) => (
                  <div key={m.id} className="leading-relaxed">
                    <span className="font-semibold text-[#E7C679]">{m.senderName}: </span>
                    <span className="text-[#EFE6D2]">{m.text}</span>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleChatSubmit} className="flex gap-2">
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder={t('whisperPlaceholder')}
                maxLength={240}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#D4A853]/20 bg-[#0B251A] text-sm text-[#F7F0DF] placeholder:text-[#9CB8AA]/60 focus:outline-none focus:border-[#D4A853]"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl bg-[#D4A853] text-[#1A0E09] text-xs font-bold hover:bg-[#E2BA6A] whitespace-nowrap"
              >
                {t('send')}
              </button>
            </form>
          </section>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-[#21110B]/95 border border-[#D4A853]/25 rounded-2xl p-5 sm:p-6 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#F7F0DF]">
                  {t('deckSetupTitle')}
                </h2>
                <p className="text-xs text-[#CBBBA0] mt-0.5">
                  {isHost ? t('deckSetupHostHint') : t('deckSetupWaitHint')}
                </p>
              </div>
              <div className="font-mono-nums text-xs font-semibold text-[#E7C679]">
                <span dir="ltr">
                  {assignedCount} / {activeCount}
                </span>{' '}
                {t('cardsAssigned')}
              </div>
            </div>

            {isHost && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#CBBBA0] me-1">{t('presets')}</span>
                {(['classic', 'chaos', 'minimal'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onApplyPreset(preset)}
                    className="min-h-[40px] px-3.5 rounded-xl border border-[#D4A853]/20 bg-[#0B251A] hover:bg-[#113526] text-xs font-semibold text-[#F7F0DF]"
                  >
                    {presetLabel(preset)}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onRandomizeRoles}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#D4A853] text-[#1A0E09] hover:bg-[#E2BA6A] text-xs font-bold inline-flex items-center gap-1.5 ms-auto"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  {t('randomize')}
                </button>
              </div>
            )}

            {resolvedErrors.length > 0 && (
              <div className="p-3.5 rounded-xl bg-red-950/70 border border-red-600/50 text-red-100 text-xs space-y-1">
                {resolvedErrors.map((err, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-300" />
                    <span>{err}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ROLE_ORDER.map((id) => {
                const role = ROLES[id];
                const roleCopy = tRole(id);
                const poker = ROLE_POKER_META[id];
                const qty = state.settings.roleCounts[id] || 0;
                return (
                  <div
                    key={id}
                    className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border transition-colors ${
                      qty > 0
                        ? 'border-[#D4A853]/45 bg-[#103324]'
                        : 'border-[#D4A853]/10 bg-[#150A06]/85 opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border border-[#D4A853]/30"
                        style={{ backgroundColor: role.cardBg, color: role.cardText }}
                      >
                        <RoleGlyph roleId={id} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#F7F0DF] truncate">
                          <span className="truncate">{roleCopy.name}</span>
                          <span dir="ltr" className="font-mono-nums text-[10px] text-[#E7C679] shrink-0">
                            {poker.rank}
                            {poker.suitSymbol}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#CBBBA0] truncate">
                          {roleCopy.teamLabel}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isHost ? (
                        <>
                          <button
                            type="button"
                            onClick={() => adjustRole(id, -1)}
                            disabled={qty === 0}
                            className="w-9 h-9 rounded-lg border border-[#D4A853]/20 bg-[#1A0E09] flex items-center justify-center text-[#F7F0DF] hover:bg-[#2A170F] disabled:opacity-30"
                            aria-label={`Decrease ${roleCopy.name}`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center font-mono-nums text-xs font-bold text-[#E7C679]">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustRole(id, 1)}
                            className="w-9 h-9 rounded-lg border border-[#D4A853]/20 bg-[#1A0E09] flex items-center justify-center text-[#F7F0DF] hover:bg-[#2A170F]"
                            aria-label={`Increase ${roleCopy.name}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <span className="font-mono-nums text-xs font-bold px-2 text-[#E7C679]">{qty}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[#D4A853]/20 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#E5D7BF]">
                  {t('phaseTimers')}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: t('nightLabel'), key: 'nightSec' as const, val: state.settings.nightSec },
                    {
                      label: t('discussLabel'),
                      key: 'discussionSec' as const,
                      val: state.settings.discussionSec,
                    },
                    { label: t('voteLabel'), key: 'votingSec' as const, val: state.settings.votingSec },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="bg-[#0B251A] border border-[#D4A853]/20 rounded-xl p-2 text-center"
                    >
                      <span className="block text-[11px] text-[#CBBBA0]">{item.label}</span>
                      {isHost ? (
                        <input
                          type="number"
                          dir="ltr"
                          min={15}
                          max={300}
                          step={5}
                          value={item.val}
                          onChange={(e) =>
                            onUpdateSettings({ [item.key]: Number(e.target.value) || 30 })
                          }
                          className="w-full text-center font-mono-nums text-sm font-bold text-[#E7C679] bg-transparent focus:outline-none mt-0.5"
                        />
                      ) : (
                        <span dir="ltr" className="font-mono-nums text-sm font-bold text-[#E7C679]">
                          {item.val}s
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#E5D7BF]">
                  {t('mafiaKillRule')}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'SHARED_VOTE' as const, label: t('sharedVote') },
                    { id: 'GODFATHER_OVERRIDE' as const, label: t('godfatherOverride') },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ mafiaKillRule: opt.id })}
                      className={`min-h-[40px] px-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                        state.settings.mafiaKillRule === opt.id
                          ? 'bg-[#991B1B] text-[#F7F0DF] border-[#D4A853]/50'
                          : 'bg-[#0B251A] text-[#EFE6D2] border-[#D4A853]/20'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <label className="block text-xs font-semibold text-[#E5D7BF]">
                  {t('tieVoteRule')}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'REVOTE_THEN_NONE' as const, label: t('revoteThenNone') },
                    { id: 'NO_ELIMINATION' as const, label: t('noElimination') },
                    { id: 'RANDOM' as const, label: t('randomTiebreak') },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ tieRule: opt.id })}
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border transition-colors ${
                        state.settings.tieRule === opt.id
                          ? 'bg-[#991B1B] text-[#F7F0DF] border-[#D4A853]/50'
                          : 'bg-[#0B251A] text-[#EFE6D2] border-[#D4A853]/20'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2 flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() =>
                    onUpdateSettings({ openBallots: !state.settings.openBallots })
                  }
                  className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold border transition-colors ${
                    state.settings.openBallots
                      ? 'bg-[#D4A853]/18 border-[#D4A853]/55 text-[#E7C679]'
                      : 'bg-[#0B251A] border-[#D4A853]/20 text-[#EFE6D2]'
                  }`}
                >
                  {state.settings.openBallots ? t('ballotsOpen') : t('ballotsSecret')}
                </button>
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() =>
                    onUpdateSettings({ inPersonMode: !state.settings.inPersonMode })
                  }
                  className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold border transition-colors ${
                    state.settings.inPersonMode
                      ? 'bg-amber-950/65 border-[#D4A853]/45 text-[#E7C679]'
                      : 'bg-[#0B251A] border-[#D4A853]/20 text-[#EFE6D2]'
                  }`}
                >
                  {state.settings.inPersonMode ? t('tableModeInPerson') : t('tableModeChat')}
                </button>
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() =>
                    onUpdateSettings({ revealOnDeath: !state.settings.revealOnDeath })
                  }
                  className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold border transition-colors ${
                    state.settings.revealOnDeath
                      ? 'bg-[#103828] border-emerald-400/45 text-emerald-200'
                      : 'bg-[#0B251A] border-[#D4A853]/20 text-[#CBBBA0]'
                  }`}
                >
                  {state.settings.revealOnDeath ? t('revealOnDeathOn') : t('revealOnDeathOff')}
                </button>
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() =>
                    onUpdateSettings({ lastWordsEnabled: !state.settings.lastWordsEnabled })
                  }
                  className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold border transition-colors ${
                    state.settings.lastWordsEnabled
                      ? 'bg-[#103828] border-emerald-400/45 text-emerald-200'
                      : 'bg-[#0B251A] border-[#D4A853]/20 text-[#CBBBA0]'
                  }`}
                >
                  {state.settings.lastWordsEnabled ? t('lastWordsOn') : t('lastWordsOff')}
                </button>
              </div>
            </div>

            {isHost && (
              <div className="pt-2">
                <button
                  type="button"
                  disabled={!state.canStart}
                  onClick={onStartGame}
                  className="w-full min-h-[52px] rounded-xl bg-[#991B1B] border border-[#D4A853]/40 text-[#F7F0DF] font-display font-bold text-lg tracking-wide inline-flex items-center justify-center gap-2 hover:bg-[#B91C1C] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-lg"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {t('dealCards')}
                </button>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};
