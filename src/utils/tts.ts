import type { SpeakingTarget, TtsAccent, TtsSettings } from '../types/flashcard';

export const DEFAULT_TTS_SETTINGS: TtsSettings = {
  accent: 'us',
  rate: 1.0,
  source: 'online',
};

const AUDIO_TIMEOUT_MS = 4500;

const PREFERRED_VOICES: Record<TtsAccent, string[]> = {
  us: [
    'Google US English',
    'Samantha',
    'Ava',
    'Allison',
    'Alex',
    'Microsoft Aria',
    'Microsoft Jenny',
    'Microsoft Guy',
    'Natural',
  ],
  uk: [
    'Google UK English Female',
    'Google UK English Male',
    'Google UK English',
    'Daniel',
    'Serena',
    'Kate',
    'Martha',
    'Microsoft Libby',
    'Microsoft Sonia',
    'Microsoft Ryan',
    'Natural',
  ],
};

type SpeakingListener = (target: SpeakingTarget | null) => void;

const listeners = new Set<SpeakingListener>();
let activeTarget: SpeakingTarget | null = null;
let currentSessionId = 0;
let activeAudio: HTMLAudioElement | null = null;
let activeTimeoutId: number | null = null;

function setSpeakingTarget(target: SpeakingTarget | null): void {
  if (activeTarget === target) return;
  activeTarget = target;
  listeners.forEach((listener) => listener(target));
}

export function subscribeSpeakingTarget(listener: SpeakingListener): () => void {
  listeners.add(listener);
  listener(activeTarget);
  return () => {
    listeners.delete(listener);
  };
}

export function clampTtsRate(rate: number): number {
  const clamped = Math.min(1.3, Math.max(0.7, rate));
  return Math.round(clamped * 100) / 100;
}

function clearActiveAudio(): void {
  if (activeTimeoutId !== null) {
    window.clearTimeout(activeTimeoutId);
    activeTimeoutId = null;
  }
  if (activeAudio) {
    activeAudio.onplaying = null;
    activeAudio.onended = null;
    activeAudio.onerror = null;
    activeAudio.pause();
    activeAudio.removeAttribute('src');
    activeAudio.load();
    activeAudio = null;
  }
}

export function stopSpeaking(): void {
  currentSessionId += 1;
  clearActiveAudio();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  setSpeakingTarget(null);
}

function getYoudaoVoiceUrl(text: string, accent: TtsAccent): string {
  const type = accent === 'uk' ? 1 : 2;
  return `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(text)}&type=${type}`;
}

function getGoogleTtsUrl(text: string, accent: TtsAccent): string {
  const lang = accent === 'uk' ? 'en-GB' : 'en-US';
  return `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${lang}&q=${encodeURIComponent(text)}`;
}

type AudioAttemptResult = 'completed' | 'aborted' | 'blocked' | 'failed';

function playOnlineAudio(
  url: string,
  rate: number,
  sessionId: number,
  target: SpeakingTarget
): Promise<AudioAttemptResult> {
  return new Promise((resolve) => {
    if (sessionId !== currentSessionId) {
      resolve('aborted');
      return;
    }

    const audio = new Audio();
    audio.preload = 'auto';
    audio.src = url;
    audio.playbackRate = rate;
    activeAudio = audio;

    let settled = false;
    let started = false;

    const finish = (result: AudioAttemptResult) => {
      if (settled) return;
      settled = true;
      if (activeTimeoutId !== null) {
        window.clearTimeout(activeTimeoutId);
        activeTimeoutId = null;
      }
      if (activeAudio === audio) {
        clearActiveAudio();
      }
      resolve(result);
    };

    activeTimeoutId = window.setTimeout(() => {
      if (!started) {
        finish('failed');
      }
    }, AUDIO_TIMEOUT_MS);

    audio.onplaying = () => {
      if (sessionId !== currentSessionId) {
        finish('aborted');
        return;
      }
      started = true;
      if (activeTimeoutId !== null) {
        window.clearTimeout(activeTimeoutId);
        activeTimeoutId = null;
      }
      setSpeakingTarget(target);
    };

    audio.onended = () => {
      finish(sessionId === currentSessionId ? 'completed' : 'aborted');
    };

    audio.onerror = () => {
      finish(sessionId === currentSessionId ? 'failed' : 'aborted');
    };

    const playPromise = audio.play();
    if (playPromise) {
      playPromise.catch((err: unknown) => {
        if (sessionId !== currentSessionId) {
          finish('aborted');
          return;
        }
        const errorName = err instanceof DOMException ? err.name : '';
        if (errorName === 'NotAllowedError') {
          finish('blocked');
          return;
        }
        finish('failed');
      });
    }
  });
}

