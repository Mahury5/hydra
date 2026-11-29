import React, { useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Crown,
  Minus,
  Plus,
  Shuffle,
  Trash2,
  Users,
  Play,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import { ROLES, ROLE_ORDER } from '../../shared/roles.ts';
import type { ClientGameState, GameSettings, RoleId } from '../../shared/types.ts';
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
      className="w-36 h-36 rounded-xl bg-[#F5EFE6] p-2 border border-amber-200/30 shrink-0"
      role="img"
      aria-label="QR code to join room"
    >
      <rect x="-2" y="-2" width={matrix.size + 4} height={matrix.size + 4} fill="#F5EFE6" />
      {matrix.cells.map((c, idx) => (
        <rect key={idx} x={c.x} y={c.y} width={1} height={1} fill="#12141C" />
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

  return (
    <div className="min-h-screen text-[#F5EFE6] pb-24 lg:pb-12">
      <header className="sticky top-0 z-30 bg-[#0B0D12]/90 backdrop-blur-md border-b border-amber-200/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display font-bold text-lg tracking-wide text-[#E7C679] whitespace-nowrap shrink-0">
              Mafia 3ZZ0
            </span>
            <span className="text-xs font-mono-nums font-semibold text-stone-400 whitespace-nowrap">
              Table {state.roomCode}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenGallery}
              className="min-h-[40px] px-3 rounded-lg border border-amber-200/20 bg-[#151822] text-xs font-semibold text-amber-100 hover:bg-[#1E2230] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#D4A853]" />
              <span className="hidden sm:inline">Role Guide</span>
            </button>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="min-h-[40px] px-3 rounded-lg text-xs font-semibold text-stone-400 hover:text-white hover:bg-white/5 whitespace-nowrap"
            >
              Leave
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-[#141720]/95 border border-amber-200/15 rounded-2xl p-5 shadow-xl">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              <InlineQrSvg url={joinUrl} />
              <div className="flex-1 min-w-0 text-center sm:text-left space-y-2.5 w-full">
                <div>
                  <p className="text-xs font-medium text-stone-400">Secret Table Code</p>
                  <p className="font-mono-nums text-3xl font-bold tracking-widest text-[#E7C679]">
                    {state.roomCode}
                  </p>
                </div>
                <p className="text-xs text-stone-400 break-all">{joinUrl}</p>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl bg-[#991B1B] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#B91C1C] transition-colors"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Invite Copied' : 'Copy Table Link'}
                </button>
              </div>
            </div>
          </section>

          <section className="bg-[#141720]/95 border border-amber-200/15 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#D4A853]" />
                <h2 className="font-display font-bold text-base text-[#F8F3EA]">
                  Seated Players ({activeCount})
                </h2>
              </div>
              {isHost && (
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ hostPlays: !state.settings.hostPlays })}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold border transition-colors ${
                    state.settings.hostPlays
                      ? 'bg-[#1D212E] border-white/15 text-stone-200'
                      : 'bg-amber-950/60 border-amber-500/40 text-amber-200'
                  }`}
                >
                  Host: {state.settings.hostPlays ? 'Playing' : 'Moderator Only'}
                </button>
              )}
            </div>

            <div className="divide-y divide-white/5">
              {state.players.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        p.connected ? 'bg-emerald-400' : 'bg-stone-600'
                      }`}
                      title={p.connected ? 'Connected' : 'Disconnected'}
                    />
                    <span className="font-medium text-sm truncate text-stone-100">{p.name}</span>
                    {p.isHost && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4A853] shrink-0">
                        <Crown className="w-3.5 h-3.5" />
                        Boss{p.isModeratorOnly ? ' (Mod)' : ''}
                      </span>
                    )}
                    {p.id === state.you.id && (
                      <span className="text-xs text-stone-500 shrink-0">(You)</span>
                    )}
                  </div>
                  {isHost && p.id !== state.you.id && (
                    <button
                      type="button"
                      onClick={() => onKickPlayer(p.id)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-stone-500 hover:text-red-400 hover:bg-red-950/40 transition-colors"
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

          <section className="bg-[#141720]/95 border border-amber-200/15 rounded-2xl p-5 shadow-xl space-y-3">
            <h2 className="font-display font-bold text-sm text-[#E7C679]">Parlor Chat</h2>
            <div className="h-36 overflow-y-auto space-y-1.5 pr-1 text-xs">
              {state.chatMessages.length === 0 ? (
                <p className="text-stone-500 py-6 text-center">The parlor is quiet...</p>
              ) : (
                state.chatMessages.map((m) => (
                  <div key={m.id} className="leading-relaxed">
                    <span className="font-semibold text-amber-200">{m.senderName}: </span>
                    <span className="text-stone-300">{m.text}</span>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleChatSubmit} className="flex gap-2">
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Whisper to the table..."
                maxLength={240}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-white/10 bg-[#0D1017] text-sm text-white placeholder:text-stone-500 focus:outline-none focus:border-[#D4A853]"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl bg-[#D4A853] text-[#14110B] text-xs font-bold hover:bg-[#E2BA6A]"
              >
                Send
              </button>
            </form>
          </section>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-[#141720]/95 border border-amber-200/15 rounded-2xl p-5 sm:p-6 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#F8F3EA]">
                  Syndicate Setup &amp; Deck
                </h2>
                <p className="text-xs text-stone-400 mt-0.5">
                  {isHost
                    ? 'Deal the exact balance of Town, Mafia, and Neutral cards.'
                    : 'Waiting for the Host to deal the cards.'}
                </p>
              </div>
              <div className="font-mono-nums text-xs font-semibold text-[#D4A853]">
                {assignedCount} / {activeCount} Cards Assigned
              </div>
            </div>

            {isHost && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-stone-400 mr-1">Presets:</span>
                {(['classic', 'chaos', 'minimal'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onApplyPreset(preset)}
                    className="min-h-[40px] px-3.5 rounded-xl border border-white/10 bg-[#1B1F2B] hover:bg-[#232838] text-xs font-semibold capitalize text-stone-100"
                  >
                    {preset}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onRandomizeRoles}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#D4A853] text-[#14110B] hover:bg-[#E2BA6A] text-xs font-bold inline-flex items-center gap-1.5 ml-auto"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  Randomize
                </button>
              </div>
            )}

            {state.validationErrors.length > 0 && (
              <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-700/50 text-red-200 text-xs space-y-1">
                {state.validationErrors.map((err, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                    <span>{err}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ROLE_ORDER.map((id) => {
                const role = ROLES[id];
                const qty = state.settings.roleCounts[id] || 0;
                return (
                  <div
                    key={id}
                    className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border transition-colors ${
                      qty > 0
                        ? 'border-amber-200/25 bg-[#1B1F2B]'
                        : 'border-white/5 bg-[#11141C] opacity-70'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                        style={{ backgroundColor: role.cardBg, color: role.cardText }}
                      >
                        <RoleGlyph roleId={id} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-stone-100 truncate">
                          {role.name}
                        </div>
                        <div className="text-[11px] text-stone-400 truncate">
                          {role.teamLabel}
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
                            className="w-9 h-9 rounded-lg border border-white/10 bg-[#12151E] flex items-center justify-center text-stone-200 hover:bg-[#1E2230] disabled:opacity-30"
                            aria-label={`Decrease ${role.name}`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center font-mono-nums text-xs font-bold text-[#E7C679]">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustRole(id, 1)}
                            className="w-9 h-9 rounded-lg border border-white/10 bg-[#12151E] flex items-center justify-center text-stone-200 hover:bg-[#1E2230]"
                            aria-label={`Increase ${role.name}`}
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

            <div className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-stone-300">
                  Phase Timers (seconds)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Night', key: 'nightSec' as const, val: state.settings.nightSec },
                    { label: 'Discuss', key: 'discussionSec' as const, val: state.settings.discussionSec },
                    { label: 'Vote', key: 'votingSec' as const, val: state.settings.votingSec },
                  ].map((t) => (
                    <div key={t.key} className="bg-[#0D1017] border border-white/10 rounded-xl p-2 text-center">
                      <span className="block text-[11px] text-stone-400">{t.label}</span>
                      {isHost ? (
                        <input
                          type="number"
                          min={15}
                          max={300}
                          step={5}
                          value={t.val}
                          onChange={(e) =>
                            onUpdateSettings({ [t.key]: Number(e.target.value) || 30 })
                          }
                          className="w-full text-center font-mono-nums text-sm font-bold text-[#E7C679] bg-transparent focus:outline-none mt-0.5"
                        />
                      ) : (
                        <span className="font-mono-nums text-sm font-bold text-[#E7C679]">{t.val}s</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-stone-300">
                  Mafia Night Kill Rule
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'SHARED_VOTE' as const, label: 'Shared Vote' },
                    { id: 'GODFATHER_OVERRIDE' as const, label: 'Godfather Override' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ mafiaKillRule: opt.id })}
                      className={`min-h-[40px] px-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                        state.settings.mafiaKillRule === opt.id
                          ? 'bg-[#991B1B] text-white border-red-600'
                          : 'bg-[#0D1017] text-stone-300 border-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-300">
                  Tie-Vote Rule
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'REVOTE_THEN_NONE' as const, label: 'Brief Revote then None' },
                    { id: 'NO_ELIMINATION' as const, label: 'No Elimination' },
                    { id: 'RANDOM' as const, label: 'Random Tiebreak' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ tieRule: opt.id })}
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border transition-colors ${
                        state.settings.tieRule === opt.id
                          ? 'bg-[#991B1B] text-white border-red-600'
                          : 'bg-[#0D1017] text-stone-300 border-white/10'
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
                      ? 'bg-[#D4A853]/15 border-[#D4A853]/50 text-[#E7C679]'
                      : 'bg-[#0D1017] border-white/10 text-stone-300'
                  }`}
                >
                  Ballots: {state.settings.openBallots ? 'Open (Show Stacks)' : 'Secret'}
                </button>
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() =>
                    onUpdateSettings({ inPersonMode: !state.settings.inPersonMode })
                  }
                  className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold border transition-colors ${
                    state.settings.inPersonMode
                      ? 'bg-amber-950/60 border-amber-500/40 text-amber-200'
                      : 'bg-[#0D1017] border-white/10 text-stone-300'
                  }`}
                >
                  Table Mode: {state.settings.inPersonMode ? 'In-Person (No Chat)' : 'Built-In Chat'}
                </button>
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() =>
                    onUpdateSettings({ revealOnDeath: !state.settings.revealOnDeath })
                  }
                  className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold border transition-colors ${
                    state.settings.revealOnDeath
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                      : 'bg-[#0D1017] border-white/10 text-stone-400'
                  }`}
                >
                  Reveal Role on Death: {state.settings.revealOnDeath ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() =>
                    onUpdateSettings({ lastWordsEnabled: !state.settings.lastWordsEnabled })
                  }
                  className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold border transition-colors ${
                    state.settings.lastWordsEnabled
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                      : 'bg-[#0D1017] border-white/10 text-stone-400'
                  }`}
                >
                  Last Words: {state.settings.lastWordsEnabled ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            {isHost && (
              <div className="pt-2">
                <button
                  type="button"
                  disabled={!state.canStart}
                  onClick={onStartGame}
                  className="w-full min-h-[52px] rounded-xl bg-[#991B1B] text-white font-display font-bold text-lg tracking-wide inline-flex items-center justify-center gap-2 hover:bg-[#B91C1C] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-lg"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Deal the Cards
                </button>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};
