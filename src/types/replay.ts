import type { Player, ChatMessage } from './game';

export type ReplayEventType =
  | 'game_start'
  | 'game_end'
  | 'idiom_change'
  | 'player_answer'
  | 'player_join'
  | 'player_leave'
  | 'chat_message'
  | 'score_update';

export interface ReplayBaseEvent {
  type: ReplayEventType;
  timestamp: number;
}

export interface ReplayGameStartEvent extends ReplayBaseEvent {
  type: 'game_start';
  initialIdiom: string;
}

export interface ReplayGameEndEvent extends ReplayBaseEvent {
  type: 'game_end';
  endReason: 'max_rounds' | 'no_idioms' | 'manual';
  finalPlayers: Player[];
  finalChain: string[];
}

export interface ReplayIdiomChangeEvent extends ReplayBaseEvent {
  type: 'idiom_change';
  newIdiom: string;
  playerId: string;
  playerNickname: string;
}

export interface ReplayPlayerAnswerEvent extends ReplayBaseEvent {
  type: 'player_answer';
  playerId: string;
  playerNickname: string;
  answer: string;
  success: boolean;
  message: string;
  score?: number;
}

export interface ReplayPlayerJoinEvent extends ReplayBaseEvent {
  type: 'player_join';
  player: Player;
}

export interface ReplayPlayerLeaveEvent extends ReplayBaseEvent {
  type: 'player_leave';
  playerId: string;
  playerNickname: string;
}

export interface ReplayChatMessageEvent extends ReplayBaseEvent {
  type: 'chat_message';
  message: ChatMessage;
}

export interface ReplayScoreUpdateEvent extends ReplayBaseEvent {
  type: 'score_update';
  playerId: string;
  playerNickname: string;
  scoreDelta: number;
  newScore: number;
}

export type ReplayEvent =
  | ReplayGameStartEvent
  | ReplayGameEndEvent
  | ReplayIdiomChangeEvent
  | ReplayPlayerAnswerEvent
  | ReplayPlayerJoinEvent
  | ReplayPlayerLeaveEvent
  | ReplayChatMessageEvent
  | ReplayScoreUpdateEvent;

export interface GameReplay {
  id: string;
  roomId: string;
  roomName: string;
  createdAt: number;
  startedAt: number;
  endedAt: number;
  duration: number;
  totalRounds: number;
  chain: string[];
  events: ReplayEvent[];
  finalPlayers: Player[];
}

export interface ReplayPlaybackState {
  currentTime: number;
  isPlaying: boolean;
  playbackRate: number;
  currentEventIndex: number;
  displayedChain: string[];
  displayedPlayers: Player[];
  displayedMessages: ChatMessage[];
  currentIdiom: string;
  lastAnswerByNickname: string | null;
  showScoreAnimation: boolean;
  scoreAnimationValue: number;
  scoreAnimationPlayer: string | null;
}
