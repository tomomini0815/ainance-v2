import React, { useState, useEffect } from 'react';
import { TaxReturnInputData, initialTaxReturnInputData } from '../../types/taxReturnInput';
import { TaxReturnInputService } from '../../services/TaxReturnInputService';
import { TaxReturnTable1Input } from './TaxReturnTable1Input';
import { TaxReturnTable2Input } from './TaxReturnTable2Input';
import { BlueReturnInput } from './BlueReturnInput';
import { TaxReturnPreflightCheck } from './TaxReturnPreflightCheck';
import { Save, RefreshCw, FileText, Activity, CreditCard, Download, Wrench, Eye, Upload, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTransactions } from '../../hooks/useTransactions';
import { useAuth } from '../../hooks/useAuth';
import toast from 'react-hot-toast';
import { generateFilledTaxForm, downloadPDF } from '../../services/pdfAutoFillService';
import { buildTaxFormData } from '../../services/personalTaxReturnCalculationService';

import { useBusinessTypeContext } from '../../context/BusinessTypeContext';
import { useFiscalYear } from '../../context/FiscalYearContext';

export const TaxReturnInputForm: React.FC = () => {
    const [data, setData] = useState<TaxReturnInputData>(initialTaxReturnInputData);
    const [activeTab, setActiveTab] = useState<'check' | 'table1' | 'table2' | 'blue'>('check');
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const [showPreviewModal, setShowPreviewModal] = useState(false);
    const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
    const { user } = useAuth();
    const { currentBusinessType } = useBusinessTypeContext();
    const { selectedYear } = useFiscalYear();
    const { transactions } = useTransactions(user?.id, currentBusinessType?.business_type || 'individual');

    // データ読み込み
    useEffect(() => {
        setData(prev => {
            if (prev.fiscalYear !== selectedYear && hasUnsavedChanges) {
                TaxReturnInputService.saveData(prev);
            }
            return TaxReturnInputService.getData(selectedYear);
        });
        setHasUnsavedChanges(false);
        setSaveStatus('idle');
    }, [selectedYear]);

    // 変更ハンドラ wrapper
    const handleDataChange = (updates: Partial<TaxReturnInputData>) => {
        setData(prev => ({ ...prev, ...updates }));
        setHasUnsavedChanges(true);
        setSaveStatus('idle');
    };

    // 取引データからのインポート処理
    const handleImportFromTransactions = () => {
        if (!transactions || transactions.length === 0) {
            toast.error('取り込む取引データがありません');
            return;
        }

        if (!window.confirm('現在入力されているデータに、取引データから集計した値を加算・上書きしますか？\n（手動修正した内容は上書きされる可能性があります）')) {
            return;
        }

        try {
            const calculatedData = TaxReturnInputService.calculateDataFromTransactions(transactions, data.fiscalYear);
            setData(prev => {
                const newData = { ...prev };
                if (calculatedData.income) {
                    newData.income = { ...newData.income, ...calculatedData.income };
                }
                if (calculatedData.deductions) {
                    const newDeductions = { ...newData.deductions };
                    (Object.keys(calculatedData.deductions) as Array<keyof typeof calculatedData.deductions>).forEach(key => {
                        const val = calculatedData.deductions![key];
                        if (val > 0) {
                            newDeductions[key] = val;
                        }
                    });
                    newData.deductions = newDeductions;
                }

                // 第二表データの転記
                if (calculatedData.withholding_tax_details && calculatedData.withholding_tax_details.length > 0) {
                    newData.withholding_tax_details = [
                        ...newData.withholding_tax_details,
                        ...calculatedData.withholding_tax_details
                    ];
                }

                if (calculatedData.insurance_premium_details) {
                    newData.insurance_premium_details = {
                        social_insurance: [
                            ...newData.insurance_premium_details.social_insurance,
                            ...(calculatedData.insurance_premium_details.social_insurance || [])
                        ],
                        life_insurance: [
                            ...newData.insurance_premium_details.life_insurance,
                            ...(calculatedData.insurance_premium_details.life_insurance || [])
                        ],
                        earthquake_insurance: [
                            ...newData.insurance_premium_details.earthquake_insurance,
                            ...(calculatedData.insurance_premium_details.earthquake_insurance || [])
                        ]
                    };
                }

                return newData;
            });
            setHasUnsavedChanges(true);
            toast.success('取引データを転記しました（第二表の詳細含む）');
        } catch (error) {
            console.error('Import failed:', error);
            toast.error('データの転記に失敗しました');
        }
    };

    // 保存処理
    const handleSave = () => {
        setSaveStatus('saving');
        setTimeout(() => {
            TaxReturnInputService.saveData(data);
            setHasUnsavedChanges(false);
            setSaveStatus('saved');
            setTimeout(() => setSaveStatus('idle'), 2000);
        }, 500);
    };

    // TaxFormData変換ヘルパー
    const createTaxFormData = (isBlueReturn: boolean = false) => {
        return buildTaxFormData(data, transactions, isBlueReturn, {
            name: currentBusinessType?.representative_name || user?.name || '',
            address: currentBusinessType?.address || '',
            phone: currentBusinessType?.phone || '',
            tradeName: currentBusinessType?.company_name || '',
        });
    };

    // PDF出力 - 確定申告書B
    const handleDownloadTaxReturnPDF = async () => {
        setIsGeneratingPdf(true);
        try {
            const taxFormData = createTaxFormData(false);
            const { pdfBytes, filename } = await generateFilledTaxForm('tax_return_b', taxFormData);
            downloadPDF(pdfBytes, filename);
            toast.success('確定申告書Bを出力しました');
        } catch (error: any) {
            console.error('PDF generation failed', error);
            toast.error(error.message || 'PDF出力に失敗しました');
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    // PDF出力 - 青色申告決算書
    const handleDownloadBlueReturnPDF = async () => {
        setIsGeneratingPdf(true);
        try {
            const taxFormData = createTaxFormData(true);
            const { pdfBytes, filename } = await generateFilledTaxForm('blue_return', taxFormData);
            downloadPDF(pdfBytes, filename);
            toast.success('青色申告決算書を出力しました');
        } catch (error: any) {
            console.error('PDF generation failed', error);
            toast.error(error.message || 'PDF出力に失敗しました');
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    // PDF出力 - 所得の内訳書
    const handleDownloadIncomeStatementPDF = async () => {
        setIsGeneratingPdf(true);
        try {
            const taxFormData = createTaxFormData(false);
            const { pdfBytes, filename } = await generateFilledTaxForm('income_statement', taxFormData);
            downloadPDF(pdfBytes, filename);
            toast.success('所得の内訳書を出力しました');
        } catch (error: any) {
            console.error('PDF generation failed', error);
            toast.error(error.message || 'PDF出力に失敗しました');
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    // PDF出力 - 公式テンプレート直接ダウンロード（転記機能なし）
    const handleDownloadOfficialTemplate = async (templatePath: string, displayName: string) => {
        setIsGeneratingPdf(true);
        try {
            const response = await fetch(templatePath);
            if (!response.ok) {
                throw new Error(`テンプレートの読み込みに失敗: ${response.statusText}`);
            }
            const pdfBytes = await response.arrayBuffer();
            downloadPDF(new Uint8Array(pdfBytes), `${displayName}_${data.fiscalYear}年度.pdf`);
            toast.success(`${displayName}を出力しました`);
        } catch (error: any) {
            console.error('PDF download failed', error);
            toast.error(error.message || 'PDF出力に失敗しました');
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    // 個人税PDF出力項目リスト
    const personalPdfItems = [
        {
            id: 'kakutei_1_2',
            name: '確定申告書 第一表・第二表',
            handler: handleDownloadTaxReturnPDF,
            hasAutoFill: true
        },
        {
            id: 'aoiro_kessan',
            name: '青色申告決算書',
            handler: handleDownloadBlueReturnPDF,
            hasAutoFill: true
        },
        {
            id: 'syotoku_aoiro',
            name: '所得税青色申告',
            handler: () => handleDownloadOfficialTemplate('/templates/syotokuaoiro.pdf', '所得税青色申告'),
            hasAutoFill: false
        },
        {
            id: 'uchiwake',
            name: '所得の内訳書',
            handler: handleDownloadIncomeStatementPDF,
            hasAutoFill: true
        },
    ];

    // プレビュー
    const handlePreviewPDF = async () => {
        setIsGeneratingPdf(true);
        try {
            const taxFormData = createTaxFormData(false);
            const { pdfBytes } = await generateFilledTaxForm('tax_return_b', taxFormData);
            const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            setPreviewBlobUrl(url);
            setShowPreviewModal(true);
        } catch (error) {
            console.error('PDF preview failed', error);
            toast.error('プレビューの作成に失敗しました');
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    const closePreviewModal = () => {
        setShowPreviewModal(false);
        if (previewBlobUrl) {
            window.URL.revokeObjectURL(previewBlobUrl);
            setPreviewBlobUrl(null);
        }
    };

    const tabDetails = {
        check: {
            label: '申告前チェック',
            title: '申告前チェック',
            description: '申告書の出力前に、未入力項目や整合性の確認を行います。',
        },
        table1: {
            label: '第一表（収入・控除）',
            title: '確定申告書 第一表（収入金額・所得金額・所得控除）',
            description: '事業収入・給与収入や各種所得控除・税額計算の項目を編集します。',
        },
        table2: {
            label: '第二表（内訳・詳細）',
            title: '確定申告書 第二表（所得の内訳・控除の詳細）',
            description: '所得の内訳、社会保険料・生命保険料控除、配偶者・扶養親族の詳細を入力します。',
        },
        blue: {
            label: '青色申告決算書（収支・B/S）',
            title: '青色申告決算書（損益計算書・貸借対照表）',
            description: '青色申告特別控除の適用に必要な損益計算書と貸借対照表の項目を編集します。',
        },
    };

    return (
        <div className="bg-background min-h-dvh">
            <div className="max-w-[1280px] mx-auto px-0 sm:px-2 py-1 sm:py-2 space-y-3">
                {/* 3つのクイックアクションボタン（モバイルのみ上部表示） */}
                <div className="grid grid-cols-3 gap-1.5 md:hidden">
                    <button
                        type="button"
                        onClick={handleImportFromTransactions}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-2 bg-surface border border-border hover:bg-surface-highlight text-text-main rounded-lg text-xs font-medium transition-colors whitespace-nowrap active:scale-[0.98]"
                    >
                        <Upload className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="truncate">データ転記</span>
                    </button>
                    <button
                        type="button"
                        onClick={handlePreviewPDF}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-2 bg-surface border border-border hover:bg-surface-highlight text-text-main rounded-lg text-xs font-medium transition-colors whitespace-nowrap active:scale-[0.98]"
                    >
                        <Eye className="w-3.5 h-3.5 text-text-secondary shrink-0" />
                        <span className="truncate">プレビュー</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={saveStatus === 'saving'}
                        className={`inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap active:scale-[0.98] ${hasUnsavedChanges
                            ? 'bg-primary text-white hover:bg-primary-hover shadow-xs'
                            : 'bg-surface border border-border text-text-muted hover:bg-surface-highlight'
                            }`}
                    >
                        {saveStatus === 'saving' ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                            <Save className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{saveStatus === 'saved' ? '保存済' : '保存'}</span>
                    </button>
                </div>

                {/* 下線タブ＆フォーム一体化カード */}
                <div className="bg-surface rounded-xl shadow-xs border border-border overflow-hidden">
                    {/* 下線タブ（横スクロール専用・縦ブレ防止） */}
                    <div className="border-b border-border bg-surface-highlight/40 overflow-x-auto overflow-y-hidden touch-pan-x overscroll-x-contain scrollbar-hide">
                        <nav className="flex items-stretch space-x-4 sm:space-x-6 px-3 sm:px-5 min-w-max">
                            {Object.entries(tabDetails).map(([id, detail]) => {
                                const isActive = activeTab === id;
                                const match = detail.label.match(/^(.+?)([（(].+[）)])$/);
                                const mainLabel = match ? match[1] : detail.label;
                                const subLabel = match ? match[2].replace(/[（()）]/g, '') : null;

                                return (
                                    <button
                                        key={id}
                                        type="button"
                                        onClick={() => setActiveTab(id as any)}
                                        className={`shrink-0 flex flex-col items-center justify-center min-h-[48px] py-2 sm:py-2.5 px-1 border-b-2 transition-colors whitespace-nowrap ${isActive
                                            ? 'border-primary text-primary font-semibold'
                                            : 'border-transparent text-text-muted hover:text-text-main font-medium'
                                            }`}
                                    >
                                        <span className="text-xs sm:text-sm tracking-tight">{mainLabel}</span>
                                        {subLabel && (
                                            <span className="text-[10px] opacity-80 mt-0.5">
                                                {subLabel}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </nav>
                    </div>

                    {/* Main Content Area with Compact Sidebar */}
                    <div className="flex flex-col lg:flex-row">
                        {/* Form Content */}
                        <div className="flex-1 p-3 sm:p-5 min-w-0">
                            {/* Dynamic Document Title & Description */}
                            <div className="mb-3.5 pb-3 border-b border-border">
                                <h2 className="text-base sm:text-xl font-bold text-text-main">
                                    {tabDetails[activeTab].title}
                                </h2>
                                <p className="text-xs sm:text-sm text-text-muted mt-1 leading-relaxed">
                                    {tabDetails[activeTab].description}
                                </p>
                            </div>
                            {activeTab === 'check' && (
                                <TaxReturnPreflightCheck data={data} transactions={transactions} onChange={handleDataChange} />
                            )}
                            {activeTab === 'table1' && (
                                <TaxReturnTable1Input data={data} onChange={handleDataChange} />
                            )}
                            {activeTab === 'table2' && (
                                <TaxReturnTable2Input data={data} onChange={handleDataChange} />
                            )}
                            {activeTab === 'blue' && (
                                <BlueReturnInput data={data} onChange={handleDataChange} />
                            )}
                        </div>

                        {/* Right Sidebar - Actions & PDF Export */}
                        <div className="w-full lg:w-64 border-t lg:border-t-0 lg:border-l border-border bg-surface-highlight/30">
                            <div className="p-3 sm:p-4 sticky top-0 space-y-4">
                                {/* アクションセクション（タブレット・PCのみサイドバーに統合） */}
                                <div className="hidden md:block">
                                    <div className="text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-2">
                                        アクション
                                    </div>
                                    <div className="grid grid-cols-3 lg:grid-cols-1 gap-2">
                                        <button
                                            type="button"
                                            onClick={handleImportFromTransactions}
                                            className="w-full h-9 px-2.5 lg:px-3 bg-surface border border-border text-text-main rounded-lg text-xs sm:text-sm font-medium hover:bg-surface-highlight transition-colors flex items-center justify-center gap-1.5 active:scale-[0.98] whitespace-nowrap"
                                        >
                                            <Upload className="w-3.5 h-3.5 text-primary shrink-0" />
                                            <span className="truncate">データ転記</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handlePreviewPDF}
                                            className="w-full h-9 px-2.5 lg:px-3 bg-surface border border-border text-text-main rounded-lg text-xs sm:text-sm font-medium hover:bg-surface-highlight transition-colors flex items-center justify-center gap-1.5 active:scale-[0.98] whitespace-nowrap"
                                        >
                                            <Eye className="w-3.5 h-3.5 text-text-secondary shrink-0" />
                                            <span className="truncate">プレビュー</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleSave}
                                            disabled={saveStatus === 'saving'}
                                            className={`w-full h-9 px-2.5 lg:px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 active:scale-[0.98] whitespace-nowrap ${hasUnsavedChanges
                                                ? 'bg-primary text-white hover:bg-primary-hover shadow-xs'
                                                : 'bg-surface border border-border text-text-main hover:bg-surface-highlight'
                                                }`}
                                        >
                                            {saveStatus === 'saving' ? (
                                                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                                            ) : (
                                                <Save className="w-3.5 h-3.5 shrink-0" />
                                            )}
                                            <span>{saveStatus === 'saved' ? '保存済' : '保存'}</span>
                                        </button>
                                    </div>
                                </div>

                                <div className="md:pt-3 md:border-t md:border-border">
                                    <div className="text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-2">
                                        確認用PDF出力
                                    </div>
                                    <div className="grid grid-cols-2 lg:grid-cols-1 gap-2 lg:gap-1.5">
                                        {personalPdfItems.map(item => (
                                            <button
                                                key={item.id}
                                                onClick={item.handler}
                                                disabled={isGeneratingPdf}
                                                className="w-full h-10 lg:h-9 px-3 bg-surface border border-border rounded-lg text-left text-xs text-text-main hover:bg-surface-highlight transition-colors flex items-center justify-between gap-1.5 disabled:opacity-50 active:scale-[0.98]"
                                            >
                                                <span className="truncate font-medium">{item.name}</span>
                                                {isGeneratingPdf ? (
                                                    <RefreshCw className="w-3.5 h-3.5 text-text-muted animate-spin shrink-0" />
                                                ) : (
                                                    <Download className="w-3.5 h-3.5 text-text-muted shrink-0" />
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                                    <button
                                        onClick={() => {
                                            if (window.confirm('入力内容をすべてリセットしますか？')) {
                                                TaxReturnInputService.resetData(data.fiscalYear);
                                                setData({ ...initialTaxReturnInputData, fiscalYear: data.fiscalYear });
                                                setHasUnsavedChanges(true);
                                            }
                                        }}
                                        className="inline-flex items-center gap-1 px-2 py-1 text-xs text-text-muted hover:text-error rounded transition-colors"
                                    >
                                        <RefreshCw className="w-3.5 h-3.5" />
                                        <span>リセット</span>
                                    </button>

                                    <a
                                        href="/tools/coordinate_picker.html"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-text-muted hover:text-text-main rounded transition-colors"
                                    >
                                        <Wrench className="w-3 h-3" />
                                        <span>座標調整</span>
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 注意書き */}
                <p className="text-[11px] sm:text-xs text-text-muted px-1">
                    ※ PDFは確認用の下書きです。正式提出は e-Tax または国税庁の確定申告書等作成コーナーで確認してください。
                </p>
            </div>

            {/* Preview Modal */}
            {showPreviewModal && previewBlobUrl && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-surface rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                            <h3 className="font-bold text-text-main">プレビュー</h3>
                            <button
                                onClick={closePreviewModal}
                                className="text-text-muted hover:text-text-main transition-colors"
                            >
                                ✕
                            </button>
                        </div>
                        <div className="flex-1">
                            <iframe
                                src={previewBlobUrl ?? undefined}
                                className="w-full h-full"
                                title="PDF Preview"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
