import crypto from 'crypto';
import type { WebSocket } from 'ws';
import {
  ROLES,
  ROLE_ORDER,
  buildPresetRoleCounts,
  createDefaultSettings,
  randomizeRoleCounts,
  validateRoleSetupLocalized,
} from '../shared/roles.ts';
import { createMsg } from '../shared/i18n.ts';
import type {
  ChatChannel,
  ChatMessage,
  ClientGameState,
  GameSettings,
  LocalizedMessage,
  Phase,
  PublicPlayerView,
  RoleId,
  TargetChoice,
  TimelineEntry,
  VisualEffectEvent,
  VoteTally,
  WinnerSummary,
} from '../shared/types.ts';

interface ServerPlayer {
  id: string;
  sessionToken: string;
  name: string;
  connected: boolean;
  socket: WebSocket | null;
  isHost: boolean;
  isModeratorOnly: boolean;
  alive: boolean;
  roleId: RoleId | null;
  revealedMayor: boolean;
  vigilanteShotsLeft: number;
  wonAsJester: boolean;
  eliminatedRound: number | null;
  nightTargetId: TargetChoice;
  mafiaKillTargetId: TargetChoice;
  voteTargetId: TargetChoice;
  blockedThisNight: boolean;
  abilityResult: string | null;
  abilityResultMsg: LocalizedMessage | null;
  readyForNight: boolean;
  privateEffects: VisualEffectEvent[];
}

interface RoomState {
  roomCode: string;
  phase: Phase;
  round: number;
  paused: boolean;
  phaseEndsAt: number | null;
  phaseDurationSec: number;
  remainingMsWhenPaused: number | null;
  settings: GameSettings;
  players: ServerPlayer[];
  revoteCandidates: string[];
  lastWordsSpeakerId: string | null;
  pendingHunterQueue: string[];
  hunterReturnTarget: 'DAY_DISCUSSION' | 'NIGHT' | null;
  publicAnnouncements: string[];
  publicAnnouncementMsgs: LocalizedMessage[];
  publicEffects: VisualEffectEvent[];
  chatMessages: ChatMessage[];
  winners: WinnerSummary | null;
  timeline: TimelineEntry[];
  fastForwardScheduled: boolean;
  lastActivityAt: number;
}

const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function makeId(prefix = 'id'): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function makeRoomCode(existing: Set<string>): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
    }
    if (!existing.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function sanitizeName(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, 20);
  return cleaned || 'Player';
}

function sanitizeChat(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 320);
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isTargetPlayer(choice: TargetChoice): choice is string {
  return typeof choice === 'string' && choice !== 'SKIP';
}

export class GameEngine {
  private rooms = new Map<string, RoomState>();
  private socketIndex = new Map<WebSocket, { roomCode: string; playerId: string }>();
  private tickHandle: ReturnType<typeof setInterval>;

  constructor() {
    this.tickHandle = setInterval(() => this.tick(), 250);
  }

  public destroy(): void {
    clearInterval(this.tickHandle);
  }

  private send(ws: WebSocket | null, payload: unknown): void {
    if (!ws || ws.readyState !== 1) return;
    ws.send(JSON.stringify(payload));
  }

  private sendError(ws: WebSocket, message: string, msg?: LocalizedMessage): void {
    this.send(ws, { type: 'error', message, msg });
  }

  private setRoomAnnouncements(room: RoomState, msgs: LocalizedMessage[]): void {
    room.publicAnnouncementMsgs = msgs;
    room.publicAnnouncements = msgs.map((m) => m.text);
  }

  private pushRoomAnnouncement(room: RoomState, msg: LocalizedMessage): void {
    room.publicAnnouncementMsgs.push(msg);
    room.publicAnnouncements.push(msg.text);
  }

  private unshiftRoomAnnouncement(room: RoomState, msg: LocalizedMessage): void {
    room.publicAnnouncementMsgs.unshift(msg);
    room.publicAnnouncements.unshift(msg.text);
  }

  private getActivePlayers(room: RoomState): ServerPlayer[] {
    return room.players.filter((p) => !p.isModeratorOnly);
  }

  private getLivingPlayers(room: RoomState): ServerPlayer[] {
    return room.players.filter((p) => !p.isModeratorOnly && p.alive);
  }

  private addTimeline(
    room: RoomState,
    kind: TimelineEntry['kind'],
    summary: string,
    extra?: Partial<TimelineEntry>
  ): void {
    room.timeline.push({
      id: makeId('tl'),
      round: room.round,
      phase: room.phase,
      kind,
      summary,
      ...extra,
    });
  }

  private setPhaseTimer(room: RoomState, durationSec: number): void {
    room.phaseDurationSec = durationSec;
    room.remainingMsWhenPaused = null;
    if (durationSec > 0 && !room.paused) {
      room.phaseEndsAt = Date.now() + durationSec * 1000;
    } else {
      room.phaseEndsAt = null;
    }
  }

  private syncRoleCountsToPlayerCount(room: RoomState, prevActiveCount: number): void {
    const newCount = this.getActivePlayers(room).length;
    if (newCount === prevActiveCount) return;
    const currentTotal = ROLE_ORDER.reduce(
      (sum, id) => sum + (room.settings.roleCounts[id] || 0),
      0
    );
    if (currentTotal === prevActiveCount) {
      const delta = newCount - prevActiveCount;
      if (room.settings.roleCounts.vanilla + delta >= 0) {
        room.settings.roleCounts.vanilla += delta;
      } else {
        room.settings.roleCounts = buildPresetRoleCounts('classic', Math.max(4, newCount));
      }
    }
  }

  public handleCreateRoom(ws: WebSocket, rawName: string): void {
    this.detachSocket(ws);
    const roomCode = makeRoomCode(new Set(this.rooms.keys()));
    const playerId = makeId('p');
    const sessionToken = crypto.randomBytes(16).toString('hex');
    const host: ServerPlayer = {
      id: playerId,
      sessionToken,
      name: sanitizeName(rawName),
      connected: true,
      socket: ws,
      isHost: true,
      isModeratorOnly: false,
      alive: true,
      roleId: null,
      revealedMayor: false,
      vigilanteShotsLeft: 1,
      wonAsJester: false,
      eliminatedRound: null,
      nightTargetId: null,
      mafiaKillTargetId: null,
      voteTargetId: null,
      blockedThisNight: false,
      abilityResult: null,
      abilityResultMsg: null,
      readyForNight: false,
      privateEffects: [],
    };

    const room: RoomState = {
      roomCode,
      phase: 'LOBBY',
      round: 0,
      paused: false,
      phaseEndsAt: null,
      phaseDurationSec: 0,
      remainingMsWhenPaused: null,
      settings: createDefaultSettings(),
      players: [host],
      revoteCandidates: [],
      lastWordsSpeakerId: null,
      pendingHunterQueue: [],
      hunterReturnTarget: null,
      publicAnnouncements: [],
      publicAnnouncementMsgs: [],
      publicEffects: [],
      chatMessages: [],
      winners: null,
      timeline: [],
      fastForwardScheduled: false,
      lastActivityAt: Date.now(),
    };

    this.rooms.set(roomCode, room);
    this.socketIndex.set(ws, { roomCode, playerId });
    this.send(ws, { type: 'session_established', roomCode, playerId, sessionToken });
    this.broadcastRoomState(room);
  }

  public handleJoinRoom(
    ws: WebSocket,
    rawRoomCode: string,
    rawName: string,
    sessionToken?: string
  ): void {
    const roomCode = rawRoomCode.trim().toUpperCase();
    const room = this.rooms.get(roomCode);
    if (!room) {
      const msg = createMsg('room_not_found', `Room "${roomCode}" not found.`, { code: roomCode });
      this.sendError(ws, msg.text, msg);
      return;
    }
    room.lastActivityAt = Date.now();

    if (sessionToken) {
      const existing = room.players.find((p) => p.sessionToken === sessionToken);
      if (existing) {
        this.detachSocket(ws);
        existing.socket = ws;
        existing.connected = true;
        if (room.phase === 'LOBBY' && rawName.trim()) {
          existing.name = sanitizeName(rawName);
        }
        this.socketIndex.set(ws, { roomCode, playerId: existing.id });
        this.send(ws, {
          type: 'session_established',
          roomCode,
          playerId: existing.id,
          sessionToken: existing.sessionToken,
        });
        this.broadcastRoomState(room);
        return;
      }
    }

    if (room.phase !== 'LOBBY') {
      const msg = createMsg(
        'match_already_started',
        'This match has already started. Reconnect from your original tab to rejoin.'
      );
      this.sendError(ws, msg.text, msg);
      return;
    }

    const name = sanitizeName(rawName);
    const duplicateName = room.players.some(
      (p) => p.name.toLowerCase() === name.toLowerCase()
    );
    const finalName = duplicateName ? `${name} #${room.players.length + 1}` : name;

    this.detachSocket(ws);
    const prevActiveCount = this.getActivePlayers(room).length;
    const playerId = makeId('p');
    const newToken = crypto.randomBytes(16).toString('hex');

    room.players.push({
      id: playerId,
      sessionToken: newToken,
      name: finalName,
      connected: true,
      socket: ws,
      isHost: false,
      isModeratorOnly: false,
      alive: true,
      roleId: null,
      revealedMayor: false,
      vigilanteShotsLeft: 1,
      wonAsJester: false,
      eliminatedRound: null,
      nightTargetId: null,
      mafiaKillTargetId: null,
      voteTargetId: null,
      blockedThisNight: false,
      abilityResult: null,
      abilityResultMsg: null,
      readyForNight: false,
      privateEffects: [],
    });

    this.syncRoleCountsToPlayerCount(room, prevActiveCount);
    this.socketIndex.set(ws, { roomCode, playerId });
    this.send(ws, { type: 'session_established', roomCode, playerId, sessionToken: newToken });
    this.broadcastRoomState(room);
  }

