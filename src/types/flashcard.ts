export interface FlashCardItem {
  word: string;
  details: string;
}

export interface ParsedCardBack {
  translation: string;
  derivatives: string;
  collocations: string;
  example: string;
}

export interface SrsStats {
  again: number;
  hard: number;
  good: number;
  easy: number;
}

export type SrsRating = 1 | 2 | 3 | 4;

export type TtsAccent = 'us' | 'uk';
export type TtsSource = 'online' | 'system';
export type SpeakingTarget = 'front' | 'example' | 'preview';

export interface TtsSettings {
  accent: TtsAccent;
  rate: number;
  source: TtsSource;
}
