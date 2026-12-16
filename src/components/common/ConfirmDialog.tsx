import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, X } from 'lucide-react';

export interface ConfirmDialogProps {
  isOpen: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning';
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title = '削除の確認',
  message,
  confirmLabel = '削除する',
  cancelLabel = 'キャンセル',
  variant = 'danger',
  isLoading = false,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) return null;

  const isDanger = variant === 'danger';

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 dark:bg-black/75 backdrop-blur-[2px] animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={() => {
        if (!isLoading) onCancel();
      }}
    >
      <div
        className="w-full max-w-sm bg-surface dark:bg-[#172033] border border-border dark:border-slate-600/60 dark:ring-1 dark:ring-white/10 rounded-2xl shadow-2xl dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85)] overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5">
          <div className="flex items-start gap-3.5">
            <div
              className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${
                isDanger
                  ? 'bg-error/10 text-error'
                  : 'bg-warning/10 text-warning'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h3
                  id="confirm-dialog-title"
                  className="text-base font-bold text-text-main leading-snug"
                >
                  {title}
                </h3>
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={isLoading}
                  className="text-text-muted hover:text-text-main p-1 -mt-1 -mr-1 rounded-lg transition-colors disabled:opacity-50"
                  aria-label="閉じる"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-2 text-sm text-text-secondary leading-relaxed whitespace-pre-line break-words">
                {message}
              </p>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-surface-highlight/60 border-t border-border grid grid-cols-2 sm:flex sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="px-4 py-2 bg-surface border border-border text-text-secondary hover:text-text-main hover:bg-surface-highlight rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-4 py-2 rounded-lg text-sm font-semibold text-white transition-colors shadow-xs active:scale-[0.98] disabled:opacity-50 ${
              isDanger
                ? 'bg-error hover:bg-error-dark'
                : 'bg-warning hover:bg-warning-dark'
            }`}
          >
            {isLoading ? '処理中...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ConfirmDialog;
