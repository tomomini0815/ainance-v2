import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowLeft,
    FileText,
    Plus,
    Trash2,
    Edit,
    TrendingUp,
    Search,
    Filter,
    CheckCircle,
    AlertCircle,
    Download,
    FileCheck,
    Clock,
    Layout
} from 'lucide-react';
import { yearlySettlementService, YearlySettlement } from '../services/yearlySettlementService';
import { yearlyBalanceSheetService, YearlyBalanceSheet } from '../services/yearlyBalanceSheetService';
import { storageService } from '../services/storageService';
import { useAuth } from '../hooks/useAuth';
import { useBusinessTypeContext } from '../context/BusinessTypeContext';
import PreviousYearImportModal from '../components/PreviousYearImportModal';
import BalanceSheetImportModal from '../components/BalanceSheetImportModal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import toast from 'react-hot-toast';

interface YearlyHistoryItem {
    year: number;
    pl?: YearlySettlement;
    bs?: YearlyBalanceSheet;
    cumulativeProfit: number;
}

const YearlySettlementHistory: React.FC = () => {
    const { user } = useAuth();
    const { currentBusinessType } = useBusinessTypeContext();
    const [historyItems, setHistoryItems] = useState<YearlyHistoryItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isPLModalOpen, setIsPLModalOpen] = useState(false);
    const [isBSModalOpen, setIsBSModalOpen] = useState(false);
    const [selectedSettlement, setSelectedSettlement] = useState<YearlySettlement | null>(null);
    const [searchQuery, setSearchQuery] = useState('');

    const businessType = currentBusinessType?.business_type || 'individual';
    const isCorporation = businessType === 'corporation';
    const businessLabel = isCorporation ? '法人' : '個人事業主';

    const fetchHistory = async () => {
        if (!user?.id) return;
        setIsLoading(true);
        try {
            const [plData, bsData] = await Promise.all([
                yearlySettlementService.getAllByBusinessType(user.id, businessType),
                yearlyBalanceSheetService.getAllByBusinessType(user.id, businessType)
            ]);

            // 年度でグループ化
            const years = Array.from(new Set([
                ...plData.map(d => d.year),
                ...bsData.map(d => d.year)
            ])).sort((a, b) => b - a);

            const items: YearlyHistoryItem[] = years.map(year => {
                const pl = plData.find(d => d.year === year);
                const bs = bsData.find(d => d.year === year);

                // その年を含む過去の全履歴（P/LまたはB/S）を合算
                const cumulativeProfit = years
                    .filter(y => y <= year)
                    .reduce((sum, y) => {
                        const s = plData.find(d => d.year === y);
                        const b = bsData.find(d => d.year === y);
                        const yearProfit = b?.net_assets_retained_earnings ?? s?.net_income ?? 0;
                        return sum + yearProfit;
                    }, 0);

                return {
                    year,
                    pl,
                    bs,
                    cumulativeProfit
                };
            });

            setHistoryItems(items);
        } catch (error) {
            console.error('Error fetching history:', error);
            toast.error('データの取得に失敗しました');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, [user?.id, businessType]);

    const [deleteTargetItem, setDeleteTargetItem] = useState<YearlyHistoryItem | null>(null);
    const [isDeletingHistory, setIsDeletingHistory] = useState(false);

    const handleDelete = (item: YearlyHistoryItem) => {
        setDeleteTargetItem(item);
    };

    const handleConfirmDelete = async () => {
        if (!deleteTargetItem) return;
        const item = deleteTargetItem;
        setIsDeletingHistory(true);
        try {
            if (item.pl) await yearlySettlementService.delete(item.pl.id);
            if (item.bs) await yearlyBalanceSheetService.delete(item.bs.id);
            toast.success(`${item.year}年度のデータを削除しました`);
            setDeleteTargetItem(null);
            fetchHistory();
        } catch (error) {
            console.error('Delete error:', error);
            toast.error('削除に失敗しました');
        } finally {
            setIsDeletingHistory(false);
        }
    };

    const handleToggleStatus = async (item: YearlyHistoryItem) => {
        // 全体のステータスを決定（両方あれば両方がconfirmedならconfirmed、そうでなければdraftに切り替える想定）
        // シンプルに「現在の状態と反対にする」
        const currentStatus = item.pl?.status || item.bs?.status || 'draft';
        const newStatus = currentStatus === 'confirmed' ? 'draft' : 'confirmed';

        try {
            const promises = [];
            if (item.pl) promises.push(yearlySettlementService.updateStatus(item.pl.id, newStatus));
            if (item.bs) promises.push(yearlyBalanceSheetService.updateStatus(item.bs.id, newStatus));

            await Promise.all(promises);
            toast.success(`ステータスを${newStatus === 'confirmed' ? '確定' : '下書き'}に変更しました`);
            fetchHistory();
        } catch (error) {
            console.error('Status update error:', error);
            toast.error('ステータスの更新に失敗しました');
        }
    };

    const handleDownload = async (path: string | undefined) => {
        if (!path) return;
        try {
            const url = await storageService.getSignedUrl(path);
            if (url) {
                window.open(url, '_blank');
            } else {
                toast.error('ファイルの取得に失敗しました');
            }
        } catch (error) {
            console.error('Download error:', error);
            toast.error('ダウンロード中にエラーが発生しました');
        }
    };

    const formatCurrency = (amount: number | undefined) => {
        if (amount === undefined) return '-';
        return new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(amount);
    };

    const filteredItems = useMemo(() => {
        if (!searchQuery) return historyItems;
        const q = searchQuery.toLowerCase();
        return historyItems.filter(item =>
            item.year.toString().includes(q) ||
            item.pl?.revenue.toString().includes(q) ||
            item.pl?.net_income.toString().includes(q)
        );
    }, [historyItems, searchQuery]);

    return (
        <div className="space-y-3 sm:space-y-5 text-text-main">
            {/* Search & Action Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
                <div className="relative w-full sm:flex-1 sm:max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                    <input
                        type="text"
                        placeholder="年度や金額で検索..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full h-10 sm:h-9 pl-9 pr-3 bg-surface border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-base sm:text-sm text-text-main placeholder:text-text-muted transition-colors"
                    />
                </div>
                <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
                    <span className="text-xs text-text-muted tabular-nums hidden sm:inline mr-1">全 {filteredItems.length} 年度分</span>
                    <button
                        onClick={() => setIsBSModalOpen(true)}
                        className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-3 sm:px-3.5 bg-surface border border-border text-text-main rounded-lg hover:bg-surface-highlight transition-colors text-[13px] sm:text-sm font-medium whitespace-nowrap active:scale-[0.98]"
                    >
                        <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-text-secondary shrink-0" />
                        <span className="truncate">{isCorporation ? 'B/S追加' : '貸借対照表追加'}</span>
                    </button>
                    <button
                        onClick={() => setIsPLModalOpen(true)}
                        className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-3 sm:px-4 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors text-[13px] sm:text-sm font-semibold shadow-xs whitespace-nowrap active:scale-[0.98]"
                    >
                        <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                        <span className="truncate">{isCorporation ? 'P/L追加' : '収支データ追加'}</span>
                    </button>
                </div>
            </div>

            {/* Main Table */}
            <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-xs">
                {isLoading ? (
                    <div className="p-12 text-center">
                        <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3"></div>
                        <p className="text-xs text-text-muted">読み込み中...</p>
                    </div>
                ) : filteredItems.length === 0 ? (
                    <div className="p-12 text-center">
                        <h3 className="text-base font-semibold text-text-main mb-1.5">履歴がありません</h3>
                        <p className="text-xs sm:text-sm text-text-secondary mb-6">
                            過去の{isCorporation ? '決算書' : '申告・決算書'}を登録すると、前期比較や数値引き継ぎが利用できます。
                        </p>
                        <div className="flex flex-col sm:flex-row justify-center gap-2 sm:gap-3">
                            <button onClick={() => setIsPLModalOpen(true)} className="h-10 sm:h-9 px-5 bg-primary hover:bg-primary-hover text-white rounded-lg text-[13px] sm:text-sm font-semibold transition-colors active:scale-[0.98]">
                                {isCorporation ? 'P/Lを登録' : '収支データを登録'}
                            </button>
                            <button onClick={() => setIsBSModalOpen(true)} className="h-10 sm:h-9 px-5 bg-surface hover:bg-surface-highlight text-text-main border border-border rounded-lg text-[13px] sm:text-sm font-medium transition-colors active:scale-[0.98]">
                                {isCorporation ? 'B/Sを登録' : '貸借対照表を登録'}
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* モバイル: カードリスト表示 */}
                        <div className="md:hidden divide-y divide-border">
                            {filteredItems.map((item) => (
                                <div key={item.year} className="p-3.5 space-y-2.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <div>
                                            <div className="font-bold text-sm text-text-main tabular-nums">{item.year}年度</div>
                                            <div className="text-[11px] text-text-muted">
                                                {isCorporation ? 'P/L' : '収支'}: {item.pl ? 'あり' : 'なし'} / {isCorporation ? 'B/S' : '貸借'}: {item.bs ? 'あり' : 'なし'}
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleToggleStatus(item)}
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                                                (item.pl?.status === 'confirmed' || item.bs?.status === 'confirmed')
                                                    ? 'bg-success/10 text-success'
                                                    : 'bg-warning/10 text-warning'
                                            }`}
                                        >
                                            <span className={`w-1.5 h-1.5 rounded-full ${
                                                (item.pl?.status === 'confirmed' || item.bs?.status === 'confirmed') ? 'bg-success' : 'bg-warning'
                                            }`} />
                                            {(item.pl?.status === 'confirmed' || item.bs?.status === 'confirmed') ? '確定済' : '下書き'}
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 bg-surface-highlight/60 rounded-lg p-2.5 border border-border/60 text-xs tabular-nums">
                                        <div>
                                            <div className="text-[10px] text-text-muted">売上: {formatCurrency(item.pl?.revenue)}</div>
                                            <div className={`font-semibold mt-0.5 ${item.pl && item.pl.net_income >= 0 ? 'text-secondary' : 'text-error'}`}>
                                                利益: {formatCurrency(item.pl?.net_income)}
                                            </div>
                                        </div>
                                        <div>
                                            <div className="text-[10px] text-text-muted">資産: {formatCurrency(item.bs?.assets_total || item.pl?.balance_sheet?.assets_total)}</div>
                                            <div className="font-semibold text-text-main mt-0.5">
                                                純資産: {
                                                    item.bs?.net_assets_total
                                                        ? formatCurrency(item.bs.net_assets_total)
                                                        : item.pl?.balance_sheet?.net_assets_total
                                                            ? formatCurrency(item.pl.balance_sheet.net_assets_total)
                                                            : formatCurrency((currentBusinessType?.capital_amount || 0) + item.cumulativeProfit)
                                                }
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-3 flex-wrap">
                                            {item.pl?.document_path && (
                                                <button
                                                    onClick={() => handleDownload(item.pl?.document_path)}
                                                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                                >
                                                    <Download className="w-3.5 h-3.5" /> {isCorporation ? 'P/L書類' : '収支決算書'}
                                                </button>
                                            )}
                                            {item.bs?.document_path && (
                                                <button
                                                    onClick={() => handleDownload(item.bs?.document_path)}
                                                    className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline"
                                                >
                                                    <Download className="w-3.5 h-3.5" /> {isCorporation ? 'B/S書類' : '貸借対照表'}
                                                </button>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <button
                                                onClick={() => {
                                                    if (item.pl) {
                                                        setSelectedSettlement(item.pl);
                                                        setIsPLModalOpen(true);
                                                    } else if (item.bs) {
                                                        toast.error('B/Sデータの編集は現在個別に対応予定です');
                                                    }
                                                }}
                                                className="tbl-mobile-btn"
                                                aria-label="編集"
                                                title="編集"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(item)}
                                                className="tbl-mobile-btn-danger"
                                                aria-label="削除"
                                                title="削除"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* デスクトップ: テーブル表示 */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-surface-highlight border-b border-border">
                                    <tr>
                                        <th className="px-5 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider">年度</th>
                                        <th className="px-5 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider">{isCorporation ? '損益 (P/L)' : '収支・決算 (P/L)'}</th>
                                        <th className="px-5 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider">{isCorporation ? '貸借 (B/S)' : '貸借対照表 (B/S)'}</th>
                                        <th className="px-5 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider">書類</th>
                                        <th className="px-5 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider">状態</th>
                                        <th className="px-5 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider text-right">操作</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {filteredItems.map((item) => (
                                        <tr key={item.year} className="hover:bg-surface-highlight transition-colors">
                                            <td className="px-5 py-3.5 whitespace-nowrap">
                                                <div className="font-semibold text-sm text-text-main tabular-nums">{item.year}年度</div>
                                                <div className="text-[11px] text-text-muted mt-0.5">
                                                    {isCorporation ? 'P/L' : '収支'}: {item.pl ? 'あり' : 'なし'} / {isCorporation ? 'B/S' : '貸借'}: {item.bs ? 'あり' : 'なし'}
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5 whitespace-nowrap tabular-nums">
                                                <div className="text-xs text-text-muted">売上: {formatCurrency(item.pl?.revenue)}</div>
                                                <div className={`text-sm font-semibold mt-0.5 ${item.pl && item.pl.net_income >= 0 ? 'text-secondary' : 'text-error'}`}>
                                                    利益: {formatCurrency(item.pl?.net_income)}
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5 whitespace-nowrap tabular-nums">
                                                <div className="text-xs text-text-muted">資産: {formatCurrency(item.bs?.assets_total || item.pl?.balance_sheet?.assets_total)}</div>
                                                <div className="text-sm font-semibold text-text-main mt-0.5">
                                                    純資産: {
                                                        item.bs?.net_assets_total
                                                            ? formatCurrency(item.bs.net_assets_total)
                                                            : item.pl?.balance_sheet?.net_assets_total
                                                                ? formatCurrency(item.pl.balance_sheet.net_assets_total)
                                                                : (
                                                                    <span className="text-text-secondary inline-flex items-center gap-1.5" title="資本金 + 過去累計利益（推定）">
                                                                        {formatCurrency((currentBusinessType?.capital_amount || 0) + item.cumulativeProfit)}
                                                                        <span className="text-[10px] font-medium text-primary bg-primary/10 px-1.5 py-0.5 rounded">推定</span>
                                                                    </span>
                                                                )
                                                    }
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5 whitespace-nowrap">
                                                <div className="flex flex-col gap-1">
                                                    {item.pl?.document_path && (
                                                        <button
                                                            onClick={() => handleDownload(item.pl?.document_path)}
                                                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                                        >
                                                            <Download className="w-3 h-3" /> {isCorporation ? 'P/L書類' : '収支決算書'}
                                                        </button>
                                                    )}
                                                    {item.bs?.document_path && (
                                                        <button
                                                            onClick={() => handleDownload(item.bs?.document_path)}
                                                            className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline"
                                                        >
                                                            <Download className="w-3 h-3" /> {isCorporation ? 'B/S書類' : '貸借対照表'}
                                                        </button>
                                                    )}
                                                    {!item.pl?.document_path && !item.bs?.document_path && (
                                                        <span className="text-xs text-text-muted">—</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5 whitespace-nowrap">
                                                <button
                                                    onClick={() => handleToggleStatus(item)}
                                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                                                        (item.pl?.status === 'confirmed' || item.bs?.status === 'confirmed')
                                                            ? 'bg-success/10 text-success'
                                                            : 'bg-warning/10 text-warning'
                                                    }`}
                                                >
                                                    <span className={`w-1.5 h-1.5 rounded-full ${
                                                        (item.pl?.status === 'confirmed' || item.bs?.status === 'confirmed') ? 'bg-success' : 'bg-warning'
                                                    }`} />
                                                    {(item.pl?.status === 'confirmed' || item.bs?.status === 'confirmed') ? '確定済' : '下書き'}
                                                </button>
                                            </td>
                                            <td className="px-5 py-3.5 whitespace-nowrap text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        onClick={() => {
                                                            if (item.pl) {
                                                                setSelectedSettlement(item.pl);
                                                                setIsPLModalOpen(true);
                                                            } else if (item.bs) {
                                                                toast.error('B/Sデータの編集は現在個別に対応予定です');
                                                            }
                                                        }}
                                                        className="tbl-btn"
                                                    >
                                                        編集
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(item)}
                                                        className="tbl-btn-danger"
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
                    </>
                )}
            </div>

            {/* Subtle Executive Reference Notes (No harsh borders, no decorative icons) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-surface border border-border rounded-xl p-5">
                    <div className="text-[11px] font-semibold text-primary uppercase tracking-wider mb-1.5">01 · 前期比較</div>
                    <h4 className="text-sm font-semibold text-text-main mb-1.5">引継ぎのメリット</h4>
                    <p className="text-xs text-text-secondary leading-relaxed">
                        前期の数値を登録すると、今期の収支との比較分析が可能になり、経営の健全性をより深く理解できます。
                    </p>
                </div>
                <div className="bg-surface border border-border rounded-xl p-5">
                    <div className="text-[11px] font-semibold text-secondary uppercase tracking-wider mb-1.5">02 · 自動転記</div>
                    <h4 className="text-sm font-semibold text-text-main mb-1.5">書類からの数値抽出</h4>
                    <p className="text-xs text-text-secondary leading-relaxed">
                        {isCorporation ? '決算書PDF' : '申告・決算書PDF'}から自動で数値を抽出するため、手入力の手間を最小限に抑えられます。
                    </p>
                </div>
                <div className="bg-surface border border-border rounded-xl p-5">
                    <div className="text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-1.5">03 · 期首残高</div>
                    <h4 className="text-sm font-semibold text-text-main mb-1.5">正確な申告準備</h4>
                    <p className="text-xs text-text-secondary leading-relaxed">
                        貸借対照表の期末残高が翌期首残高として正しく引き継がれているか確認するのにも役立ちます。
                    </p>
                </div>
            </div>

            {/* PL Import Modal */}
            <PreviousYearImportModal
                isOpen={isPLModalOpen}
                onClose={() => {
                    setIsPLModalOpen(false);
                    setSelectedSettlement(null);
                }}
                userId={user?.id || ''}
                businessType={businessType}
                onImportSuccess={() => {
                    fetchHistory();
                    setIsPLModalOpen(false);
                }}
                initialData={selectedSettlement}
            />

            {/* BS Import Modal */}
            <BalanceSheetImportModal
                isOpen={isBSModalOpen}
                onClose={() => setIsBSModalOpen(false)}
                userId={user?.id || ''}
                businessType={businessType}
                onImportSuccess={() => {
                    fetchHistory();
                    setIsBSModalOpen(false);
                }}
            />

            <ConfirmDialog
                isOpen={deleteTargetItem !== null}
                title={`${deleteTargetItem?.year ?? ''}年度のデータを削除しますか？`}
                message={
                    deleteTargetItem
                        ? `${deleteTargetItem.year}年度の決算データ（PL/BS）をすべて削除します。\nこの操作は取り消せません。`
                        : ''
                }
                confirmLabel="削除する"
                isLoading={isDeletingHistory}
                onConfirm={handleConfirmDelete}
                onCancel={() => setDeleteTargetItem(null)}
            />
        </div>
    );
};

export default YearlySettlementHistory;
