import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { FlashCardItem, SrsRating, SrsStats, TtsSettings } from '../types/flashcard';
import { parseCsvToDeck } from '../utils/csvParser';
import { storage } from '../utils/storage';
import { clampTtsRate, DEFAULT_TTS_SETTINGS } from '../utils/tts';

const STORAGE_KEYS = {
  deck: 'srs_deck',
  queue: 'srs_queue',
  stats: 'srs_stats',
  ttsSettings: 'srs_tts_settings',
} as const;

export interface FlashcardsState {
  deck: FlashCardItem[];
  queue: number[];
  stats: SrsStats;
  ttsSettings: TtsSettings;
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
  ttsSettings: { ...DEFAULT_TTS_SETTINGS },
  isFlipped: false,
  isHydrated: false,
  error: null,
};

interface PersistedFlashcardsData {
  deck: FlashCardItem[];
  queue: number[];
  stats: SrsStats;
  ttsSettings: TtsSettings;
}

async function loadDefaultDeck(): Promise<FlashCardItem[] | null> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}default-vocab.csv`);
    if (!response.ok) return null;
    const csvText = await response.text();
    const parsed = parseCsvToDeck(csvText);
    return parsed && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export const hydrateFlashcards = createAsyncThunk<PersistedFlashcardsData>(
  'flashcards/hydrate',
  async () => {
    const [savedDeck, savedQueue, savedStats, savedTtsSettings] = await Promise.all([
      storage.get<FlashCardItem[]>(STORAGE_KEYS.deck),
      storage.get<number[]>(STORAGE_KEYS.queue),
      storage.get<SrsStats>(STORAGE_KEYS.stats),
      storage.get<Partial<TtsSettings>>(STORAGE_KEYS.ttsSettings),
    ]);

    const ttsSettings: TtsSettings = {
      accent: savedTtsSettings?.accent === 'uk' ? 'uk' : DEFAULT_TTS_SETTINGS.accent,
      rate:
        typeof savedTtsSettings?.rate === 'number'
          ? clampTtsRate(savedTtsSettings.rate)
          : DEFAULT_TTS_SETTINGS.rate,
      source: savedTtsSettings?.source === 'system' ? 'system' : DEFAULT_TTS_SETTINGS.source,
    };

    if (savedDeck && savedDeck.length > 0) {
      return {
        deck: savedDeck,
        queue: savedQueue ?? Array.from({ length: savedDeck.length }, (_, index) => index),
        stats: savedStats ?? { ...initialStats },
        ttsSettings,
      };
    }

    const defaultDeck = await loadDefaultDeck();
    if (defaultDeck) {
      const defaultQueue = Array.from({ length: defaultDeck.length }, (_, index) => index);
      const defaultStats: SrsStats = { ...initialStats };
      await Promise.all([
        storage.set(STORAGE_KEYS.deck, defaultDeck),
        storage.set(STORAGE_KEYS.queue, defaultQueue),
        storage.set(STORAGE_KEYS.stats, defaultStats),
      ]);
      return {
        deck: defaultDeck,
        queue: defaultQueue,
        stats: defaultStats,
        ttsSettings,
      };
    }

    return {
      deck: [],
      queue: [],
      stats: { ...initialStats },
      ttsSettings,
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

export async function persistTtsSettings(settings: TtsSettings): Promise<void> {
  await storage.set(STORAGE_KEYS.ttsSettings, settings);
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
    updateTtsSettings(state, action: PayloadAction<Partial<TtsSettings>>) {
      const next = action.payload;
      if (next.accent !== undefined) {
        state.ttsSettings.accent = next.accent;
      }
      if (next.rate !== undefined) {
        state.ttsSettings.rate = clampTtsRate(next.rate);
      }
      if (next.source !== undefined) {
        state.ttsSettings.source = next.source;
      }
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
        state.deck = action.payload.deck;
        state.queue = action.payload.queue;
        state.stats = action.payload.stats;
        state.ttsSettings = action.payload.ttsSettings;
        state.isFlipped = false;
        state.isHydrated = true;
      })
      .addCase(hydrateFlashcards.rejected, (state) => {
        state.isHydrated = true;
      });
  },
});

export const {
  importDeck,
  flipCard,
  rateCard,
  restartSession,
  updateTtsSettings,
  setError,
  clearError,
} = flashcardsSlice.actions;

export default flashcardsSlice.reducer;
