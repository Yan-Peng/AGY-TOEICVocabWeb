import { create } from 'zustand';

import type { FlashCardItem, SrsRating, SrsStats, TtsSettings } from '@/types/flashcard';
import { parseCsvToDeck } from '@/utils/csvParser';
import { storage } from '@/utils/storage';
import { clampTtsRate, DEFAULT_TTS_SETTINGS } from '@/utils/tts';

const STORAGE_KEYS = {
  deck: 'srs_deck',
  queue: 'srs_queue',
  stats: 'srs_stats',
  ttsSettings: 'srs_tts_settings',
  deckSource: 'srs_deck_source',
  defaultDeckVersion: 'srs_default_deck_version',
} as const;

const DEFAULT_DECK_VERSION = '2026-12-09-3';

type DeckSource = 'default' | 'custom';

const initialStats: SrsStats = {
  again: 0,
  hard: 0,
  good: 0,
  easy: 0,
};

interface FlashcardsStore {
  deck: FlashCardItem[];
  queue: number[];
  stats: SrsStats;
  ttsSettings: TtsSettings;
  isFlipped: boolean;
  isHydrated: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  importDeck: (cards: FlashCardItem[]) => void;
  flipCard: () => void;
  rateCard: (level: SrsRating) => void;
  restartSession: () => void;
  updateTtsSettings: (settings: Partial<TtsSettings>) => void;
  setError: (message: string | null) => void;
  clearError: () => void;
}

