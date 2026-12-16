import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { initialCorporateTaxInputData, CorporateTaxInputData } from '../../types/corporateTaxInput';
import { CorporateTaxInputService } from '../../services/CorporateTaxInputService';
import { generateCompleteCorporateTaxPDF, fillOfficialCorporateTaxPDF, fillSingleOfficialCorporateTaxPDF } from '../../services/pdfJapaneseService';
import { downloadPDF } from '../../services/pdfAutoFillService';
import { CsvExportService } from '../../services/CsvExportService';
import { exportAllToExcel } from '../../services/excelExportService';
import { Beppyo1Input } from './Beppyo1Input';
import { Beppyo4Input } from './Beppyo4Input';
import { Beppyo5_1Input } from './Beppyo5_1Input';
import { Beppyo5_2Input } from './Beppyo5_2Input';
import { Beppyo15Input } from './Beppyo15Input';
import { Beppyo16Input } from './Beppyo16Input';
import { Beppyo2Input } from './Beppyo2Input';
import { BusinessOverviewInput } from './BusinessOverviewInput';
import { Beppyo7Input } from './Beppyo7Input';
import { LocalTaxInput } from './LocalTaxInput';
import { FinancialStatementsInput } from './FinancialStatementsInput';
import { generateCorporateTaxXTX, downloadFile } from '../../services/eTaxExportService';
import { Save, RefreshCw, Download, Activity, Calculator, PieChart, Landmark, Box, Coffee, Users, FileText, BookOpen, Eye, X, Share2, Wrench, Upload } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTransactions } from '../../hooks/useTransactions';
import { useBusinessTypeContext } from '../../context/BusinessTypeContext';
import toast from 'react-hot-toast';

