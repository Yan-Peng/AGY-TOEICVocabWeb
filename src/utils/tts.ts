export function speakText(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) {
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  window.speechSynthesis.speak(utterance);
}

export function extractEnglishForTts(exampleText: string): string {
  const noChineseParen = exampleText.replace(/[(（][^)）]*[\u4e00-\u9fa5]+[^)）]*[)）]/g, '');
  return noChineseParen.replace(/[\u4e00-\u9fa5]/g, '').trim();
}