  public handleDisconnect(ws: WebSocket): void {
    const ref = this.socketIndex.get(ws);
    if (!ref) return;
    this.socketIndex.delete(ws);
    const room = this.rooms.get(ref.roomCode);
    if (!room) return;
    const player = room.players.find((p) => p.id === ref.playerId);
    if (player && player.socket === ws) {
      player.connected = false;
      player.socket = null;
      this.broadcastRoomState(room);
    }
  }

  private detachSocket(ws: WebSocket): void {
    if (this.socketIndex.has(ws)) {
      this.handleDisconnect(ws);
    }
  }

  private getActorContext(ws: WebSocket): { room: RoomState; player: ServerPlayer } | null {
    const ref = this.socketIndex.get(ws);
    if (!ref) return null;
    const room = this.rooms.get(ref.roomCode);
    if (!room) return null;
    const player = room.players.find((p) => p.id === ref.playerId);
    if (!player) return null;
    room.lastActivityAt = Date.now();
    return { room, player };
  }

  public handleUpdateSettings(ws: WebSocket, patch: Partial<GameSettings>): void {
    const ctx = this.getActorContext(ws);
    if (!ctx) return;
    const { room, player } = ctx;
    if (!player.isHost || room.phase === 'GAME_OVER') return;

    if (room.phase !== 'LOBBY') {
      if (typeof patch.revealOnDeath === 'boolean') {
        room.settings.revealOnDeath = patch.revealOnDeath;
        this.broadcastRoomState(room);
      }
      return;
    }

    const prevActiveCount = this.getActivePlayers(room).length;
    if (typeof patch.hostPlays === 'boolean') {
      room.settings.hostPlays = patch.hostPlays;
      player.isModeratorOnly = !patch.hostPlays;
      player.alive = patch.hostPlays;
      this.syncRoleCountsToPlayerCount(room, prevActiveCount);
    }

    if (patch.roleCounts) {
      for (const id of ROLE_ORDER) {
        const val = Number(patch.roleCounts[id]);
        if (Number.isFinite(val)) {
          room.settings.roleCounts[id] = Math.max(0, Math.min(20, Math.floor(val)));
        }
      }
    }

    if (typeof patch.roleRevealSec === 'number') {
      room.settings.roleRevealSec = Math.max(10, Math.min(180, Math.round(patch.roleRevealSec)));
    }
    if (typeof patch.nightSec === 'number') {
      room.settings.nightSec = Math.max(15, Math.min(180, Math.round(patch.nightSec)));
    }
    if (typeof patch.discussionSec === 'number') {
      room.settings.discussionSec = Math.max(15, Math.min(300, Math.round(patch.discussionSec)));
    }
    if (typeof patch.votingSec === 'number') {
      room.settings.votingSec = Math.max(15, Math.min(180, Math.round(patch.votingSec)));
    }
    if (patch.mafiaKillRule === 'SHARED_VOTE' || patch.mafiaKillRule === 'GODFATHER_OVERRIDE') {
      room.settings.mafiaKillRule = patch.mafiaKillRule;
    }
    if (
      patch.tieRule === 'REVOTE_THEN_NONE' ||
      patch.tieRule === 'NO_ELIMINATION' ||
      patch.tieRule === 'RANDOM'
    ) {
      room.settings.tieRule = patch.tieRule;
    }
    if (typeof patch.revealOnDeath === 'boolean') {
      room.settings.revealOnDeath = patch.revealOnDeath;
    }
    if (typeof patch.lastWordsEnabled === 'boolean') {
      room.settings.lastWordsEnabled = patch.lastWordsEnabled;
    }
    if (typeof patch.openBallots === 'boolean') {
      room.settings.openBallots = patch.openBallots;
    }
    if (typeof patch.inPersonMode === 'boolean') {
      room.settings.inPersonMode = patch.inPersonMode;
    }

    this.broadcastRoomState(room);
  }

  public handleApplyPreset(ws: WebSocket, preset: 'classic' | 'chaos' | 'minimal'): void {
    const ctx = this.getActorContext(ws);
    if (!ctx || !ctx.player.isHost || ctx.room.phase !== 'LOBBY') return;
    const count = Math.max(4, this.getActivePlayers(ctx.room).length);
    ctx.room.settings.roleCounts = buildPresetRoleCounts(preset, count);
    this.broadcastRoomState(ctx.room);
  }

  public handleRandomizeRoles(ws: WebSocket): void {
    const ctx = this.getActorContext(ws);
    if (!ctx || !ctx.player.isHost || ctx.room.phase !== 'LOBBY') return;
    const count = Math.max(4, this.getActivePlayers(ctx.room).length);
    ctx.room.settings.roleCounts = randomizeRoleCounts(count);
    this.broadcastRoomState(ctx.room);
  }

  public handleKickPlayer(ws: WebSocket, targetPlayerId: string): void {
    const ctx = this.getActorContext(ws);
    if (!ctx || !ctx.player.isHost) return;
    const { room } = ctx;
    if (targetPlayerId === ctx.player.id) return;

    const targetIndex = room.players.findIndex((p) => p.id === targetPlayerId);
    if (targetIndex === -1) return;
    const target = room.players[targetIndex];

    if (target.socket) {
      const kickMsg = createMsg('kicked_by_host', 'You were removed from the room by the Host.');
      this.send(target.socket, { type: 'kicked', reason: kickMsg.text, msg: kickMsg });
      this.socketIndex.delete(target.socket);
      try {
        target.socket.close();
      } catch {
        // ignore close error
      }
    }

    if (room.phase === 'LOBBY') {
      const prevActive = this.getActivePlayers(room).length;
      room.players.splice(targetIndex, 1);
      this.syncRoleCountsToPlayerCount(room, prevActive);
    } else {
      target.connected = false;
      target.socket = null;
      if (target.alive && !target.isModeratorOnly) {
        target.alive = false;
        target.eliminatedRound = room.round;
        this.pushRoomAnnouncement(
          room,
          createMsg('player_removed_by_host', `${target.name} was removed from the match by the Host.`, {
            name: target.name,
          })
        );
        const tlMsg = createMsg('timeline_player_kicked', `${target.name} was kicked by Host.`, {
          name: target.name,
        });
        this.addTimeline(room, 'system', tlMsg.text, { summaryMsg: tlMsg });
        if (room.phase === 'HUNTER_REVENGE' && room.pendingHunterQueue[0] === target.id) {
          room.pendingHunterQueue.shift();
          this.afterHunterRevenge(room);
          return;
        }
        this.checkWinCondition(room);
      }
    }

    this.broadcastRoomState(room);
  }

