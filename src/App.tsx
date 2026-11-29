import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, PlusCircle, LogIn, Volume2, VolumeX, Sparkles, AlertTriangle } from 'lucide-react';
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
            clearErrorSoon(msg.message);
          } else if (msg.type === 'kicked') {
            intentionalLeaveRef.current = true;
            if (activeSessionRef.current) {
              sessionStorage.removeItem(
                `${SESSION_KEY_PREFIX}${activeSessionRef.current.roomCode}`
              );
            }
            activeSessionRef.current = null;
            setGameState(null);
            clearErrorSoon(msg.reason);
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
    const name = playerName.trim() || 'Boss';
    setPlayerName(name);
    connectAndSend({ type: 'create_room', playerName: name });
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!code) {
      clearErrorSoon('Enter a room code to join.');
      return;
    }
    const name = playerName.trim() || 'Player';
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

  return (
    <div className={reducedMotion ? 'reduced-motion' : ''}>
      <AtmosphereSky mode={skyMode} reducedMotion={reducedMotion} />

      {errorMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-[calc(100%-2rem)]">
          <div className="bg-red-800 border border-red-500/50 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-300" />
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
        <div className="min-h-screen text-[#F5EFE6] flex flex-col">
          <header className="border-b border-amber-200/15 bg-[#0B0D12]/85 backdrop-blur-md">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
              <span className="font-display font-bold text-xl tracking-wide text-[#E7C679] whitespace-nowrap shrink-0">
                Mafia 3ZZ0
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="min-h-[40px] min-w-[40px] rounded-lg border border-white/10 bg-[#151822] flex items-center justify-center text-stone-300 hover:bg-[#1E2230]"
                  aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={toggleReducedMotion}
                  className="min-h-[40px] px-3 rounded-lg border border-white/10 bg-[#151822] text-xs font-semibold text-stone-300 hover:bg-[#1E2230] whitespace-nowrap"
                >
                  Motion: {reducedMotion ? 'Reduced' : 'Full'}
                </button>
                <button
                  type="button"
                  onClick={() => setView('gallery')}
                  className="min-h-[40px] px-3.5 rounded-lg bg-[#D4A853] text-[#14110B] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#E2BA6A] whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Card Gallery
                </button>
              </div>
            </div>
          </header>

          <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-semibold tracking-wider text-[#D4A853]">
                  The Syndicate Table · 14 Roles
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#F8F3EA] text-balance leading-[1.12]">
                  Trust no alibi. Survive until dawn.
                </h1>
                <p className="text-sm sm:text-base text-stone-300 leading-relaxed max-w-lg">
                  Open a private table from any phone or desktop. Secret roles are dealt by the
                  server, Night &amp; Day shift across the city, and every whisper stays locked to
                  its faction.
                </p>
              </div>

              <div className="bg-[#141720]/95 border border-amber-200/20 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5">
                <div>
                  <label
                    htmlFor="player-name-input"
                    className="block text-xs font-semibold text-stone-300 mb-1.5"
                  >
                    Your Alias
                  </label>
                  <input
                    id="player-name-input"
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Enter your name"
                    maxLength={20}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-white/15 bg-[#0B0D14] text-sm font-medium text-white placeholder:text-stone-500 focus:outline-none focus:border-[#D4A853]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <form onSubmit={handleCreateRoom}>
                    <button
                      type="submit"
                      disabled={connecting}
                      className="w-full min-h-[48px] px-4 rounded-xl bg-[#991B1B] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#B91C1C] disabled:opacity-50 transition-colors shadow-lg"
                    >
                      <PlusCircle className="w-4 h-4" />
                      Open New Table
                    </button>
                  </form>

                  <form onSubmit={handleJoinRoom} className="flex gap-2">
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="Code"
                      maxLength={6}
                      aria-label="Room code"
                      className="w-24 min-h-[48px] px-3 rounded-xl border border-white/15 bg-[#0B0D14] font-mono-nums text-sm font-bold uppercase text-center text-[#E7C679] placeholder:text-stone-600 focus:outline-none focus:border-[#D4A853]"
                    />
                    <button
                      type="submit"
                      disabled={connecting}
                      className="flex-1 min-h-[48px] px-3 rounded-xl border border-[#D4A853]/50 bg-[#1B1F2B] text-[#F5EFE6] font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[#252A3A] disabled:opacity-50 transition-colors"
                    >
                      <LogIn className="w-4 h-4 text-[#D4A853]" />
                      Join
                    </button>
                  </form>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-stone-400">
                <button
                  type="button"
                  onClick={() => setView('gallery')}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#E7C679] hover:underline"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#D4A853]" />
                  Inspect All 14 Role Cards &amp; Animations
                </button>
                <span aria-hidden="true">·</span>
                <span>4–20+ Players</span>
                <span aria-hidden="true">·</span>
                <span>Server-Narrated WebSockets</span>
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
              <p className="mt-5 text-xs text-stone-400">
                Tap any card to test the 3D privacy flip
              </p>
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
