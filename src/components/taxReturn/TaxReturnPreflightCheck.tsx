import React, { useMemo } from 'react';
import {
    AlertTriangle,
    CheckCircle2,
    ExternalLink,
    FileText,
    Info,
    ListChecks,
    ShieldCheck,
} from 'lucide-react';
import type { TaxReturnInputData } from '../../types/taxReturnInput';
import type { Transaction } from '../../types/transaction';
import {
    buildPersonalTaxReturnSummary,
    formatCurrency,
    type PreflightIssue,
} from '../../services/personalTaxReturnCalculationService';

interface TaxReturnPreflightCheckProps {
    data: TaxReturnInputData;
    transactions: Transaction[];
    onChange: (updates: Partial<TaxReturnInputData>) => void;
}

const blueConditionLabels = [
    ['uses_double_entry_bookkeeping', '複式簿記で記帳している'],
    ['has_profit_and_loss_statement', '損益計算書を作成できる'],
    ['has_balance_sheet', '貸借対照表を作成できる'],
    ['filing_by_due_date', '期限内に申告する予定がある'],
    ['uses_etax_or_electronic_books', 'e-Tax送信または電子帳簿保存に対応している'],
] as const;

export const TaxReturnPreflightCheck: React.FC<TaxReturnPreflightCheckProps> = ({
    data,
    transactions,
    onChange,
}) => {
    const summary = useMemo(
        () => buildPersonalTaxReturnSummary(data, transactions, true),
        [data, transactions]
    );

    const errorCount = summary.issues.filter((issue) => issue.severity === 'error').length;
    const warningCount = summary.issues.filter((issue) => issue.severity === 'warning').length;
    const displayedIssues = useMemo(() => {
        const severityOrder: Record<PreflightIssue['severity'], number> = {
            error: 0,
            warning: 1,
            info: 2,
        };

        return summary.issues
            .map((issue, index) => ({ issue, index }))
            .sort((a, b) => severityOrder[a.issue.severity] - severityOrder[b.issue.severity] || a.index - b.index)
            .map(({ issue }) => issue);
    }, [summary.issues]);

    const updateBlueOptions = (updates: Partial<TaxReturnInputData['blue_return_options']>) => {
        onChange({
            blue_return_options: {
                ...data.blue_return_options,
                ...updates,
            },
        });
    };

    const applyCalculatedBasicDeduction = () => {
        onChange({
            deductions: {
                ...data.deductions,
                basic: summary.basicDeduction,
            },
        });
    };

    return (
        <div className="space-y-6">
            <div className="border border-border rounded-lg bg-surface p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                        <div className="rounded-lg bg-primary/10 p-2 text-primary">
                            <ShieldCheck className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-text-main">申告前チェック</h3>
                            <p className="mt-1 text-sm text-text-muted">
                                売上、経費、所得、控除、PDF出力に使う金額の整合性を確認します。
                            </p>
                        </div>
                    </div>
                    <div className="flex gap-2 text-xs font-medium">
                        <span className="rounded-full bg-red-500/10 px-2.5 py-1 text-red-600">
                            エラー {errorCount}
                        </span>
                        <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-amber-600">
                            警告 {warningCount}
                        </span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                <SummaryTile label="事業収入" value={summary.revenue} />
                <SummaryTile label="必要経費" value={summary.expenses} />
                <SummaryTile label="青色控除後の事業所得" value={summary.businessIncome} />
                <SummaryTile label="課税所得" value={summary.taxableIncome} />
                <SummaryTile label="所得税" value={summary.incomeTax} />
                <SummaryTile label="復興特別所得税" value={summary.reconstructionTax} />
                <SummaryTile label="源泉徴収税額" value={summary.withholdingTax} />
                <SummaryTile
                    label={summary.refundableTax > 0 ? '還付見込み' : '納付見込み'}
                    value={summary.refundableTax > 0 ? summary.refundableTax : summary.payableTax}
                    tone={summary.refundableTax > 0 ? 'good' : 'default'}
                />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <section className="border border-border rounded-lg bg-surface p-4">
                    <div className="mb-3 flex items-center justify-between">
                        <h4 className="font-semibold text-text-main">所得計算の流れ</h4>
                        {data.deductions.basic !== summary.basicDeduction && (
                            <button
                                type="button"
                                onClick={applyCalculatedBasicDeduction}
                                className="rounded-lg border border-primary/30 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10"
                            >
                                基礎控除を反映
                            </button>
                        )}
                    </div>
                    <div className="space-y-2 text-sm">
                        <CalculationRow label="事業収入" value={summary.revenue} />
                        <CalculationRow label="必要経費" value={-summary.expenses} />
                        <CalculationRow label="青色申告特別控除" value={-summary.blueReturnDeduction} />
                        <CalculationRow label="事業所得" value={summary.businessIncome} strong />
                        <CalculationRow label="その他所得" value={summary.otherIncome} />
                        <CalculationRow label="所得控除合計" value={-summary.totalDeductions} />
                        <CalculationRow label="課税所得" value={summary.taxableIncome} strong />
                    </div>
                </section>

                <section className="border border-border rounded-lg bg-surface p-4">
                    <h4 className="mb-3 font-semibold text-text-main">経費の科目別集計</h4>
                    {summary.expensesByCategory.length === 0 ? (
                        <p className="text-sm text-text-muted">対象年度の経費取引がありません。</p>
                    ) : (
                        <div className="max-h-64 space-y-2 overflow-auto pr-1">
                            {summary.expensesByCategory.map((item) => (
                                <div key={item.category} className="flex items-center justify-between gap-3 text-sm">
                                    <span className="min-w-0 truncate text-text-muted">{item.category}</span>
                                    <span className="whitespace-nowrap font-medium text-text-main">
                                        {formatCurrency(item.amount)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            <section className="border border-border rounded-lg bg-surface p-4">
                <div className="mb-4 flex items-start gap-3">
                    <div className="rounded-lg bg-blue-500/10 p-2 text-blue-600">
                        <ListChecks className="h-5 w-5" />
                    </div>
                    <div>
                        <h4 className="font-semibold text-text-main">青色申告特別控除の条件</h4>
                        <p className="mt-1 text-sm text-text-muted">
                            希望する控除額を選び、満たしている条件にチェックしてください。条件不足の場合はPDF計算額を自動的に下げます。
                        </p>
                    </div>
                </div>

                <div className="mb-4 grid grid-cols-3 gap-2">
                    {[650000, 550000, 100000].map((amount) => (
                        <button
                            key={amount}
                            type="button"
                            onClick={() => updateBlueOptions({ selected_deduction: amount as 650000 | 550000 | 100000 })}
                            className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                                data.blue_return_options.selected_deduction === amount
                                    ? 'border-primary bg-primary/10 text-primary'
                                    : 'border-border text-text-muted hover:bg-surface-hover'
                            }`}
                        >
                            {formatCurrency(amount)}
                        </button>
                    ))}
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {blueConditionLabels.map(([key, label]) => (
                        <label
                            key={key}
                            className="flex items-center gap-3 rounded-lg border border-border px-3 py-2 text-sm text-text-main"
                        >
                            <input
                                type="checkbox"
                                checked={Boolean(data.blue_return_options[key])}
                                onChange={(event) => updateBlueOptions({ [key]: event.target.checked })}
                                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                            />
                            <span>{label}</span>
                        </label>
                    ))}
                </div>

                <div className="mt-4 rounded-lg border border-border bg-background p-3 text-sm">
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-text-muted">実際に計算へ反映する控除額</span>
                        <span className="font-bold text-text-main">{formatCurrency(summary.blueReturnDeduction)}</span>
                    </div>
                    <p className="mt-2 text-xs text-text-muted">
                        希望額 {formatCurrency(summary.requestedBlueReturnDeduction)} / 条件上の上限 {formatCurrency(summary.eligibleBlueReturnDeduction)}
                    </p>
                </div>
            </section>

            <section className="border border-border rounded-lg bg-surface p-4">
                <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h4 className="font-semibold text-text-main">確認事項</h4>
                        <p className="text-xs text-text-muted">
                            PDF出力前に見直したい差分や未入力項目を整理しています。
                        </p>
                    </div>
                    {summary.issues.length > 0 && (
                        <span className="text-xs font-medium text-text-muted">
                            {summary.issues.length}件
                        </span>
                    )}
                </div>
                {summary.issues.length === 0 ? (
                    <div className="flex items-start gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600" />
                        <div>
                            <p className="font-medium text-text-main">大きな不整合は見つかりませんでした</p>
                            <p className="mt-1 text-sm text-text-muted">
                                最終提出前に、国税庁の確定申告書等作成コーナーで正式な税額と必要書類を確認してください。
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="divide-y divide-border rounded-lg border border-border">
                        {displayedIssues.map((issue, index) => (
                            <IssueItem key={`${issue.title}-${index}`} issue={issue} />
                        ))}
                    </div>
                )}
            </section>

            <section className="border border-border rounded-lg bg-surface p-4">
                <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                        <div className="rounded-lg bg-primary/10 p-2 text-primary">
                            <FileText className="h-5 w-5" />
                        </div>
                        <div>
                            <h4 className="font-semibold text-text-main">作成コーナー転記サマリー</h4>
                            <p className="mt-1 text-sm text-text-muted">
                                国税庁 確定申告書等作成コーナーへ入力する順番で主要項目を並べています。
                            </p>
                        </div>
                    </div>
                    <a
                        href="https://www.keisan.nta.go.jp/"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-text-main hover:bg-surface-hover"
                    >
                        作成コーナー
                        <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {summary.transferSummary.map((section) => (
                        <div key={section.title} className="rounded-lg border border-border bg-background p-3">
                            <h5 className="mb-2 text-sm font-semibold text-text-main">{section.title}</h5>
                            <div className="space-y-2">
                                {section.rows.map((row) => (
                                    <div key={row.label} className="flex items-start justify-between gap-3 text-sm">
                                        <span className="text-text-muted">{row.label}</span>
                                        <span className="whitespace-nowrap font-medium text-text-main">{row.value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-4 text-amber-800">
                <div className="flex items-start gap-3">
                    <Info className="mt-0.5 h-5 w-5 flex-shrink-0" />
                    <div>
                        <p className="font-medium">PDF出力は確認用です</p>
                        <p className="mt-1 text-sm">
                            このアプリのPDFは入力内容の確認と下書き用途です。正式提出は e-Tax または国税庁の確定申告書等作成コーナーで作成・確認してください。
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
};

const SummaryTile: React.FC<{
    label: string;
    value: number;
    tone?: 'default' | 'good';
}> = ({ label, value, tone = 'default' }) => (
    <div className="border border-border rounded-lg bg-surface p-4">
        <p className="text-xs font-medium text-text-muted">{label}</p>
        <p className={`mt-2 text-lg font-bold ${tone === 'good' ? 'text-emerald-600' : 'text-text-main'}`}>
            {formatCurrency(value)}
        </p>
    </div>
);

const CalculationRow: React.FC<{
    label: string;
    value: number;
    strong?: boolean;
}> = ({ label, value, strong }) => (
    <div className={`flex items-center justify-between gap-3 ${strong ? 'border-t border-border pt-2' : ''}`}>
        <span className={strong ? 'font-semibold text-text-main' : 'text-text-muted'}>{label}</span>
        <span className={`whitespace-nowrap ${strong ? 'font-bold text-text-main' : 'font-medium text-text-main'}`}>
            {formatCurrency(value)}
        </span>
    </div>
);

const IssueItem: React.FC<{ issue: PreflightIssue }> = ({ issue }) => {
    const styles = {
        error: {
            icon: AlertTriangle,
            accent: 'border-l-red-500',
            iconClassName: 'text-red-600 bg-red-500/10',
            badgeClassName: 'bg-red-500/10 text-red-700',
            label: '重要',
        },
        warning: {
            icon: AlertTriangle,
            accent: 'border-l-amber-500',
            iconClassName: 'text-amber-600 bg-amber-500/10',
            badgeClassName: 'bg-amber-500/10 text-amber-700',
            label: '確認',
        },
        info: {
            icon: Info,
            accent: 'border-l-blue-500',
            iconClassName: 'text-blue-600 bg-blue-500/10',
            badgeClassName: 'bg-blue-500/10 text-blue-700',
            label: '参考',
        },
    }[issue.severity];
    const Icon = styles.icon;

    return (
        <div className={`border-l-2 bg-surface px-4 py-3 ${styles.accent}`}>
            <div className="flex items-start gap-3">
                <div className={`mt-0.5 rounded-md p-1.5 ${styles.iconClassName}`}>
                    <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <p className="font-medium text-text-main">{issue.title}</p>
                        <span className={`w-fit rounded-full px-2 py-0.5 text-[11px] font-medium ${styles.badgeClassName}`}>
                            {styles.label}
                        </span>
                    </div>
                    <p className="mt-1 text-sm leading-6 text-text-muted">{issue.detail}</p>
                    <p className="mt-2 text-sm font-medium text-text-muted">{issue.action}</p>
                </div>
            </div>
        </div>
    );
};
