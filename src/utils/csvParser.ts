import type { FlashCardItem, ParsedCardBack } from '../types/flashcard';

export function parseCsv(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (i + 1 < text.length && text[i + 1] === '"') {
          currentCell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentCell += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && i + 1 < text.length && text[i + 1] === '\n') {
        i++;
      }
      currentRow.push(currentCell);
      if (currentRow.some((cell) => cell.trim() !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += char;
    }
  }

  if (currentCell !== '' || currentRow.length > 0) {
    currentRow.push(currentCell);
    if (currentRow.some((cell) => cell.trim() !== '')) {
      rows.push(currentRow);
    }
  }

  return rows;
}

export function parseCsvToDeck(rawText: string): FlashCardItem[] | null {
  const rows = parseCsv(rawText);
  if (rows.length === 0 || rows[0].length < 2) {
    return null;
  }

  return rows.map((row) => ({
    word: row[0].trim(),
    details: row[1] ? row[1].trim() : '',
  }));
}

export function parseBackText(text: string): ParsedCardBack {
  const parts = text.split(/[【[](詞性變化|搭配詞|例句|衍生字)[】\]]/);
  const translation = parts[0]?.trim() ?? '';
  let derivatives = '';
  let collocations = '';
  let example = '';

  for (let i = 1; i < parts.length; i += 2) {
    const title = parts[i];
    const content = parts[i + 1] ? parts[i + 1].trim() : '';

    if (title === '詞性變化' || title === '衍生字') {
      derivatives = content;
    } else if (title === '搭配詞') {
      collocations = content;
    } else if (title === '例句') {
      example = content;
    }
  }

  return { translation, derivatives, collocations, example };
}