export const CorporateTaxInputForm: React.FC = () => {
    const [data, setData] = useState<CorporateTaxInputData>(initialCorporateTaxInputData);
    const [activeTab, setActiveTab] = useState<'overview' | 'beppyo4' | 'beppyo16' | 'beppyo15' | 'beppyo5' | 'beppyo5_2' | 'beppyo2' | 'beppyo1' | 'beppyo7' | 'local_tax' | 'financial_statements'>('overview');
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const [showPreviewModal, setShowPreviewModal] = useState(false);
    const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);

    const { user } = useAuth();
    const { currentBusinessType } = useBusinessTypeContext();
    const { transactions } = useTransactions(user?.id, currentBusinessType?.business_type || 'corporation');

    // Load data
    useEffect(() => {
        const loadedData = CorporateTaxInputService.getData();
        setData(loadedData);
    }, []);

    const handleDataChange = (updates: Partial<CorporateTaxInputData>) => {
        setData(prev => ({ ...prev, ...updates }));
        setHasUnsavedChanges(true);
        setSaveStatus('idle');
    };

    const handleImport = () => {
        if (!transactions || transactions.length === 0) {
            toast.error('取り込む取引データがありません');
            return;
        }

        const currentYear = new Date().getFullYear();
        const fiscalYear = currentYear - 1;
        const yearTransactions = transactions.filter(t => new Date(t.date).getFullYear() === fiscalYear);

        if (yearTransactions.length === 0) {
            toast.error(`${fiscalYear}年度の取引データが見つかりませんでした`);
            return;
        }

        if (!window.confirm(`${fiscalYear}年度の取引（${yearTransactions.length}件）を解析し、申告書に転記しますか？\n（現在入力されている調整項目は上書きされる場合があります）`)) {
            return;
        }

        try {
            const calculated = CorporateTaxInputService.calculateDataFromTransactions(transactions);
            setData(prev => ({ ...prev, ...calculated }));
            setHasUnsavedChanges(true);

            // 転記された内容を要約して通知
            const additionCount = calculated.beppyo4?.otherAdditions?.length || 0;
            const assetCount = calculated.beppyo16?.assets?.length || 0;

            toast.success(
                <div>
                    <p className="font-bold">データの転記が完了しました</p>
                    <p className="text-xs mt-1">
                        ・別表四: {additionCount}項目の調整を抽出<br />
                        ・別表十六: {assetCount}件の資産を特定
                    </p>
                </div>,
                { duration: 4000 }
            );
        } catch (error) {
            console.error('Import failed', error);
            toast.error('転記に失敗しました');
        }
    };

    const handleSave = () => {
        setSaveStatus('saving');
        setTimeout(() => {
            CorporateTaxInputService.saveData(data);
            setHasUnsavedChanges(false);
            setSaveStatus('saved');
            setTimeout(() => setSaveStatus('idle'), 2000);
        }, 500);
    };

    const handleDownloadPDF = async () => {
        setIsGeneratingPdf(true);
        try {
            const pdfBytes = await generateCompleteCorporateTaxPDF(data);
            downloadPDF(new Uint8Array(pdfBytes as any), `法人税申告書_${new Date().toISOString().split('T')[0]}.pdf`);
            toast.success('PDFを出力しました');
        } catch (error) {
            console.error('PDF generation failed', error);
            toast.error('PDFの作成に失敗しました');
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    const getProcessedData = (): CorporateTaxInputData => {
        // Recalculate Beppyo 4
        const totalAdditions = data.beppyo4.nonDeductibleTaxes +
            data.beppyo4.nonDeductibleEntertainment +
            data.beppyo4.excessDepreciation +
            data.beppyo4.otherAdditions.reduce((sum, item) => sum + item.amount, 0);

        const totalSubtractions = data.beppyo4.deductibleEnterpriseTax +
            data.beppyo4.dividendExclusion +
            data.beppyo4.otherSubtractions.reduce((sum, item) => sum + item.amount, 0);

        const beppyo4TaxableIncome = data.beppyo4.netIncomeFromPL + totalAdditions - totalSubtractions;
        const baseIncome = Math.floor(Math.max(0, beppyo4TaxableIncome) / 1000) * 1000;

        // Recalculate Beppyo 1
        const capital = data.companyInfo?.capitalAmount || 1000000;
        let corporateTaxAmount = 0;
        if (capital <= 100000000) {
            const lowerRate = 0.15;
            const upperRate = 0.232;
            const threshold = 8000000;
            if (baseIncome <= threshold) {
                corporateTaxAmount = Math.floor(baseIncome * lowerRate);
            } else {
                const lowerPart = Math.floor(threshold * lowerRate);
                const upperPart = Math.floor((baseIncome - threshold) * upperRate);
                corporateTaxAmount = lowerPart + upperPart;
            }
        } else {
            corporateTaxAmount = Math.floor(baseIncome * 0.232);
        }
        corporateTaxAmount = Math.floor(corporateTaxAmount / 100) * 100;

        // 地方法人税 (10.3% of corporate tax)
        const baseTaxForLocal = Math.floor(corporateTaxAmount / 1000) * 1000;
        const localCorporateTaxAmount = Math.floor(Math.floor(baseTaxForLocal * 0.103) / 100) * 100;
        const finalNationalTax = corporateTaxAmount - data.beppyo1.specialTaxCredit - data.beppyo1.nationalInterimPayment;

        // 事業税（累進税率: 3.5% / 5.2% / 7.0%）
        const enterpriseTaxAmount = (() => {
            let rawTax = 0;
            if (baseIncome <= 4000000) {
                rawTax = Math.floor(baseIncome * 0.035);
            } else if (baseIncome <= 8000000) {
                rawTax = Math.floor(4000000 * 0.035) + Math.floor((baseIncome - 4000000) * 0.052);
            } else {
                rawTax = Math.floor(4000000 * 0.035) + Math.floor(4000000 * 0.052) + Math.floor((baseIncome - 8000000) * 0.070);
            }
            return Math.floor(rawTax / 100) * 100;
        })();

        // 住民税（法人税割: 都道府県1% + 市町村6%、均等割: 70,000円）
        const baseTaxForInhabitant = Math.floor(corporateTaxAmount / 1000) * 1000;
        const prefecturalTaxAmount = Math.floor(Math.floor(baseTaxForInhabitant * 0.01) / 100) * 100;
        const municipalTaxAmount = Math.floor(Math.floor(baseTaxForInhabitant * 0.06) / 100) * 100;
        const perCapitaLevy = 70000;
        const inhabitantTaxAmount = prefecturalTaxAmount + municipalTaxAmount + perCapitaLevy;

        // 税額合計
        const totalTaxAmount = corporateTaxAmount + localCorporateTaxAmount + inhabitantTaxAmount + enterpriseTaxAmount;

        // 別表十五: 交際費の損金不算入額を自動計算
        const isSmallBiz = capital <= 100000000;
        const totalEntertainment = data.beppyo15.socialExpenses || data.beppyo15.totalEntertainmentExpenses || 0;
        const foodDrink = data.beppyo15.deductibleExpenses || data.beppyo15.foodAndDrinkExpenses || 0;
        let beppyo15ExcessAmount = totalEntertainment; // デフォルト: 全額不算入
        if (isSmallBiz) {
            const method1 = Math.max(0, totalEntertainment - 8000000); // 定額控除800万円
            const method2 = totalEntertainment - Math.floor(foodDrink * 0.5); // 飲食費50%
            beppyo15ExcessAmount = Math.min(method1, method2); // 有利な方を選択
        }
        beppyo15ExcessAmount = Math.max(0, beppyo15ExcessAmount);

        return {
            ...data,
            beppyo4: {
                ...data.beppyo4,
                taxableIncome: beppyo4TaxableIncome,
            },
            beppyo1: {
                ...data.beppyo1,
                taxableIncome: beppyo4TaxableIncome,
                corporateTaxAmount: corporateTaxAmount,
                localCorporateTaxAmount: localCorporateTaxAmount,
                nationalTaxPayable: Math.max(0, finalNationalTax),
                prefecturalTax: prefecturalTaxAmount,
                municipalTax: municipalTaxAmount,
                enterpriseTax: enterpriseTaxAmount,
                inhabitantTaxPayable: inhabitantTaxAmount,
                enterpriseTaxPayable: enterpriseTaxAmount,
                totalTaxAmount: totalTaxAmount,
            },
            beppyo5_2: {
                ...data.beppyo5_2,
                taxesPayable: {
                    corporate: Math.max(0, finalNationalTax),
                    localCorporate: localCorporateTaxAmount,
                    inhabitant: inhabitantTaxAmount,
                    enterprise: enterpriseTaxAmount,
                }
            },
            beppyo15: {
                ...data.beppyo15,
                excessAmount: beppyo15ExcessAmount,
                deductionLimit: isSmallBiz ? 8000000 : 0,
            },
            // 別表七: 合計を自動計算
            beppyo7: {
                ...data.beppyo7,
                preDeductionIncome: beppyo4TaxableIncome,
                deductionLimit: isSmallBiz ? beppyo4TaxableIncome : Math.floor(beppyo4TaxableIncome * 0.5),
                totalDeduction: data.beppyo7.items.reduce((sum, item) => sum + item.usedCurrent, 0),
                totalCarryforward: data.beppyo7.items.reduce((sum, item) => sum + item.remaining, 0),
            },
            // 第六号様式: 事業税・特別法人事業税・都道府県民税
            form6: {
                ...data.form6,
                incomeForBusinessTax: Math.max(0, beppyo4TaxableIncome),
                businessTax400: Math.min(Math.max(0, beppyo4TaxableIncome), 4000000) * 0.035,
                businessTax800: Math.max(0, Math.min(beppyo4TaxableIncome, 8000000) - 4000000) * 0.052,
                businessTaxOver: Math.max(0, beppyo4TaxableIncome - 8000000) * 0.070,
                businessTaxAmount: enterpriseTaxAmount,
                specialBusinessTaxAmount: Math.floor(enterpriseTaxAmount * data.form6.specialBusinessTaxRate),
                corporateTaxBase: corporateTaxAmount,
                prefecturalTaxAmount: Math.floor(corporateTaxAmount * data.form6.prefecturalTaxRate),
                totalPrefecturalTax: Math.floor(corporateTaxAmount * data.form6.prefecturalTaxRate) + data.form6.prefecturalPerCapita,
                businessTaxPayable: Math.max(0, enterpriseTaxAmount - data.form6.interimBusinessTax),
                prefecturalTaxPayable: Math.max(0, Math.floor(corporateTaxAmount * data.form6.prefecturalTaxRate) + data.form6.prefecturalPerCapita - data.form6.interimPrefecturalTax),
            },
            // 第二十号様式: 市町村民税
            form20: {
                ...data.form20,
                corporateTaxBase: corporateTaxAmount,
                municipalTaxAmount: Math.floor(corporateTaxAmount * data.form20.municipalTaxRate),
                totalMunicipalTax: Math.floor(corporateTaxAmount * data.form20.municipalTaxRate) + data.form20.municipalPerCapita,
                municipalTaxPayable: Math.max(0, Math.floor(corporateTaxAmount * data.form20.municipalTaxRate) + data.form20.municipalPerCapita - data.form20.interimMunicipalTax),
            },
            // 財務諸表の税金計算結果を反映
            financialStatements: {
                ...data.financialStatements,
                incomeStatement: {
                    ...data.financialStatements.incomeStatement,
                    incomeTaxes: totalTaxAmount,
                    netIncome: (data.financialStatements.incomeStatement.incomeBeforeTax || 0) - totalTaxAmount,
                }
            }
        };
    };

    const handleDownloadOfficialPDF = async () => {
        setIsGeneratingPdf(true);
        const processedData = getProcessedData();
        try {
            const { pdfBytes, successes, errors } = await fillOfficialCorporateTaxPDF(processedData);
            downloadPDF(new Uint8Array(pdfBytes as any), `公式法人税申告書_一括_${new Date().toISOString().split('T')[0]}.pdf`);

            toast.success(
                <div>
                    <p className="font-bold">公式様式PDFを出力しました</p>
                    <p className="text-xs mt-1">成功: {successes.join(', ')}</p>
                    {errors.length > 0 && <p className="text-xs text-error mt-1">失敗: {errors.join(', ')}</p>}
                </div>
            );
        } catch (error: any) {
            console.error('Official PDF filling failed', error);
            toast.error(error.message || '公式様式の作成に失敗しました');
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    const handleDownloadSingleOfficialPDF = async (templateId: string, name: string) => {
        const processedData = getProcessedData();
        console.log('Generating PDF for', templateId, 'with data:', processedData);
        const templateFileName = (templateId === 'beppyo2' || templateId === 'business_overview')
            ? `${templateId}_official_v2.pdf`
            : `${templateId}_official.pdf`;
        const gaikyoFileName = templateId === 'business_overview' ? 'hojin_gaikyo_v2.pdf' : templateFileName;

        console.log('Template URL:', `/templates/${gaikyoFileName}`);
        console.log('Font URL:', `/fonts/NotoSansCJKjp-Regular.ttf`);

        setIsGeneratingPdf(true);
        try {
            let pdfBytes;
            if (templateId === 'financial_statements') {
                const { generateFinancialStatementsPDF } = await import('../../services/pdfFinancialStatementService');
                pdfBytes = await generateFinancialStatementsPDF(processedData);
            } else {
                pdfBytes = await fillSingleOfficialCorporateTaxPDF(processedData, templateId);
            }

            if (!pdfBytes || pdfBytes.length === 0) {
                throw new Error('PDFデータの生成に失敗しました（データが空です）');
            }

            downloadPDF(new Uint8Array(pdfBytes as any), `${name}_${new Date().toISOString().split('T')[0]}.pdf`);
            toast.success(`${name}を出力しました`);
        } catch (error: any) {
            console.error(`Single PDF filling failed for ${templateId}`, error);
            const errorMsg = error.message?.includes('WinAnsi')
                ? '日本語フォントの読み込みに失敗しました。ブラウザのキャッシュをクリアして再試行してください。'
                : error.message;
            toast.error(`${name}の作成に失敗しました: ${errorMsg}`);

            // Helpful URLs for the user in console
            console.info('If you keep seeing font errors, check if these are accessible:');
            console.info('- http://localhost:5173/fonts/NotoSansCJKjp-Regular.ttf');
            console.info(`- http://localhost:5173/templates/${templateId}_official.pdf`);
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    const handlePreviewPDF = async () => {
        setIsGeneratingPdf(true);
        const processedData = getProcessedData();
        try {
            const pdfBytes = await generateCompleteCorporateTaxPDF(processedData);
            // プレビューモーダル（iframe）はブラウザのPDF拡張機能と競合してエラーになるケースが多いため、
            // 強制的にダウンロードさせる形に変更します。
            downloadPDF(new Uint8Array(pdfBytes as any), `法人税申告書プレビュー_${new Date().toISOString().split('T')[0]}.pdf`);
            toast.success('プレビュー用PDFをダウンロードしました');
        } catch (error) {
            console.error('PDF preview failed', error);
            toast.error('プレビューPDFの作成に失敗しました');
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

    const handleExportXTX = () => {
        try {
            const processedData = getProcessedData();
            const xtx = generateCorporateTaxXTX(processedData);

            // .xml 拡張子でダウンロード（.xtxだとAdobe Acrobatに横取りされるため）
            const fileName = `corporate_tax_return_${new Date().getFullYear()}.xml`;
            downloadFile(xtx, fileName);

            // プレビュー用にBlobURLを生成し、モーダルで表示
            const blob = new Blob([xtx], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            setPreviewBlobUrl(url);
            setShowPreviewModal(true);

            toast.success(
                <div>
                    <p className="font-bold">e-Tax用XMLを書き出しました</p>
                    <p className="text-xs mt-1">
                        .xml ファイルをダウンロードしました。e-Taxソフトに取り込む際は拡張子を .xtx に変更してください。
                    </p>
                </div>
            );
        } catch (error) {
            console.error('XTX export failed', error);
            toast.error('書き出しに失敗しました');
        }
    };

    const tabDetails = {
        overview: { label: '事業概況', icon: Activity, title: '事業概況', description: '法人の基本的情報および事業の概要を入力します。' },
        beppyo16: { label: '別表十六（減価償却）', icon: Box, title: '別表十六（減価償却資産の償却額の計算に関する明細書）', description: '固定資産の減価償却費の計算および償却限度額との調整を行います。' },
        beppyo15: { label: '別表十五（交際費）', icon: Coffee, title: '別表十五（交際費等の損金算入に関する明細書）', description: '交際費等の支出額および損金不算入額を計算します。' },
        beppyo2: { label: '別表二（同族判定）', icon: Users, title: '別表二（同族会社等の判定に関する明細書）', description: '株主構成に基づき、同族会社の判定および留保金課税の要否を判断します。' },
        beppyo4: { label: '別表四（所得調整）', icon: Calculator, title: '別表四（所得の金額の計算に関する明細書）', description: '会計上の利益から税務上の所得を計算するための調整を行います。' },
        beppyo5_2: { label: '別表五(二)（租税公課）', icon: Landmark, title: '別表五(二)（租税公課の納付状況等に関する明細書）', description: '法人税、住民税、事業税などの納付状況および納税充当金の計算を行います。' },
        beppyo5: { label: '別表五(一)（利益積立金）', icon: PieChart, title: '別表五(一)（利益積立金額及び資本金等の額の計算に関する明細書）', description: '税務上の純資産（利益積立金、資本金等）の増減を管理します。' },
        beppyo1: { label: '別表一（申告書）', icon: FileText, title: '別表一（各事業年度の所得に係る申告書）', description: '計算された所得金額に基づき、法人税額を計算・申告します。' },
        beppyo7: { label: '別表七（欠損金）', icon: Calculator, title: '別表七（一）（欠損金の損金算入に関する明細書）', description: '過年度の欠損金の繰越控除を管理します。' },
        local_tax: { label: '地方税（eLTAX）', icon: Landmark, title: '地方税申告書（第六号様式・第二十号様式）', description: '都道府県民税・事業税・市町村民税の申告書です。' },
        financial_statements: { label: '財務諸表（B/S・P/L）', icon: BookOpen, title: '財務諸表（貸借対照表・損益計算書）', description: 'e-Tax申告用の詳細な貸借対照表および損益計算書の勘定科目を入力します。' },
    };

    return (
        <div className="bg-background min-h-dvh">
            <div className="max-w-[1280px] mx-auto px-0 sm:px-2 py-1 sm:py-2 space-y-3">
                {/* 3つのクイックアクションボタン（モバイルのみ上部表示） */}
                <div className="grid grid-cols-3 gap-1.5 md:hidden">
                    <button
                        type="button"
                        onClick={handleImport}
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

                {/* Unified Card Container (Tabs + Form + Sidebar) */}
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

                    <div className="flex flex-col lg:flex-row">
                        {/* Main Content Area */}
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

                            {activeTab === 'overview' && (
                                <BusinessOverviewInput
                                    data={data}
                                    onChange={handleDataChange}
                                    currentBusinessType={currentBusinessType as any}
                                />
                            )}
                            {activeTab === 'beppyo4' && (
                                <Beppyo4Input data={data} onChange={handleDataChange} />
                            )}
                            {activeTab === 'beppyo5' && (
                                <Beppyo5_1Input data={data} onChange={handleDataChange} />
                            )}
                            {activeTab === 'beppyo5_2' && (
                                <Beppyo5_2Input data={data} onChange={handleDataChange} />
                            )}
                            {activeTab === 'beppyo1' && (
                                <Beppyo1Input data={data} onChange={handleDataChange} />
                            )}
                            {activeTab === 'beppyo2' && (
                                <Beppyo2Input data={data} onChange={handleDataChange} />
                            )}
                            {activeTab === 'beppyo15' && (
                                <Beppyo15Input data={data} onChange={handleDataChange} />
                            )}
                            {activeTab === 'beppyo16' && (
                                <Beppyo16Input data={data} onChange={handleDataChange} />
                            )}
                            {activeTab === 'beppyo7' && (
                                <Beppyo7Input data={data} onChange={handleDataChange} />
                            )}
                            {activeTab === 'local_tax' && (
                                <LocalTaxInput data={data} onChange={handleDataChange} />
                            )}
                            {activeTab === 'financial_statements' && (
                                <FinancialStatementsInput data={data} onChange={handleDataChange} />
                            )}
                        </div>

                        {/* Right Sidebar */}
                        <div className="w-full lg:w-72 border-t lg:border-t-0 lg:border-l border-border bg-surface-highlight/30">
                            <div className="p-3 sm:p-4 sticky top-0 space-y-4">
                                {/* アクションセクション（タブレット・PCのみサイドバーに統合） */}
                                <div className="hidden md:block">
                                    <h3 className="text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-2">アクション</h3>
                                    <div className="grid grid-cols-3 lg:grid-cols-1 gap-2">
                                        <button
                                            type="button"
                                            onClick={handleImport}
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

                                <h3 className="text-[11px] font-semibold text-text-muted uppercase tracking-wider md:pt-3 md:border-t md:border-border">出力・エクスポート</h3>
                                <div className="space-y-2.5">
                                    <button
                                        onClick={handleDownloadOfficialPDF}
                                        disabled={isGeneratingPdf}
                                        className="w-full h-10 bg-primary hover:bg-primary-hover text-white font-semibold text-xs sm:text-sm rounded-lg shadow-xs active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                                    >
                                        <FileText className="w-4 h-4 shrink-0" />
                                        <span>{isGeneratingPdf ? '生成中...' : '公式PDF (一括出力)'}</span>
                                    </button>

                                    <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
                                        <button
                                            onClick={handleDownloadPDF}
                                            disabled={isGeneratingPdf}
                                            className="w-full h-9 px-3 bg-surface border border-border text-text-main rounded-lg text-xs font-medium hover:bg-surface-highlight transition-colors flex items-center justify-center gap-1.5 active:scale-[0.98]"
                                        >
                                            {isGeneratingPdf ? (
                                                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                                            ) : (
                                                <FileText className="w-3.5 h-3.5 shrink-0" />
                                            )}
                                            <span className="truncate">PDF (下書き)</span>
                                        </button>

                                        <button
                                            onClick={() => {
                                                try {
                                                    const processedData = getProcessedData();
                                                    exportAllToExcel(processedData);
                                                    toast.success('Excelファイルを出力しました');
                                                } catch (error: any) {
                                                    console.error('Excel export failed', error);
                                                    toast.error(error.message || 'Excel出力に失敗しました');
                                                }
                                            }}
                                            className="w-full h-9 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 active:scale-[0.98]"
                                        >
                                            <FileText className="w-3.5 h-3.5 shrink-0" />
                                            <span className="truncate">Excel一括出力</span>
                                        </button>

                                        <button
                                            onClick={handleExportXTX}
                                            className="w-full h-9 px-3 bg-surface border border-primary/30 text-primary rounded-lg text-xs font-semibold hover:bg-primary/10 transition-colors flex items-center justify-center gap-1.5 active:scale-[0.98]"
                                        >
                                            <Share2 className="w-3.5 h-3.5 shrink-0" />
                                            <span className="truncate">e-Tax出力</span>
                                        </button>

                                        <button
                                            onClick={() => {
                                                const csv = CsvExportService.generateFinancialStatementCSV(data);
                                                CsvExportService.downloadCSV(csv, `financial_statements_${new Date().getFullYear()}.csv`);
                                                toast.success('財務諸表CSVを出力しました（会計ソフト参照用）');
                                            }}
                                            className="w-full h-9 px-3 bg-surface border border-border text-text-main rounded-lg text-xs font-medium hover:bg-surface-highlight transition-colors flex items-center justify-center gap-1.5 active:scale-[0.98]"
                                        >
                                            <BookOpen className="w-3.5 h-3.5 shrink-0" />
                                            <span className="truncate">財務諸表CSV</span>
                                        </button>
                                    </div>

                                    <div className="border border-border rounded-lg overflow-hidden bg-surface">
                                        <div className="px-3 py-2 bg-surface-highlight text-[10px] font-semibold text-text-muted uppercase border-b border-border tracking-wider">
                                            公式PDF 個別出力
                                        </div>
                                        <div className="grid grid-cols-2 lg:grid-cols-1 divide-y divide-border">
                                            {[
                                                { id: 'beppyo1', name: '別表一' },
                                                { id: 'beppyo4', name: '別表四' },
                                                { id: 'beppyo2', name: '別表二' },
                                                { id: 'beppyo5_1', name: '別表五(一)' },
                                                { id: 'beppyo5_2', name: '別表五(二)' },
                                                { id: 'beppyo15', name: '別表十五' },
                                                { id: 'beppyo16', name: '別表十六' },
                                                { id: 'business_overview', name: '概況説明書' },
                                                { id: 'financial_statements', name: '財務諸表' }
                                            ].map(item => (
                                                <div key={item.id} className="flex border-r lg:border-r-0 border-border">
                                                    <button
                                                        onClick={() => handleDownloadSingleOfficialPDF(item.id, item.name)}
                                                        className="flex-1 py-2 px-2.5 text-left text-xs text-text-main hover:bg-surface-highlight transition-colors flex items-center justify-between gap-1"
                                                    >
                                                        <span className="truncate font-medium">{item.name}</span>
                                                        <Download className="w-3.5 h-3.5 text-text-muted shrink-0" />
                                                    </button>
                                                    {item.id === 'beppyo1' && (
                                                        <button
                                                            onClick={() => handleDownloadSingleOfficialPDF('beppyo1_debug', '座標確認用')}
                                                            title="位置合わせ用の目盛りを表示します"
                                                            className="px-2 bg-surface hover:bg-surface-highlight text-text-muted transition-colors flex items-center justify-center border-l border-border"
                                                        >
                                                            <Activity className="w-3.5 h-3.5" />
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                                        <button
                                            onClick={() => {
                                                if (window.confirm('入力内容をリセットしますか？')) {
                                                    CorporateTaxInputService.resetData();
                                                    setData(initialCorporateTaxInputData);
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
                </div>

                {/* Preview Modal */}
                {showPreviewModal && previewBlobUrl && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                        <div className="bg-surface rounded-xl max-w-4xl w-full h-[90vh] flex flex-col border border-border shadow-2xl">
                            <div className="flex justify-between items-center p-4 border-b border-border">
                                <h3 className="text-lg font-semibold text-text-main">プレビュー</h3>
                                <button
                                    onClick={closePreviewModal}
                                    className="text-text-muted hover:text-text-main p-2 hover:bg-surface-highlight rounded-full transition-colors"
                                >
                                    <X className="w-6 h-6" />
                                </button>
                            </div>
                            <div className="flex-1 bg-surface-highlight p-4">
                                <iframe
                                    src={previewBlobUrl}
                                    className="w-full h-full rounded-lg shadow-inner border border-border"
                                    title="PDF Preview"
                                />
                            </div>
                            <div className="p-4 border-t border-border flex justify-end gap-3 bg-surface rounded-b-xl">
                                <button
                                    onClick={closePreviewModal}
                                    className="px-4 py-2 border border-border text-text-main rounded-lg hover:bg-surface-highlight transition-colors"
                                >
                                    閉じる
                                </button>
                                <button
                                    onClick={() => {
                                        handleDownloadPDF();
                                        closePreviewModal();
                                    }}
                                    className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2 shadow-lg shadow-primary/20"
                                >
                                    <FileText className="w-4 h-4" />
                                    PDFを保存
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
