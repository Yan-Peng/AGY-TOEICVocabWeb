import { CloseIcon } from './Icons';

interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function InfoModal({ isOpen, onClose }: InfoModalProps) {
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
        className="w-full max-w-md rounded-2xl bg-white p-6 text-slate-800 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="info-modal-title" className="text-lg font-bold text-slate-900">
            使用說明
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

        <ol className="space-y-2.5 text-sm leading-relaxed text-slate-600">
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

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-600"
          >
            知道了
          </button>
        </div>
      </div>
    </div>
  );
}
