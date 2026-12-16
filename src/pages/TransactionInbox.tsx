import React, { useMemo, useState } from 'react';
import { useTransactions } from '../hooks/useTransactions';
import { useAuth } from '../hooks/useAuth';
import { useBusinessTypeContext } from '../context/BusinessTypeContext';
import { Check, X, Edit2, Info, Inbox, Sparkles, Filter, ArrowLeft, Mic, MessageSquare, CheckCircle, Trash2, Calendar } from 'lucide-react';
import TransactionIcon from '../components/TransactionIcon';
import TransactionForm from '../components/TransactionForm';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
import { findPotentialDuplicates } from '../utils/duplicateCheckUtils';
import ConfirmDialog from '../components/common/ConfirmDialog';

const TransactionInbox: React.FC = () => {
    const { user } = useAuth();
    const { currentBusinessType } = useBusinessTypeContext();
    const { transactions, loading, approveTransaction, deleteTransaction, updateTransaction, fetchTransactions } = useTransactions(user?.id, currentBusinessType?.business_type);
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [editingTransaction, setEditingTransaction] = useState<any | null>(null);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

    const pendingTransactions = useMemo(() => {
        return transactions.filter(t => t.approval_status === 'pending');
    }, [transactions]);

    // 重複チェックの結果をメモ化
    const duplicateMap = useMemo(() => {
        const map: Record<string, any[]> = {};
        pendingTransactions.forEach(t => {
            const dups = findPotentialDuplicates(t, transactions);
            if (dups.length > 0) {
                map[t.id] = dups;
            }
        });
        return map;
    }, [pendingTransactions, transactions]);

    const handleApprove = async (id: string) => {
        setProcessingId(id);
        try {
            const result = await approveTransaction(id);
            if (result.error) throw result.error;
        } catch (error: any) {
            console.error('取引の承認に失敗しました:', error);
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = (id: string) => {
        setDeleteTargetId(id);
    };

    const handleConfirmReject = async () => {
        if (!deleteTargetId) return;
        const id = deleteTargetId;
        setProcessingId(id);
        try {
            const result = await deleteTransaction(id);
            if (result.error) throw result.error;
            setDeleteTargetId(null);
        } catch (error) {
            console.error('Rejection failed:', error);
            alert('削除に失敗しました。');
        } finally {
            setProcessingId(null);
        }
    };

    const handleApproveAll = async () => {
        if (!window.confirm(`${pendingTransactions.length}件の取引をすべて承認しますか？`)) return;
        setIsBulkProcessing(true);
        try {
            for (const t of pendingTransactions) {
                await approveTransaction(t.id);
            }
        } finally {
            setIsBulkProcessing(false);
        }
    };

    const handleEditClick = (transaction: any) => {
        setEditingTransaction(transaction);
        setIsEditModalOpen(true);
    };

    const handleEditSubmit = async (updatedData: any) => {
        if (!editingTransaction) return;

        try {
            const { id, created_at, updated_at, ...updatePayload } = updatedData;
            const result = await updateTransaction(editingTransaction.id, updatePayload);

            if (result.error) throw result.error;

            setIsEditModalOpen(false);
            setEditingTransaction(null);
            fetchTransactions();
        } catch (error: any) {
            console.error('更新エラー:', error);
        }
    };

    const [isBulkProcessing, setIsBulkProcessing] = useState(false);

    // 取引が記録されたときにデータを再取得するイベントリスナー
    React.useEffect(() => {
        const handleRefresh = () => {
            console.log('TransactionInbox - 取引登録イベントを検知、再取得します');
            fetchTransactions();
        };
        window.addEventListener('transactionRecorded', handleRefresh);
        return () => window.removeEventListener('transactionRecorded', handleRefresh);
    }, [fetchTransactions]);

    if (loading && transactions.length === 0) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-2 py-3 max-w-5xl">
            {pendingTransactions.length === 0 ? (
                <div className="bg-surface border border-border rounded-2xl p-12 text-center flex flex-col items-center">
                    <div className="w-16 h-16 bg-surface-highlight rounded-full flex items-center justify-center mb-4">
                        <Check className="w-8 h-8 text-text-muted" />
                    </div>
                    <h2 className="text-lg font-semibold text-text-main">確認待ちの取引はありません</h2>
                    <p className="text-text-muted mt-2">すべての取引が承認済みです。清々しいですね！</p>
                    <button
                        onClick={() => window.history.back()}
                        className="mt-6 px-6 py-2 bg-surface border border-border rounded-lg text-text-main hover:bg-surface-highlight transition-colors"
                    >
                        ダッシュボードに戻る
                    </button>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="flex items-center justify-between gap-4 mb-4">
                        <div className="flex items-center gap-2">
                            <span className="flex items-center gap-1.5 text-xs font-medium text-primary bg-primary/10 px-3 py-1.5 rounded-full border border-primary/20">
                                <Info className="w-4 h-4 text-primary" />
                                {pendingTransactions.length}件の未完了取引
                            </span>
                        </div>
                        {pendingTransactions.length > 0 && (
                            <button
                                onClick={handleApproveAll}
                                disabled={isBulkProcessing}
                                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold hover:bg-emerald-700 transition-colors shadow-sm disabled:opacity-50"
                            >
                                {isBulkProcessing ? (
                                    <Filter className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Check className="w-4 h-4" />
                                )}
                                すべてを承認
                            </button>
                        )}
                    </div>

                    {/* モバイル表示（高密度コンパクトカード） */}
                    <div className="md:hidden space-y-2">
                        {pendingTransactions.map((t) => (
                            <div
                                key={t.id}
                                onClick={() => handleEditClick(t)}
                                className="bg-surface border border-border rounded-xl p-2.5 shadow-xs relative cursor-pointer hover:bg-surface-highlight/50 transition-colors"
                            >
                                <div className="flex items-center justify-between gap-2 mb-1">
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                        <TransactionIcon item={t.item} category={t.category} size="sm" />
                                        <div className="font-semibold text-text-main truncate text-sm">{t.item}</div>
                                    </div>
                                    <div className={`text-sm font-bold tabular-nums shrink-0 ${t.type === 'expense' ? 'text-text-main' : 'text-secondary'}`}>
                                        {t.type === 'expense' ? '-' : '+'}¥{Math.abs(t.amount).toLocaleString()}
                                    </div>
                                </div>

                                {duplicateMap[t.id] && (
                                    <div className="mb-1.5 bg-warning/10 border border-warning/20 rounded-lg px-2 py-1 flex items-center gap-1.5">
                                        <Info className="w-3.5 h-3.5 text-warning shrink-0" />
                                        <div className="text-[10px] text-warning leading-tight truncate">
                                            重複の可能性: {duplicateMap[t.id].length}件の類似取引
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-center justify-between gap-2 mt-1.5">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                        <span className="text-[10px] text-text-muted tabular-nums shrink-0">
                                            {format(new Date(t.date), 'yyyy/MM/dd', { locale: ja })}
                                        </span>
                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-surface-highlight text-text-secondary border border-border truncate">
                                            {t.category}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2.5 shrink-0">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleApprove(t.id);
                                            }}
                                            disabled={!!processingId}
                                            className="tbl-mobile-btn-primary"
                                            aria-label="承認"
                                            title="承認"
                                        >
                                            <CheckCircle className="w-5 h-5" />
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleEditClick(t);
                                            }}
                                            disabled={!!processingId}
                                            className="tbl-mobile-btn"
                                            aria-label="編集"
                                            title="編集"
                                        >
                                            <Edit2 className="w-5 h-5" />
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleReject(t.id);
                                            }}
                                            disabled={!!processingId}
                                            className="tbl-mobile-btn-danger"
                                            aria-label="削除"
                                            title="削除"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* PC表示（テーブルレイアウト） */}
                    <div className="hidden md:block bg-surface border border-border rounded-xl overflow-hidden shadow-xs">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-surface-highlight border-b border-border">
                                    <tr>
                                        <th className="px-4 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">日付</th>
                                        <th className="px-4 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">入力元</th>
                                        <th className="px-4 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">説明・項目</th>
                                        <th className="px-4 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">カテゴリ</th>
                                        <th className="px-4 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider text-right whitespace-nowrap">金額</th>
                                        <th className="px-4 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider text-right whitespace-nowrap">操作</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {pendingTransactions.map((t) => (
                                        <tr key={t.id} className="hover:bg-surface-highlight transition-colors group">
                                            <td className="px-4 py-3 text-xs text-text-secondary tabular-nums whitespace-nowrap">
                                                {format(new Date(t.date), 'yyyy/MM/dd', { locale: ja })}
                                            </td>
                                            <td className="px-4 py-3 text-xs text-text-secondary whitespace-nowrap">
                                                <span className="inline-flex px-2 py-0.5 rounded-md bg-surface-highlight border border-border text-[11px] font-medium text-text-secondary">
                                                    {t.receipt_url || t.tags?.includes('receipt_created')
                                                        ? 'レシート読取'
                                                        : t.tags?.includes('ai-chat')
                                                            ? 'チャット記帳'
                                                            : t.tags?.includes('voice')
                                                                ? '音声入力'
                                                                : '手入力'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-col overflow-hidden">
                                                    {t.description && t.description !== t.item ? (
                                                        <>
                                                            <div className="font-semibold text-text-main text-sm truncate max-w-[240px]" title={t.description}>
                                                                {t.description}
                                                            </div>
                                                            <div className="text-xs text-text-muted truncate max-w-[240px]" title={t.item}>
                                                                {t.item}
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <div className="font-medium text-text-main text-sm whitespace-nowrap">{t.item}</div>
                                                    )}
                                                    {duplicateMap[t.id] && (
                                                        <div className="mt-1">
                                                            <span className="inline-flex items-center gap-1 text-[10.5px] text-warning font-semibold bg-warning-light px-1.5 py-0.5 rounded border border-warning/20">
                                                                重複の可能性
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-sm whitespace-nowrap">
                                                <span className="px-2 py-1 bg-surface-highlight rounded text-text-secondary border border-border whitespace-nowrap">
                                                    {t.category}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-sm text-right font-semibold tabular-nums whitespace-nowrap">
                                                <span className={t.type === 'expense' ? 'text-text-main' : 'text-secondary'}>
                                                    {t.type === 'expense' ? '-' : '+'}¥{Math.abs(t.amount).toLocaleString()}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        onClick={() => handleApprove(t.id)}
                                                        disabled={!!processingId}
                                                        className="tbl-btn-primary"
                                                        title="承認する"
                                                    >
                                                        承認
                                                    </button>
                                                    <button
                                                        onClick={() => handleEditClick(t)}
                                                        disabled={!!processingId}
                                                        className="tbl-btn"
                                                        title="編集する"
                                                    >
                                                        編集
                                                    </button>
                                                    <button
                                                        onClick={() => handleReject(t.id)}
                                                        disabled={!!processingId}
                                                        className="tbl-btn-danger"
                                                        title="削除する"
                                                    >
                                                        削除
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )
            }

            {/* AI Tips */}

            {/* 編集モーダル */}
            {
                isEditModalOpen && editingTransaction && (
                    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-surface border border-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl animate-in fade-in zoom-in-95 duration-200">
                            <div className="p-4 border-b border-border flex justify-between items-center sticky top-0 bg-surface/95 backdrop-blur z-10">
                                <h3 className="text-xl font-bold text-text-main flex items-center gap-2">
                                    <Edit2 className="w-5 h-5 text-primary" />
                                    取引情報の編集
                                </h3>
                                <button
                                    onClick={() => setIsEditModalOpen(false)}
                                    className="p-2 hover:bg-surface-highlight rounded-full transition-colors"
                                >
                                    <X className="w-5 h-5 text-text-muted" />
                                </button>
                            </div>
                            <div className="p-4">
                                <TransactionForm
                                    transaction={editingTransaction}
                                    onSubmit={handleEditSubmit}
                                    onCancel={() => setIsEditModalOpen(false)}
                                />
                            </div>
                        </div>
                    </div>
                )
            }

            <ConfirmDialog
                isOpen={deleteTargetId !== null}
                title="取引を削除しますか？"
                message="この未承認の取引を削除します。\nこの操作は取り消せません。"
                confirmLabel="削除する"
                isLoading={processingId !== null && processingId === deleteTargetId}
                onConfirm={handleConfirmReject}
                onCancel={() => setDeleteTargetId(null)}
            />
        </div >
    );
};

export default TransactionInbox;
