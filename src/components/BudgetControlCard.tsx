import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Search, ArrowRight, Settings, TrendingUp, BarChart3, Info, Sparkles, TrendingDown } from 'lucide-react';
import { Transaction } from '../types/transaction';
import { Receipt } from '../services/receiptService';
import { useTaxCalculation } from '../hooks/useTaxCalculation';
import { useCorporateTaxCalculation } from '../hooks/useCorporateTaxCalculation';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend
);

interface BudgetControlCardProps {
    transactions: Transaction[];
    receipts?: Receipt[];
    businessType?: 'individual' | 'corporation';
    selectedYear?: number;
}

const BudgetControlCard: React.FC<BudgetControlCardProps> = ({ transactions, receipts = [], businessType = 'individual', selectedYear }) => {
    const [activeTab, setActiveTab] = useState<'month' | 'total' | 'tax'>('total');
    // Simple budget state (persisted in local storage for demo)
    const [budget, setBudget] = useState<number>(() => {
        const saved = localStorage.getItem('monthly_budget');
        return saved ? parseInt(saved) : 500000; // Default 500k
    });
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState(budget.toString());

    const saveBudget = () => {
        const newVal = parseInt(editValue);
        if (!isNaN(newVal)) {
            setBudget(newVal);
            localStorage.setItem('monthly_budget', newVal.toString());
        }
        setIsEditing(false);
    };

    const parseAmount = (val: any): number => {
        if (typeof val === 'number') return val;
        if (typeof val === 'string') {
            const parsed = parseFloat(val.replace(/,/g, ''));
            return isNaN(parsed) ? 0 : parsed;
        }
        if (typeof val === 'object' && val !== null) {
            // Handle structured amount objects (value, amount, or number)
            const objValue = val.value ?? val.amount ?? val.number ?? 0;
            return parseAmount(objValue);
        }
        return 0;
    };

    const getAmount = (val: any) => Math.abs(parseAmount(val));

    // --- Budget Logic ---
    const budgetData = useMemo(() => {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = selectedYear || now.getFullYear();
        // 選択された年度が現在のカレンダー年でない場合は、その年度の最終月または全期間を表示するのが適切かもしれないが、
        // 現状のUIを活かすため年度を優先的に考慮。
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        const currentDay = now.getDate();

        // transactionsから今月の支出を取得（承認済みのみ）
        const currentMonthExpensesFromTx = transactions.filter(t => {
            const d = new Date(t.date);
            const isThisMonth = d.getMonth() === currentMonth && d.getFullYear() === currentYear;

            const amount = parseAmount(t.amount);
            const isExpense = t.type === 'expense' || (t.type !== 'income' && amount < 0);

            return isThisMonth && isExpense && t.approval_status === 'approved';
        }).map(t => {
            let amount = getAmount(t.amount);
            // 減価償却資産の場合、全額ではなく「今期償却額」の月割（簡易）を考慮すべきか、
            // それとも「今期償却額」として記録されたものを月次予算にどう当てるか。
            // 現状のロジック（今期＝1年分）に基づくと、予算管理では「今期償却額」がその月に計上されている。
            if (t.tags?.includes('depreciation_asset')) {
                const depMatch = t.description?.match(/今期\(\d+年\)償却額:¥([\d,]+)/);
                if (depMatch) {
                    amount = parseInt(depMatch[1].replace(/,/g, ''), 10);
                } else {
                    const oldMatch = t.description?.match(/年間償却費: ¥([\d,]+)/);
                    if (oldMatch) {
                        amount = parseInt(oldMatch[1].replace(/,/g, ''), 10);
                    }
                }
            }
            return { ...t, amount };
        });

        // receipts（未承認）は集計から除外
        const currentMonthExpensesFromReceipts: any[] = [];
        /*
        const currentMonthExpensesFromReceipts = receipts.filter(r => {
            const d = new Date(r.date);
            const isThisMonth = d.getMonth() === currentMonth && d.getFullYear() === currentYear;
            return isThisMonth && r.status === 'pending';
        }).map(r => ({
            id: r.id || 'temp',
            item: r.merchant,
            amount: r.amount,
            category: r.category,
            date: r.date,
            type: 'expense' as const
        }));
        */

        const allExpenses = [...currentMonthExpensesFromTx, ...currentMonthExpensesFromReceipts];

        const total = allExpenses.reduce((sum, t) => sum + getAmount(t.amount), 0);
        const daysPassed = currentDay || 1;
        const projected = (total / daysPassed) * daysInMonth;
        const progress = Math.min((total / budget) * 100, 100);

        const categoryTotals: { [key: string]: number } = {};
        allExpenses.forEach(t => {
            const amount = getAmount(t.amount);
            const cat = t.category || '未分類';
            categoryTotals[cat] = (categoryTotals[cat] || 0) + amount;
        });

        const sortedCats = Object.entries(categoryTotals)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 7);

        const totalActualSpent = Object.values(categoryTotals).reduce((sum, val) => sum + val, 0);
        const budgetEstimates = sortedCats.map(([, amount]) => {
            if (totalActualSpent === 0) return Math.round(budget / Math.max(sortedCats.length, 1));
            return Math.round(budget * (amount / totalActualSpent));
        });

        const chartData = {
            labels: sortedCats.map(([name]) => name),
            datasets: [
                {
                    label: '実績',
                    data: sortedCats.map(([, amount]) => amount),
                    backgroundColor: '#1d4ed8',
                    borderRadius: 4,
                    barThickness: 12,
                    maxBarThickness: 12,
                    barPercentage: 0.8,
                    categoryPercentage: 0.9,
                },
                {
                    label: '目安',
                    data: budgetEstimates,
                    backgroundColor: 'rgba(148, 163, 184, 0.35)',
                    borderRadius: 4,
                    barThickness: 12,
                    maxBarThickness: 12,
                    barPercentage: 0.8,
                    categoryPercentage: 0.9,
                }
            ]
        };

        return { total, projected, progress, topCategory: sortedCats[0] ? { name: sortedCats[0][0] } : null, chartData };
    }, [transactions, receipts, budget]);

    // --- All-time Budget Logic ---
    const totalBudgetData = useMemo(() => {
        // 全期間の支出を取得（pending含む）
        const allExpensesFromTx = transactions.filter(t => {
            const amount = parseAmount(t.amount);
            const isExpense = t.type === 'expense' || (t.type !== 'income' && amount < 0);
            return isExpense && t.approval_status !== 'rejected';
        }).map(t => {
            let amount = getAmount(t.amount);
            if (t.tags?.includes('depreciation_asset')) {
                const depMatch = t.description?.match(/今期\(\d+年\)償却額:¥([\d,]+)/);
                if (depMatch) {
                    amount = parseInt(depMatch[1].replace(/,/g, ''), 10);
                } else {
                    const oldMatch = t.description?.match(/年間償却費: ¥([\d,]+)/);
                    if (oldMatch) {
                        amount = parseInt(oldMatch[1].replace(/,/g, ''), 10);
                    }
                }
            }
            return { ...t, amount };
        });

        // receipts（未承認）は集計から除外
        const allExpensesFromReceipts: any[] = [];

        const allExpensesList = [...allExpensesFromTx, ...allExpensesFromReceipts];
        const total = allExpensesList.reduce((sum, t) => sum + getAmount(t.amount), 0);

        // データのユニークな月数を計算して、予算を倍数にする
        const uniqueMonths = new Set(allExpensesList.map(t => {
            const d = new Date(t.date);
            return `${d.getFullYear()}-${d.getUTCMonth()}`;
        }));
        const monthCount = Math.max(1, uniqueMonths.size);
        const cumulativeBudget = budget * monthCount;

        const progress = Math.min((total / cumulativeBudget) * 100, 100);

        const categoryTotals: { [key: string]: number } = {};
        allExpensesList.forEach(t => {
            const amount = getAmount(t.amount);
            const cat = t.category || '未分類';
            categoryTotals[cat] = (categoryTotals[cat] || 0) + amount;
        });

        const sortedCats = Object.entries(categoryTotals)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 7);

        const chartData = {
            labels: sortedCats.map(([name]) => name),
            datasets: [
                {
                    label: '実績',
                    data: sortedCats.map(([, amount]) => amount),
                    backgroundColor: '#0d9488', // Executive Cobalt Teal
                    borderRadius: 4,
                    barThickness: 12,
                    maxBarThickness: 12,
                    barPercentage: 0.8,
                    categoryPercentage: 0.9,
                }
            ]
        };

        return { total, cumulativeBudget, progress, topCategory: sortedCats[0] ? { name: sortedCats[0][0] } : null, chartData, monthCount };
    }, [transactions, receipts, budget]);

    // --- Tax Logic ---
    // Conditionally use the tax hook based on businessType (This must be done carefully as hooks cannot be called conditionally in React)
    // However, since we need to render one or the other, we can call both and assume lightweight calculation, OR refactor to a single hook with a param.
    // Given the constraints and existing code, calling both is acceptable if they are light, or better yet, we just change the component structure.
    // But since hooks must be top-level, we MUST call them unconditionally or create a unified hook.
    const individualTax = useTaxCalculation(transactions, receipts, { year: selectedYear });
    const corpTax = useCorporateTaxCalculation(transactions, receipts, { year: selectedYear });

    const taxData = businessType === 'corporation' ? corpTax : individualTax;

    const chartOptions = {
        indexAxis: 'y' as const,
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            x: { display: false, grid: { display: false }, border: { display: false } },
            y: {
                grid: { display: false },
                border: { display: false },
                ticks: { font: { size: 9 }, color: '#9ca3af' }
            }
        },
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: 'rgba(0,0,0,0.8)',
                padding: 8,
                cornerRadius: 4,
                titleFont: { size: 10 },
                bodyFont: { size: 10 }
            }
        }
    };

    return (
        <div className="bg-surface rounded-xl p-3.5 sm:p-5 border border-border shadow-xs h-full flex flex-col relative overflow-auto custom-scrollbar">
            {/* Header & Tabs */}
            <div className="flex flex-col gap-2 sm:gap-3 mb-3">
                <div className="flex items-center justify-between">
                    <div>
                        <h4 className="text-[10px] sm:text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-0.5">
                            {selectedYear || new Date().getFullYear()}年度累計実績
                        </h4>
                        <h3 className="text-sm sm:text-base font-semibold text-text-main leading-tight tracking-tight">経営管理コックピット</h3>
                        <p className="text-xs text-text-muted mt-0.5 hidden sm:block">財務状況をリアルタイムに把握</p>
                    </div>
                </div>

                <div className="grid grid-cols-3 sm:inline-flex p-0.5 bg-surface-highlight border border-border rounded-lg w-full sm:w-fit">
                    <button
                        onClick={() => setActiveTab('total')}
                        className={`px-2 sm:px-3 py-1.5 sm:py-1 rounded-md text-xs font-medium transition-colors text-center whitespace-nowrap ${activeTab === 'total'
                            ? 'bg-surface text-text-main font-semibold shadow-xs'
                            : 'text-text-secondary hover:text-text-main'
                            }`}
                    >
                        累計予実
                    </button>
                    <button
                        onClick={() => setActiveTab('month')}
                        className={`px-2 sm:px-3 py-1.5 sm:py-1 rounded-md text-xs font-medium transition-colors text-center whitespace-nowrap ${activeTab === 'month'
                            ? 'bg-surface text-text-main font-semibold shadow-xs'
                            : 'text-text-secondary hover:text-text-main'
                            }`}
                    >
                        今月
                    </button>
                    <button
                        onClick={() => setActiveTab('tax')}
                        className={`px-2 sm:px-3 py-1.5 sm:py-1 rounded-md text-xs font-medium transition-colors text-center whitespace-nowrap ${activeTab === 'tax'
                            ? 'bg-surface text-text-main font-semibold shadow-xs'
                            : 'text-text-secondary hover:text-text-main'
                            }`}
                    >
                        納税予測
                    </button>
                </div>
            </div>

            <div className="flex-1 flex flex-col gap-3">
                {activeTab === 'month' ? (
                    <>
                        {/* Budget Progress */}
                        <div>
                            <div className="flex justify-between items-end mb-1">
                                <span className="text-xs font-medium text-text-muted">今月の予算進捗</span>
                                <div className="text-right">
                                    {isEditing ? (
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="number"
                                                className="w-20 px-1 py-0.5 text-right border rounded text-xs bg-background"
                                                value={editValue}
                                                onChange={(e) => setEditValue(e.target.value)}
                                            />
                                            <button onClick={saveBudget} className="text-xs bg-primary text-white border border-primary px-2 py-0.5 rounded">保存</button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-end gap-2">
                                            <div className="text-xl font-bold text-text-main">{budget.toLocaleString()}円</div>
                                            <button
                                                onClick={() => setIsEditing(true)}
                                                className="p-1 text-text-muted hover:text-primary transition-colors hover:bg-surface-highlight rounded-lg"
                                            >
                                                <Settings className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="relative h-2 bg-surface-highlight rounded-full overflow-hidden">
                                <div
                                    className={`absolute top-0 left-0 h-full rounded-full transition-all duration-700 ${budgetData.projected > budget ? 'bg-error' : 'bg-primary'
                                        }`}
                                    style={{ width: `${budgetData.progress}%` }}
                                />
                                <div
                                    className="absolute top-0 bottom-0 w-0.5 bg-black/20 dark:bg-white/50 z-10"
                                    style={{ left: `${Math.min((budgetData.projected / budget) * 100, 100)}%` }}
                                />
                            </div>
                            <div className="flex justify-between mt-1.5 text-[11px] tabular-nums">
                                <span className="font-semibold text-text-secondary">支払済: ¥{budgetData.total.toLocaleString()}</span>
                                <span className={`font-semibold ${budgetData.projected > budget ? 'text-error' : 'text-text-muted'}`}>
                                    着地予測: ¥{Math.round(budgetData.projected).toLocaleString()}
                                </span>
                            </div>
                        </div>

                        {/* Chart Section */}
                        <div className="bg-surface-highlight/30 rounded-xl p-3 border border-border/50 flex flex-col">
                            <div className="flex justify-between items-center mb-2">
                                <h4 className="text-[10px] font-bold text-text-main">支出TOPカテゴリ 予実</h4>
                                <div className="flex gap-2 text-[8px]">
                                    <div className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded bg-primary"></div>実績</div>
                                    <div className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded bg-slate-300 dark:bg-slate-600"></div>目安</div>
                                </div>
                            </div>
                            <div className="relative" style={{ height: `${Math.max(100, budgetData.chartData.labels.length * 25)}px` }}>
                                <Bar data={budgetData.chartData} options={chartOptions} />
                            </div>
                        </div>
                    </>
                ) : activeTab === 'total' ? (
                    <>
                        {/* Cumulative Budget Progress */}
                        <div>
                            <div className="flex justify-between items-end mb-1">
                                <span className="text-xs font-medium text-text-muted">全期間の累計予実 ({totalBudgetData.monthCount}ヶ月分)</span>
                                <div className="text-right">
                                    {isEditing ? (
                                        <div className="flex items-center gap-2 justify-end flex-nowrap whitespace-nowrap">
                                            <span className="text-[10px] text-text-muted">月次予算設定:</span>
                                            <input
                                                type="number"
                                                className="w-20 px-1 py-0.5 text-right border rounded text-xs bg-background"
                                                value={editValue}
                                                onChange={(e) => setEditValue(e.target.value)}
                                            />
                                            <button onClick={saveBudget} className="text-xs bg-primary text-white border border-primary px-2 py-0.5 rounded flex-shrink-0">保存</button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-end gap-2">
                                            <span className="text-base font-bold text-text-main tabular-nums">
                                                ¥{totalBudgetData.total.toLocaleString()}
                                                <span className="text-[11px] text-text-muted font-normal ml-1">/ ¥{totalBudgetData.cumulativeBudget.toLocaleString()}</span>
                                            </span>
                                            <button
                                                onClick={() => setIsEditing(true)}
                                                className="p-1 text-text-muted hover:text-primary transition-colors hover:bg-surface-highlight rounded-lg"
                                            >
                                                <Settings className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="h-2 bg-surface-highlight rounded-full overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all duration-700 ${totalBudgetData.progress > 90 ? 'bg-error' : totalBudgetData.progress > 70 ? 'bg-warning' : 'bg-secondary'}`}
                                    style={{ width: `${totalBudgetData.progress}%` }}
                                />
                            </div>
                            <div className="flex justify-between mt-1.5 text-[11px] tabular-nums">
                                <span className="font-semibold text-secondary">合計支出: ¥{totalBudgetData.total.toLocaleString()}</span>
                                <span className="font-medium text-text-muted">対象月数: {totalBudgetData.monthCount}ヶ月</span>
                            </div>
                        </div>

                        {/* Chart Section */}
                        <div className="bg-surface-highlight/50 rounded-lg p-3 border border-border flex flex-col">
                            <div className="flex justify-between items-center mb-2">
                                <h4 className="text-xs font-semibold text-text-main">累計支出内訳</h4>
                                <div className="flex gap-2 text-[10px] text-text-secondary">
                                    <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-sm bg-secondary"></div>累計実績</div>
                                </div>
                            </div>
                            <div className="relative" style={{ height: `${Math.max(100, totalBudgetData.chartData.labels.length * 25)}px` }}>
                                <Bar data={totalBudgetData.chartData} options={chartOptions} />
                            </div>
                        </div>
                    </>
                ) : (
                    <>
                        {/* Tax Prediction Header */}
                        <div>
                            <div className="flex justify-between items-end mb-1">
                                <span className="text-xs font-medium text-text-muted">年間納税予測額 ({taxData.calculationYear}年)</span>
                                <div className="text-right">
                                    <div className="text-xl font-bold text-text-main">
                                        <span className="text-xs mr-1">約</span>
                                        {Math.round(taxData.totalTax).toLocaleString()}円
                                    </div>
                                </div>
                            </div>
                            <div className="relative h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden flex">
                                {taxData.chartData.datasets[0].data.map((val, idx) => (
                                    <div
                                        key={idx}
                                        style={{ width: `${(val / taxData.totalTax) * 100}%`, backgroundColor: taxData.chartData.datasets[0].backgroundColor[idx] }}
                                        className="h-full"
                                    />
                                ))}
                            </div>
                            <div className="flex justify-between mt-1 text-[10px]">
                                <span className="font-bold text-blue-500">
                                    {businessType === 'corporation' ? '法人税' : '所得税'}: {
                                        Math.round(businessType === 'corporation' ? ((taxData.breakdown as any).corporateTax || 0) : ((taxData.breakdown as any).incomeTax || 0)).toLocaleString()
                                    }円
                                </span>
                                <span className="font-bold text-text-muted">月平均: {Math.round(taxData.monthlyTaxAru).toLocaleString()}円</span>
                            </div>
                        </div>

                        {/* Tax Breakdown Detail */}
                        <div className="bg-surface-highlight/30 rounded-xl p-3 border border-border/50 flex flex-col">
                            <h4 className="text-[10px] font-bold text-text-main mb-2">税目別内訳（着地予想）</h4>
                            <div className="space-y-2.5">
                                {businessType === 'corporation' ? (
                                    // Corporate Tax Breakdown
                                    [
                                        { label: '法人税', value: (taxData.breakdown as any).corporateTax || 0, color: 'bg-blue-500' },
                                        { label: '法人住民税', value: taxData.breakdown.residentTax, color: 'bg-emerald-500' },
                                        { label: '法人事業税', value: taxData.breakdown.businessTax, color: 'bg-amber-500' },
                                    ].map((item, i) => (
                                        <div key={i} className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <div className={`w-1.5 h-1.5 rounded-full ${item.color}`} />
                                                <span className="text-xs text-text-main">{item.label}</span>
                                            </div>
                                            <span className="text-xs font-bold text-text-main">{Math.round(item.value).toLocaleString()}円</span>
                                        </div>
                                    ))
                                ) : (
                                    // Individual Tax Breakdown
                                    [
                                        { label: '所得税', value: (taxData.breakdown as any).incomeTax, color: 'bg-blue-500' },
                                        { label: '住民税', value: taxData.breakdown.residentTax, color: 'bg-emerald-500' },
                                        { label: '個人事業税', value: taxData.breakdown.businessTax, color: 'bg-amber-500' },
                                        { label: '国民健康保険', value: (taxData.breakdown as any).healthInsurance, color: 'bg-purple-500' },
                                    ].map((item, i) => (
                                        <div key={i} className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <div className={`w-1.5 h-1.5 rounded-full ${item.color}`} />
                                                <span className="text-xs text-text-main">{item.label}</span>
                                            </div>
                                            <span className="text-xs font-bold text-text-main">{Math.round(item.value).toLocaleString()}円</span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </>
                )}

                {/* Insight & Link */}
                <div className="bg-surface-highlight/50 rounded-lg p-2.5 flex items-center justify-between gap-3 border border-border/50">
                    <div className="flex items-center gap-2 min-w-0">
                        {activeTab === 'month' ? (
                            budgetData.projected > budget ? (
                                <Search className="w-4 h-4 text-red-500 shrink-0" />
                            ) : (
                                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                            )
                        ) : activeTab === 'total' ? (
                            totalBudgetData.progress > 90 ? (
                                <TrendingDown className="w-4 h-4 text-red-500 shrink-0" />
                            ) : (
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            )
                        ) : (
                            <Info className="w-4 h-4 text-primary shrink-0" />
                        )}
                        <div className="flex flex-col min-w-0">
                            <p className="text-[10px] text-text-main truncate font-bold">
                                {activeTab === 'month' ? (
                                    budgetData.projected > budget ? "予算超過に注意が必要です" : "予算内で推移しています"
                                ) : activeTab === 'total' ? (
                                    totalBudgetData.progress > 100 ? "累計予算を超過しています" : `${totalBudgetData.monthCount}ヶ月間の累計予算内です`
                                ) : (
                                    `利益: ${Math.round(taxData.ytdProfit).toLocaleString()}円から算出`
                                )}
                            </p>
                            <p className="text-[9px] text-text-muted truncate">
                                {activeTab === 'month' ? (
                                    budgetData.topCategory && `最大支出: ${budgetData.topCategory.name}`
                                ) : activeTab === 'total' ? (
                                    totalBudgetData.topCategory && `累計最大支出: ${totalBudgetData.topCategory.name}`
                                ) : (
                                    `${taxData.calculationYear}年 納税予測: 約${Math.round(taxData.totalTax).toLocaleString()}円`
                                )}
                            </p>
                        </div>
                    </div>
                    <Link
                        to={activeTab === 'month' ? "/budget-analysis" : activeTab === 'total' ? "/cumulative-analysis" : "/tax-report"}
                        className="flex items-center gap-1 text-[10px] text-primary font-bold hover:underline whitespace-nowrap"
                    >
                        詳細 <ArrowRight className="w-3 h-3" />
                    </Link>
                </div>
            </div>
            {/* Real-time sync indicator */}
            {(receipts.length > 0) && (
                <div className="absolute top-0 right-10 flex items-center gap-1 text-[8px] text-text-muted mt-5 animate-pulse">
                    <Sparkles className="w-2.5 h-2.5 text-primary" />
                    <span>リアルタイム同期中</span>
                </div>
            )}
        </div>
    );
};

export default BudgetControlCard;
