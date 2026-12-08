export function getCleanKeyword(text: string): string {
  if (!text) return 'vocabulary';
  const clean = text
    .replace(/[/[\].*?()（）!?,:;"']/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join(' ');
  return clean || 'vocabulary';
}

export function getImageUrlForStage(word: string, stage: number): string | null {
  const cleanWord = encodeURIComponent(getCleanKeyword(word));

  if (stage === 0) {
    return `https://loremflickr.com/600/400/${cleanWord}`;
  }
  if (stage === 1) {
    return `https://picsum.photos/seed/${cleanWord}/600/400`;
  }
  if (stage === 2) {
    return `https://image.pollinations.ai/prompt/${cleanWord}?width=600&height=400&nologo=true`;
  }
  return null;
}
