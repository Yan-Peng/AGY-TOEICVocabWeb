import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { FlashCardItem, SrsRating, SrsStats } from '../types/flashcard';
import { storage } from '../utils/storage';

const STORAGE_KEYS = {
  deck: 'srs_deck',
  queue: 'srs_queue',
  stats: 'srs_stats',
} as const;

export interface FlashcardsState {
  deck: FlashCardItem[];
  queue: number[];
  stats: SrsStats;
  isFlipped: boolean;
  isHydrated: boolean;
  error: string | null;
}

const initialStats: SrsStats = {
  again: 0,
  hard: 0,
  good: 0,
  easy: 0,
};

const initialState: FlashcardsState = {
  deck: [],
  queue: [],
  stats: { ...initialStats },
  isFlipped: false,
  isHydrated: false,
  error: null,
};

interface PersistedFlashcardsData {
  deck: FlashCardItem[];
  queue: number[];
  stats: SrsStats;
}

export const hydrateFlashcards = createAsyncThunk<PersistedFlashcardsData | null>(
  'flashcards/hydrate',
  async () => {
    const [savedDeck, savedQueue, savedStats] = await Promise.all([
      storage.get<FlashCardItem[]>(STORAGE_KEYS.deck),
      storage.get<number[]>(STORAGE_KEYS.queue),
      storage.get<SrsStats>(STORAGE_KEYS.stats),
    ]);

    if (!savedDeck || savedDeck.length === 0) {
      return null;
    }

    return {
      deck: savedDeck,
      queue: savedQueue ?? Array.from({ length: savedDeck.length }, (_, index) => index),
      stats: savedStats ?? { ...initialStats },
    };
  }
);

export async function persistFlashcardsState(state: FlashcardsState): Promise<void> {
  await Promise.all([
    storage.set(STORAGE_KEYS.deck, state.deck),
    storage.set(STORAGE_KEYS.queue, state.queue),
    storage.set(STORAGE_KEYS.stats, state.stats),
  ]);
}

const flashcardsSlice = createSlice({
  name: 'flashcards',
  initialState,
  reducers: {
    importDeck(state, action: PayloadAction<FlashCardItem[]>) {
      state.deck = action.payload;
      state.queue = Array.from({ length: action.payload.length }, (_, index) => index);
      state.stats = { ...initialStats };
      state.isFlipped = false;
      state.error = null;
    },
    flipCard(state) {
      if (!state.isFlipped && state.queue.length > 0) {
        state.isFlipped = true;
      }
    },
    rateCard(state, action: PayloadAction<SrsRating>) {
      if (!state.isFlipped || state.queue.length === 0) {
        return;
      }

      const cardIndex = state.queue.shift();
      if (cardIndex === undefined) {
        return;
      }

      const level = action.payload;
      if (level === 1) {
        state.stats.again += 1;
        state.queue.splice(Math.min(1, state.queue.length), 0, cardIndex);
      } else if (level === 2) {
        state.stats.hard += 1;
        state.queue.splice(Math.floor(state.queue.length / 2), 0, cardIndex);
      } else if (level === 3) {
        state.stats.good += 1;
        state.queue.push(cardIndex);
      } else {
        state.stats.easy += 1;
      }

      state.isFlipped = false;
    },
    restartSession(state) {
      state.queue = Array.from({ length: state.deck.length }, (_, index) => index);
      state.stats = { ...initialStats };
      state.isFlipped = false;
      state.error = null;
    },
    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(hydrateFlashcards.fulfilled, (state, action) => {
        if (action.payload) {
          state.deck = action.payload.deck;
          state.queue = action.payload.queue;
          state.stats = action.payload.stats;
        }
        state.isFlipped = false;
        state.isHydrated = true;
      })
      .addCase(hydrateFlashcards.rejected, (state) => {
        state.isHydrated = true;
      });
  },
});

export const { importDeck, flipCard, rateCard, restartSession, setError, clearError } =
  flashcardsSlice.actions;

export default flashcardsSlice.reducer;
