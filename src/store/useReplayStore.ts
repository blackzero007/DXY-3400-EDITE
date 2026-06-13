import { create } from 'zustand';
import type { GameReplay, ReplayEvent, ReplayPlaybackState } from '../types/replay';
import type { Player, ChatMessage } from '../types/game';

interface ReplayStore {
  replay: GameReplay | null;
  isLoading: boolean;
  error: string | null;
  playback: ReplayPlaybackState;

  setReplay: (replay: GameReplay | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  setPlaying: (playing: boolean) => void;
  setPlaybackRate: (rate: number) => void;
  setCurrentTime: (time: number) => void;
  setCurrentEventIndex: (index: number) => void;

  resetPlayback: () => void;
  applyEvent: (event: ReplayEvent) => void;
  applyEventsUntil: (events: ReplayEvent[], endIndex: number) => void;
}

const initialPlaybackState: ReplayPlaybackState = {
  currentTime: 0,
  isPlaying: false,
  playbackRate: 1,
  currentEventIndex: -1,
  displayedChain: [],
  displayedPlayers: [],
  displayedMessages: [],
  currentIdiom: '',
  lastAnswerByNickname: null,
  showScoreAnimation: false,
  scoreAnimationValue: 0,
  scoreAnimationPlayer: null,
};

export const useReplayStore = create<ReplayStore>((set, get) => ({
  replay: null,
  isLoading: false,
  error: null,
  playback: { ...initialPlaybackState },

  setReplay: (replay) =>
    set({
      replay,
      playback: replay
        ? {
            ...initialPlaybackState,
            displayedChain: [replay.chain[0]].filter(Boolean),
            currentIdiom: replay.chain[0] || '',
          }
        : { ...initialPlaybackState },
    }),

  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),

  setPlaying: (playing) =>
    set((state) => ({
      playback: { ...state.playback, isPlaying: playing },
    })),

  setPlaybackRate: (rate) =>
    set((state) => ({
      playback: { ...state.playback, playbackRate: rate },
    })),

  setCurrentTime: (time) =>
    set((state) => ({
      playback: { ...state.playback, currentTime: time },
    })),

  setCurrentEventIndex: (index) =>
    set((state) => ({
      playback: { ...state.playback, currentEventIndex: index },
    })),

  resetPlayback: () => {
    const { replay } = get();
    set({
      playback: replay
        ? {
            ...initialPlaybackState,
            displayedChain: [replay.chain[0]].filter(Boolean),
            currentIdiom: replay.chain[0] || '',
          }
        : { ...initialPlaybackState },
    });
  },

  applyEvent: (event) => {
    set((state) => {
      const pb = { ...state.playback };

      switch (event.type) {
        case 'game_start':
          pb.displayedChain = [event.initialIdiom];
          pb.currentIdiom = event.initialIdiom;
          break;

        case 'game_end':
          pb.displayedPlayers = event.finalPlayers;
          pb.displayedChain = event.finalChain;
          break;

        case 'idiom_change':
          if (!pb.displayedChain.includes(event.newIdiom)) {
            pb.displayedChain = [...pb.displayedChain, event.newIdiom];
          }
          pb.currentIdiom = event.newIdiom;
          pb.lastAnswerByNickname = event.playerNickname;
          break;

        case 'player_answer':
          if (event.success && !pb.displayedChain.includes(event.answer)) {
            pb.displayedChain = [...pb.displayedChain, event.answer];
            pb.currentIdiom = event.answer;
            pb.lastAnswerByNickname = event.playerNickname;
          }
          break;

        case 'player_join': {
          const existingIdx = pb.displayedPlayers.findIndex((p) => p.id === event.player.id);
          if (existingIdx >= 0) {
            pb.displayedPlayers = pb.displayedPlayers.map((p, i) =>
              i === existingIdx ? { ...event.player, isOnline: true } : p
            );
          } else {
            pb.displayedPlayers = [...pb.displayedPlayers, { ...event.player, isOnline: true }];
          }
          break;
        }

        case 'player_leave':
          pb.displayedPlayers = pb.displayedPlayers.map((p) =>
            p.id === event.playerId ? { ...p, isOnline: false } : p
          );
          break;

        case 'chat_message':
          pb.displayedMessages = [...pb.displayedMessages.slice(-100), event.message];
          break;

        case 'score_update': {
          const existingIdx = pb.displayedPlayers.findIndex((p) => p.id === event.playerId);
          if (existingIdx >= 0) {
            pb.displayedPlayers = pb.displayedPlayers.map((p, i) =>
              i === existingIdx ? { ...p, score: event.newScore } : p
            );
          }
          pb.showScoreAnimation = true;
          pb.scoreAnimationValue = event.scoreDelta;
          pb.scoreAnimationPlayer = event.playerNickname;
          setTimeout(() => {
            set((s) => ({
              playback: { ...s.playback, showScoreAnimation: false, scoreAnimationPlayer: null },
            }));
          }, 1500);
          break;
        }
      }

      return { playback: pb };
    });
  },

  applyEventsUntil: (events, endIndex) => {
    const { replay } = get();
    if (!replay) return;

    const pb = {
      ...initialPlaybackState,
      displayedChain: replay.chain.length > 0 ? [replay.chain[0]] : [],
      currentIdiom: replay.chain[0] || '',
    };

    const players: Record<string, Player> = {};
    const messages: ChatMessage[] = [];

    for (let i = 0; i <= endIndex && i < events.length; i++) {
      const event = events[i];
      switch (event.type) {
        case 'game_start':
          pb.displayedChain = [event.initialIdiom];
          pb.currentIdiom = event.initialIdiom;
          break;

        case 'game_end':
          event.finalPlayers.forEach((p) => {
            players[p.id] = p;
          });
          pb.displayedChain = event.finalChain;
          break;

        case 'idiom_change':
          if (!pb.displayedChain.includes(event.newIdiom)) {
            pb.displayedChain.push(event.newIdiom);
          }
          pb.currentIdiom = event.newIdiom;
          pb.lastAnswerByNickname = event.playerNickname;
          break;

        case 'player_answer':
          if (event.success && !pb.displayedChain.includes(event.answer)) {
            pb.displayedChain.push(event.answer);
            pb.currentIdiom = event.answer;
            pb.lastAnswerByNickname = event.playerNickname;
          }
          break;

        case 'player_join':
          players[event.player.id] = { ...event.player, isOnline: true };
          break;

        case 'player_leave':
          if (players[event.playerId]) {
            players[event.playerId] = { ...players[event.playerId], isOnline: false };
          }
          break;

        case 'chat_message':
          messages.push(event.message);
          break;

        case 'score_update':
          if (players[event.playerId]) {
            players[event.playerId] = { ...players[event.playerId], score: event.newScore };
          }
          break;
      }
    }

    pb.displayedPlayers = Object.values(players);
    pb.displayedMessages = messages.slice(-100);
    pb.currentEventIndex = endIndex;
    if (events[endIndex]) {
      pb.currentTime = events[endIndex].timestamp - (replay.startedAt || events[0].timestamp);
    }

    set({ playback: pb });
  },
}));
