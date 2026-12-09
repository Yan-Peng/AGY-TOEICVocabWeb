import type { MouseEvent } from 'react';

import { FlipHintIcon, SpeakerIcon } from '@/components/Icons';

interface CardFrontProps {
  word: string;
  isSpeaking: boolean;
  onFlip: () => void;
  onSpeak: () => void;
}

export function CardFront({ word, isSpeaking, onFlip, onSpeak }: CardFrontProps) {
  const handleSpeakClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onSpeak();
  };

  return (
    <div
      id="card-front"
      role="button"
      tabIndex={0}
      onClick={onFlip}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onFlip();
        }
      }}
      className="relative flex min-h-[400px] w-full cursor-pointer flex-col items-center justify-center rounded-2xl bg-white px-8 py-16 shadow-xl shadow-slate-200/70 transition hover:shadow-2xl hover:shadow-slate-200/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
    >
      <div className="flex flex-wrap items-center justify-center gap-4">
        <h1
          id="front-word"
          className="text-center text-4xl font-bold tracking-tight text-slate-800 sm:text-5xl"
        >
          {word}
        </h1>
        <button
          id="btn-tts-front"
          type="button"
          onClick={handleSpeakClick}
          data-speaking={isSpeaking ? 'true' : 'false'}
          title="朗讀單字"
          aria-label="朗讀單字"
          className={`relative flex cursor-pointer items-center justify-center rounded-full p-2 text-indigo-500 transition hover:bg-indigo-50 active:scale-90 ${
            isSpeaking ? 'bg-indigo-50 text-indigo-600' : ''
          }`}
        >
          {isSpeaking && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-indigo-400/35"
            />
          )}
          <SpeakerIcon className={`relative h-8 w-8 ${isSpeaking ? 'animate-pulse' : ''}`} />
        </button>
      </div>

      <div className="absolute bottom-6 flex items-center gap-2 text-sm text-slate-400">
        <FlipHintIcon className="h-4 w-4" />
        <span>點擊卡片 或按</span>
        <kbd className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-sans text-xs font-semibold text-slate-500">
          SPACE
        </kbd>
        <span>顯示答案</span>
      </div>
    </div>
  );
}
