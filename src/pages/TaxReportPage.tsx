import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTransactions } from '../hooks/useTransactions';
import { useAuth } from '../hooks/useAuth';
import { useBusinessTypeContext } from '../context/BusinessTypeContext';
import { useFiscalYear } from '../context/FiscalYearContext';
import { useTaxCalculation } from '../hooks/useTaxCalculation';
import { useCorporateTaxCalculation } from '../hooks/useCorporateTaxCalculation';
import { ArrowLeft, Download, Info } from 'lucide-react';
import {
    Chart as ChartJS,
    ArcElement,
    Tooltip,
    Legend
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import type { BlueReturnFilingOptions } from '../types/taxReturnInput';

ChartJS.register(
    ArcElement,
    Tooltip,
    Legend
);

const TaxReportPage: React.FC = () => {
    const navigate = useNavigate();
    const { currentBusinessType } = useBusinessTypeContext();
    const { selectedYear: globalSelectedYear } = useFiscalYear();
    const { user } = useAuth();
    const { transactions } = useTransactions(user?.id, currentBusinessType?.business_type);

    // State for Blue Return Toggle (only relevant for individuals)
    const [enableBlueReturn, setEnableBlueReturn] = React.useState(false);
    const [blueReturnOptions, setBlueReturnOptions] = React.useState<BlueReturnFilingOptions>({
        uses_double_entry_bookkeeping: false,
        has_profit_and_loss_statement: false,
        has_balance_sheet: false,
        filing_by_due_date: false,
        uses_etax_or_electronic_books: false,
        selected_deduction: 100000,
    });

    // State for Selected Year (defaults to app fiscal year)
    const [selectedYear, setSelectedYear] = React.useState<number | undefined>(globalSelectedYear);

    React.useEffect(() => {
        setSelectedYear(globalSelectedYear);
    }, [globalSelectedYear]);

    const individualTaxData = useTaxCalculation(transactions, [], { enableBlueReturn, year: selectedYear, blueReturnOptions });
    const corporateTaxData = useCorporateTaxCalculation(transactions, [], { year: selectedYear });
    const isCorporation = currentBusinessType?.business_type === 'corporation';
    const taxData = isCorporation ? corporateTaxData : individualTaxData;

    const availableYears: number[] = useMemo(() => {
        const years: number[] = (taxData as any).selectableYears || [new Date().getFullYear(), new Date().getFullYear() - 1];
        const merged = Array.from(new Set([...years, taxData.calculationYear]));
        return merged.sort((a, b) => b - a);
    }, [taxData]);

    const handleBack = () => {
        if (window.history.length > 1) {
            navigate(-1);
        } else {
            navigate('/dashboard');
        }
    };

    const handleExportPdf = () => {
        window.print();
    };

    const taxRows = useMemo(() => {
        if (isCorporation) {
            return [
                { label: '法人税', value: (taxData.breakdown as any).corporateTax || 0, desc: '累進課税 (15% - 23.2%)', color: '#1d4ed8' },
                { label: '法人住民税', value: taxData.breakdown.residentTax, desc: '法人税割 + 均等割(7万円)', color: '#0d9488' },
                { label: '法人事業税', value: taxData.breakdown.businessTax, desc: '所得 × 税率 (約3.5% - 7%)', color: '#d97706' },
            ];
        }
        return [
            { label: '所得税', value: (taxData.breakdown as any).incomeTax || 0, desc: '累進課税 (5% - 45%)', color: '#1d4ed8' },
            { label: '住民税', value: taxData.breakdown.residentTax, desc: '一律 10%', color: '#0d9488' },
            { label: '個人事業税', value: taxData.breakdown.businessTax, desc: '業種により 3% - 5% (控除290万円)', color: '#d97706' },
            { label: '国民健康保険', value: (taxData.breakdown as any).healthInsurance || 0, desc: '所得割 + 均等割 (上限あり)', color: '#6366f1' },
        ];
    }, [isCorporation, taxData]);

    const chartData = useMemo(() => {
        const isZero = taxData.totalTax <= 0;
        if (isZero) {
            return {
                labels: ['納税・課税なし'],
                datasets: [{
                    data: [1],
                    backgroundColor: ['#cbd5e1'],
                    borderWidth: 0,
                }]
            };
        }

        return {
            labels: taxRows.map(r => r.label),
            datasets: [{
                data: taxRows.map(r => r.value),
                backgroundColor: taxRows.map(r => r.color),
                borderWidth: 0,
            }]
        };
    }, [taxData.totalTax, taxRows]);

    const chartOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: true,
        cutout: '72%',
        plugins: {
            legend: { display: false },
            tooltip: {
                callbacks: {
                    label: (context: any) => {
                        if (taxData.totalTax <= 0) return '納税予測額なし';
                        const label = context.label || '';
                        const value = context.raw || 0;
                        return `${label}: ¥${Math.round(value).toLocaleString()}`;
                    }
                }
            }
        }
    }), [taxData.totalTax]);

    const effectiveTaxRate = useMemo(() => {
        if (taxData.projectedAnnualProfit <= 0 || taxData.totalTax <= 0) return 0;
        return (taxData.totalTax / taxData.projectedAnnualProfit) * 100;
    }, [taxData.projectedAnnualProfit, taxData.totalTax]);

    return (
        <div className="space-y-3 sm:space-y-5">
            {/* Page Title Row + PDF Export Button */}
            <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
                    <button
                        type="button"
                        onClick={handleBack}
                        className="mt-0.5 inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border bg-surface text-text-secondary hover:text-text-main hover:bg-surface-highlight transition-colors shrink-0 active:scale-95"
                        title="前の画面へ戻る"
                        aria-label="前の画面へ戻る"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                        <h1 className="text-lg sm:text-2xl font-bold text-text-main tracking-tight leading-snug truncate">
                            納税予測レポート
                        </h1>
                        <p className="text-xs sm:text-sm text-text-muted mt-0.5 leading-relaxed">
                            {taxData.calculationYear}年度の推定納税額と税目別の内訳を確認できます
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleExportPdf}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-3 sm:px-3.5 bg-primary hover:bg-primary-hover text-white rounded-lg transition-colors text-xs sm:text-sm font-semibold shadow-xs whitespace-nowrap shrink-0 active:scale-[0.98]"
                >
                    <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span>PDF出力</span>
                </button>
            </div>

            {/* 4-Column Executive KPI Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                    <div className="text-[11px] sm:text-xs font-medium text-text-secondary mb-1 sm:mb-2">年間納税総額 (予測)</div>
                    <div className="text-base sm:text-2xl font-bold text-text-main tabular-nums tracking-tight truncate">
                        ¥{Math.round(taxData.totalTax).toLocaleString()}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1 tabular-nums">
                        {taxData.calculationYear}年度 概算
                    </div>
                </div>

                <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                    <div className="text-[11px] sm:text-xs font-medium text-text-secondary mb-1 sm:mb-2">月額積立目安</div>
                    <div className="text-base sm:text-2xl font-bold text-primary tabular-nums tracking-tight truncate">
                        ¥{Math.round(taxData.monthlyTaxAru).toLocaleString()}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1">
                        12ヶ月均等積立
                    </div>
                </div>

                <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                    <div className="text-[11px] sm:text-xs font-medium text-text-secondary mb-1 sm:mb-2">年間予想利益</div>
                    <div className="text-base sm:text-2xl font-bold text-text-main tabular-nums tracking-tight truncate">
                        ¥{Math.round(taxData.projectedAnnualProfit).toLocaleString()}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1">
                        {isCorporation ? '法人所得ベース' : '事業所得ベース'}
                    </div>
                </div>

                <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                    <div className="text-[11px] sm:text-xs font-medium text-text-secondary mb-1 sm:mb-2">
                        {isCorporation ? '実効負担率 (目安)' : '課税所得金額'}
                    </div>
                    <div className="text-base sm:text-2xl font-bold text-secondary tabular-nums tracking-tight truncate">
                        {isCorporation
                            ? `${effectiveTaxRate.toFixed(1)}%`
                            : `¥${Math.round((individualTaxData as any).taxableIncome || 0).toLocaleString()}`}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1 tabular-nums">
                        {isCorporation ? '納税総額 ÷ 予想利益' : `負担率目安 ${effectiveTaxRate.toFixed(1)}%`}
                    </div>
                </div>
            </section>

            {/* Summary Controls & Composition Chart */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
                <div className="lg:col-span-6 bg-surface p-3.5 sm:p-5 rounded-xl border border-border shadow-xs flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-3.5 sm:mb-4">
                        <div className="min-w-0">
                            <h2 className="text-sm sm:text-base font-semibold text-text-main tracking-tight">年間納税予測サマリー</h2>
                            <p className="text-[11px] sm:text-xs text-text-muted mt-0.5">対象年度や控除条件を切り替えて試算できます</p>
                        </div>
                        <select
                            aria-label="対象年度"
                            value={taxData.calculationYear}
                            onChange={(e) => setSelectedYear(Number(e.target.value))}
                            className="bg-surface-highlight border border-border text-text-main text-base sm:text-sm font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary px-2.5 py-2 sm:py-1.5 shrink-0 min-h-[44px] sm:min-h-[36px]"
                        >
                            {availableYears.map((year: number) => (
                                <option key={year} value={year}>{year}年度</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-3">
                        <div className="flex items-baseline justify-between gap-2 border-b border-border pb-2.5">
                            <span className="text-xs sm:text-sm text-text-secondary">年間納税総額 (予測)</span>
                            <span className="text-lg sm:text-2xl font-bold text-text-main tabular-nums">
                                ¥{Math.round(taxData.totalTax).toLocaleString()}
                            </span>
                        </div>
                        <div className="flex items-baseline justify-between gap-2 border-b border-border pb-2.5">
                            <span className="text-xs sm:text-sm text-text-secondary">月額積立目安</span>
                            <span className="text-lg sm:text-2xl font-bold text-primary tabular-nums">
                                ¥{Math.round(taxData.monthlyTaxAru).toLocaleString()}
                            </span>
                        </div>
                        <div className="flex items-baseline justify-between gap-2 pb-1">
                            <span className="text-xs sm:text-sm text-text-secondary">年間予想利益</span>
                            <span className="text-base sm:text-lg font-bold text-text-main tabular-nums">
                                ¥{Math.round(taxData.projectedAnnualProfit).toLocaleString()}
                            </span>
                        </div>

                        {/* Deduction Breakdown for Individuals */}
                        {!isCorporation && (
                            <div className="bg-surface-highlight border border-border p-3 sm:p-4 rounded-xl space-y-2.5 text-xs sm:text-sm mt-2">
                                <div className="flex justify-between items-center gap-2 text-text-secondary">
                                    <span>基礎控除</span>
                                    <span className="font-medium tabular-nums">
                                        -¥{((individualTaxData as any).deductions?.basicDeduction || 0).toLocaleString()}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center gap-2 text-text-secondary min-h-[36px]">
                                    <div className="flex items-center gap-2.5">
                                        <span>青色申告特別控除</span>
                                        <button
                                            type="button"
                                            role="switch"
                                            aria-checked={enableBlueReturn}
                                            aria-label="青色申告特別控除を適用"
                                            onClick={() => setEnableBlueReturn(!enableBlueReturn)}
                                            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary/40 active:scale-95 ${
                                                enableBlueReturn ? 'bg-primary' : 'bg-border-strong'
                                            }`}
                                        >
                                            <span
                                                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                                                    enableBlueReturn ? 'translate-x-5' : 'translate-x-0'
                                                }`}
                                            />
                                        </button>
                                    </div>
                                    <span className="font-medium tabular-nums shrink-0">
                                        -¥{((individualTaxData as any).deductions?.blueReturnDeduction || 0).toLocaleString()}
                                    </span>
                                </div>

                                {enableBlueReturn && (
                                    <div className="rounded-lg border border-border bg-surface p-3 space-y-3">
                                        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                                            <span className="text-xs font-medium text-text-secondary">青色控除の希望額</span>
                                            <select
                                                aria-label="青色控除の希望額"
                                                value={blueReturnOptions.selected_deduction}
                                                onChange={(event) => setBlueReturnOptions({
                                                    ...blueReturnOptions,
                                                    selected_deduction: Number(event.target.value) as 650000 | 550000 | 100000,
                                                })}
                                                className="rounded-lg border border-border bg-surface-highlight px-2.5 py-2 sm:py-1 text-base sm:text-xs font-medium text-text-main min-h-[44px] sm:min-h-[32px]"
                                            >
                                                <option value={100000}>10万円</option>
                                                <option value={550000}>55万円</option>
                                                <option value={650000}>65万円</option>
                                            </select>
                                        </div>
                                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                                            {[
                                                ['uses_double_entry_bookkeeping', '複式簿記'],
                                                ['has_profit_and_loss_statement', '損益計算書'],
                                                ['has_balance_sheet', '貸借対照表'],
                                                ['filing_by_due_date', '期限内申告'],
                                                ['uses_etax_or_electronic_books', 'e-Tax/電子帳簿'],
                                            ].map(([key, label]) => (
                                                <label
                                                    key={key}
                                                    className="flex items-center gap-2.5 text-xs text-text-secondary min-h-[40px] sm:min-h-[28px] px-1.5 rounded-md hover:bg-surface-highlight cursor-pointer select-none"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(blueReturnOptions[key as keyof BlueReturnFilingOptions])}
                                                        onChange={(event) => setBlueReturnOptions({
                                                            ...blueReturnOptions,
                                                            [key]: event.target.checked,
                                                        })}
                                                        className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                                                    />
                                                    <span>{label}</span>
                                                </label>
                                            ))}
                                        </div>
                                        {(individualTaxData as any).deductions?.blueReturnUnmetConditions?.length > 0 && (
                                            <p className="text-[11px] sm:text-xs text-warning leading-relaxed">
                                                条件未確認: {(individualTaxData as any).deductions.blueReturnUnmetConditions.join('、')}
                                            </p>
                                        )}
                                    </div>
                                )}

                                <div className="border-t border-border pt-2.5 flex justify-between items-center font-bold text-text-main">
                                    <span>課税所得金額</span>
                                    <span className="tabular-nums">
                                        ¥{Math.round((individualTaxData as any).taxableIncome || 0).toLocaleString()}
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Composition Chart */}
                <div className="lg:col-span-6 bg-surface p-3.5 sm:p-5 rounded-xl border border-border shadow-xs flex flex-col">
                    <div className="mb-3.5 sm:mb-4">
                        <h2 className="text-sm sm:text-base font-semibold text-text-main tracking-tight">税目別構成比</h2>
                        <p className="text-[11px] sm:text-xs text-text-muted mt-0.5">年間予測納税額に占める各税目の割合</p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-5 sm:gap-8 flex-1 py-2">
                        {/* Chart with Center Text */}
                        <div className="relative w-40 h-40 sm:w-48 sm:h-48 shrink-0">
                            <Doughnut data={chartData} options={chartOptions} />
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-[11px] text-text-muted">合計</span>
                                <span className="text-base sm:text-lg font-bold text-text-main tabular-nums">
                                    {Math.round(taxData.totalTax / 10000).toLocaleString()}
                                    <span className="text-[11px] font-normal text-text-muted ml-0.5">万円</span>
                                </span>
                            </div>
                        </div>

                        {/* Custom Legend */}
                        <div className="flex-1 w-full max-w-sm space-y-2.5 sm:space-y-3">
                            {taxData.totalTax <= 0 ? (
                                <div className="text-center sm:text-left text-xs sm:text-sm text-text-muted py-2">
                                    現在の条件では納税予測額はありません
                                </div>
                            ) : (
                                taxRows.map((row, i) => {
                                    const percentage = taxData.totalTax > 0 ? ((row.value / taxData.totalTax) * 100).toFixed(1) : '0.0';
                                    return (
                                        <div key={i} className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span
                                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                                    style={{ backgroundColor: row.color }}
                                                />
                                                <span className="text-xs sm:text-sm font-medium text-text-main truncate">{row.label}</span>
                                            </div>
                                            <div className="flex items-baseline gap-2.5 sm:gap-3 shrink-0 tabular-nums">
                                                <span className="text-[11px] sm:text-xs text-text-muted w-10 text-right">{percentage}%</span>
                                                <span className="text-xs sm:text-sm font-semibold text-text-main">
                                                    ¥{Math.round(row.value).toLocaleString()}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Detailed Breakdown */}
            <section className="bg-surface rounded-xl border border-border shadow-xs overflow-hidden">
                <div className="px-3.5 py-3 sm:px-5 sm:py-4 border-b border-border flex items-center justify-between gap-2">
                    <h2 className="text-sm sm:text-base font-semibold text-text-main tracking-tight">税目別詳細内訳</h2>
                    <span className="text-[11px] sm:text-xs text-text-muted tabular-nums">
                        計 ¥{Math.round(taxData.totalTax).toLocaleString()}
                    </span>
                </div>

                {/* モバイル: コンパクトカードリスト */}
                <div className="md:hidden divide-y divide-border">
                    {taxRows.map((row, i) => (
                        <div key={i} className="px-3.5 py-3">
                            <div className="flex items-baseline justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                    <span
                                        className="w-2 h-2 rounded-full shrink-0"
                                        style={{ backgroundColor: row.color }}
                                    />
                                    <span className="text-[13px] font-semibold text-text-main truncate">{row.label}</span>
                                </div>
                                <span className="text-sm font-bold text-text-main tabular-nums shrink-0">
                                    ¥{Math.round(row.value).toLocaleString()}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 mt-1 pl-4">
                                <span className="text-[11px] text-text-muted leading-snug">{row.desc}</span>
                                <span className="text-[11px] font-medium text-text-secondary tabular-nums shrink-0">
                                    {taxData.totalTax > 0 ? ((row.value / taxData.totalTax) * 100).toFixed(1) : '0.0'}%
                                </span>
                            </div>
                        </div>
                    ))}
                    <div className="px-3.5 py-3 bg-surface-highlight flex items-baseline justify-between gap-2">
                        <span className="text-[13px] font-bold text-text-main">合計</span>
                        <div className="text-right tabular-nums">
                            <span className="text-sm font-bold text-text-main">¥{Math.round(taxData.totalTax).toLocaleString()}</span>
                            <span className="text-[11px] text-text-muted ml-2">100%</span>
                        </div>
                    </div>
                </div>

                {/* デスクトップ: テーブル表示 */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-surface-highlight border-b border-border">
                            <tr>
                                <th className="px-5 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">税目</th>
                                <th className="px-5 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider text-right whitespace-nowrap">予測額</th>
                                <th className="px-5 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider text-right whitespace-nowrap">構成比</th>
                                <th className="px-5 py-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider whitespace-nowrap">備考</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {taxRows.map((row, i) => (
                                <tr key={i} className="hover:bg-surface-highlight transition-colors">
                                    <td className="px-5 py-3.5 text-sm font-semibold text-text-main whitespace-nowrap">
                                        <div className="flex items-center gap-2.5">
                                            <span
                                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                                style={{ backgroundColor: row.color }}
                                            />
                                            <span>{row.label}</span>
                                        </div>
                                    </td>
                                    <td className="px-5 py-3.5 text-sm font-bold text-text-main text-right whitespace-nowrap tabular-nums">
                                        ¥{Math.round(row.value).toLocaleString()}
                                    </td>
                                    <td className="px-5 py-3.5 text-sm text-text-secondary text-right whitespace-nowrap tabular-nums">
                                        {taxData.totalTax > 0 ? ((row.value / taxData.totalTax) * 100).toFixed(1) : '0.0'}%
                                    </td>
                                    <td className="px-5 py-3.5 text-xs text-text-muted">
                                        {row.desc}
                                    </td>
                                </tr>
                            ))}
                            <tr className="bg-surface-highlight font-bold">
                                <td className="px-5 py-3.5 text-sm text-text-main whitespace-nowrap">合計</td>
                                <td className="px-5 py-3.5 text-sm text-text-main text-right whitespace-nowrap tabular-nums">
                                    ¥{Math.round(taxData.totalTax).toLocaleString()}
                                </td>
                                <td className="px-5 py-3.5 text-sm text-text-main text-right whitespace-nowrap tabular-nums">100%</td>
                                <td className="px-5 py-3.5"></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Executive Note Card */}
            <section className="bg-surface border border-border rounded-xl p-3.5 sm:p-5 shadow-xs">
                <div className="flex items-start gap-2.5 sm:gap-3">
                    <Info className="w-4 h-4 sm:w-5 sm:h-5 text-primary shrink-0 mt-0.5" />
                    <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-primary uppercase tracking-wider mb-1">
                            NOTE · 納税予測についての注記
                        </div>
                        <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                            この予測は現在の月次利益を年間換算した概算値です。実際の納税額は、確定申告時の各種控除（青色申告特別控除・基礎控除・扶養控除など）や経費の計上状況により変動します。正確な計算が必要な場合は税理士にご相談ください。
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default TaxReportPage;
