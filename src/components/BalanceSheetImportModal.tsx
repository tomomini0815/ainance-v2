import React, { useState, useRef, useEffect } from 'react';
import { storageService } from '../services/storageService';
import {
    X,
    Upload,
    FileText,
    AlertCircle,
    Save,
    Loader2,
    Sparkles,
    Check,
    ArrowRight,
    ArrowLeft
} from 'lucide-react';
import { analyzeBSDocumentWithVision } from '../services/geminiAIService';
import { yearlyBalanceSheetService, YearlyBalanceSheet } from '../services/yearlyBalanceSheetService';
import toast from 'react-hot-toast';

interface BalanceSheetImportModalProps {
    isOpen: boolean;
    onClose: () => void;
    userId: string;
    businessType: 'individual' | 'corporation';
    onImportSuccess: () => void;
}

const BalanceSheetImportModal: React.FC<BalanceSheetImportModalProps> = ({
    isOpen,
    onClose,
    userId,
    businessType,
    onImportSuccess
}) => {
    const isCorporation = businessType === 'corporation';
    // Step 1: Upload/Select, Step 2: Verify/Edit, Step 3: Complete
    const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // 編集用データ (貸借対照表)
    const [formData, setFormData] = useState<Omit<YearlyBalanceSheet, 'id' | 'created_at' | 'updated_at'> & { document_path?: string }>({
        user_id: userId,
        business_type: businessType,
        year: new Date().getFullYear() - 1,
        assets_current_cash: 0,
        assets_current_receivable: 0,
        assets_current_inventory: 0,
        assets_current_total: 0,
        assets_fixed_total: 0,
        assets_total: 0,
        liabilities_current_payable: 0,
        liabilities_short_term_loans: 0,
        liabilities_long_term_loans: 0,
        liabilities_total: 0,
        net_assets_capital: 0,
        net_assets_retained_earnings: 0,
        net_assets_retained_earnings_total: 0,
        net_assets_shareholders_equity: 0,
        net_assets_total: 0,
        liabilities_and_net_assets_total: 0,
        metadata: {},
        document_path: undefined,
        status: 'draft'
    });

    useEffect(() => {
        if (isOpen) {
            setCurrentStep(1);
            setSelectedFile(null);
            setIsAnalyzing(false);
            setIsSaving(false);
            setFormData({
                user_id: userId,
                business_type: businessType,
                year: new Date().getFullYear() - 1,
                assets_current_cash: 0,
                assets_current_receivable: 0,
                assets_current_inventory: 0,
                assets_current_total: 0,
                assets_fixed_total: 0,
                assets_total: 0,
                liabilities_current_payable: 0,
                liabilities_short_term_loans: 0,
                liabilities_long_term_loans: 0,
                liabilities_total: 0,
                net_assets_capital: 0,
                net_assets_retained_earnings: 0,
                net_assets_retained_earnings_total: 0,
                net_assets_shareholders_equity: 0,
                net_assets_total: 0,
                liabilities_and_net_assets_total: 0,
                metadata: {},
                document_path: undefined,
                status: 'draft'
            });
        }
    }, [isOpen, userId, businessType]);

    if (!isOpen) return null;

    const processFile = async (file: File) => {
        if (!file) return;
        const isImage = file.type.startsWith('image/');
        const isPdf = file.type === 'application/pdf';

        if (!isImage && !isPdf) {
            toast.error('画像またはPDFファイルを選択してください');
            return;
        }

        setSelectedFile(file);
        setIsAnalyzing(true);
        try {
            const reader = new FileReader();
            reader.onloadend = async () => {
                const base64 = reader.result as string;
                const result = await analyzeBSDocumentWithVision(base64);

                if (result) {
                    const bsData = yearlyBalanceSheetService.mapAiResultToBS(
                        result,
                        userId,
                        businessType,
                        { fileName: file.name }
                    );
                    setFormData(bsData);
                    setCurrentStep(2);
                    toast.success('解析が完了しました。内容を確認してください。');
                } else {
                    toast.error('解析に失敗しました。数値を直接入力してください。');
                    setCurrentStep(2);
                }
                setIsAnalyzing(false);
            };
            reader.readAsDataURL(file);
        } catch (error) {
            console.error('BS Analysis Error:', error);
            toast.error('解析中にエラーが発生しました');
            setIsAnalyzing(false);
            setCurrentStep(2);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) processFile(file);
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault(); e.stopPropagation();
        if (!isAnalyzing && currentStep === 1) setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault(); e.stopPropagation();
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault(); e.stopPropagation();
        setIsDragging(false);
        if (!isAnalyzing && currentStep === 1) {
            const file = e.dataTransfer.files?.[0];
            if (file) processFile(file);
        }
    };

    const handleInputChange = (field: keyof typeof formData, value: any) => {
        let numVal = typeof value === 'string' ? parseInt(value) || 0 : value;
        setFormData(prev => ({ ...prev, [field]: numVal }));
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            let documentPath = undefined;
            if (selectedFile) {
                try {
                    toast.loading('ファイルをアップロード中...', { id: 'upload-toast' });
                    documentPath = await storageService.uploadFinancialDocument(
                        userId,
                        selectedFile,
                        formData.year,
                        'bs'
                    );
                    if (documentPath) {
                        toast.success('ファイルのアップロード完了', { id: 'upload-toast' });
                    }
                } catch (uploadError) {
                    console.error('File Upload Error:', uploadError);
                    toast.error('ファイルのアップロードに失敗しました', { id: 'upload-toast' });
                }
            }

            const dataToSave = {
                ...formData,
                document_path: documentPath || formData.document_path
            };

            await yearlyBalanceSheetService.save(dataToSave);
            onImportSuccess();
            setCurrentStep(3);
            setIsSaving(false);
        } catch (error) {
            console.error('Save BS Error:', error);
            toast.error('保存に失敗しました');
            setIsSaving(false);
        }
    };

    const handleManualInput = () => {
        setSelectedFile(null);
        setFormData({
            ...formData,
            year: new Date().getFullYear() - 1
        });
        setCurrentStep(2);
    };

    const handleReset = () => {
        setCurrentStep(1);
        setSelectedFile(null);
        // Reset form data... (simplified reset for brevity, same as useEffect)
        setFormData({
            user_id: userId,
            business_type: businessType,
            year: new Date().getFullYear() - 1,
            assets_current_cash: 0,
            assets_current_receivable: 0,
            assets_current_inventory: 0,
            assets_current_total: 0,
            assets_fixed_total: 0,
            assets_total: 0,
            liabilities_current_payable: 0,
            liabilities_short_term_loans: 0,
            liabilities_long_term_loans: 0,
            liabilities_total: 0,
            net_assets_capital: 0,
            net_assets_retained_earnings: 0,
            net_assets_retained_earnings_total: 0,
            net_assets_shareholders_equity: 0,
            net_assets_total: 0,
            liabilities_and_net_assets_total: 0,
            metadata: {},
            document_path: undefined,
            status: 'draft'
        });
    };

    // 金額のフォーマット表示
    const formatCurrency = (num: number) => {
        const isNeg = num < 0;
        const absNum = Math.abs(num);
        return (isNeg ? '△' : '') + absNum.toLocaleString();
    };

    /**
     * BSフォームの各行を描画するサブコンポーネント
     */
    const RenderBSField = ({
        label,
        value,
        onChange,
        indent = false,
        indentPlus = false,
        isBold = false,
        isTotal = false
    }: {
        label: string,
        value: number,
        onChange: (val: number) => void,
        indent?: boolean,
        indentPlus?: boolean,
        isBold?: boolean,
        isTotal?: boolean
    }) => {
        const [isEditing, setIsEditing] = useState(false);
        const [editValue, setEditValue] = useState(value.toString());

        useEffect(() => {
            setEditValue(value.toString());
        }, [value]);

        const handleBlur = () => {
            setIsEditing(false);
            onChange(parseInt(editValue) || 0);
        };

        const handleFocus = () => {
            setEditValue(value.toString());
            setIsEditing(true);
        };

        const displayValue = formatCurrency(value);

        return (
            <div className={`flex justify-between items-center gap-2 border-b ${isTotal ? 'border-zinc-800 dark:border-zinc-400 border-b-2' : 'border-zinc-200 dark:border-zinc-800'} py-2 sm:py-1.5 group transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/50`}>
                <div className={`${indent ? 'pl-2.5 sm:pl-4' : indentPlus ? 'pl-5 sm:pl-8' : ''} ${isBold ? 'font-bold' : 'text-zinc-700 dark:text-zinc-300'} text-xs sm:text-sm min-w-0 leading-snug`}>
                    {label}
                </div>
                <div className="w-28 sm:w-36 text-right relative shrink-0">
                    {isEditing ? (
                        <input
                            type="number"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={handleBlur}
                            autoFocus
                            className="w-full bg-white dark:bg-zinc-800 border-b-2 border-primary text-right outline-none font-mono text-base sm:text-sm py-0.5 px-1 rounded-t-sm shadow-sm"
                        />
                    ) : (
                        <div
                            onClick={handleFocus}
                            className={`w-full cursor-text text-right font-mono text-xs sm:text-sm tabular-nums ${isBold ? 'font-bold text-zinc-900 dark:text-zinc-50' : 'text-zinc-800 dark:text-zinc-200'} ${value < 0 ? 'text-error' : ''} py-1 px-1.5 hover:bg-zinc-200/50 dark:hover:bg-zinc-700/50 rounded transition-colors`}
                        >
                            {displayValue}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    // バランスチェック
    const isUnbalanced = formData.assets_total !== formData.liabilities_and_net_assets_total;

    const renderStepIndicator = () => (
        <div className="flex items-center justify-between max-w-md mx-auto mb-5 sm:mb-7 px-2">
            {[
                { step: 1, label: 'アップロード', shortLabel: '読込' },
                { step: 2, label: 'データ確認', shortLabel: '確認' },
                { step: 3, label: '完了', shortLabel: '完了' },
            ].map((item, idx) => (
                <React.Fragment key={item.step}>
                    <div className="flex flex-col items-center">
                        <div className={`
                            flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full font-bold text-xs sm:text-sm
                            ${currentStep > item.step ? 'bg-success text-white' : currentStep === item.step ? 'bg-primary text-white' : 'bg-surface-highlight text-text-muted border border-border'}
                            transition-colors duration-300
                        `}>
                            {currentStep > item.step ? <Check className="w-4 h-4" /> : item.step}
                        </div>
                        <span className={`mt-1 text-[10px] sm:text-xs font-medium whitespace-nowrap ${currentStep >= item.step ? 'text-text-main font-semibold' : 'text-text-muted'}`}>
                            <span className="sm:hidden">{item.shortLabel}</span>
                            <span className="hidden sm:inline">{item.label}</span>
                        </span>
                    </div>
                    {idx < 2 && (
                        <div className={`flex-1 h-0.5 mx-2 sm:mx-3 rounded -mt-4 sm:-mt-5 ${currentStep > item.step ? 'bg-success' : 'bg-slate-400 dark:bg-slate-600'}`} />
                    )}
                </React.Fragment>
            ))}
        </div>
    );

    return (
        <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={onClose}
        >
            <div
                className="bg-surface border-t sm:border border-border rounded-t-2xl sm:rounded-xl w-full max-w-4xl max-h-[92dvh] sm:max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
            >
                {/* モバイル用ドラッグハンドル */}
                <div className="sm:hidden flex justify-center pt-2 pb-0.5">
                    <div className="w-9 h-1 rounded-full bg-border-strong" />
                </div>

                {/* Header */}
                <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-border flex items-center justify-between gap-2">
                    <h2 className="text-base sm:text-xl font-bold text-text-main flex items-center min-w-0">
                        <FileText className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-primary shrink-0" />
                        <span className="truncate">{isCorporation ? '貸借対照表（BS）のインポート' : '貸借対照表(BS)・所得金額のインポート'}</span>
                    </h2>
                    <button
                        onClick={onClose}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-text-muted hover:text-text-main hover:bg-surface-highlight transition-colors shrink-0"
                        aria-label="閉じる"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto px-3.5 py-4 sm:p-6 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
                    {renderStepIndicator()}

                    {/* Step 1: Upload or Select */}
                    {currentStep === 1 && (
                        <div className="flex flex-col items-center justify-center min-h-[260px] sm:min-h-[360px] pb-2">
                            <div
                                onClick={() => fileInputRef.current?.click()}
                                className={`
                                    w-full max-w-2xl text-center p-5 sm:p-10 rounded-xl sm:rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200 active:scale-[0.99]
                                    ${isDragging
                                        ? 'border-primary bg-primary/10 scale-[1.01]'
                                        : 'border-border hover:border-primary/50 hover:bg-surface-highlight'
                                    }
                                `}
                            >
                                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*,.pdf" />
                                <div className="bg-primary/10 w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                    {isAnalyzing ? (
                                        <Loader2 className="w-7 h-7 sm:w-8 sm:h-8 text-primary animate-spin" />
                                    ) : (
                                        <Upload className="w-7 h-7 sm:w-8 sm:h-8 text-primary" />
                                    )}
                                </div>
                                <h3 className="text-base sm:text-xl font-bold text-text-main mb-1.5">
                                    {isAnalyzing ? 'AI解析中...' : (isCorporation ? '貸借対照表をアップロード' : '青色申告決算書(4枚目)等をアップロード')}
                                </h3>
                                <p className="text-xs sm:text-sm text-text-muted mb-5">
                                    {isAnalyzing
                                        ? '画像を解析してデータを抽出しています'
                                        : 'PDFまたは画像ファイル（JPG/PNG）を選択してください'
                                    }
                                </p>
                                {!isAnalyzing && (
                                    <button type="button" className="w-full sm:w-auto inline-flex items-center justify-center h-10 px-6 bg-primary hover:bg-primary-hover text-white rounded-lg text-sm font-semibold shadow-xs transition-colors">
                                        ファイルを選択
                                    </button>
                                )}
                            </div>

                            <div className="mt-5 sm:mt-7 flex items-center w-full max-w-2xl">
                                <div className="h-px bg-border flex-1"></div>
                                <span className="px-3 text-text-muted text-xs sm:text-sm">または</span>
                                <div className="h-px bg-border flex-1"></div>
                            </div>

                            <button
                                onClick={handleManualInput}
                                className="mt-4 sm:mt-6 inline-flex items-center justify-center h-10 px-4 rounded-lg text-sm text-text-secondary hover:text-primary hover:bg-surface-highlight transition-colors font-medium group active:scale-[0.98]"
                            >
                                手動で入力する
                                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                            </button>
                        </div>
                    )}

                    {/* Step 2: Verification / Edit */}
                    {currentStep === 2 && (
                        <div className="max-w-4xl mx-auto">
                            <div className="bg-surface-highlight/30 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6 border border-border/50">
                                <h3 className="text-xs sm:text-sm font-semibold text-text-main mb-1 flex items-center">
                                    <Sparkles className="w-4 h-4 text-primary mr-1.5 shrink-0" />
                                    データ確認・修正
                                </h3>
                                <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                                    {selectedFile ? 'AI解析によって抽出されたデータです。数値部分をタップして修正できます。' : '各数値部分をタップして手動で入力してください。'}
                                </p>
                                {selectedFile && (
                                    <div className="mt-2.5 flex items-center text-xs text-text-muted bg-surface/50 p-2 rounded border border-border truncate">
                                        <FileText className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                                        <span className="truncate">参照ファイル: {selectedFile.name}</span>
                                    </div>
                                )}
                            </div>

                            <div className="font-serif bg-white dark:bg-zinc-950 p-3.5 sm:p-8 rounded-xl shadow-inner border border-border/50 text-zinc-900 dark:text-zinc-100">
                                <h2 className="text-lg sm:text-2xl text-center mb-1.5 font-bold">{isCorporation ? '貸借対照表' : '貸借対照表（元入金・所得）'}</h2>
                                <div className="text-center text-xs sm:text-sm mb-5 sm:mb-8 flex items-center justify-center gap-1.5">
                                    <input
                                        type="number"
                                        value={formData.year}
                                        onChange={(e) => handleInputChange('year', e.target.value)}
                                        className="w-20 bg-transparent border-b border-zinc-300 text-center font-bold text-base sm:text-sm outline-none"
                                    />
                                    <span>年12月31日時点</span>
                                </div>

                                <div className="space-y-8">
                                    {/* 資産の部 */}
                                    <div>
                                        <h3 className="text-lg font-bold border-b-2 border-zinc-500 mb-4 pb-1">資産の部</h3>
                                        <div className="space-y-1">
                                            <div className="pl-4 text-xs font-bold text-zinc-500 mb-1">【流動資産】</div>
                                            <RenderBSField label="現金 及び 預金" value={formData.assets_current_cash} onChange={(val) => handleInputChange('assets_current_cash', val)} indent />
                                            <RenderBSField label="売掛金" value={formData.assets_current_receivable} onChange={(val) => handleInputChange('assets_current_receivable', val)} indent />
                                            <RenderBSField label="棚卸資産（在庫）" value={formData.assets_current_inventory} onChange={(val) => handleInputChange('assets_current_inventory', val)} indent />
                                            <RenderBSField label="流動資産合計" value={formData.assets_current_total} onChange={(val) => handleInputChange('assets_current_total', val)} indent />
                                            <div className="pl-4 text-xs font-bold text-zinc-500 mb-1 mt-2">【固定資産】</div>
                                            <RenderBSField label="固定資産合計" value={formData.assets_fixed_total} onChange={(val) => handleInputChange('assets_fixed_total', val)} indent />
                                            <RenderBSField label="資産の部合計" value={formData.assets_total} onChange={(val) => handleInputChange('assets_total', val)} isBold isTotal />
                                        </div>
                                    </div>

                                    {/* 負債の部 */}
                                    <div>
                                        <h3 className="text-lg font-bold border-b-2 border-zinc-500 mb-4 pb-1">負債の部</h3>
                                        <div className="space-y-1">
                                            <div className="pl-4 text-xs font-bold text-zinc-500 mb-1">【流動負債】</div>
                                            <RenderBSField label="買掛金" value={formData.liabilities_current_payable} onChange={(val) => handleInputChange('liabilities_current_payable', val)} indent />
                                            <RenderBSField label="短期借入金" value={formData.liabilities_short_term_loans} onChange={(val) => handleInputChange('liabilities_short_term_loans', val)} indent />
                                            <div className="pl-4 text-xs font-bold text-zinc-500 mb-1 mt-2">【固定負債】</div>
                                            <RenderBSField label="長期借入金" value={formData.liabilities_long_term_loans} onChange={(val) => handleInputChange('liabilities_long_term_loans', val)} indent />
                                            <RenderBSField label="負債の部合計" value={formData.liabilities_total} onChange={(val) => handleInputChange('liabilities_total', val)} isBold isTotal />
                                        </div>
                                    </div>

                                    {/* 純資産の部 */}
                                    <div>
                                        <h3 className="text-lg font-bold border-b-2 border-zinc-500 mb-4 pb-1">{isCorporation ? '純資産の部' : '元入金・所得の部'}</h3>
                                        <div className="space-y-1">
                                            <div className="pl-4 text-xs font-bold text-zinc-500 mb-1">{isCorporation ? '【株主資本】' : '【元入金等】'}</div>
                                            <RenderBSField label={isCorporation ? '資 本 金' : '元 入 金'} value={formData.net_assets_capital} onChange={(val) => handleInputChange('net_assets_capital', val)} indent />
                                            <div className="pl-4 text-xs text-zinc-500 py-1">{isCorporation ? 'その他利益剰余金' : '所得金額'}</div>
                                            <RenderBSField label={isCorporation ? '繰越利益剰余金' : '今期純利益'} value={formData.net_assets_retained_earnings} onChange={(val) => handleInputChange('net_assets_retained_earnings', val)} indentPlus />
                                            <RenderBSField label={isCorporation ? '利益剰余金合計' : '元入金・所得合計'} value={formData.net_assets_retained_earnings_total} onChange={(val) => handleInputChange('net_assets_retained_earnings_total', val)} indent />
                                            <RenderBSField label={isCorporation ? '株主資本合計' : '元入金・所得等合計'} value={formData.net_assets_shareholders_equity} onChange={(val) => handleInputChange('net_assets_shareholders_equity', val)} indent isBold />
                                            <RenderBSField label={isCorporation ? '純資産の部合計' : '元入金・所得等の合計'} value={formData.net_assets_total} onChange={(val) => handleInputChange('net_assets_total', val)} isBold />
                                            <RenderBSField label={isCorporation ? '負債及び純資産の部合計' : '負債及び元入金・所得等の合計'} value={formData.liabilities_and_net_assets_total} onChange={(val) => handleInputChange('liabilities_and_net_assets_total', val)} isBold isTotal />
                                        </div>
                                    </div>
                                </div>

                                {isUnbalanced && (
                                    <div className="mt-6 p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-2 text-red-600 dark:text-red-400 text-xs font-bold">
                                        <AlertCircle className="w-4 h-4 shrink-0" />
                                        <span>資産合計と負債・純資産合計が一致していません（差額: ¥{(formData.assets_total - formData.liabilities_and_net_assets_total).toLocaleString()}）</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Step 3: Complete */}
                    {currentStep === 3 && (
                        <div className="flex flex-col items-center justify-center py-8 sm:py-12 px-2">
                            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-green-500/10 rounded-full flex items-center justify-center mb-5">
                                <Check className="w-8 h-8 sm:w-10 sm:h-10 text-green-500" />
                            </div>
                            <h3 className="text-xl sm:text-2xl font-bold text-text-main mb-2">インポート完了</h3>
                            <p className="text-xs sm:text-sm text-text-muted mb-6 sm:mb-8 text-center max-w-md leading-relaxed">
                                貸借対照表データの保存が完了しました。<br />
                                経営分析の比較データとして利用されます。
                            </p>
                            <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
                                <button onClick={onClose} className="btn-ghost h-10 px-5 justify-center">閉じる</button>
                                <button onClick={handleReset} className="btn-primary h-10 px-5 justify-center">続けてインポートする</button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer (Navigation) */}
                {currentStep === 2 && (
                    <div className="px-4 sm:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-border flex items-center justify-between gap-3 bg-surface-highlight/30">
                        <button
                            onClick={() => setCurrentStep(1)}
                            className="inline-flex items-center justify-center h-10 px-3 rounded-lg text-sm text-text-muted hover:text-text-main hover:bg-surface-highlight transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4 mr-1.5" />
                            戻る
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={isSaving}
                            className="btn-primary h-10 min-w-[140px] flex-1 sm:flex-none justify-center"
                        >
                            {isSaving ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    保存中...
                                </>
                            ) : (
                                <>
                                    <Save className="w-4 h-4 mr-2" />
                                    保存して完了
                                </>
                            )}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default BalanceSheetImportModal;
