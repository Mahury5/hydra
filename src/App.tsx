import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, BookOpen, LogIn, PlusCircle, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type {
  ClientGameState,
  ClientToServerMessage,
  ServerToClientMessage,
} from '../shared/types.ts';
import { AtmosphereSky } from './components/AtmosphereSky.tsx';
import { CardGallery } from './components/CardGallery.tsx';
import { CheatSheetModal } from './components/CheatSheetModal.tsx';
import { GameOverView } from './components/GameOverView.tsx';
import { GameView } from './components/GameView.tsx';
import { LobbyView } from './components/LobbyView.tsx';
import { RoleCard } from './components/RoleCard.tsx';
import { LanguageToggle, useLanguage } from './contexts/LanguageContext.tsx';
import { soundEngine } from './utils/audio.ts';

const SESSION_KEY_PREFIX = 'mafia3zz0_session_';

interface SavedSession {
  roomCode: string;
  playerName: string;
  sessionToken: string;
}

function getInitialRoomParam(): string {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  return (params.get('room') || '').toUpperCase().slice(0, 6);
}

function getInitialReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

export default function App() {
  const { t, formatMsg, lang } = useLanguage();
  const [view, setView] = useState<'home' | 'gallery'>('home');
  const [playerName, setPlayerName] = useState('');
  const [joinCode, setJoinCode] = useState(getInitialRoomParam);
  const [gameState, setGameState] = useState<ClientGameState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(getInitialReducedMotion);
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [heroFlipped, setHeroFlipped] = useState(true);

  const wsRef = useRef<WebSocket | null>(null);
  const activeSessionRef = useRef<SavedSession | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intentionalLeaveRef = useRef(false);
  const formatMsgRef = useRef(formatMsg);
  formatMsgRef.current = formatMsg;

  const clearErrorSoon = useCallback((msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => {
      setErrorMsg((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  const connectAndSend = useCallback(
    (initialAction: ClientToServerMessage) => {
      intentionalLeaveRef.current = false;
      setConnecting(true);

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify(initialAction));
        return;
      }

      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
      }

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnecting(false);
        ws.send(JSON.stringify(initialAction));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as ServerToClientMessage;
          if (msg.type === 'session_established') {
            const session: SavedSession = {
              roomCode: msg.roomCode,
              playerName: playerName.trim() || activeSessionRef.current?.playerName || 'Player',
              sessionToken: msg.sessionToken,
            };
            activeSessionRef.current = session;
            sessionStorage.setItem(
              `${SESSION_KEY_PREFIX}${msg.roomCode}`,
              JSON.stringify(session)
            );
            const url = new URL(window.location.href);
            url.searchParams.set('room', msg.roomCode);
            window.history.replaceState({}, '', url.toString());
          } else if (msg.type === 'state_sync') {
            setGameState(msg.state);
            setConnecting(false);
          } else if (msg.type === 'error') {
            setConnecting(false);
            clearErrorSoon(formatMsgRef.current(msg.msg, msg.message));
          } else if (msg.type === 'kicked') {
            intentionalLeaveRef.current = true;
            if (activeSessionRef.current) {
              sessionStorage.removeItem(
                `${SESSION_KEY_PREFIX}${activeSessionRef.current.roomCode}`
              );
            }
            activeSessionRef.current = null;
            setGameState(null);
            clearErrorSoon(formatMsgRef.current(msg.msg, msg.reason));
          }
        } catch {
          // ignore malformed
        }
      };

      ws.onclose = () => {
        setConnecting(false);
        if (!intentionalLeaveRef.current && activeSessionRef.current) {
          const saved = activeSessionRef.current;
          reconnectTimerRef.current = setTimeout(() => {
            connectAndSend({
              type: 'join_room',
              roomCode: saved.roomCode,
              playerName: saved.playerName,
              sessionToken: saved.sessionToken,
            });
          }, 1500);
        }
      };
    },
    [playerName, clearErrorSoon]
  );

  useEffect(() => {
    const code = getInitialRoomParam();
    if (code) {
      const raw = sessionStorage.getItem(`${SESSION_KEY_PREFIX}${code}`);
      if (raw) {
        try {
          const saved = JSON.parse(raw) as SavedSession;
          activeSessionRef.current = saved;
          setPlayerName(saved.playerName);
          connectAndSend({
            type: 'join_room',
            roomCode: saved.roomCode,
            playerName: saved.playerName,
            sessionToken: saved.sessionToken,
          });
        } catch {
          // ignore invalid session
        }
      }
    }
    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) wsRef.current.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendAction = useCallback((msg: ClientToServerMessage) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackBoss = lang === 'ar' ? 'الزعيم' : 'Boss';
    const name = playerName.trim() || fallbackBoss;
    setPlayerName(name);
    connectAndSend({ type: 'create_room', playerName: name });
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!code) {
      clearErrorSoon(t('enterCodeError'));
      return;
    }
    const fallbackPlayer = lang === 'ar' ? 'لاعب' : 'Player';
    const name = playerName.trim() || fallbackPlayer;
    setPlayerName(name);
    let savedToken: string | undefined;
    try {
      const raw = sessionStorage.getItem(`${SESSION_KEY_PREFIX}${code}`);
      if (raw) {
        savedToken = (JSON.parse(raw) as SavedSession).sessionToken;
      }
    } catch {
      // ignore
    }
    connectAndSend({
      type: 'join_room',
      roomCode: code,
      playerName: name,
      sessionToken: savedToken,
    });
  };

  const handleLeaveRoom = () => {
    intentionalLeaveRef.current = true;
    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    if (activeSessionRef.current) {
      sessionStorage.removeItem(`${SESSION_KEY_PREFIX}${activeSessionRef.current.roomCode}`);
    }
    activeSessionRef.current = null;
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setGameState(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
  };

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      if (!next) {
        soundEngine.unlock();
      }
      return next;
    });
  };

  const toggleReducedMotion = () => {
    setReducedMotion((r) => !r);
  };

  const inActiveMatch = Boolean(
    gameState && gameState.phase !== 'LOBBY' && gameState.phase !== 'GAME_OVER'
  );
  const skyMode: 'noir' | 'day' | 'night' = inActiveMatch
    ? gameState?.isNightAtmosphere
      ? 'night'
      : 'day'
    : 'noir';
  const modalUsesDark = skyMode !== 'day';

  useEffect(() => {
    soundEngine.setAmbience(skyMode);
  }, [skyMode]);

  useEffect(() => {
    const handleFirstGesture = () => {
      soundEngine.unlock();
    };
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  return (
    <div className={reducedMotion ? 'reduced-motion' : ''}>
      <AtmosphereSky mode={skyMode} reducedMotion={reducedMotion} />

      {errorMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-[calc(100%-2rem)]">
          <div className="bg-[#7A181F] border border-[#C8A252]/55 text-[#EDE3D2] px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#E6C987]" />
            <span>{errorMsg}</span>
          </div>
        </div>
      )}

      {view === 'gallery' && !gameState ? (
        <CardGallery
          onBack={() => setView('home')}
          reducedMotion={reducedMotion}
          onToggleReducedMotion={toggleReducedMotion}
        />
      ) : gameState ? (
        gameState.phase === 'LOBBY' ? (
          <LobbyView
            state={gameState}
            onUpdateSettings={(settings) => sendAction({ type: 'update_settings', settings })}
            onApplyPreset={(preset) => sendAction({ type: 'apply_preset', preset })}
            onRandomizeRoles={() => sendAction({ type: 'randomize_roles' })}
            onStartGame={() => sendAction({ type: 'start_game' })}
            onKickPlayer={(targetPlayerId) =>
              sendAction({ type: 'kick_player', targetPlayerId })
            }
            onSendChat={(text) => sendAction({ type: 'send_chat', channel: 'day', text })}
            onOpenGallery={() => setCheatSheetOpen(true)}
            onLeaveRoom={handleLeaveRoom}
          />
        ) : gameState.phase === 'GAME_OVER' ? (
          <GameOverView
            state={gameState}
            reducedMotion={reducedMotion}
            onReturnToLobby={() => sendAction({ type: 'return_to_lobby' })}
            onLeaveRoom={handleLeaveRoom}
          />
        ) : (
          <GameView
            state={gameState}
            muted={muted}
            reducedMotion={reducedMotion}
            onToggleMute={toggleMute}
            onToggleReducedMotion={toggleReducedMotion}
            onOpenCheatSheet={() => setCheatSheetOpen(true)}
            onTogglePause={() => sendAction({ type: 'toggle_pause' })}
            onSkipPhase={() => sendAction({ type: 'skip_phase' })}
            onToggleRevealOnDeath={() =>
              sendAction({
                type: 'update_settings',
                settings: { revealOnDeath: !gameState.settings.revealOnDeath },
              })
            }
            onKickPlayer={(targetPlayerId) =>
              sendAction({ type: 'kick_player', targetPlayerId })
            }
            onMarkRevealReady={() => sendAction({ type: 'mark_reveal_ready' })}
            onSubmitNightAction={(targetId) =>
              sendAction({ type: 'submit_night_action', targetId })
            }
            onSubmitMafiaKillVote={(targetId) =>
              sendAction({ type: 'submit_mafia_kill_vote', targetId })
            }
            onMayorReveal={() => sendAction({ type: 'mayor_reveal' })}
            onSubmitVote={(targetId) => sendAction({ type: 'submit_vote', targetId })}
            onSubmitHunterShot={(targetId) =>
              sendAction({ type: 'submit_hunter_shot', targetId })
            }
            onSendChat={(channel, text) => sendAction({ type: 'send_chat', channel, text })}
          />
        )
      ) : (
        <div className="min-h-screen text-[#EDE3D2] flex flex-col">
          <header className="border-b border-[#C8A252]/25 bg-[#0C0E13]/92 backdrop-blur-md">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-display font-bold text-lg sm:text-xl tracking-wide text-[#E6C987] whitespace-nowrap shrink-0">
                  {t('brand')}
                </span>
                <span className="hidden sm:inline text-xs text-[#A8242C]/85 font-mono-nums" dir="ltr">
                  ♠ ♥ ♦
                </span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <LanguageToggle />
                <button
                  type="button"
                  onClick={toggleMute}
                  className="min-h-[38px] min-w-[38px] rounded-lg border border-[#C8A252]/25 bg-[#161922] flex items-center justify-center text-[#EDE3D2] hover:bg-[#1E222E]"
                  aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={toggleReducedMotion}
                  className="hidden md:inline-flex items-center justify-center min-h-[38px] px-3 rounded-lg border border-[#C8A252]/25 bg-[#161922] text-xs font-semibold text-[#EDE3D2] hover:bg-[#1E222E] whitespace-nowrap"
                >
                  {reducedMotion ? t('motionReduced') : t('motionFull')}
                </button>
                <button
                  type="button"
                  onClick={() => setView('gallery')}
                  className="min-h-[38px] px-3 sm:px-3.5 rounded-lg bg-[#C8A252] text-[#0E0F14] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#D8B465] whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span className="hidden xs:inline sm:inline">{t('cardGallery')}</span>
                </button>
              </div>
            </div>
          </header>

          <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-semibold tracking-wider text-[#C8A252]">
                  {t('kickerHome')}
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#EDE3D2] text-balance leading-[1.15]">
                  {t('heroTitle')}
                </h1>
                <p className="text-sm sm:text-base text-[#A8A095] leading-relaxed max-w-lg">
                  {t('heroBody')}
                </p>
              </div>

              <div className="bg-[#161922]/95 border border-[#C8A252]/30 rounded-3xl p-5 sm:p-6 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] space-y-5">
                <div>
                  <label
                    htmlFor="player-name-input"
                    className="block text-xs font-semibold text-[#C8BFA8] mb-1.5"
                  >
                    {t('aliasLabel')}
                  </label>
                  <input
                    id="player-name-input"
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder={t('aliasPlaceholder')}
                    maxLength={20}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#C8A252]/25 bg-[#0E1117] text-sm font-medium text-[#EDE3D2] placeholder:text-[#787F91] focus:outline-none focus:border-[#C8A252]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <form onSubmit={handleCreateRoom}>
                    <button
                      type="submit"
                      disabled={connecting}
                      className="w-full min-h-[48px] px-4 rounded-xl bg-[#8C1D24] border border-[#C8A252]/35 text-[#EDE3D2] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#A8242C] disabled:opacity-50 transition-colors shadow-lg"
                    >
                      <PlusCircle className="w-4 h-4 shrink-0" />
                      <span className="whitespace-nowrap">{t('openNewTable')}</span>
                    </button>
                  </form>

                  <form onSubmit={handleJoinRoom} className="flex gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder={t('codePlaceholder')}
                      maxLength={6}
                      aria-label={t('codePlaceholder')}
                      className="w-24 min-h-[48px] px-3 rounded-xl border border-[#C8A252]/25 bg-[#0E1117] font-mono-nums text-sm font-bold uppercase text-center text-[#E6C987] placeholder:text-[#787F91] focus:outline-none focus:border-[#C8A252]"
                    />
                    <button
                      type="submit"
                      disabled={connecting}
                      className="flex-1 min-h-[48px] px-3 rounded-xl border border-[#C8A252]/40 bg-[#1B1F2A] text-[#EDE3D2] font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[#232836] disabled:opacity-50 transition-colors"
                    >
                      <LogIn className="w-4 h-4 text-[#C8A252] shrink-0" />
                      <span className="whitespace-nowrap">{t('joinTable')}</span>
                    </button>
                  </form>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[#9CA3B5]">
                <button
                  type="button"
                  onClick={() => setView('gallery')}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#E6C987] hover:underline"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C8A252]" />
                  {t('inspectCardsLink')}
                </button>
                <span aria-hidden="true">·</span>
                <span>{t('playersMeta')}</span>
                <span aria-hidden="true">·</span>
                <span>{t('serverMeta')}</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col items-center justify-center py-4">
              <div className="flex items-center justify-center gap-3 sm:gap-5">
                <div className="-rotate-6 translate-y-3 hidden sm:block">
                  <RoleCard
                    roleId="detective"
                    state={heroFlipped ? 'revealed' : 'hidden'}
                    reducedMotion={reducedMotion}
                    size="md"
                    interactive
                    onFlip={() => {
                      soundEngine.playFlip();
                      setHeroFlipped((f) => !f);
                    }}
                  />
                </div>
                <div className="z-10">
                  <RoleCard
                    roleId="godfather"
                    state={heroFlipped ? 'revealed' : 'hidden'}
                    reducedMotion={reducedMotion}
                    size="md"
                    interactive
                    onFlip={() => {
                      soundEngine.playFlip();
                      setHeroFlipped((f) => !f);
                    }}
                  />
                </div>
                <div className="rotate-6 translate-y-3 hidden sm:block">
                  <RoleCard
                    roleId="jester"
                    state={heroFlipped ? 'revealed' : 'hidden'}
                    reducedMotion={reducedMotion}
                    size="md"
                    interactive
                    onFlip={() => {
                      soundEngine.playFlip();
                      setHeroFlipped((f) => !f);
                    }}
                  />
                </div>
              </div>
              <p className="mt-5 text-xs text-[#9CA3B5] text-center">{t('tapCardFlipHint')}</p>
            </div>
          </main>
        </div>
      )}

      <CheatSheetModal
        open={cheatSheetOpen}
        onClose={() => setCheatSheetOpen(false)}
        isNight={modalUsesDark}
      />
    </div>
  );
}
