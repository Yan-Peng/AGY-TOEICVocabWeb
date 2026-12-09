import { useState } from 'react';

import { SpeakerIcon } from '@/components/Icons';
import type { ParsedCardBack, SrsRating } from '@/types/flashcard';
import { getImageUrlForStage } from '@/utils/imageHelper';

interface CardImageProps {
  word: string;
}

function CardImage({ word }: CardImageProps) {
  const [stage, setStage] = useState(0);
  const imageUrl = getImageUrlForStage(word, stage);

  return (
    <div className="px-5 pt-5">
      <div className="relative h-48 w-full overflow-hidden rounded-xl bg-slate-900">
        {imageUrl ? (
          <img
            id="back-image"
            src={imageUrl}
            alt={word}
            onError={() => setStage((prev) => prev + 1)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            id="back-image-fallback"
            className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-700 to-slate-900 px-4 text-center text-3xl font-bold tracking-tight text-white/30"
          >
            {word}
          </div>
        )}
      </div>
    </div>
  );
}

interface CardBackProps {
  word: string;
  backData: ParsedCardBack;
  isSpeaking: boolean;
  onSpeakExample: () => void;
  onRate: (rating: SrsRating) => void;
}

const SRS_ACTIONS: { rating: SrsRating; label: string; colorClass: string; id: string }[] = [
  {
    rating: 1,
    label: 'Again',
    colorClass: 'text-red-400 hover:bg-red-500/10',
    id: 'btn-srs-again',
  },
  {
    rating: 2,
    label: 'Hard',
    colorClass: 'text-orange-400 hover:bg-orange-500/10',
    id: 'btn-srs-hard',
  },
  {
    rating: 3,
    label: 'Good',
    colorClass: 'text-green-400 hover:bg-green-500/10',
    id: 'btn-srs-good',
  },
  {
    rating: 4,
    label: 'Easy',
    colorClass: 'text-blue-400 hover:bg-blue-500/10',
    id: 'btn-srs-easy',
  },
];

export function CardBack({ word, backData, isSpeaking, onSpeakExample, onRate }: CardBackProps) {
  return (
    <div
      id="card-back"
      className="flex w-full flex-col overflow-hidden rounded-2xl bg-slate-800 text-slate-50 shadow-xl shadow-slate-300/60"
    >
      <CardImage key={word} word={word} />

      <div className="flex flex-col gap-2.5 px-5 py-4">
        <h1 id="back-translation" className="text-lg font-semibold leading-snug text-slate-50">
          {backData.translation}
        </h1>

        {backData.derivatives && (
          <p
            id="back-derivatives"
            className="whitespace-pre-line text-sm leading-relaxed text-slate-300"
          >
            {backData.derivatives}
          </p>
        )}

        {backData.collocations && (
          <p
            id="back-collocations"
            className="whitespace-pre-line text-sm leading-relaxed text-slate-300"
          >
            {backData.collocations}
          </p>
        )}

        {backData.example && (
          <div
            id="example-box"
            className="mt-1 flex items-start gap-3 rounded-xl bg-slate-700/80 p-4"
          >
            <button
              id="btn-tts-example"
              type="button"
              onClick={onSpeakExample}
              data-speaking={isSpeaking ? 'true' : 'false'}
              title="朗讀例句"
              aria-label="朗讀例句"
              className={`relative mt-0.5 shrink-0 cursor-pointer rounded-full p-1.5 text-indigo-400 transition hover:bg-slate-600/60 hover:text-indigo-300 active:scale-90 ${
                isSpeaking ? 'bg-indigo-500/20 text-indigo-300' : ''
              }`}
            >
              {isSpeaking && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-indigo-400/40"
                />
              )}
              <SpeakerIcon className={`relative h-5 w-5 ${isSpeaking ? 'animate-pulse' : ''}`} />
            </button>
            <p id="back-example" className="text-[15px] leading-relaxed text-slate-200">
              {backData.example}
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-4 gap-2.5 bg-slate-900/90 p-4">
        {SRS_ACTIONS.map(({ rating, label, colorClass, id }) => (
          <button
            key={rating}
            id={id}
            type="button"
            onClick={() => onRate(rating)}
            className={`cursor-pointer rounded-xl border border-slate-700/70 bg-slate-800 py-3 text-sm font-semibold transition active:scale-[0.98] ${colorClass}`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
