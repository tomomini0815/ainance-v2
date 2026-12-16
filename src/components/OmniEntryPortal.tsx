import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import TransactionForm from './TransactionForm';
import { useTransactions } from '../hooks/useTransactions';
import { useAuth } from '../hooks/useAuth';
import { useBusinessTypeContext } from '../context/BusinessTypeContext';

interface OmniEntryPortalProps {
    onClose: () => void;
    onSuccess?: () => void;
}

const OmniEntryPortal: React.FC<OmniEntryPortalProps> = ({ onClose, onSuccess }) => {
    const { user } = useAuth();
    const { currentBusinessType } = useBusinessTypeContext();
    const { createTransaction } = useTransactions(user?.id, currentBusinessType?.business_type);
    const [isProcessing, setIsProcessing] = useState(false);

    const handleManualSubmit = async (data: any) => {
        setIsProcessing(true);
        try {
            const result = await createTransaction({
                ...data,
                tags: [...(data.tags || []), 'manual_created'], // 手動作成タグを追加
                approval_status: 'approved' // 手入力は即時承認扱い
            });
            if (result.error) throw result.error;
            onSuccess?.();
            onClose();
        } catch (error) {
            console.error('Failed to create transaction:', error);
            toast.error('取引の作成に失敗しました。');
        } finally {
            setIsProcessing(false);
        }
    };

    return createPortal(
        <div
            className="fixed inset-0 bg-slate-950/60 dark:bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 z-[80] animate-in fade-in duration-150"
            onClick={onClose}
        >
            <div
                className="bg-surface dark:bg-[#172033] border-t sm:border border-border dark:border-slate-600/60 dark:ring-1 dark:ring-white/10 rounded-t-2xl sm:rounded-2xl w-full max-w-2xl max-h-[92dvh] sm:max-h-[90dvh] overflow-hidden shadow-2xl dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85)] flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                {/* モバイル用ドラッグハンドル */}
                <div className="sm:hidden flex justify-center pt-2 pb-0.5">
                    <div className="w-9 h-1 rounded-full bg-border-strong" />
                </div>

                {/* Header */}
                <div className="px-4 sm:px-5 py-2.5 sm:py-3.5 border-b border-border dark:border-slate-700/80 flex items-center justify-between bg-surface dark:bg-[#172033]">
                    <div>
                        <h2 className="text-base sm:text-lg font-bold text-text-main tracking-tight">
                            取引を記録する
                        </h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-text-muted hover:text-text-main hover:bg-surface-highlight transition-colors"
                        aria-label="閉じる"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto px-3.5 sm:px-5 pt-3 custom-scrollbar">
                    <TransactionForm onSubmit={handleManualSubmit} onCancel={onClose} />
                </div>
            </div>
        </div>,
        document.body
    );
};

export default OmniEntryPortal;
