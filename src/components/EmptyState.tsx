import type { SrsStats } from '../types/flashcard';

interface EmptyStateProps {
  isInitial: boolean;
  stats: SrsStats;
  onRestart: () => void;
  onUploadClick: () => void;
}

export function EmptyState({ isInitial, stats, onRestart, onUploadClick }: EmptyStateProps) {
  return (
    <section
      id="empty-state"
      className="flex min-h-[400px] w-full flex-col items-center justify-center rounded-2xl bg-white px-6 py-12 text-center shadow-xl shadow-slate-200/70"
    >
      <h1 className="mb-3 text-2xl font-bold text-slate-800">
        {isInitial ? '歡迎使用 SRS 單字卡' : '🎉 本次學習完成！'}
      </h1>
      <p className="mb-7 text-sm text-slate-500">
        {isInitial ? '請點擊上方按鈕或下方匯入新檔開始學習！' : '你已經複習完所有的單字了。'}
      </p>

      {!isInitial && (
        <div className="mb-8 grid grid-cols-4 gap-5 tabular-nums">
          <div className="flex flex-col items-center">
            <span id="sum-again" className="text-2xl font-bold text-red-500">
              {stats.again}
            </span>
            <span className="mt-1 text-xs font-medium uppercase text-slate-400">Again</span>
          </div>
          <div className="flex flex-col items-center">
            <span id="sum-hard" className="text-2xl font-bold text-orange-500">
              {stats.hard}
            </span>
            <span className="mt-1 text-xs font-medium uppercase text-slate-400">Hard</span>
          </div>
          <div className="flex flex-col items-center">
            <span id="sum-good" className="text-2xl font-bold text-green-600">
              {stats.good}
            </span>
            <span className="mt-1 text-xs font-medium uppercase text-slate-400">Good</span>
          </div>
          <div className="flex flex-col items-center">
            <span id="sum-easy" className="text-2xl font-bold text-blue-500">
              {stats.easy}
            </span>
            <span className="mt-1 text-xs font-medium uppercase text-slate-400">Easy</span>
          </div>
        </div>
      )}

      <div className="flex w-full max-w-[220px] flex-col gap-3">
        {!isInitial && (
          <button
            id="btn-restart"
            type="button"
            onClick={onRestart}
            className="w-full cursor-pointer rounded-xl bg-indigo-500 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-600 active:scale-[0.98]"
          >
            重新開始
          </button>
        )}
        <button
          id="btn-import-empty"
          type="button"
          onClick={onUploadClick}
          className={`w-full cursor-pointer rounded-xl px-6 py-3 text-base font-semibold transition active:scale-[0.98] ${
            isInitial
              ? 'bg-indigo-500 text-white shadow-sm hover:bg-indigo-600'
              : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
          }`}
        >
          匯入新檔
        </button>
      </div>
    </section>
  );
}
