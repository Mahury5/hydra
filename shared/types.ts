export type Language = 'en' | 'ar';

export type Team = 'town' | 'mafia' | 'neutral';

export type RoleId =
  | 'vanilla'
  | 'doctor'
  | 'detective'
  | 'bodyguard'
  | 'vigilante'
  | 'escort'
  | 'mayor'
  | 'hunter'
  | 'mafia'
  | 'godfather'
  | 'consigliere'
  | 'framer'
  | 'jester'
  | 'serial_killer';

export type Phase =
  | 'LOBBY'
  | 'ROLE_REVEAL'
  | 'NIGHT'
  | 'DAWN_REPORT'
  | 'DAY_DISCUSSION'
  | 'DAY_VOTING'
  | 'REVOTE'
  | 'LAST_WORDS'
  | 'HUNTER_REVENGE'
  | 'GAME_OVER';

export type MafiaKillRule = 'SHARED_VOTE' | 'GODFATHER_OVERRIDE';

export type TieVoteRule = 'REVOTE_THEN_NONE' | 'NO_ELIMINATION' | 'RANDOM';

export type ChatChannel = 'day' | 'mafia' | 'dead';

export type AbilityEffectType = 'shield' | 'lens' | 'arrow' | 'stop' | 'gavel' | 'death';

export type CardState = 'hidden' | 'revealed' | 'dead';

export type TargetChoice = string | 'SKIP' | null;

export interface LocalizedMessage {
  key: string;
  params?: Record<string, string | number>;
  text: string;
}

export interface RoleDefinition {
  id: RoleId;
  name: string;
  team: Team;
  teamLabel: string;
  actionTiming: string;
  winCondition: string;
  oneLineAbility: string;
  detailedRules: string;
  cardBg: string;
  cardText: string;
  cardMuted: string;
  cardGlow: string;
  hasNightAction: boolean;
}

export interface GameSettings {
  hostPlays: boolean;
  roleCounts: Record<RoleId, number>;
  roleRevealSec: number;
  nightSec: number;
  discussionSec: number;
  votingSec: number;
  mafiaKillRule: MafiaKillRule;
  tieRule: TieVoteRule;
  revealOnDeath: boolean;
  lastWordsEnabled: boolean;
  openBallots: boolean;
  inPersonMode: boolean;
}

export interface PublicPlayerView {
  id: string;
  name: string;
  connected: boolean;
  isHost: boolean;
  isModeratorOnly: boolean;
  alive: boolean;
  revealedMayor: boolean;
  wonAsJester: boolean;
  eliminatedRound: number | null;
  roleId: RoleId | null;
}

export interface SelfPlayerView {
  id: string;
  name: string;
  isHost: boolean;
  isModeratorOnly: boolean;
  alive: boolean;
  roleId: RoleId | null;
  revealedMayor: boolean;
  vigilanteShotsLeft: number;
  wonAsJester: boolean;
  nightTargetId: TargetChoice;
  mafiaKillTargetId: TargetChoice;
  voteTargetId: TargetChoice;
  blockedThisNight: boolean;
  abilityResult: string | null;
  abilityResultMsg: LocalizedMessage | null;
  readyForNight: boolean;
}

export interface VisualEffectEvent {
  id: string;
  type: AbilityEffectType;
  targetPlayerId?: string;
  targetPlayerName?: string;
  revealedRoleId?: RoleId | null;
  label: string;
  labelMsg?: LocalizedMessage;
}

export interface ChatMessage {
  id: string;
  channel: ChatChannel;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
}

export interface TimelineEntry {
  id: string;
  round: number;
  phase: Phase;
  kind: 'block' | 'frame' | 'protect' | 'kill' | 'investigate' | 'vote' | 'reveal' | 'win' | 'system';
  summary: string;
  summaryMsg?: LocalizedMessage;
  actorName?: string;
  actorRoleId?: RoleId | null;
  targetName?: string;
  targetRoleId?: RoleId | null;
}

export interface VoteTally {
  targetId: string;
  weight: number;
  voterIds: string[];
}

export interface WinnerSummary {
  winningTeams: Team[];
  headline: string;
  headlineMsg?: LocalizedMessage;
  subheadline: string;
  subheadlineMsg?: LocalizedMessage;
  jesterWinnerNames: string[];
  serialKillerWinnerName: string | null;
}

export interface ClientGameState {
  roomCode: string;
  phase: Phase;
  round: number;
  paused: boolean;
  phaseEndsAt: number | null;
  phaseDurationSec: number;
  remainingMsWhenPaused: number | null;
  settings: GameSettings;
  you: SelfPlayerView;
  players: PublicPlayerView[];
  mafiaTeamIds: string[];
  votes: VoteTally[];
  mafiaKillVotes: Record<string, string>;
  revoteCandidates: string[];
  lastWordsSpeakerId: string | null;
  hunterPendingPlayerId: string | null;
  readiness: { ready: number; total: number } | null;
  publicAnnouncements: string[];
  publicAnnouncementMsgs: LocalizedMessage[];
  pendingEffects: VisualEffectEvent[];
  chatMessages: ChatMessage[];
  allowedChatChannels: ChatChannel[];
  winners: WinnerSummary | null;
  timeline: TimelineEntry[];
  validationErrors: string[];
  validationErrorMsgs: LocalizedMessage[];
  canStart: boolean;
  isNightAtmosphere: boolean;
}

export type ClientToServerMessage =
  | { type: 'create_room'; playerName: string }
  | { type: 'join_room'; roomCode: string; playerName: string; sessionToken?: string }
  | { type: 'update_settings'; settings: Partial<GameSettings> }
  | { type: 'apply_preset'; preset: 'classic' | 'chaos' | 'minimal' }
  | { type: 'randomize_roles' }
  | { type: 'start_game' }
  | { type: 'kick_player'; targetPlayerId: string }
  | { type: 'toggle_pause' }
  | { type: 'skip_phase' }
  | { type: 'mark_reveal_ready' }
  | { type: 'submit_night_action'; targetId: TargetChoice }
  | { type: 'submit_mafia_kill_vote'; targetId: TargetChoice }
  | { type: 'mayor_reveal' }
  | { type: 'submit_vote'; targetId: TargetChoice }
  | { type: 'submit_hunter_shot'; targetId: string }
  | { type: 'send_chat'; channel: ChatChannel; text: string }
  | { type: 'return_to_lobby' };

export type ServerToClientMessage =
  | { type: 'session_established'; roomCode: string; playerId: string; sessionToken: string }
  | { type: 'state_sync'; state: ClientGameState }
  | { type: 'error'; message: string; msg?: LocalizedMessage }
  | { type: 'kicked'; reason: string; msg?: LocalizedMessage };