async function persistDeckState(
  deck: FlashCardItem[],
  queue: number[],
  stats: SrsStats
): Promise<void> {
  await Promise.all([
    storage.set(STORAGE_KEYS.deck, deck),
    storage.set(STORAGE_KEYS.queue, queue),
    storage.set(STORAGE_KEYS.stats, stats),
  ]);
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

function shuffleQueue(queue: number[]): number[] {
  const shuffled = [...queue];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function createShuffledQueue(length: number): number[] {
  return shuffleQueue(Array.from({ length }, (_, index) => index));
}

function remapQueueByWord(
  previousDeck: FlashCardItem[],
  previousQueue: number[],
  nextDeck: FlashCardItem[]
): number[] {
  const wordToIndex = new Map<string, number>();
  nextDeck.forEach((card, index) => {
    const key = card.word.toLowerCase();
    if (!wordToIndex.has(key)) {
      wordToIndex.set(key, index);
    }
  });

  const remapped: number[] = [];
  for (const oldIndex of previousQueue) {
    const oldCard = previousDeck[oldIndex];
    if (!oldCard) continue;
    const nextIndex = wordToIndex.get(oldCard.word.toLowerCase());
    if (nextIndex !== undefined) {
      remapped.push(nextIndex);
    }
  }
  return remapped;
}

export const useFlashcardsStore = create<FlashcardsStore>((set, get) => ({
  deck: [],
  queue: [],
  stats: { ...initialStats },
  ttsSettings: { ...DEFAULT_TTS_SETTINGS },
  isFlipped: false,
  isHydrated: false,
  error: null,

  hydrate: async () => {
    try {
      const [
        savedDeck,
        savedQueue,
        savedStats,
        savedTtsSettings,
        savedDeckSource,
        savedDefaultVersion,
      ] = await Promise.all([
        storage.get<FlashCardItem[]>(STORAGE_KEYS.deck),
        storage.get<number[]>(STORAGE_KEYS.queue),
        storage.get<SrsStats>(STORAGE_KEYS.stats),
        storage.get<Partial<TtsSettings>>(STORAGE_KEYS.ttsSettings),
        storage.get<DeckSource>(STORAGE_KEYS.deckSource),
        storage.get<string>(STORAGE_KEYS.defaultDeckVersion),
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
        let activeDeck = savedDeck;
        let activeQueue =
          savedQueue ?? Array.from({ length: savedDeck.length }, (_, index) => index);
        const activeStats = savedStats ?? { ...initialStats };

        if (savedDeckSource !== 'custom' && savedDefaultVersion !== DEFAULT_DECK_VERSION) {
          const refreshedDefaultDeck = await loadDefaultDeck();
          if (refreshedDefaultDeck) {
            activeDeck = refreshedDefaultDeck;
            if (refreshedDefaultDeck.length !== savedDeck.length) {
              activeQueue = remapQueueByWord(savedDeck, activeQueue, refreshedDefaultDeck);
            }
            activeQueue = shuffleQueue(activeQueue);
            await Promise.all([
              persistDeckState(activeDeck, activeQueue, activeStats),
              storage.set(STORAGE_KEYS.deckSource, 'default'),
              storage.set(STORAGE_KEYS.defaultDeckVersion, DEFAULT_DECK_VERSION),
            ]);
          } else {
            activeQueue = shuffleQueue(activeQueue);
            await storage.set(STORAGE_KEYS.queue, activeQueue);
          }
        } else {
          activeQueue = shuffleQueue(activeQueue);
          await storage.set(STORAGE_KEYS.queue, activeQueue);
        }

        set({
          deck: activeDeck,
          queue: activeQueue,
          stats: activeStats,
          ttsSettings,
          isFlipped: false,
          isHydrated: true,
        });
        return;
      }

      const defaultDeck = await loadDefaultDeck();
      if (defaultDeck) {
        const defaultQueue = createShuffledQueue(defaultDeck.length);
        const defaultStats: SrsStats = { ...initialStats };
        await Promise.all([
          persistDeckState(defaultDeck, defaultQueue, defaultStats),
          storage.set(STORAGE_KEYS.deckSource, 'default'),
          storage.set(STORAGE_KEYS.defaultDeckVersion, DEFAULT_DECK_VERSION),
        ]);
        set({
          deck: defaultDeck,
          queue: defaultQueue,
          stats: defaultStats,
          ttsSettings,
          isFlipped: false,
          isHydrated: true,
        });
        return;
      }

      set({
        deck: [],
        queue: [],
        stats: { ...initialStats },
        ttsSettings,
        isFlipped: false,
        isHydrated: true,
      });
    } catch {
      set({ isHydrated: true });
    }
  },

  importDeck: (cards) => {
    const nextQueue = createShuffledQueue(cards.length);
    const nextStats: SrsStats = { ...initialStats };
    set({
      deck: cards,
      queue: nextQueue,
      stats: nextStats,
      isFlipped: false,
      error: null,
    });
    void Promise.all([
      persistDeckState(cards, nextQueue, nextStats),
      storage.set(STORAGE_KEYS.deckSource, 'custom'),
    ]);
  },

  flipCard: () => {
    const { isFlipped, queue } = get();
    if (!isFlipped && queue.length > 0) {
      set({ isFlipped: true });
    }
  },

  rateCard: (level) => {
    const { deck, queue, stats, isFlipped } = get();
    if (!isFlipped || queue.length === 0) {
      return;
    }

    const nextQueue = [...queue];
    const cardIndex = nextQueue.shift();
    if (cardIndex === undefined) {
      return;
    }

    const nextStats: SrsStats = { ...stats };
    if (level === 1) {
      nextStats.again += 1;
      nextQueue.splice(Math.min(1, nextQueue.length), 0, cardIndex);
    } else if (level === 2) {
      nextStats.hard += 1;
      nextQueue.splice(Math.floor(nextQueue.length / 2), 0, cardIndex);
    } else if (level === 3) {
      nextStats.good += 1;
      nextQueue.push(cardIndex);
    } else {
      nextStats.easy += 1;
    }

    set({
      queue: nextQueue,
      stats: nextStats,
      isFlipped: false,
    });
    void persistDeckState(deck, nextQueue, nextStats);
  },

  restartSession: () => {
    const { deck } = get();
    const nextQueue = createShuffledQueue(deck.length);
    const nextStats: SrsStats = { ...initialStats };
    set({
      queue: nextQueue,
      stats: nextStats,
      isFlipped: false,
      error: null,
    });
    void persistDeckState(deck, nextQueue, nextStats);
  },

  updateTtsSettings: (settings) => {
    const current = get().ttsSettings;
    const nextSettings: TtsSettings = {
      accent: settings.accent ?? current.accent,
      rate: settings.rate !== undefined ? clampTtsRate(settings.rate) : current.rate,
      source: settings.source ?? current.source,
    };
    set({ ttsSettings: nextSettings });
    void storage.set(STORAGE_KEYS.ttsSettings, nextSettings);
  },

  setError: (message) => {
    set({ error: message });
  },

  clearError: () => {
    set({ error: null });
  },
}));