  public handleStartGame(ws: WebSocket): void {
    const ctx = this.getActorContext(ws);
    if (!ctx || !ctx.player.isHost || ctx.room.phase !== 'LOBBY') return;
    const { room } = ctx;

    const activePlayers = this.getActivePlayers(room);
    const errors = validateRoleSetupLocalized(activePlayers.length, room.settings.roleCounts);
    if (errors.length > 0) {
      this.sendError(ws, errors[0].text, errors[0]);
      return;
    }

    const deck: RoleId[] = [];
    for (const roleId of ROLE_ORDER) {
      const qty = room.settings.roleCounts[roleId] || 0;
      for (let i = 0; i < qty; i++) {
        deck.push(roleId);
      }
    }
    const shuffledDeck = shuffle(deck);
    const shuffledPlayers = shuffle(activePlayers);

    for (const p of room.players) {
      p.roleId = null;
      p.alive = !p.isModeratorOnly;
      p.revealedMayor = false;
      p.vigilanteShotsLeft = 1;
      p.wonAsJester = false;
      p.eliminatedRound = null;
      p.nightTargetId = null;
      p.mafiaKillTargetId = null;
      p.voteTargetId = null;
      p.blockedThisNight = false;
      p.abilityResult = null;
      p.abilityResultMsg = null;
      p.readyForNight = false;
      p.privateEffects = [];
    }

    shuffledPlayers.forEach((p, idx) => {
      p.roleId = shuffledDeck[idx];
    });

    room.round = 1;
    room.paused = false;
    room.fastForwardScheduled = false;
    room.winners = null;
    room.timeline = [];
    room.chatMessages = [];
    this.setRoomAnnouncements(room, [
      createMsg(
        'roles_dealt_announce',
        'Roles have been dealt secretly. Tap your card to reveal it, then hide it again.'
      ),
    ]);
    room.publicEffects = [];
    room.revoteCandidates = [];
    room.lastWordsSpeakerId = null;
    room.pendingHunterQueue = [];
    room.hunterReturnTarget = null;
    room.phase = 'ROLE_REVEAL';
    this.setPhaseTimer(room, room.settings.roleRevealSec);

    const startTl = createMsg('timeline_match_started', 'Match started and secret roles were dealt.');
    this.addTimeline(room, 'system', startTl.text, { summaryMsg: startTl });
    this.broadcastRoomState(room);
  }

  public handleTogglePause(ws: WebSocket): void {
    const ctx = this.getActorContext(ws);
    if (!ctx || !ctx.player.isHost) return;
    const { room } = ctx;
    if (room.phase === 'LOBBY' || room.phase === 'GAME_OVER') return;

    if (!room.paused) {
      room.paused = true;
      if (room.phaseEndsAt) {
        room.remainingMsWhenPaused = Math.max(0, room.phaseEndsAt - Date.now());
      }
      room.phaseEndsAt = null;
    } else {
      room.paused = false;
      if (room.remainingMsWhenPaused !== null) {
        room.phaseEndsAt = Date.now() + room.remainingMsWhenPaused;
        room.remainingMsWhenPaused = null;
      }
    }
    this.broadcastRoomState(room);
  }

  public handleSkipPhase(ws: WebSocket): void {
    const ctx = this.getActorContext(ws);
    if (!ctx || !ctx.player.isHost) return;
    const { room } = ctx;
    if (room.phase === 'LOBBY' || room.phase === 'GAME_OVER') return;
    room.paused = false;
    room.remainingMsWhenPaused = null;
    room.fastForwardScheduled = false;
    this.advancePhase(room);
  }

  public handleMarkRevealReady(ws: WebSocket): void {
    const ctx = this.getActorContext(ws);
    if (!ctx) return;
    const { room, player } = ctx;
    if (room.phase !== 'ROLE_REVEAL' || player.isModeratorOnly) return;
    player.readyForNight = true;
    const active = this.getActivePlayers(room);
    if (active.every((p) => p.readyForNight)) {
      this.enterNight(room);
    } else {
      this.broadcastRoomState(room);
    }
  }

  public handleSubmitNightAction(ws: WebSocket, targetId: TargetChoice): void {
    const ctx = this.getActorContext(ws);
    if (!ctx) return;
    const { room, player } = ctx;
    if (room.phase !== 'NIGHT' || !player.alive || player.isModeratorOnly || !player.roleId) return;

    const role = ROLES[player.roleId];
    if (!role.hasNightAction) return;
    if (player.roleId === 'vigilante' && player.vigilanteShotsLeft <= 0) return;

    if (isTargetPlayer(targetId)) {
      const target = room.players.find((p) => p.id === targetId && !p.isModeratorOnly && p.alive);
      if (!target) return;
      if (player.roleId !== 'doctor' && target.id === player.id) return;
      if (player.roleId === 'consigliere' && ROLES[target.roleId!].team === 'mafia') return;
    }

    player.nightTargetId = targetId;
    this.broadcastRoomState(room);
    this.checkNightEarlyComplete(room);
  }

  public handleSubmitMafiaKillVote(ws: WebSocket, targetId: TargetChoice): void {
    const ctx = this.getActorContext(ws);
    if (!ctx) return;
    const { room, player } = ctx;
    if (room.phase !== 'NIGHT' || !player.alive || player.isModeratorOnly || !player.roleId) return;
    if (ROLES[player.roleId].team !== 'mafia') return;

    if (isTargetPlayer(targetId)) {
      const target = room.players.find((p) => p.id === targetId && !p.isModeratorOnly && p.alive);
      if (!target || ROLES[target.roleId!].team === 'mafia') return;
    }

    player.mafiaKillTargetId = targetId;
    this.broadcastRoomState(room);
    this.checkNightEarlyComplete(room);
  }

  private checkNightEarlyComplete(room: RoomState): void {
    if (room.phase !== 'NIGHT' || room.paused || room.fastForwardScheduled) return;
    const living = this.getLivingPlayers(room);

    const allSpecialReady = living.every((p) => {
      if (!p.roleId) return true;
      if (p.roleId === 'vigilante' && p.vigilanteShotsLeft <= 0) return true;
      if (!ROLES[p.roleId].hasNightAction) return true;
      return p.nightTargetId !== null;
    });

    const livingMafia = living.filter((p) => p.roleId && ROLES[p.roleId].team === 'mafia');
    const mafiaReady =
      livingMafia.length === 0 ||
      (room.settings.mafiaKillRule === 'GODFATHER_OVERRIDE' &&
        livingMafia.some((m) => m.roleId === 'godfather' && isTargetPlayer(m.mafiaKillTargetId))) ||
      livingMafia.every((m) => m.mafiaKillTargetId !== null);

    if (allSpecialReady && mafiaReady) {
      room.fastForwardScheduled = true;
      const scheduledRound = room.round;
      setTimeout(() => {
        if (room.phase === 'NIGHT' && room.round === scheduledRound && !room.paused && room.fastForwardScheduled) {
          room.fastForwardScheduled = false;
          this.resolveNight(room);
        }
      }, 950);
    }
  }

  public handleMayorReveal(ws: WebSocket): void {
    const ctx = this.getActorContext(ws);
    if (!ctx) return;
    const { room, player } = ctx;
    if (
      !player.alive ||
      player.isModeratorOnly ||
      player.roleId !== 'mayor' ||
      player.revealedMayor
    ) {
      return;
    }
    if (room.phase !== 'DAY_DISCUSSION' && room.phase !== 'DAY_VOTING' && room.phase !== 'REVOTE') {
      return;
    }

    player.revealedMayor = true;
    this.unshiftRoomAnnouncement(
      room,
      createMsg(
        'mayor_revealed_announce',
        `${player.name} revealed as the Mayor! Their vote now counts double.`,
        { name: player.name }
      )
    );
    const mayorTl = createMsg(
      'timeline_mayor_revealed',
      `${player.name} revealed publicly as Mayor.`,
      { name: player.name }
    );
    this.addTimeline(room, 'reveal', mayorTl.text, {
      summaryMsg: mayorTl,
      actorName: player.name,
      actorRoleId: 'mayor',
    });
    this.broadcastRoomState(room);
  }

  public handleSubmitVote(ws: WebSocket, targetId: TargetChoice): void {
    const ctx = this.getActorContext(ws);
    if (!ctx) return;
    const { room, player } = ctx;
    if (!player.alive || player.isModeratorOnly) return;
    if (room.phase !== 'DAY_VOTING' && room.phase !== 'REVOTE') return;

    if (isTargetPlayer(targetId)) {
      const target = room.players.find((p) => p.id === targetId && !p.isModeratorOnly && p.alive);
      if (!target) return;
      if (room.phase === 'REVOTE' && !room.revoteCandidates.includes(targetId)) return;
    }

    player.voteTargetId = targetId;
    this.broadcastRoomState(room);

    const living = this.getLivingPlayers(room);
    if (
      !room.paused &&
      !room.fastForwardScheduled &&
      living.length > 0 &&
      living.every((p) => p.voteTargetId !== null)
    ) {
      room.fastForwardScheduled = true;
      const scheduledPhase = room.phase;
      const scheduledRound = room.round;
      setTimeout(() => {
        if (
          room.phase === scheduledPhase &&
          room.round === scheduledRound &&
          !room.paused &&
          room.fastForwardScheduled
        ) {
          room.fastForwardScheduled = false;
          this.resolveDayVote(room);
        }
      }, 900);
    }
  }

