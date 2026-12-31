import { InfoIcon, UploadIcon } from '@/components/Icons';
import type { SrsStats } from '@/types/flashcard';

interface TopBarProps {
  currentNumber: number;
  totalCards: number;
  progressPercent: number;
  stats: SrsStats;
  onUploadClick: () => void;
  onInfoClick: () => void;
}

export function TopBar({
  currentNumber,
  totalCards,
  progressPercent,
  stats,
  onUploadClick,
  onInfoClick,
}: TopBarProps) {
  return (
    <header className="mb-6 flex w-full items-center gap-3 text-sm font-semibold text-slate-400">
      <div className="shrink-0 tabular-nums text-slate-900">
        <span id="lbl-current">{currentNumber}</span>
        <span className="mx-1 text-slate-400">/</span>
        <span id="lbl-total">{totalCards}</span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
        <span
          id="stat-again"
          title="Again"
          className="inline-flex min-w-6 items-center justify-center rounded-md bg-red-50 px-1.5 py-0.5 text-xs font-semibold text-red-500"
        >
          {stats.again}
        </span>
        <span
          id="stat-hard"
          title="Hard"
          className="inline-flex min-w-6 items-center justify-center rounded-md bg-orange-50 px-1.5 py-0.5 text-xs font-semibold text-orange-500"
        >
          {stats.hard}
        </span>
        <span
          id="stat-good"
          title="Good"
          className="inline-flex min-w-6 items-center justify-center rounded-md bg-green-50 px-1.5 py-0.5 text-xs font-semibold text-green-600"
        >
          {stats.good}
        </span>
        <span
          id="stat-easy"
          title="Easy"
          className="inline-flex min-w-6 items-center justify-center rounded-md bg-blue-50 px-1.5 py-0.5 text-xs font-semibold text-blue-500"
        >
          {stats.easy}
        </span>
      </div>

      <div
        className="mx-2 h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-valuenow={Math.round(progressPercent)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="學習進度"
      >
        <div
          id="progress-bar"
          className="h-full rounded-full bg-indigo-500 transition-[width] duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          id="btn-upload"
          type="button"
          onClick={onUploadClick}
          title="上傳 CSV"
          aria-label="上傳 CSV"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-xs transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-700"
        >
          <UploadIcon className="h-4 w-4" />
        </button>
        <button
          id="btn-info"
          type="button"
          onClick={onInfoClick}
          title="使用說明"
          aria-label="使用說明"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-xs transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-700"
        >
          <InfoIcon className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
