import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { CardBack } from './components/CardBack';
import { CardFront } from './components/CardFront';
import { EmptyState } from './components/EmptyState';
import { InfoModal } from './components/InfoModal';
import { TopBar } from './components/TopBar';
import {
  clearError,
  flipCard,
  hydrateFlashcards,
  importDeck,
  rateCard,
  restartSession,
  setError,
  updateTtsSettings,
} from './store/flashcardsSlice';
import { useAppDispatch, useAppSelector } from './store/hooks';
import type { SpeakingTarget, SrsRating, TtsSettings } from './types/flashcard';
import { parseBackText, parseCsvToDeck } from './utils/csvParser';
import { getImageUrlForStage } from './utils/imageHelper';
import {
  extractEnglishForTts,
  speakText,
  stopSpeaking,
  subscribeSpeakingTarget,
} from './utils/tts';

const PREVIEW_SAMPLE_TEXT = 'Welcome to TOEIC vocabulary practice.';

export function App() {
  const dispatch = useAppDispatch();
  const { deck, queue, stats, ttsSettings, isFlipped, isHydrated, error } = useAppSelector(
    (state) => state.flashcards
  );

  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [speakingTarget, setSpeakingTarget] = useState<SpeakingTarget | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const ttsSettingsRef = useRef<TtsSettings>(ttsSettings);

  useEffect(() => {
    ttsSettingsRef.current = ttsSettings;
  }, [ttsSettings]);

  const totalCards = deck.length;
  const completedCards = totalCards - queue.length;
  const currentCardIndex = queue[0];
  const currentCard = currentCardIndex !== undefined ? deck[currentCardIndex] : null;

  const backData = useMemo(
    () => (currentCard ? parseBackText(currentCard.details) : null),
    [currentCard]
  );

  let currentNumber = 0;
  if (totalCards > 0) {
    currentNumber = queue.length === 0 ? totalCards : Math.min(completedCards + 1, totalCards);
  }
  const progressPercent = totalCards === 0 ? 0 : (completedCards / totalCards) * 100;

  useEffect(() => {
    void dispatch(hydrateFlashcards());
  }, [dispatch]);

  useEffect(() => {
    const unsubscribe = subscribeSpeakingTarget(setSpeakingTarget);
    return () => {
      unsubscribe();
      stopSpeaking();
    };
  }, []);

  const handleSpeakFront = useCallback(() => {
    if (currentCard) {
      void speakText(currentCard.word, ttsSettingsRef.current, 'front');
    }
  }, [currentCard]);

  const handleSpeakExample = useCallback(() => {
    if (backData?.example) {
      void speakText(extractEnglishForTts(backData.example), ttsSettingsRef.current, 'example');
    }
  }, [backData]);

  const handleFlipCard = useCallback(() => {
    stopSpeaking();
    dispatch(flipCard());
  }, [dispatch]);

  const handleRateCard = useCallback(
    (rating: SrsRating) => {
      stopSpeaking();
      dispatch(rateCard(rating));
    },
    [dispatch]
  );

  const handleRestartSession = useCallback(() => {
    stopSpeaking();
    dispatch(restartSession());
  }, [dispatch]);

  const handleCloseInfo = useCallback(() => {
    if (speakingTarget === 'preview') {
      stopSpeaking();
    }
    setIsInfoOpen(false);
  }, [speakingTarget]);

  const handlePreviewSpeak = useCallback(() => {
    if (speakingTarget === 'preview') {
      stopSpeaking();
      return;
    }
    void speakText(PREVIEW_SAMPLE_TEXT, ttsSettings, 'preview');
  }, [speakingTarget, ttsSettings]);

  // Auto-speak front word when a new card is shown
  useEffect(() => {
    if (isHydrated && currentCard && !isFlipped) {
      void speakText(currentCard.word, ttsSettingsRef.current, 'front');
    }
  }, [isHydrated, currentCard, isFlipped]);

  // Auto-speak example sentence when flipped to back
  useEffect(() => {
    if (isHydrated && isFlipped && backData?.example) {
      void speakText(extractEnglishForTts(backData.example), ttsSettingsRef.current, 'example');
    }
  }, [isHydrated, isFlipped, backData]);

  // Preload images for the next two cards
  useEffect(() => {
    for (let offset = 1; offset <= 2; offset += 1) {
      const nextIndex = queue[offset];
      if (nextIndex !== undefined && deck[nextIndex]) {
        const url = getImageUrlForStage(deck[nextIndex].word, 0);
        if (url) {
          const img = new Image();
          img.src = url;
        }
      }
    }
  }, [deck, queue]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isInfoOpen) {
        handleCloseInfo();
        return;
      }

      if (isInfoOpen || queue.length === 0) {
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        if (!isFlipped) {
          handleFlipCard();
        }
      } else if (event.code === 'Enter') {
        event.preventDefault();
        if (!isFlipped) {
          handleSpeakFront();
        } else {
          handleSpeakExample();
        }
      } else if (isFlipped) {
        const ratingMap: Record<string, SrsRating> = {
          '1': 1,
          '2': 2,
          '3': 3,
          '4': 4,
        };
        const rating = ratingMap[event.key];
        if (rating) {
          handleRateCard(rating);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    handleCloseInfo,
    handleFlipCard,
    handleRateCard,
    handleSpeakExample,
    handleSpeakFront,
    isFlipped,
    isInfoOpen,
    queue.length,
  ]);

  const handleUploadTrigger = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      const content = loadEvent.target?.result;
      if (typeof content !== 'string') {
        dispatch(setError('無法讀取檔案內容，請重新選擇 CSV 檔案。'));
        return;
      }

      const parsedDeck = parseCsvToDeck(content);
      if (!parsedDeck) {
        dispatch(setError('CSV 格式有誤或為空！請確認第一欄為單字，第二欄為內容。'));
        return;
      }

      stopSpeaking();
      dispatch(importDeck(parsedDeck));
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  return (
    <div className="flex min-h-screen flex-col items-center bg-slate-50 px-4 py-6 sm:px-6">
      <div className="flex w-full max-w-[600px] flex-1 flex-col">
        <TopBar
          currentNumber={currentNumber}
          totalCards={totalCards}
          progressPercent={progressPercent}
          stats={stats}
          onUploadClick={handleUploadTrigger}
          onInfoClick={() => setIsInfoOpen(true)}
        />

        <input
          ref={fileInputRef}
          id="file-input"
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          className="hidden"
        />

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => dispatch(clearError())}
              className="ml-4 cursor-pointer font-semibold text-red-500 hover:text-red-700"
            >
              關閉
            </button>
          </div>
        )}

        <main id="main-card-container" className="flex flex-1 flex-col">
          {!isHydrated ? (
            <section
              id="loading-state"
              className="flex min-h-[400px] w-full flex-col items-center justify-center rounded-2xl bg-white px-6 py-12 text-center shadow-xl shadow-slate-200/70"
            >
              <div className="mb-3 h-8 w-8 animate-spin rounded-full border-3 border-slate-200 border-t-indigo-500" />
              <p className="text-sm font-medium text-slate-500">正在載入預設單字庫...</p>
            </section>
          ) : currentCard && backData ? (
            <div id="flash-card" className="w-full">
              {!isFlipped ? (
                <CardFront
                  word={currentCard.word}
                  isSpeaking={speakingTarget === 'front'}
                  onFlip={handleFlipCard}
                  onSpeak={handleSpeakFront}
                />
              ) : (
                <CardBack
                  word={currentCard.word}
                  backData={backData}
                  isSpeaking={speakingTarget === 'example'}
                  onSpeakExample={handleSpeakExample}
                  onRate={handleRateCard}
                />
              )}
            </div>
          ) : (
            <EmptyState
              isInitial={totalCards === 0}
              stats={stats}
              onRestart={handleRestartSession}
              onUploadClick={handleUploadTrigger}
            />
          )}
        </main>
      </div>

      <InfoModal
        isOpen={isInfoOpen}
        ttsSettings={ttsSettings}
        isPreviewSpeaking={speakingTarget === 'preview'}
        onUpdateTtsSettings={(settings) => dispatch(updateTtsSettings(settings))}
        onPreviewSpeak={handlePreviewSpeak}
        onClose={handleCloseInfo}
      />
    </div>
  );
}

export default App;