function selectNaturalVoice(
  voices: SpeechSynthesisVoice[],
  accent: TtsAccent
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  const targetLangPrefix = accent === 'uk' ? 'en-gb' : 'en-us';
  const langVoices = voices.filter((voice) =>
    voice.lang.toLowerCase().replace('_', '-').startsWith(targetLangPrefix)
  );
  const englishVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith('en'));
  const candidatePool = langVoices.length > 0 ? langVoices : englishVoices;

  const priorities = PREFERRED_VOICES[accent];
  for (const preferredName of priorities) {
    const match = candidatePool.find((voice) =>
      voice.name.toLowerCase().includes(preferredName.toLowerCase())
    );
    if (match) return match;
  }

  return candidatePool[0] ?? null;
}

function speakWithSystemVoice(
  text: string,
  settings: TtsSettings,
  sessionId: number,
  target: SpeakingTarget
): Promise<void> {
  return new Promise((resolve) => {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      sessionId !== currentSessionId
    ) {
      resolve();
      return;
    }

    const synth = window.speechSynthesis;
    synth.cancel();

    const startSpeech = () => {
      if (sessionId !== currentSessionId) {
        resolve();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = settings.accent === 'uk' ? 'en-GB' : 'en-US';
      utterance.rate = clampTtsRate(settings.rate);

      const selectedVoice = selectNaturalVoice(synth.getVoices(), settings.accent);
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }

      utterance.onstart = () => {
        if (sessionId === currentSessionId) {
          setSpeakingTarget(target);
        }
      };

      utterance.onend = () => {
        if (sessionId === currentSessionId) {
          setSpeakingTarget(null);
        }
        resolve();
      };

      utterance.onerror = () => {
        if (sessionId === currentSessionId) {
          setSpeakingTarget(null);
        }
        resolve();
      };

      setSpeakingTarget(target);
      synth.speak(utterance);
    };

    if (synth.getVoices().length > 0) {
      startSpeech();
    } else {
      let triggered = false;
      const onVoicesChanged = () => {
        if (triggered) return;
        triggered = true;
        synth.removeEventListener('voiceschanged', onVoicesChanged);
        startSpeech();
      };
      synth.addEventListener('voiceschanged', onVoicesChanged);
      window.setTimeout(() => {
        if (!triggered) {
          triggered = true;
          synth.removeEventListener('voiceschanged', onVoicesChanged);
          startSpeech();
        }
      }, 250);
    }
  });
}

export async function speakText(
  text: string,
  settings: TtsSettings = DEFAULT_TTS_SETTINGS,
  target: SpeakingTarget = 'front'
): Promise<void> {
  const cleanText = text.trim();
  if (typeof window === 'undefined' || !cleanText) {
    return;
  }

  stopSpeaking();
  const sessionId = currentSessionId;
  const rate = clampTtsRate(settings.rate);
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;

  if (settings.source === 'online' && isOnline) {
    setSpeakingTarget(target);

    // Tier 1: Youdao Dict Voice (US/UK natural dictionary audio)
    const tier1Result = await playOnlineAudio(
      getYoudaoVoiceUrl(cleanText, settings.accent),
      rate,
      sessionId,
      target
    );
    if (tier1Result === 'completed' || tier1Result === 'aborted' || tier1Result === 'blocked') {
      if (sessionId === currentSessionId) {
        setSpeakingTarget(null);
      }
      return;
    }

    // Tier 2: Google Translate TTS
    const tier2Result = await playOnlineAudio(
      getGoogleTtsUrl(cleanText, settings.accent),
      rate,
      sessionId,
      target
    );
    if (tier2Result === 'completed' || tier2Result === 'aborted' || tier2Result === 'blocked') {
      if (sessionId === currentSessionId) {
        setSpeakingTarget(null);
      }
      return;
    }
  }

  // Tier 3: Browser SpeechSynthesis with natural voice selection
  if (sessionId === currentSessionId) {
    await speakWithSystemVoice(cleanText, { ...settings, rate }, sessionId, target);
  }
}

export function extractEnglishForTts(exampleText: string): string {
  const noChineseParen = exampleText.replace(/[(（][^)）]*[\u4e00-\u9fa5]+[^)）]*[)）]/g, '');
  return noChineseParen.replace(/[\u4e00-\u9fa5]/g, '').trim();
}
