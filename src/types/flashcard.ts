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
