import React, { useState, useMemo } from 'react';
import { useTransactions } from '../hooks/useTransactions';
import { useAuth } from '../hooks/useAuth';
import { useBusinessTypeContext } from '../context/BusinessTypeContext';
import { useFiscalYear } from '../context/FiscalYearContext';
import { Doughnut } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    ArcElement,
    Tooltip,
    Legend,
} from 'chart.js';
import TransactionIcon from '../components/TransactionIcon';

ChartJS.register(ArcElement, Tooltip, Legend);

const ExpenseCategoryDetailsPage: React.FC = () => {
    const { currentBusinessType } = useBusinessTypeContext();
    const { user } = useAuth();
    const { selectedYear } = useFiscalYear();
    const { transactions } = useTransactions(user?.id, currentBusinessType?.business_type);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

    // Filter only valid expenses for the selected year
    const expenseTransactions = useMemo(() => {
        return transactions.filter(t => {
            if (t.type !== 'expense' || t.approval_status === 'pending' || typeof t.amount !== 'number') {
                return false;
            }
            if (!t.date) return false;
            const transactionYear = new Date(t.date).getFullYear();
            return transactionYear === selectedYear;
        });
    }, [transactions, selectedYear]);

    // Calculate Category Data
    const categoryData = useMemo(() => {
        const totals: { [key: string]: number } = {};
        expenseTransactions.forEach(t => {
            const amount = Math.abs(t.amount);
            totals[t.category] = (totals[t.category] || 0) + amount;
        });

        const totalExpense = Object.values(totals).reduce((a, b) => a + b, 0);

        return Object.entries(totals)
            .map(([name, value]) => ({
                name,
                value,
                percentage: totalExpense > 0 ? (value / totalExpense) * 100 : 0
            }))
            .sort((a, b) => b.value - a.value);
    }, [expenseTransactions]);

    // Chart Data (Executive Cobalt Palette)
    const chartData = useMemo(() => {
        const colorPalette = [
            '#1d4ed8', '#0d9488', '#3b82f6', '#14b8a6', '#6366f1',
            '#d97706', '#0ea5e9', '#64748b', '#0f766e', '#4f46e5',
        ];

        return {
            labels: categoryData.map(c => c.name),
            datasets: [{
                data: categoryData.map(c => c.percentage),
                backgroundColor: categoryData.map((_, i) => colorPalette[i % colorPalette.length]),
                borderWidth: 0,
                cutout: '75%',
            }]
        };
    }, [categoryData]);

    // Filtered Transactions for Table
    const tableTransactions = useMemo(() => {
        if (!selectedCategory) return expenseTransactions;
        return expenseTransactions.filter(t => t.category === selectedCategory);
    }, [expenseTransactions, selectedCategory]);

    const totalAmount = categoryData.reduce((sum, cat) => sum + cat.value, 0);

    return (
        <div className="space-y-3 sm:space-y-5">
            {/* モバイル用 横スクロール カテゴリフィルターチップ */}
            {categoryData.length > 0 && (
                <div className="lg:hidden -mx-3 px-3 overflow-x-auto scrollbar-hide">
                    <div className="flex items-center gap-1.5 w-max pb-0.5">
                        <button
                            type="button"
                            onClick={() => setSelectedCategory(null)}
                            className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap border active:scale-95 ${
                                !selectedCategory
                                    ? 'bg-primary text-white border-primary font-semibold'
                                    : 'bg-surface text-text-secondary border-border hover:text-text-main'
                            }`}
                        >
                            すべて ({expenseTransactions.length})
                        </button>
                        {categoryData.map((cat, i) => (
                            <button
                                key={cat.name}
                                type="button"
                                onClick={() => setSelectedCategory(cat.name === selectedCategory ? null : cat.name)}
                                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap border active:scale-95 ${
                                    selectedCategory === cat.name
                                        ? 'bg-primary text-white border-primary font-semibold'
                                        : 'bg-surface text-text-secondary border-border hover:text-text-main'
                                }`}
                            >
                                <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: selectedCategory === cat.name ? '#ffffff' : chartData.datasets[0].backgroundColor[i] }}
                                />
                                <span>{cat.name}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-5">
                {/* Left Column: Chart & Category List */}
                <div className="lg:col-span-1">
                    <div className="bg-surface p-3.5 sm:p-5 rounded-xl border border-border shadow-xs">
                        <div className="flex items-center justify-between mb-3 sm:mb-4">
                            <h2 className="text-sm sm:text-base font-semibold text-text-main tracking-tight">支出構成比</h2>
                            <span className="text-[11px] text-text-muted tabular-nums">{selectedYear}年度</span>
                        </div>

                        <div className="relative h-48 sm:h-60 mb-4 sm:mb-5">
                            <Doughnut
                                data={chartData}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: false,
                                    plugins: { legend: { display: false } },
                                    onClick: (_, elements) => {
                                        if (elements.length > 0) {
                                            const index = elements[0].index;
                                            setSelectedCategory(categoryData[index].name);
                                        }
                                    }
                                }}
                            />
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
                                <p className="text-[11px] sm:text-xs text-text-muted">総支出</p>
                                <p className="text-lg sm:text-2xl font-bold text-text-main tabular-nums tracking-tight">
                                    ¥{totalAmount.toLocaleString()}
                                </p>
                            </div>
                        </div>

                        <div className="space-y-1.5 overflow-y-auto max-h-64 sm:max-h-80 pr-1 custom-scrollbar">
                            <button
                                type="button"
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors text-left ${!selectedCategory ? 'bg-primary/10 border border-primary/20' : 'hover:bg-surface-highlight border border-transparent'}`}
                                onClick={() => setSelectedCategory(null)}
                            >
                                <span className="font-semibold text-text-main text-xs sm:text-sm">すべて</span>
                                <span className="font-bold text-text-main text-xs sm:text-sm tabular-nums">¥{totalAmount.toLocaleString()}</span>
                            </button>
                            {categoryData.map((cat, i) => (
                                <button
                                    key={i}
                                    type="button"
                                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors text-left ${selectedCategory === cat.name ? 'bg-primary/10 border border-primary/20' : 'hover:bg-surface-highlight border border-transparent'}`}
                                    onClick={() => setSelectedCategory(cat.name === selectedCategory ? null : cat.name)}
                                >
                                    <div className="flex items-center gap-2 min-w-0">
                                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: chartData.datasets[0].backgroundColor[i] }} />
                                        <span className="font-medium text-text-main text-xs sm:text-sm truncate">{cat.name}</span>
                                    </div>
                                    <div className="text-right shrink-0 tabular-nums">
                                        <div className="font-semibold text-text-main text-xs sm:text-sm">¥{cat.value.toLocaleString()}</div>
                                        <div className="text-[10px] sm:text-[11px] text-text-muted">{cat.percentage.toFixed(1)}%</div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right Column: Transaction List */}
                <div className="lg:col-span-2">
                    <div className="bg-surface rounded-xl border border-border shadow-xs overflow-hidden">
                        <div className="px-3.5 sm:px-5 py-3 sm:py-4 border-b border-border flex justify-between items-center gap-2">
                            <h2 className="text-sm sm:text-base font-semibold text-text-main tracking-tight truncate">
                                {selectedCategory ? `${selectedCategory} の取引一覧` : 'すべての支出取引'}
                            </h2>
                            <div className="flex items-center gap-2 shrink-0">
                                {selectedCategory && (
                                    <button
                                        type="button"
                                        onClick={() => setSelectedCategory(null)}
                                        className="text-xs font-medium text-primary hover:underline"
                                    >
                                        解除
                                    </button>
                                )}
                                <span className="bg-surface-highlight border border-border px-2.5 py-0.5 rounded-md text-[11px] font-semibold text-text-secondary tabular-nums">
                                    {tableTransactions.length}件
                                </span>
                            </div>
                        </div>

                        {/* モバイル: カードリスト表示 */}
                        <div className="md:hidden divide-y divide-border">
                            {tableTransactions.map((t) => (
                                <div key={t.id} className="px-3.5 py-2.5 hover:bg-surface-highlight transition-colors">
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                            <TransactionIcon item={t.item} category={t.category} size="xs" />
                                            <span className="text-[13px] font-semibold text-text-main truncate">{t.item}</span>
                                        </div>
                                        <span className="text-sm font-bold text-text-main tabular-nums shrink-0">
                                            ¥{Math.abs(t.amount).toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 pl-7">
                                        <span className="text-[11px] text-text-muted tabular-nums">
                                            {new Date(t.date).toLocaleDateString('ja-JP')}
                                        </span>
                                        <span className="px-2 py-0.5 text-[10px] rounded bg-surface-highlight text-text-secondary border border-border truncate max-w-[140px]">
                                            {t.category}
                                        </span>
                                    </div>
                                </div>
                            ))}
                            {tableTransactions.length === 0 && (
                                <div className="px-4 py-10 text-center text-xs text-text-muted">
                                    該当する取引がありません
                                </div>
                            )}
                        </div>

                        {/* デスクトップ: テーブル表示 */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-surface-highlight border-b border-border">
                                    <tr>
                                        <th className="px-5 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">日付</th>
                                        <th className="px-5 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">内容</th>
                                        <th className="px-5 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">カテゴリ</th>
                                        <th className="px-5 py-3 text-right text-[11px] font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">金額</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {tableTransactions.map((t) => (
                                        <tr key={t.id} className="hover:bg-surface-highlight transition-colors">
                                            <td className="px-5 py-3.5 whitespace-nowrap text-xs text-text-muted tabular-nums">
                                                {new Date(t.date).toLocaleDateString('ja-JP')}
                                            </td>
                                            <td className="px-5 py-3.5 whitespace-nowrap">
                                                <div className="flex items-center gap-2.5">
                                                    <TransactionIcon item={t.item} category={t.category} size="sm" />
                                                    <span className="text-sm font-medium text-text-main">{t.item}</span>
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5 whitespace-nowrap">
                                                <span className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-surface-highlight text-text-secondary border border-border">
                                                    {t.category}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 whitespace-nowrap text-right text-sm font-bold text-text-main tabular-nums">
                                                ¥{Math.abs(t.amount).toLocaleString()}
                                            </td>
                                        </tr>
                                    ))}
                                    {tableTransactions.length === 0 && (
                                        <tr>
                                            <td colSpan={4} className="px-6 py-12 text-center text-sm text-text-muted">
                                                該当する取引がありません
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ExpenseCategoryDetailsPage;
