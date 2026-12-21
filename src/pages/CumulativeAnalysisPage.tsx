import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTransactions } from '../hooks/useTransactions';
import { useAuth } from '../hooks/useAuth';
import { useBusinessTypeContext } from '../context/BusinessTypeContext';
import { useFiscalYear } from '../context/FiscalYearContext';
import { ArrowLeft, Download, TrendingUp, AlertCircle } from 'lucide-react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    PointElement,
    LineElement
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    PointElement,
    LineElement
);

const CumulativeAnalysisPage: React.FC = () => {
    const navigate = useNavigate();
    const { currentBusinessType } = useBusinessTypeContext();
    const { selectedYear } = useFiscalYear();
    const { user } = useAuth();
    const { transactions } = useTransactions(user?.id, currentBusinessType?.business_type);

    const [budget] = useState<number>(() => {
        const saved = localStorage.getItem('monthly_budget');
        return saved ? parseInt(saved) : 500000;
    });

    const analysis = useMemo(() => {
        const getAmount = (val: any) => {
            if (typeof val === 'number') return Math.abs(val);
            if (typeof val === 'string') return Math.abs(parseInt(val.replace(/,/g, '')) || 0);
            return 0;
        };

        const yearTransactions = transactions.filter(t => {
            if (!t.date) return false;
            const d = new Date(t.date);
            return !isNaN(d.getTime()) && d.getFullYear() === selectedYear;
        });

        const allExpenses = yearTransactions.map(t => {
            if (t.tags?.includes('depreciation_asset') && t.description) {
                const match = t.description.match(/今期.*?償却額:¥([0-9,]+)/) || t.description.match(/年間償却費:\s*¥([0-9,]+)/);
                if (match) {
                    const depreciationAmount = parseInt(match[1].replace(/,/g, ''), 10);
                    return { ...t, amount: depreciationAmount };
                }
            }
            return t;
        }).filter(t => {
            const rawAmount = t.amount as any;
            const amountStr = typeof rawAmount === 'string' ? rawAmount : String(rawAmount || 0);
            const amount = parseFloat(amountStr.replace(/,/g, ''));
            const isExpense = t.type === 'expense' || (t.type !== 'income' && amount < 0);
            return isExpense && t.approval_status !== 'rejected';
        });

        const totalExpense = allExpenses.reduce((sum, t) => sum + getAmount(t.amount), 0);

        const uniqueMonths = new Set(allExpenses.map(t => {
            const d = new Date(t.date);
            return `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
        }));
        const monthCount = Math.max(1, uniqueMonths.size);
        const cumulativeBudget = budget * monthCount;

        const variance = cumulativeBudget - totalExpense;
        const progress = cumulativeBudget > 0 ? (totalExpense / cumulativeBudget) * 100 : 0;

        const categoryTotals: { [key: string]: number } = {};
        allExpenses.forEach(t => {
            const amount = getAmount(t.amount);
            const cat = t.category || '未分類';
            categoryTotals[cat] = (categoryTotals[cat] || 0) + amount;
        });

        const categories = Object.keys(categoryTotals).map((cat) => {
            const amount = categoryTotals[cat];
            const averageBudgetPerCat = cumulativeBudget / Math.max(Object.keys(categoryTotals).length, 1);
            const share = totalExpense > 0 ? (amount / totalExpense) * 100 : 0;

            return {
                name: cat,
                actual: amount,
                budget: averageBudgetPerCat,
                diff: averageBudgetPerCat - amount,
                share,
            };
        }).sort((a, b) => b.actual - a.actual);

        return {
            totalExpense,
            cumulativeBudget,
            variance,
            progress,
            categories,
            monthCount
        };
    }, [transactions, budget, selectedYear]);

    const handleExportCSV = () => {
        const headers = ['勘定科目', '累計実績(円)', '構成比(%)'];
        const rows = analysis.categories.map(c => [c.name, c.actual, c.share.toFixed(1)]);
        const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cumulative_analysis_${selectedYear}_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleBack = () => {
        if (window.history.length > 1) {
            navigate(-1);
        } else {
            navigate('/dashboard');
        }
    };

    const barChartData = {
        labels: analysis.categories.map(c => c.name),
        datasets: [
            {
                label: '累計実績',
                data: analysis.categories.map(c => c.actual),
                backgroundColor: '#0d9488',
                borderRadius: 4,
                maxBarThickness: 36,
            }
        ],
    };

    const barChartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                callbacks: {
                    label: (ctx: any) => `¥${Number(ctx.raw || 0).toLocaleString()}`,
                },
            },
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: { font: { size: 11 }, color: '#64748b' },
            },
            y: {
                beginAtZero: true,
                grid: { color: 'rgba(148, 163, 184, 0.15)' },
                ticks: {
                    font: { size: 11 },
                    color: '#64748b',
                    callback: (value: any) => {
                        const num = Number(value);
                        if (num >= 10000) return `${Math.round(num / 10000)}万`;
                        return `¥${num.toLocaleString()}`;
                    },
                },
            },
        },
    };

    return (
        <div className="space-y-3 sm:space-y-5">
            {/* Page Title Row + CSV Export Button */}
            <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
                    <button
                        onClick={handleBack}
                        className="mt-0.5 inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border bg-surface text-text-secondary hover:text-text-main hover:bg-surface-highlight transition-colors shrink-0 active:scale-95"
                        title="前の画面へ戻る"
                        aria-label="前の画面へ戻る"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                        <h1 className="text-lg sm:text-2xl font-bold text-text-main tracking-tight leading-snug truncate">
                            累積分析
                        </h1>
                        <p className="text-xs sm:text-sm text-text-muted mt-0.5 leading-relaxed">
                            {selectedYear}年度（{analysis.monthCount}ヶ月分）の累計予実と支出内訳を確認できます
                        </p>
                    </div>
                </div>
                <button
                    onClick={handleExportCSV}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-3 sm:px-3.5 bg-primary hover:bg-primary-hover text-white rounded-lg transition-colors text-xs sm:text-sm font-semibold shadow-xs whitespace-nowrap shrink-0 active:scale-[0.98]"
                >
                    <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span>CSV出力</span>
                </button>
            </div>

            {/* 4-Column Executive KPI Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                    <div className="text-[11px] sm:text-xs font-medium text-text-secondary mb-1 sm:mb-2">累計予算合計</div>
                    <div className="text-base sm:text-2xl font-bold text-text-main tabular-nums tracking-tight truncate">
                        ¥{analysis.cumulativeBudget.toLocaleString()}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1 tabular-nums">
                        対象 {analysis.monthCount}ヶ月分
                    </div>
                </div>

                <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                    <div className="flex items-center justify-between gap-1 mb-1 sm:mb-2">
                        <span className="text-[11px] sm:text-xs font-medium text-text-secondary truncate">累計支出実績</span>
                        <span className={`text-[10px] sm:text-[11px] font-semibold tabular-nums shrink-0 ${analysis.progress > 100 ? 'text-error' : 'text-secondary'}`}>
                            {analysis.progress.toFixed(1)}%
                        </span>
                    </div>
                    <div className="text-base sm:text-2xl font-bold text-text-main tabular-nums tracking-tight truncate">
                        ¥{analysis.totalExpense.toLocaleString()}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1">累計消化率</div>
                </div>

                <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                    <div className="text-[11px] sm:text-xs font-medium text-text-secondary mb-1 sm:mb-2">累計予算残高</div>
                    <div className={`text-base sm:text-2xl font-bold tabular-nums tracking-tight truncate ${analysis.variance < 0 ? 'text-error' : 'text-secondary'}`}>
                        {analysis.variance < 0 ? '-' : ''}¥{Math.abs(analysis.variance).toLocaleString()}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1">
                        {analysis.variance < 0 ? '予算超過' : '予算残高'}
                    </div>
                </div>

                <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                    <div className="text-[11px] sm:text-xs font-medium text-text-secondary mb-1 sm:mb-2">総合ステータス</div>
                    {analysis.variance >= 0 ? (
                        <div className="flex items-center gap-1.5 text-secondary">
                            <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                            <span className="text-base sm:text-xl font-bold tracking-tight">予算内</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5 text-error">
                            <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                            <span className="text-base sm:text-xl font-bold tracking-tight">超過注意</span>
                        </div>
                    )}
                    <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1 truncate">
                        {analysis.categories.length}カテゴリ集計
                    </div>
                </div>
            </section>

            {/* Charts & Ranking Section */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
                <div className="lg:col-span-7 bg-surface border border-border rounded-xl p-3.5 sm:p-5 shadow-xs">
                    <div className="mb-3">
                        <h2 className="text-sm sm:text-base font-semibold text-text-main tracking-tight">累計支出内訳（カテゴリ別）</h2>
                        <p className="text-[11px] sm:text-xs text-text-muted mt-0.5">勘定科目別の累計支出額を比較できます</p>
                    </div>
                    <div className="h-56 sm:h-72 w-full">
                        {analysis.categories.length > 0 ? (
                            <Bar data={barChartData} options={barChartOptions} />
                        ) : (
                            <div className="h-full flex items-center justify-center text-xs sm:text-sm text-text-muted">
                                集計対象の支出データがありません
                            </div>
                        )}
                    </div>
                </div>

                {/* Breakdown Ranking */}
                <div className="lg:col-span-5 bg-surface border border-border rounded-xl p-3.5 sm:p-5 shadow-xs flex flex-col">
                    <div className="flex items-center justify-between mb-3">
                        <h2 className="text-sm sm:text-base font-semibold text-text-main tracking-tight">累計ランキング</h2>
                        <span className="text-[11px] sm:text-xs text-text-muted tabular-nums">計 ¥{analysis.totalExpense.toLocaleString()}</span>
                    </div>
                    <div className="space-y-3 overflow-y-auto max-h-72 pr-1 custom-scrollbar">
                        {analysis.categories.length > 0 ? (
                            analysis.categories.map((cat, i) => (
                                <div key={i}>
                                    <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm mb-1">
                                        <span className="font-medium text-text-main truncate">{cat.name}</span>
                                        <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
                                            <span className="font-semibold text-text-main">¥{cat.actual.toLocaleString()}</span>
                                            <span className="text-[11px] text-text-muted w-10 text-right">{cat.share.toFixed(1)}%</span>
                                        </div>
                                    </div>
                                    <div className="w-full bg-surface-highlight rounded-full h-1.5 overflow-hidden">
                                        <div className="bg-secondary h-full rounded-full" style={{ width: `${Math.min(cat.share, 100)}%` }} />
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="py-10 text-center text-xs text-text-muted">
                                データがありません
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* Executive Insight Card */}
            <section className="bg-surface border border-border rounded-xl p-4 sm:p-5 shadow-xs">
                <div className="text-[11px] font-semibold text-primary uppercase tracking-wider mb-1">
                    INSIGHT · 累計分析のアドバイス
                </div>
                <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                    {selectedYear}年度（{analysis.monthCount}ヶ月）の累計支出は、月ごとの変動を吸収した長期的な財務健全性を示します。
                    {analysis.variance >= 0
                        ? `現在、累計予算（¥${analysis.cumulativeBudget.toLocaleString()}）に対して¥${Math.abs(analysis.variance).toLocaleString()}の余裕があります。長期的な投資や節税対策などを検討する余地があります。`
                        : `累計予算を¥${Math.abs(analysis.variance).toLocaleString()}超過しています。固定費の見直しや、大きな支出が発生した月の原因を特定することで改善が期待できます。`}
                </p>
            </section>
        </div>
    );
};

export default CumulativeAnalysisPage;