  public handleSubmitHunterShot(ws: WebSocket, targetId: string): void {
    const ctx = this.getActorContext(ws);
    if (!ctx) return;
    const { room, player } = ctx;
    if (room.phase !== 'HUNTER_REVENGE') return;
    if (room.pendingHunterQueue[0] !== player.id) return;

    const target = room.players.find((p) => p.id === targetId && !p.isModeratorOnly && p.alive);
    if (!target) return;

    this.executeHunterShot(room, player, target);
  }

  public handleSendChat(ws: WebSocket, channel: ChatChannel, rawText: string): void {
    const ctx = this.getActorContext(ws);
    if (!ctx) return;
    const { room, player } = ctx;
    const text = sanitizeChat(rawText);
    if (!text) return;

    const allowed = this.getAllowedChannels(room, player);
    if (!allowed.includes(channel)) return;

    room.chatMessages.push({
      id: makeId('msg'),
      channel,
      senderId: player.id,
      senderName: player.isModeratorOnly ? `${player.name} (Host)` : player.name,
      text,
      timestamp: Date.now(),
    });
    if (room.chatMessages.length > 200) {
      room.chatMessages.shift();
    }
    this.broadcastRoomState(room);
  }

  public handleReturnToLobby(ws: WebSocket): void {
    const ctx = this.getActorContext(ws);
    if (!ctx || !ctx.player.isHost) return;
    const { room } = ctx;
    room.phase = 'LOBBY';
    room.round = 0;
    room.paused = false;
    room.fastForwardScheduled = false;
    room.phaseEndsAt = null;
    room.remainingMsWhenPaused = null;
    room.winners = null;
    room.publicAnnouncements = [];
    room.publicAnnouncementMsgs = [];
    room.publicEffects = [];
    room.revoteCandidates = [];
    room.lastWordsSpeakerId = null;
    room.pendingHunterQueue = [];
    room.hunterReturnTarget = null;
    for (const p of room.players) {
      p.roleId = null;
      p.alive = !p.isModeratorOnly;
      p.revealedMayor = false;
      p.vigilanteShotsLeft = 1;
      p.wonAsJester = false;
      p.eliminatedRound = null;
      p.nightTargetId = null;
      p.mafiaKillTargetId = null;
      p.voteTargetId = null;
      p.blockedThisNight = false;
      p.abilityResult = null;
      p.abilityResultMsg = null;
      p.readyForNight = false;
      p.privateEffects = [];
    }
    this.broadcastRoomState(room);
  }

  private getAllowedChannels(room: RoomState, player: ServerPlayer): ChatChannel[] {
    if (room.phase === 'LOBBY' || room.phase === 'GAME_OVER') {
      return ['day'];
    }
    if (room.settings.inPersonMode) {
      return [];
    }
    if (player.isModeratorOnly || !player.alive) {
      if (room.phase === 'LAST_WORDS' && room.lastWordsSpeakerId === player.id) {
        return ['day', 'dead'];
      }
      return ['dead'];
    }
    if (room.phase === 'NIGHT') {
      if (player.roleId && ROLES[player.roleId].team === 'mafia') {
        return ['mafia'];
      }
      return [];
    }
    return ['day'];
  }

