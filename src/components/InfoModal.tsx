import { CloseIcon, SpeakerIcon } from '@/components/Icons';
import type { TtsAccent, TtsSettings, TtsSource } from '@/types/flashcard';

interface InfoModalProps {
  isOpen: boolean;
  ttsSettings: TtsSettings;
  isPreviewSpeaking: boolean;
  onUpdateTtsSettings: (settings: Partial<TtsSettings>) => void;
  onPreviewSpeak: () => void;
  onClose: () => void;
}

const ACCENT_OPTIONS: { value: TtsAccent; label: string; id: string }[] = [
  { value: 'us', label: '美式 US', id: 'btn-accent-us' },
  { value: 'uk', label: '英式 UK', id: 'btn-accent-uk' },
];

const SOURCE_OPTIONS: { value: TtsSource; label: string; id: string }[] = [
  { value: 'online', label: '線上自然', id: 'btn-source-online' },
  { value: 'system', label: '系統內建', id: 'btn-source-system' },
];

export function InfoModal({
  isOpen,
  ttsSettings,
  isPreviewSpeaking,
  onUpdateTtsSettings,
  onPreviewSpeak,
  onClose,
}: InfoModalProps) {
  if (!isOpen) return null;

  return (
    <div
      id="info-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 text-slate-800 shadow-2xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="info-modal-title" className="text-lg font-bold text-slate-900">
            發音設定與使用說明
          </h2>
          <button
            id="btn-close-info"
            type="button"
            onClick={onClose}
            aria-label="關閉說明"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <section
          aria-labelledby="tts-settings-heading"
          className="mb-5 rounded-xl border border-slate-200 bg-slate-50/80 p-4"
        >
          <h3 id="tts-settings-heading" className="mb-3.5 text-sm font-bold text-slate-800">
            發音設定
          </h3>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-600">口音</span>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-1">
                {ACCENT_OPTIONS.map(({ value, label, id }) => {
                  const active = ttsSettings.accent === value;
                  return (
                    <button
                      key={value}
                      id={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateTtsSettings({ accent: value })}
                      className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-white text-indigo-600 shadow-xs'
                          : 'text-slate-600 hover:text-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="input-tts-rate" className="text-sm font-medium text-slate-600">
                  語速
                </label>
                <span
                  id="lbl-tts-rate"
                  className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-indigo-600"
                >
                  {ttsSettings.rate.toFixed(2)}x
                </span>
              </div>
              <input
                id="input-tts-rate"
                type="range"
                min={0.7}
                max={1.3}
                step={0.05}
                value={ttsSettings.rate}
                onChange={(event) => onUpdateTtsSettings({ rate: Number(event.target.value) })}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-500"
              />
              <div className="mt-1 flex justify-between text-[11px] tabular-nums text-slate-400">
                <span>0.70x</span>
                <span>1.00x</span>
                <span>1.30x</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-600">音源</span>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-1">
                {SOURCE_OPTIONS.map(({ value, label, id }) => {
                  const active = ttsSettings.source === value;
                  return (
                    <button
                      key={value}
                      id={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateTtsSettings({ source: value })}
                      className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-white text-indigo-600 shadow-xs'
                          : 'text-slate-600 hover:text-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              id="btn-tts-preview"
              type="button"
              onClick={onPreviewSpeak}
              data-speaking={isPreviewSpeaking ? 'true' : 'false'}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-600 transition hover:border-indigo-300 hover:bg-indigo-50/70 active:scale-[0.99]"
            >
              <span className="relative flex items-center justify-center">
                {isPreviewSpeaking && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-indigo-400/40"
                  />
                )}
                <SpeakerIcon
                  className={`relative h-4 w-4 ${isPreviewSpeaking ? 'animate-pulse' : ''}`}
                />
              </span>
              <span>{isPreviewSpeaking ? '停止試聽' : '試聽目前口音與語速'}</span>
            </button>

            <p className="text-xs leading-relaxed text-slate-400">
              線上模式依序使用 Youdao 詞典自然語音、Google
              TTS，離線或連線失敗時自動切換瀏覽器自然語音；設定會自動儲存於本機。
            </p>
          </div>
        </section>

        <section aria-labelledby="usage-guide-heading">
          <h3 id="usage-guide-heading" className="mb-2.5 text-sm font-bold text-slate-800">
            使用說明
          </h3>
          <ol className="space-y-2 text-sm leading-relaxed text-slate-600">
            <li>1. 點擊上傳按鈕匯入 CSV 檔（第一欄為單字，第二欄為詳細內容）。</li>
            <li>
              2. 點擊卡片或按{' '}
              <kbd className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-700">
                SPACE
              </kbd>{' '}
              鍵顯示答案。
            </li>
            <li>
              3. 按{' '}
              <kbd className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-700">
                Enter
              </kbd>{' '}
              鍵朗讀單字或例句。
            </li>
            <li>
              4. 背面時，按數字鍵{' '}
              <kbd className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-700">
                1
              </kbd>
              –
              <kbd className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-700">
                4
              </kbd>{' '}
              可快速選擇 Again、Hard、Good、Easy。
            </li>
          </ol>
        </section>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-600"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
}