  private tick(): void {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      if (now - room.lastActivityAt > 3 * 60 * 60 * 1000) {
        this.rooms.delete(code);
        continue;
      }
      if (room.paused || !room.phaseEndsAt) continue;
      if (now >= room.phaseEndsAt) {
        room.phaseEndsAt = null;
        room.fastForwardScheduled = false;
        this.advancePhase(room);
      }
    }
  }

  private advancePhase(room: RoomState): void {
    switch (room.phase) {
      case 'ROLE_REVEAL':
        this.enterNight(room);
        break;
      case 'NIGHT':
        this.resolveNight(room);
        break;
      case 'DAWN_REPORT':
        if (room.pendingHunterQueue.length > 0) {
          room.hunterReturnTarget = 'DAY_DISCUSSION';
          this.enterHunterRevenge(room);
        } else {
          this.enterDayDiscussion(room);
        }
        break;
      case 'DAY_DISCUSSION':
        this.enterDayVoting(room);
        break;
      case 'DAY_VOTING':
      case 'REVOTE':
        this.resolveDayVote(room);
        break;
      case 'LAST_WORDS':
        this.afterLastWords(room);
        break;
      case 'HUNTER_REVENGE': {
        const hunterId = room.pendingHunterQueue.shift();
        const hunter = room.players.find((p) => p.id === hunterId);
        if (hunter) {
          this.pushRoomAnnouncement(
            room,
            createMsg(
              'hunter_held_fire_announce',
              `${hunter.name} held their fire before falling.`,
              { name: hunter.name }
            )
          );
        }
        this.afterHunterRevenge(room);
        break;
      }
      default:
        break;
    }
  }

  private enterNight(room: RoomState): void {
    room.phase = 'NIGHT';
    room.fastForwardScheduled = false;
    this.setRoomAnnouncements(room, [
      createMsg(
        'night_falls_announce',
        `Night ${room.round} falls over the city. Special roles, choose your targets.`,
        { round: room.round }
      ),
    ]);
    room.publicEffects = [];
    room.revoteCandidates = [];
    room.lastWordsSpeakerId = null;
    for (const p of room.players) {
      p.nightTargetId = null;
      p.mafiaKillTargetId = null;
      p.voteTargetId = null;
      p.blockedThisNight = false;
      p.abilityResult = null;
      p.abilityResultMsg = null;
      p.privateEffects = [];
    }
    this.setPhaseTimer(room, room.settings.nightSec);
    this.broadcastRoomState(room);
  }

  private resolveNight(room: RoomState): void {
    room.fastForwardScheduled = false;
    const living = this.getLivingPlayers(room);
    const blockedIds = new Set<string>();
    const framedIds = new Set<string>();
    const healedIds = new Set<string>();
    const guardedBy = new Map<string, string>();

    // 1. Blocks (Escort)
    const escorts = living.filter((p) => p.roleId === 'escort' && isTargetPlayer(p.nightTargetId));
    for (const escort of escorts) {
      const target = living.find((p) => p.id === escort.nightTargetId);
      if (target) {
        blockedIds.add(target.id);
      }
    }

    for (const blockedId of blockedIds) {
      const bp = living.find((p) => p.id === blockedId);
      if (bp) {
        bp.blockedThisNight = true;
        const blockResultMsg = createMsg(
          'blocked_by_escort_result',
          'You were blocked by an Escort last night — your action failed.'
        );
        bp.abilityResult = blockResultMsg.text;
        bp.abilityResultMsg = blockResultMsg;
        const fxBlockMsg = createMsg('fx_blocked_by_escort', 'Blocked by Escort');
        bp.privateEffects.push({
          id: makeId('fx'),
          type: 'stop',
          targetPlayerId: bp.id,
          targetPlayerName: bp.name,
          label: fxBlockMsg.text,
          labelMsg: fxBlockMsg,
        });
        const tlBlockMsg = createMsg('timeline_escort_blocked', `Escort blocked ${bp.name}.`, {
          target: bp.name,
        });
        this.addTimeline(room, 'block', tlBlockMsg.text, {
          summaryMsg: tlBlockMsg,
          targetName: bp.name,
          targetRoleId: bp.roleId,
        });
      }
    }

    // 2. Framing (Framer)
    for (const p of living) {
      if (p.roleId === 'framer' && !blockedIds.has(p.id) && isTargetPlayer(p.nightTargetId)) {
        const target = living.find((t) => t.id === p.nightTargetId);
        if (target) {
          framedIds.add(target.id);
          const tlFrameMsg = createMsg(
            'timeline_framer_framed',
            `${p.name} (Framer) framed ${target.name}.`,
            { actor: p.name, target: target.name }
          );
          this.addTimeline(room, 'frame', tlFrameMsg.text, {
            summaryMsg: tlFrameMsg,
            actorName: p.name,
            actorRoleId: 'framer',
            targetName: target.name,
            targetRoleId: target.roleId,
          });
        }
      }
    }

    // 3. Protections (Doctor & Bodyguard)
    for (const p of living) {
      if (p.roleId === 'doctor' && !blockedIds.has(p.id) && isTargetPlayer(p.nightTargetId)) {
        const target = living.find((t) => t.id === p.nightTargetId);
        if (target) {
          healedIds.add(target.id);
          const tlDocMsg = createMsg(
            'timeline_doctor_treated',
            `${p.name} (Doctor) treated ${target.name}.`,
            { actor: p.name, target: target.name }
          );
          this.addTimeline(room, 'protect', tlDocMsg.text, {
            summaryMsg: tlDocMsg,
            actorName: p.name,
            actorRoleId: 'doctor',
            targetName: target.name,
            targetRoleId: target.roleId,
          });
        }
      }
      if (p.roleId === 'bodyguard' && !blockedIds.has(p.id) && isTargetPlayer(p.nightTargetId)) {
        const target = living.find((t) => t.id === p.nightTargetId);
        if (target) {
          guardedBy.set(target.id, p.id);
          const tlBgMsg = createMsg(
            'timeline_bodyguard_guarded',
            `${p.name} (Bodyguard) guarded ${target.name}.`,
            { actor: p.name, target: target.name }
          );
          this.addTimeline(room, 'protect', tlBgMsg.text, {
            summaryMsg: tlBgMsg,
            actorName: p.name,
            actorRoleId: 'bodyguard',
            targetName: target.name,
            targetRoleId: target.roleId,
          });
        }
      }
    }

    // 4. Kills (Mafia, Vigilante, Serial Killer)
    interface Attack {
      attackerId: string;
      attackerKey: 'mafia' | 'vigilante' | 'serial_killer';
      attackerLabel: string;
      targetId: string;
    }
    const attacks: Attack[] = [];

    const unblockedMafia = living.filter(
      (p) => p.roleId && ROLES[p.roleId].team === 'mafia' && !blockedIds.has(p.id)
    );
    if (unblockedMafia.length > 0) {
      let mafiaTargetId: string | null = null;
      const godfather = unblockedMafia.find((m) => m.roleId === 'godfather');
      if (
        room.settings.mafiaKillRule === 'GODFATHER_OVERRIDE' &&
        godfather &&
        isTargetPlayer(godfather.mafiaKillTargetId)
      ) {
        mafiaTargetId = godfather.mafiaKillTargetId;
      } else {
        const tally = new Map<string, number>();
        for (const m of unblockedMafia) {
          if (isTargetPlayer(m.mafiaKillTargetId)) {
            tally.set(m.mafiaKillTargetId, (tally.get(m.mafiaKillTargetId) || 0) + 1);
          }
        }
        let maxVotes = 0;
        let topTargets: string[] = [];
        for (const [tId, count] of tally.entries()) {
          if (count > maxVotes) {
            maxVotes = count;
            topTargets = [tId];
          } else if (count === maxVotes) {
            topTargets.push(tId);
          }
        }
        if (topTargets.length > 0) {
          mafiaTargetId = topTargets[Math.floor(Math.random() * topTargets.length)];
        }
      }

      if (mafiaTargetId) {
        attacks.push({
          attackerId: unblockedMafia[0].id,
          attackerKey: 'mafia',
          attackerLabel: 'Mafia',
          targetId: mafiaTargetId,
        });
      }
    }

    for (const p of living) {
      if (
        p.roleId === 'vigilante' &&
        !blockedIds.has(p.id) &&
        p.vigilanteShotsLeft > 0 &&
        isTargetPlayer(p.nightTargetId)
      ) {
        p.vigilanteShotsLeft = 0;
        attacks.push({
          attackerId: p.id,
          attackerKey: 'vigilante',
          attackerLabel: 'Vigilante',
          targetId: p.nightTargetId,
        });
      }
      if (p.roleId === 'serial_killer' && !blockedIds.has(p.id) && isTargetPlayer(p.nightTargetId)) {
        attacks.push({
          attackerId: p.id,
          attackerKey: 'serial_killer',
          attackerLabel: 'Serial Killer',
          targetId: p.nightTargetId,
        });
      }
    }

    const diedTonightIds = new Set<string>();
    const savedAnnouncementMsgs: LocalizedMessage[] = [];
    const deathAnnouncementMsgs: LocalizedMessage[] = [];
    const effects: VisualEffectEvent[] = [];

    for (const atk of attacks) {
      const target = living.find((t) => t.id === atk.targetId);
      if (!target) continue;

      const guardId = guardedBy.get(target.id);
      if (guardId && guardId !== atk.attackerId) {
        const guard = living.find((g) => g.id === guardId);
        if (guard) {
          const fxBgMsg = createMsg(
            'fx_bodyguard_intercepted',
            `Bodyguard intercepted an attack on ${target.name}`,
            { target: target.name }
          );
          effects.push({
            id: makeId('fx'),
            type: 'shield',
            targetPlayerId: target.id,
            targetPlayerName: target.name,
            label: fxBgMsg.text,
            labelMsg: fxBgMsg,
          });
          if (healedIds.has(guard.id)) {
            savedAnnouncementMsgs.push(
              createMsg(
                'saved_night_strike_announce',
                'Someone was shielded from a deadly strike in the night.'
              )
            );
            const tlBgSaved = createMsg(
              'timeline_bodyguard_saved',
              `${guard.name} (Bodyguard) intercepted ${atk.attackerLabel}'s attack on ${target.name} and survived via Doctor heal.`,
              { actor: guard.name, attackerKey: atk.attackerKey, target: target.name }
            );
            this.addTimeline(room, 'protect', tlBgSaved.text, { summaryMsg: tlBgSaved });
          } else if (!diedTonightIds.has(guard.id)) {
            diedTonightIds.add(guard.id);
            const tlBgDied = createMsg(
              'timeline_bodyguard_died',
              `${guard.name} (Bodyguard) died intercepting ${atk.attackerLabel}'s attack on ${target.name}.`,
              { actor: guard.name, attackerKey: atk.attackerKey, target: target.name }
            );
            this.addTimeline(room, 'kill', tlBgDied.text, {
              summaryMsg: tlBgDied,
              actorName: atk.attackerLabel,
              targetName: guard.name,
              targetRoleId: guard.roleId,
            });
          }
          continue;
        }
      }

      if (healedIds.has(target.id)) {
        const fxDocMsg = createMsg('fx_doctor_saved', 'A Doctor saved a player tonight');
        effects.push({
          id: makeId('fx'),
          type: 'shield',
          targetPlayerId: target.id,
          targetPlayerName: target.name,
          label: fxDocMsg.text,
          labelMsg: fxDocMsg,
        });
        savedAnnouncementMsgs.push(
          createMsg(
            'doctor_saved_announce',
            'A Doctor intervened just in time—someone survived an attack tonight.'
          )
        );
        const tlDocSaved = createMsg(
          'timeline_doctor_saved',
          `Doctor saved ${target.name} from ${atk.attackerLabel}'s attack.`,
          { target: target.name, attackerKey: atk.attackerKey }
        );
        this.addTimeline(room, 'protect', tlDocSaved.text, {
          summaryMsg: tlDocSaved,
          targetName: target.name,
          targetRoleId: target.roleId,
        });
        continue;
      }

      if (!diedTonightIds.has(target.id)) {
        diedTonightIds.add(target.id);
        const tlKill = createMsg(
          'timeline_killed_by',
          `${target.name} (${ROLES[target.roleId!].name}) was killed by ${atk.attackerLabel}.`,
          {
            target: target.name,
            targetRoleId: target.roleId || 'vanilla',
            attackerKey: atk.attackerKey,
          }
        );
        this.addTimeline(room, 'kill', tlKill.text, {
          summaryMsg: tlKill,
          actorName: atk.attackerLabel,
          targetName: target.name,
          targetRoleId: target.roleId,
        });
      }
    }

    // 5. Investigations (Detective & Consigliere)
    for (const p of living) {
      if (p.roleId === 'detective' && !blockedIds.has(p.id) && isTargetPlayer(p.nightTargetId)) {
        const target = living.find((t) => t.id === p.nightTargetId);
        if (target && target.roleId) {
          const isMafiaTeam = ROLES[target.roleId].team === 'mafia';
          const appearsGuilty =
            framedIds.has(target.id) || (isMafiaTeam && target.roleId !== 'godfather');
          const resMsg = appearsGuilty
            ? createMsg(
                'detective_guilty_result',
                `${target.name} investigated: GUILTY (Mafia).`,
                { target: target.name }
              )
            : createMsg(
                'detective_innocent_result',
                `${target.name} investigated: INNOCENT (Not Mafia).`,
                { target: target.name }
              );
          p.abilityResult = resMsg.text;
          p.abilityResultMsg = resMsg;
          p.privateEffects.push({
            id: makeId('fx'),
            type: 'lens',
            targetPlayerId: target.id,
            targetPlayerName: target.name,
            label: resMsg.text,
            labelMsg: resMsg,
          });
          const tlDet = createMsg(
            'timeline_detective_check',
            `${p.name} (Detective) checked ${target.name} -> ${appearsGuilty ? 'Guilty' : 'Innocent'}.`,
            { actor: p.name, target: target.name, guilty: appearsGuilty ? 1 : 0 }
          );
          this.addTimeline(room, 'investigate', tlDet.text, {
            summaryMsg: tlDet,
            actorName: p.name,
            actorRoleId: 'detective',
            targetName: target.name,
            targetRoleId: target.roleId,
          });
        }
      }
      if (p.roleId === 'consigliere' && !blockedIds.has(p.id) && isTargetPlayer(p.nightTargetId)) {
        const target = living.find((t) => t.id === p.nightTargetId);
        if (target && target.roleId) {
          const roleName = ROLES[target.roleId].name;
          const resMsg = createMsg(
            'consigliere_result',
            `${target.name} is the ${roleName}.`,
            { target: target.name, roleId: target.roleId }
          );
          p.abilityResult = resMsg.text;
          p.abilityResultMsg = resMsg;
          p.privateEffects.push({
            id: makeId('fx'),
            type: 'lens',
            targetPlayerId: target.id,
            targetPlayerName: target.name,
            label: resMsg.text,
            labelMsg: resMsg,
          });
          const tlCons = createMsg(
            'timeline_consigliere_check',
            `${p.name} (Consigliere) uncovered ${target.name} as ${roleName}.`,
            { actor: p.name, target: target.name, roleId: target.roleId }
          );
          this.addTimeline(room, 'investigate', tlCons.text, {
            summaryMsg: tlCons,
            actorName: p.name,
            actorRoleId: 'consigliere',
            targetName: target.name,
            targetRoleId: target.roleId,
          });
        }
      }
    }

    room.pendingHunterQueue = [];
    for (const deadId of diedTonightIds) {
      const deadPlayer = room.players.find((p) => p.id === deadId);
      if (!deadPlayer) continue;
      deadPlayer.alive = false;
      deadPlayer.eliminatedRound = room.round;
      const roleNote =
        room.settings.revealOnDeath && deadPlayer.roleId
          ? ` They were the ${ROLES[deadPlayer.roleId].name}.`
          : '';
      const dawnMsg =
        room.settings.revealOnDeath && deadPlayer.roleId
          ? createMsg(
              'dawn_died_reveal',
              `${deadPlayer.name} did not survive the night.${roleNote}`,
              { name: deadPlayer.name, roleId: deadPlayer.roleId }
            )
          : createMsg(
              'dawn_died_no_reveal',
              `${deadPlayer.name} did not survive the night.`,
              { name: deadPlayer.name }
            );
      deathAnnouncementMsgs.push(dawnMsg);
      const fxElim = createMsg('fx_eliminated', `${deadPlayer.name} was eliminated`, {
        name: deadPlayer.name,
      });
      effects.push({
        id: makeId('fx'),
        type: 'death',
        targetPlayerId: deadPlayer.id,
        targetPlayerName: deadPlayer.name,
        revealedRoleId: room.settings.revealOnDeath ? deadPlayer.roleId : null,
        label: fxElim.text,
        labelMsg: fxElim,
      });
      if (deadPlayer.roleId === 'hunter') {
        room.pendingHunterQueue.push(deadPlayer.id);
      }
    }

    if (deathAnnouncementMsgs.length === 0 && savedAnnouncementMsgs.length === 0) {
      deathAnnouncementMsgs.push(
        createMsg('dawn_peaceful', 'Dawn breaks peacefully—everyone survived the night.')
      );
    }

    this.setRoomAnnouncements(room, [...deathAnnouncementMsgs, ...savedAnnouncementMsgs]);
    room.publicEffects = effects;

    if (room.pendingHunterQueue.length === 0 && this.checkWinCondition(room)) {
      this.broadcastRoomState(room);
      return;
    }

    room.phase = 'DAWN_REPORT';
    this.setPhaseTimer(room, 6);
    this.broadcastRoomState(room);
  }

  private enterDayDiscussion(room: RoomState): void {
    if (this.checkWinCondition(room)) {
      this.broadcastRoomState(room);
      return;
    }
    room.phase = 'DAY_DISCUSSION';
    room.fastForwardScheduled = false;
    room.publicEffects = [];
    this.setRoomAnnouncements(room, [
      createMsg(
        'day_discussion_announce',
        `Day ${room.round} discussion has begun. Share clues and debate suspects.`,
        { round: room.round }
      ),
    ]);
    this.setPhaseTimer(room, room.settings.discussionSec);
    this.broadcastRoomState(room);
  }

  private enterDayVoting(room: RoomState): void {
    room.phase = 'DAY_VOTING';
    room.fastForwardScheduled = false;
    room.revoteCandidates = [];
    for (const p of room.players) {
      p.voteTargetId = null;
    }
    this.setRoomAnnouncements(room, [
      createMsg('day_voting_announce', 'Voting is open. Cast your vote to eliminate or skip.'),
    ]);
    this.setPhaseTimer(room, room.settings.votingSec);
    this.broadcastRoomState(room);
  }

  private computeVotes(room: RoomState): VoteTally[] {
    const map = new Map<string, VoteTally>();
    for (const p of this.getLivingPlayers(room)) {
      if (!isTargetPlayer(p.voteTargetId)) continue;
      const weight = p.roleId === 'mayor' && p.revealedMayor ? 2 : 1;
      const existing = map.get(p.voteTargetId);
      if (existing) {
        existing.weight += weight;
        existing.voterIds.push(p.id);
      } else {
        map.set(p.voteTargetId, { targetId: p.voteTargetId, weight, voterIds: [p.id] });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.weight - a.weight);
  }

  private resolveDayVote(room: RoomState): void {
    room.fastForwardScheduled = false;
    const tallies = this.computeVotes(room);
    if (tallies.length === 0) {
      this.setRoomAnnouncements(room, [
        createMsg(
          'no_votes_announce',
          'No votes were cast against any suspect. No one was eliminated today.'
        ),
      ]);
      const fxNoElim = createMsg('fx_no_elimination', 'No elimination today');
      room.publicEffects = [
        { id: makeId('fx'), type: 'gavel', label: fxNoElim.text, labelMsg: fxNoElim },
      ];
      const tlNoElim = createMsg('timeline_no_elimination', 'Day vote ended with no elimination.');
      this.addTimeline(room, 'vote', tlNoElim.text, { summaryMsg: tlNoElim });
      this.startNextNightRound(room);
      return;
    }

    const topWeight = tallies[0].weight;
    const tied = tallies.filter((t) => t.weight === topWeight).map((t) => t.targetId);

    if (tied.length > 1) {
      if (room.phase === 'DAY_VOTING' && room.settings.tieRule === 'REVOTE_THEN_NONE') {
        room.phase = 'REVOTE';
        room.revoteCandidates = tied;
        for (const p of room.players) p.voteTargetId = null;
        const names = tied
          .map((id) => room.players.find((p) => p.id === id)?.name)
          .filter(Boolean)
          .join(' & ');
        this.setRoomAnnouncements(room, [
          createMsg(
            'tie_revote_announce',
            `Tie vote between ${names}! Brief sudden-death revote begins now.`,
            { names }
          ),
        ]);
        const fxRevote = createMsg('fx_tie_revote', 'Tie — Sudden-Death Revote');
        room.publicEffects = [
          { id: makeId('fx'), type: 'gavel', label: fxRevote.text, labelMsg: fxRevote },
        ];
        this.setPhaseTimer(room, Math.min(25, room.settings.votingSec));
        this.broadcastRoomState(room);
        return;
      }

      if (room.settings.tieRule === 'RANDOM') {
        const pickedId = tied[Math.floor(Math.random() * tied.length)];
        const picked = room.players.find((p) => p.id === pickedId);
        if (picked) {
          this.eliminateByDayVote(room, picked, true);
          return;
        }
      }

      this.setRoomAnnouncements(room, [
        createMsg('tie_no_elim_announce', 'The vote ended in a tie. No one was eliminated today.'),
      ]);
      const fxTie = createMsg('fx_tie_no_elim', 'Tie — No Elimination');
      room.publicEffects = [
        { id: makeId('fx'), type: 'gavel', label: fxTie.text, labelMsg: fxTie },
      ];
      const tlTie = createMsg('timeline_tie_no_elim', 'Day vote tied with no elimination.');
      this.addTimeline(room, 'vote', tlTie.text, { summaryMsg: tlTie });
      this.startNextNightRound(room);
      return;
    }

    const condemned = room.players.find((p) => p.id === tallies[0].targetId);
    if (!condemned) {
      this.startNextNightRound(room);
      return;
    }

    this.eliminateByDayVote(room, condemned, false);
  }

  private eliminateByDayVote(room: RoomState, target: ServerPlayer, fromTieRandom: boolean): void {
    target.alive = false;
    target.eliminatedRound = room.round;

    const roleText =
      room.settings.revealOnDeath && target.roleId
        ? ` They were the ${ROLES[target.roleId].name}.`
        : '';
    const prefix = fromTieRandom ? 'Tie broken by fate: ' : '';

    const voteMsg =
      room.settings.revealOnDeath && target.roleId
        ? createMsg(
            fromTieRandom ? 'day_voted_out_tie_reveal' : 'day_voted_out_reveal',
            `${prefix}${target.name} was voted out by the town.${roleText}`,
            { name: target.name, roleId: target.roleId }
          )
        : createMsg(
            fromTieRandom ? 'day_voted_out_tie_no_reveal' : 'day_voted_out_no_reveal',
            `${prefix}${target.name} was voted out by the town.`,
            { name: target.name }
          );

    this.setRoomAnnouncements(room, [voteMsg]);
    const fxVerdict = createMsg('fx_verdict_eliminated', `Verdict: ${target.name} eliminated`, {
      name: target.name,
    });
    const fxElimShort = createMsg('fx_eliminated_short', `${target.name} eliminated`, {
      name: target.name,
    });
    room.publicEffects = [
      {
        id: makeId('fx'),
        type: 'gavel',
        targetPlayerId: target.id,
        targetPlayerName: target.name,
        label: fxVerdict.text,
        labelMsg: fxVerdict,
      },
      {
        id: makeId('fx'),
        type: 'death',
        targetPlayerId: target.id,
        targetPlayerName: target.name,
        revealedRoleId: room.settings.revealOnDeath ? target.roleId : null,
        label: fxElimShort.text,
        labelMsg: fxElimShort,
      },
    ];

    const tlVote = createMsg(
      'timeline_voted_out',
      `${target.name} (${ROLES[target.roleId!].name}) was voted out during Day ${room.round}.`,
      { name: target.name, roleId: target.roleId || 'vanilla', round: room.round }
    );
    this.addTimeline(room, 'vote', tlVote.text, {
      summaryMsg: tlVote,
      targetName: target.name,
      targetRoleId: target.roleId,
    });

    if (target.roleId === 'jester') {
      target.wonAsJester = true;
      this.pushRoomAnnouncement(
        room,
        createMsg(
          'jester_win_announce',
          `${target.name} was the Jester and claimed a solo victory! The match continues for everyone else.`,
          { name: target.name }
        )
      );
      const tlJester = createMsg(
        'timeline_jester_win',
        `${target.name} (Jester) won solo by getting voted out!`,
        { name: target.name }
      );
      this.addTimeline(room, 'win', tlJester.text, {
        summaryMsg: tlJester,
        actorName: target.name,
        actorRoleId: 'jester',
      });
    }

    if (target.roleId === 'hunter') {
      room.pendingHunterQueue.push(target.id);
    }

    if (room.settings.lastWordsEnabled) {
      room.phase = 'LAST_WORDS';
      room.lastWordsSpeakerId = target.id;
      this.setPhaseTimer(room, 14);
      this.broadcastRoomState(room);
      return;
    }

    this.afterLastWords(room);
  }

  private afterLastWords(room: RoomState): void {
    room.lastWordsSpeakerId = null;
    if (room.pendingHunterQueue.length > 0) {
      room.hunterReturnTarget = 'NIGHT';
      this.enterHunterRevenge(room);
      return;
    }
    if (this.checkWinCondition(room)) {
      this.broadcastRoomState(room);
      return;
    }
    this.startNextNightRound(room);
  }

  private enterHunterRevenge(room: RoomState): void {
    const hunterId = room.pendingHunterQueue[0];
    const hunter = room.players.find((p) => p.id === hunterId);
    if (!hunter) {
      this.afterHunterRevenge(room);
      return;
    }
    const living = this.getLivingPlayers(room);
    if (living.length === 0) {
      room.pendingHunterQueue.shift();
      this.afterHunterRevenge(room);
      return;
    }
    room.phase = 'HUNTER_REVENGE';
    this.setRoomAnnouncements(room, [
      createMsg(
        'hunter_pending_announce',
        `${hunter.name} was the Hunter! They are taking one final shot before falling...`,
        { name: hunter.name }
      ),
    ]);
    this.setPhaseTimer(room, 20);
    this.broadcastRoomState(room);
  }

  private executeHunterShot(room: RoomState, hunter: ServerPlayer, target: ServerPlayer): void {
    room.pendingHunterQueue.shift();
    target.alive = false;
    target.eliminatedRound = room.round;

    const roleNote =
      room.settings.revealOnDeath && target.roleId
        ? ` They were the ${ROLES[target.roleId].name}.`
        : '';

    const shotMsg =
      room.settings.revealOnDeath && target.roleId
        ? createMsg(
            'hunter_shot_reveal',
            `${hunter.name} (Hunter) took down ${target.name} with their final shot!${roleNote}`,
            { actor: hunter.name, target: target.name, roleId: target.roleId }
          )
        : createMsg(
            'hunter_shot_no_reveal',
            `${hunter.name} (Hunter) took down ${target.name} with their final shot!`,
            { actor: hunter.name, target: target.name }
          );

    this.setRoomAnnouncements(room, [shotMsg]);
    const fxArrow = createMsg('fx_hunter_shot', `Hunter shot ${target.name}`, {
      target: target.name,
    });
    const fxDeath = createMsg('fx_eliminated_by_hunter', `${target.name} eliminated by Hunter`, {
      target: target.name,
    });
    room.publicEffects = [
      {
        id: makeId('fx'),
        type: 'arrow',
        targetPlayerId: target.id,
        targetPlayerName: target.name,
        label: fxArrow.text,
        labelMsg: fxArrow,
      },
      {
        id: makeId('fx'),
        type: 'death',
        targetPlayerId: target.id,
        targetPlayerName: target.name,
        revealedRoleId: room.settings.revealOnDeath ? target.roleId : null,
        label: fxDeath.text,
        labelMsg: fxDeath,
      },
    ];
    const tlShot = createMsg(
      'timeline_hunter_shot',
      `${hunter.name} (Hunter) eliminated ${target.name} (${ROLES[target.roleId!].name}) on exit.`,
      { actor: hunter.name, target: target.name, roleId: target.roleId || 'vanilla' }
    );
    this.addTimeline(room, 'kill', tlShot.text, {
      summaryMsg: tlShot,
      actorName: hunter.name,
      actorRoleId: 'hunter',
      targetName: target.name,
      targetRoleId: target.roleId,
    });

    if (target.roleId === 'hunter') {
      room.pendingHunterQueue.push(target.id);
    }

    this.afterHunterRevenge(room);
  }

  private afterHunterRevenge(room: RoomState): void {
    if (room.pendingHunterQueue.length > 0) {
      this.enterHunterRevenge(room);
      return;
    }
    if (this.checkWinCondition(room)) {
      this.broadcastRoomState(room);
      return;
    }
    const target = room.hunterReturnTarget;
    room.hunterReturnTarget = null;
    if (target === 'DAY_DISCUSSION') {
      this.enterDayDiscussion(room);
    } else {
      this.startNextNightRound(room);
    }
  }

  private startNextNightRound(room: RoomState): void {
    if (this.checkWinCondition(room)) {
      this.broadcastRoomState(room);
      return;
    }
    room.round += 1;
    this.enterNight(room);
  }

  private checkWinCondition(room: RoomState): boolean {
    const living = this.getLivingPlayers(room);
    const mafiaAlive = living.filter((p) => p.roleId && ROLES[p.roleId].team === 'mafia');
    const skAlive = living.filter((p) => p.roleId === 'serial_killer');
    const nonMafiaAlive = living.filter((p) => !p.roleId || ROLES[p.roleId].team !== 'mafia');
    const jesterWinners = room.players.filter((p) => p.wonAsJester).map((p) => p.name);

    if (skAlive.length > 0 && living.length === skAlive.length) {
      room.phase = 'GAME_OVER';
      room.phaseEndsAt = null;
      const head = createMsg('win_sk_headline', 'Serial Killer Wins');
      const sub = createMsg(
        'win_sk_sub',
        `${skAlive[0].name} outlasted every faction as the last survivor.`,
        { name: skAlive[0].name }
      );
      room.winners = {
        winningTeams: ['neutral'],
        headline: head.text,
        headlineMsg: head,
        subheadline: sub.text,
        subheadlineMsg: sub,
        jesterWinnerNames: jesterWinners,
        serialKillerWinnerName: skAlive[0].name,
      };
      const tlWin = createMsg(
        'timeline_sk_win',
        `${skAlive[0].name} (Serial Killer) won as last survivor.`,
        { name: skAlive[0].name }
      );
      this.addTimeline(room, 'win', tlWin.text, { summaryMsg: tlWin });
      return true;
    }

    if (living.length === 0) {
      room.phase = 'GAME_OVER';
      room.phaseEndsAt = null;
      const head =
        jesterWinners.length > 0
          ? createMsg('win_jester_crown', 'Jester Takes the Crown')
          : createMsg('win_no_survivors', 'No Survivors Remain');
      const sub = createMsg('win_all_fell_sub', 'Both sides fell simultaneously in the final clash.');
      room.winners = {
        winningTeams: jesterWinners.length > 0 ? ['neutral'] : [],
        headline: head.text,
        headlineMsg: head,
        subheadline: sub.text,
        subheadlineMsg: sub,
        jesterWinnerNames: jesterWinners,
        serialKillerWinnerName: null,
      };
      const tlWin = createMsg('timeline_zero_survivors', 'Match ended with zero living survivors.');
      this.addTimeline(room, 'win', tlWin.text, { summaryMsg: tlWin });
      return true;
    }

    if (mafiaAlive.length === 0 && skAlive.length === 0) {
      room.phase = 'GAME_OVER';
      room.phaseEndsAt = null;
      const head = createMsg('win_town_headline', 'Town Wins');
      const sub = createMsg(
        'win_town_sub',
        'All Mafia members and hostile killers have been eliminated.'
      );
      room.winners = {
        winningTeams: jesterWinners.length > 0 ? ['town', 'neutral'] : ['town'],
        headline: head.text,
        headlineMsg: head,
        subheadline: sub.text,
        subheadlineMsg: sub,
        jesterWinnerNames: jesterWinners,
        serialKillerWinnerName: null,
      };
      const tlWin = createMsg(
        'timeline_town_win',
        'Town eliminated all threats and won the match.'
      );
      this.addTimeline(room, 'win', tlWin.text, { summaryMsg: tlWin });
      return true;
    }

    const oneVOneRevealedMayor =
      mafiaAlive.length === 1 &&
      nonMafiaAlive.length === 1 &&
      nonMafiaAlive[0].roleId === 'mayor' &&
      nonMafiaAlive[0].revealedMayor;

    if (skAlive.length === 0 && mafiaAlive.length >= nonMafiaAlive.length && !oneVOneRevealedMayor) {
      room.phase = 'GAME_OVER';
      room.phaseEndsAt = null;
      const head = createMsg('win_mafia_headline', 'Mafia Wins');
      const sub = createMsg(
        'win_mafia_sub',
        'The syndicate controls the town and cannot be outvoted.'
      );
      room.winners = {
        winningTeams: jesterWinners.length > 0 ? ['mafia', 'neutral'] : ['mafia'],
        headline: head.text,
        headlineMsg: head,
        subheadline: sub.text,
        subheadlineMsg: sub,
        jesterWinnerNames: jesterWinners,
        serialKillerWinnerName: null,
      };
      const tlWin = createMsg(
        'timeline_mafia_win',
        'Mafia achieved majority control and won the match.'
      );
      this.addTimeline(room, 'win', tlWin.text, { summaryMsg: tlWin });
      return true;
    }

    return false;
  }

  private buildClientState(room: RoomState, viewer: ServerPlayer): ClientGameState {
    const activePlayers = this.getActivePlayers(room);
    const validationErrorMsgs = validateRoleSetupLocalized(
      activePlayers.length,
      room.settings.roleCounts
    );
    const validationErrors = validationErrorMsgs.map((m) => m.text);
    const isGameOver = room.phase === 'GAME_OVER';
    const viewerIsSpectatorOrMod = viewer.isModeratorOnly || !viewer.alive;
    const viewerIsMafia = Boolean(viewer.roleId && ROLES[viewer.roleId].team === 'mafia');

    const players: PublicPlayerView[] = room.players.map((p) => {
      const targetIsMafia = Boolean(p.roleId && ROLES[p.roleId].team === 'mafia');
      const canSeeRole =
        isGameOver ||
        p.id === viewer.id ||
        viewerIsSpectatorOrMod ||
        (!p.alive && room.settings.revealOnDeath) ||
        (viewerIsMafia && targetIsMafia) ||
        p.revealedMayor;

      return {
        id: p.id,
        name: p.name,
        connected: p.connected,
        isHost: p.isHost,
        isModeratorOnly: p.isModeratorOnly,
        alive: p.alive,
        revealedMayor: p.revealedMayor,
        wonAsJester: p.wonAsJester,
        eliminatedRound: p.eliminatedRound,
        roleId: canSeeRole ? p.roleId : null,
      };
    });

    const mafiaTeamIds =
      isGameOver || viewerIsSpectatorOrMod || viewerIsMafia
        ? room.players
            .filter((p) => p.roleId && ROLES[p.roleId].team === 'mafia')
            .map((p) => p.id)
        : [];

    const mafiaKillVotes: Record<string, string> = {};
    if (isGameOver || viewerIsSpectatorOrMod || viewerIsMafia) {
      for (const p of room.players) {
        if (p.roleId && ROLES[p.roleId].team === 'mafia' && isTargetPlayer(p.mafiaKillTargetId)) {
          mafiaKillVotes[p.id] = p.mafiaKillTargetId;
        }
      }
    }

    const allowedChannels = this.getAllowedChannels(room, viewer);
    const chatMessages = room.chatMessages.filter((msg) => {
      if (isGameOver || viewerIsSpectatorOrMod) return true;
      if (msg.channel === 'day') return true;
      if (msg.channel === 'mafia') return viewerIsMafia;
      return false;
    });

    const pendingEffects = [
      ...room.publicEffects,
      ...(viewerIsSpectatorOrMod && !isGameOver
        ? room.players.flatMap((p) => p.privateEffects)
        : viewer.privateEffects),
    ];

    const isNightAtmosphere = room.phase === 'NIGHT';
    const livingPlayers = this.getLivingPlayers(room);

    let readiness: { ready: number; total: number } | null = null;
    if (room.phase === 'ROLE_REVEAL') {
      readiness = {
        ready: activePlayers.filter((p) => p.readyForNight).length,
        total: activePlayers.length,
      };
    } else if (room.phase === 'DAY_VOTING' || room.phase === 'REVOTE') {
      readiness = {
        ready: livingPlayers.filter((p) => p.voteTargetId !== null).length,
        total: livingPlayers.length,
      };
    }

    const visibleVotes =
      (room.phase === 'DAY_VOTING' || room.phase === 'REVOTE') &&
      (room.settings.openBallots || viewer.isModeratorOnly)
        ? this.computeVotes(room)
        : [];

    return {
      roomCode: room.roomCode,
      phase: room.phase,
      round: room.round,
      paused: room.paused,
      phaseEndsAt: room.phaseEndsAt,
      phaseDurationSec: room.phaseDurationSec,
      remainingMsWhenPaused: room.remainingMsWhenPaused,
      settings: room.settings,
      you: {
        id: viewer.id,
        name: viewer.name,
        isHost: viewer.isHost,
        isModeratorOnly: viewer.isModeratorOnly,
        alive: viewer.alive,
        roleId: viewer.roleId,
        revealedMayor: viewer.revealedMayor,
        vigilanteShotsLeft: viewer.vigilanteShotsLeft,
        wonAsJester: viewer.wonAsJester,
        nightTargetId: viewer.nightTargetId,
        mafiaKillTargetId: viewer.mafiaKillTargetId,
        voteTargetId: viewer.voteTargetId,
        blockedThisNight: viewer.blockedThisNight,
        abilityResult: viewer.abilityResult,
        abilityResultMsg: viewer.abilityResultMsg,
        readyForNight: viewer.readyForNight,
      },
      players,
      mafiaTeamIds,
      votes: visibleVotes,
      mafiaKillVotes,
      revoteCandidates: room.revoteCandidates,
      lastWordsSpeakerId: room.lastWordsSpeakerId,
      hunterPendingPlayerId: room.pendingHunterQueue[0] || null,
      readiness,
      publicAnnouncements: room.publicAnnouncements,
      publicAnnouncementMsgs: room.publicAnnouncementMsgs,
      pendingEffects,
      chatMessages,
      allowedChatChannels: allowedChannels,
      winners: room.winners,
      timeline: isGameOver ? room.timeline : [],
      validationErrors,
      validationErrorMsgs,
      canStart: room.phase === 'LOBBY' && validationErrors.length === 0,
      isNightAtmosphere,
    };
  }

  private broadcastRoomState(room: RoomState): void {
    for (const player of room.players) {
      if (player.socket && player.socket.readyState === 1) {
        this.send(player.socket, {
          type: 'state_sync',
          state: this.buildClientState(room, player),
        });
      }
    }
  }
}
