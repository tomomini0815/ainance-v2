import React, { useState, useRef, useEffect } from 'react';
import { storageService } from '../services/storageService';
import {
    X,
    Upload,
    FileText,
    Save,
    Loader2,
    Plus,
    Trash2,
    Sparkles,
    Check,
    ArrowRight,
    ArrowLeft,
    Scale
} from 'lucide-react';
import { analyzePLDocumentWithVision } from '../services/geminiAIService';
import { yearlySettlementService, YearlySettlement } from '../services/yearlySettlementService';
import toast from 'react-hot-toast';

interface PreviousYearImportModalProps {
    isOpen: boolean;
    onClose: () => void;
    userId: string;
    businessType: 'individual' | 'corporation';
    onImportSuccess: () => void;
    initialData?: YearlySettlement | null;
}

const PreviousYearImportModal: React.FC<PreviousYearImportModalProps> = ({
    isOpen,
    onClose,
    userId,
    businessType,
    onImportSuccess,
    initialData
}) => {
    // Step 1: Upload/Select, Step 2: Verify/Edit, Step 3: Complete
    const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isEditMode, setIsEditMode] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [formData, setFormData] = useState<Omit<YearlySettlement, 'id' | 'created_at' | 'updated_at'>>({
        user_id: userId,
        business_type: businessType,
        year: new Date().getFullYear() - 1,
        revenue: 0,
        cost_of_sales: 0,
        operating_expenses: 0,
        non_operating_income: 0,
        non_operating_expenses: 0,
        extraordinary_income: 0,
        extraordinary_loss: 0,
        income_before_tax: 0,
        net_income: 0,
        category_breakdown: [],
        metadata: {},
        document_path: undefined,
        status: 'draft'
    });

    useEffect(() => {
        if (isOpen) {
            if (initialData) {
                // Edit existing data
                const { id, created_at, updated_at, ...rest } = initialData;
                setFormData({
                    ...rest,
                    user_id: userId, // Ensure userId matches
                });
                setIsEditMode(true);
                setCurrentStep(2); // Jump to verification step
            } else {
                // New import
                setCurrentStep(1);
                setSelectedFile(null);
                setIsEditMode(false);
                setFormData({
                    user_id: userId,
                    business_type: businessType,
                    year: new Date().getFullYear() - 1,
                    revenue: 0,
                    cost_of_sales: 0,
                    operating_expenses: 0,
                    non_operating_income: 0,
                    non_operating_expenses: 0,
                    extraordinary_income: 0,
                    extraordinary_loss: 0,
                    income_before_tax: 0,
                    net_income: 0,
                    category_breakdown: [],
                    metadata: {},
                    document_path: undefined,
                    status: 'draft'
                });
            }
            setIsAnalyzing(false);
            setIsSaving(false);
        }
    }, [isOpen, userId, businessType, initialData]);

    if (!isOpen) return null;

    const processFile = async (file: File) => {
        if (!file) return;

        const isImage = file.type.startsWith('image/');
        const isPdf = file.type === 'application/pdf';

        if (!isImage && !isPdf) {
            toast.error('画像ファイル（JPG/PNG）またはPDFファイルのみ対応しています');
            return;
        }

        setSelectedFile(file);
        setIsAnalyzing(true);

        try {
            const reader = new FileReader();
            reader.onloadend = async () => {
                const base64 = reader.result as string;
                const result = await analyzePLDocumentWithVision(base64);

                if (result) {
                    const settlement = yearlySettlementService.mapAiResultToSettlement(
                        result,
                        userId,
                        businessType,
                        { fileName: file.name }
                    );
                    setFormData(settlement);
                    setCurrentStep(2); // Move to verification step
                    toast.success('解析が完了しました。内容を確認してください。');
                } else {
                    toast.error('解析に失敗しました。手動で入力してください。');
                    // Even if failed, maybe let them go to manual?
                    // For now, stay on step 1 with error? Or go to step 2 with empty data?
                    // Let's go to step 2 so they can manually enter.
                    setCurrentStep(2);
                }
                setIsAnalyzing(false);
            };
            reader.readAsDataURL(file);
        } catch (error) {
            console.error('File Analysis Error:', error);
            toast.error('解析中にエラーが発生しました');
            setIsAnalyzing(false);
            setCurrentStep(2); // Allow manual input even on error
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

    const handleSave = async () => {
        setIsSaving(true);
        try {
            if (!formData.year || formData.year < 2000 || formData.year > 2100) {
                toast.error('有効な年度を入力してください');
                setIsSaving(false);
                return;
            }

            let documentPath = undefined;
            if (selectedFile) {
                try {
                    toast.loading('ファイルをアップロード中...', { id: 'upload-toast' });
                    documentPath = await storageService.uploadFinancialDocument(
                        userId,
                        selectedFile,
                        formData.year,
                        'pl'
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

            await yearlySettlementService.save(dataToSave);
            onImportSuccess();
            setCurrentStep(3); // Move to complete step
            setIsSaving(false);
        } catch (error) {
            console.error('Save Error:', error);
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
        setFormData({
            ...formData,
            year: new Date().getFullYear() - 1,
            revenue: 0,
            cost_of_sales: 0,
            operating_expenses: 0,
            non_operating_income: 0,
            non_operating_expenses: 0,
            extraordinary_income: 0,
            extraordinary_loss: 0,
            income_before_tax: 0,
            net_income: 0,
            category_breakdown: [],
            balance_sheet: {
                assets_current_cash: 0,
                assets_current_receivable: 0,
                assets_current_inventory: 0,
                assets_fixed_total: 0,
                liabilities_current_payable: 0,
                liabilities_short_term_loans: 0,
                liabilities_long_term_loans: 0,
                assets_total: 0,
                liabilities_total: 0,
                net_assets_total: 0
            },
            document_path: undefined,
            status: 'draft'
        });
    };

    const handleBSInputChange = (field: string, value: number) => {
        setFormData(prev => ({
            ...prev,
            balance_sheet: {
                ...(prev.balance_sheet || {}),
                [field]: value
            }
        }));
    };

    const handleInputChange = (field: string, value: any) => {
        setFormData(prev => {
            const newData: any = { ...prev, [field]: value };
            // Simple re-calc for display consistency if needed, but for now rely on manual input
            return newData;
        });
    };

    const addCategory = () => {
        setFormData(prev => ({
            ...prev,
            category_breakdown: [...prev.category_breakdown, { category: '', amount: 0, percentage: 0 }]
        }));
    };

    const updateCategory = (index: number, field: string, value: any) => {
        setFormData(prev => {
            const newBreakdown = [...prev.category_breakdown];
            newBreakdown[index] = { ...newBreakdown[index], [field]: value };
            return { ...prev, category_breakdown: newBreakdown };
        });
    };

    const removeCategory = (index: number) => {
        setFormData(prev => ({
            ...prev,
            category_breakdown: prev.category_breakdown.filter((_, i) => i !== index)
        }));
    };

    // --- Render Helpers ---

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
                        <span className="truncate">{businessType === 'corporation' ? '前年度決算データのインポート' : '前年度申告データのインポート'}</span>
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
                <div className="flex-1 overflow-y-auto px-3.5 py-4 sm:p-6">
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
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    accept="image/*,.pdf"
                                    onChange={handleFileChange}
                                />

                                <div className="bg-primary/10 w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                    {isAnalyzing ? (
                                        <Loader2 className="w-7 h-7 sm:w-8 sm:h-8 text-primary animate-spin" />
                                    ) : (
                                        <Upload className="w-7 h-7 sm:w-8 sm:h-8 text-primary" />
                                    )}
                                </div>

                                <h3 className="text-base sm:text-xl font-bold text-text-main mb-1.5">
                                    {isAnalyzing ? 'AI解析中...' : (businessType === 'corporation' ? '決算書をアップロード' : '申告・決算書をアップロード')}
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
                        <div className="space-y-6">
                            <div className="bg-surface-highlight/30 rounded-lg p-4 mb-6 border border-border/50">
                                <h3 className="text-sm font-semibold text-text-main mb-2 flex items-center">
                                    <Sparkles className="w-4 h-4 text-primary mr-2" />
                                    データ確認・修正
                                </h3>
                                <p className="text-sm text-text-muted">
                                    {isEditMode ? 'データを修正して保存してください。' : (selectedFile ? 'AI解析によって抽出されたデータです。誤りがないか確認し、必要に応じて修正してください。' : '手動でデータを入力してください。')}
                                </p>
                                {selectedFile && (
                                    <div className="mt-3 flex items-center text-xs text-text-muted bg-surface/50 p-2 rounded border border-border">
                                        <FileText className="w-3 h-3 mr-2" />
                                        参照ファイル: {selectedFile.name}
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Basic Info */}
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-medium text-text-muted mb-1">対象年度</label>
                                        <input
                                            type="number"
                                            value={formData.year}
                                            onChange={(e) => handleInputChange('year', parseInt(e.target.value))}
                                            className="input-field"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-text-muted mb-1">売上高</label>
                                        <input
                                            type="number"
                                            value={formData.revenue}
                                            onChange={(e) => handleInputChange('revenue', parseInt(e.target.value))}
                                            className="input-field"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-text-muted mb-1">売上原価</label>
                                        <input
                                            type="number"
                                            value={formData.cost_of_sales}
                                            onChange={(e) => handleInputChange('cost_of_sales', parseInt(e.target.value))}
                                            className="input-field"
                                        />
                                    </div>
                                </div>

                                {/* Profit Calc Flow */}
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-medium text-text-muted mb-1">販売費及び一般管理費</label>
                                        <input
                                            type="number"
                                            value={formData.operating_expenses}
                                            onChange={(e) => handleInputChange('operating_expenses', parseInt(e.target.value))}
                                            className="input-field"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-text-muted mb-1">営業外収益</label>
                                        <input
                                            type="number"
                                            value={formData.non_operating_income}
                                            onChange={(e) => handleInputChange('non_operating_income', parseInt(e.target.value))}
                                            className="input-field"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-text-muted mb-1">営業外費用</label>
                                        <input
                                            type="number"
                                            value={formData.non_operating_expenses}
                                            onChange={(e) => handleInputChange('non_operating_expenses', parseInt(e.target.value))}
                                            className="input-field"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Category Breakdown Section */}
                            <div className="bg-surface-highlight/10 rounded-xl p-3.5 sm:p-5 border border-border mt-4 sm:mt-6">
                                <div className="flex items-center justify-between mb-3 sm:mb-4 gap-2">
                                    <h3 className="text-xs sm:text-sm font-bold text-text-main flex items-center min-w-0">
                                        <div className="w-2 h-2 rounded-full bg-purple-500 mr-2 shrink-0" />
                                        <span className="truncate">主要カテゴリ別内訳（任意）</span>
                                    </h3>
                                    <button
                                        onClick={addCategory}
                                        className="text-xs inline-flex items-center text-primary hover:text-primary-hover font-medium transition-colors whitespace-nowrap shrink-0"
                                    >
                                        <Plus className="w-3.5 h-3.5 mr-1" />
                                        カテゴリを追加
                                    </button>
                                </div>
                                <div className="space-y-2.5">
                                    {formData.category_breakdown.map((item, index) => (
                                        <div key={index} className="flex items-center gap-2 sm:gap-3 bg-surface-highlight/20 p-2.5 sm:p-3 rounded-lg border border-border/50 group">
                                            <div className="flex-1 min-w-0">
                                                <input
                                                    type="text"
                                                    placeholder="カテゴリ名（例: 商品売上）"
                                                    value={item.category}
                                                    onChange={(e) => updateCategory(index, 'category', e.target.value)}
                                                    className="w-full bg-transparent border-none p-0 text-base sm:text-sm focus:ring-0 text-text-main placeholder-text-muted/50"
                                                />
                                            </div>
                                            <div className="w-28 sm:w-32 relative shrink-0">
                                                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-text-muted text-xs">¥</span>
                                                <input
                                                    type="number"
                                                    placeholder="金額"
                                                    value={item.amount}
                                                    onChange={(e) => updateCategory(index, 'amount', parseInt(e.target.value))}
                                                    className="w-full bg-surface-highlight/50 border border-border rounded-md pl-6 pr-2 py-1 text-right text-base sm:text-sm font-mono focus:ring-1 focus:ring-primary"
                                                />
                                            </div>
                                            <button
                                                onClick={() => removeCategory(index)}
                                                className="w-8 h-8 flex items-center justify-center text-text-muted hover:text-error hover:bg-error/10 rounded-lg sm:opacity-0 sm:group-hover:opacity-100 transition-all shrink-0"
                                                aria-label="カテゴリを削除"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                    {formData.category_breakdown.length === 0 && (
                                        <p className="text-xs text-text-muted text-center py-4 border-2 border-dashed border-border/50 rounded-lg">
                                            内訳を登録すると、統計比較がより詳細になります。
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Balance Sheet Verification Section (added for net assets) */}
                            <div className="bg-primary/5 rounded-xl p-5 border border-primary/20 mt-6">
                                <div className="flex items-center mb-4">
                                    <h3 className="text-sm font-bold text-text-main flex items-center">
                                        <Scale className="w-4 h-4 text-primary mr-2" />
                                        資産・負債の状態（B/S）
                                    </h3>
                                    <span className="ml-2 text-[10px] text-primary bg-primary/10 px-1.5 py-0.5 rounded">AI抽出</span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="md:col-span-3">
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                            <div>
                                                <label className="block text-[10px] font-medium text-text-muted mb-1">現預金</label>
                                                <input
                                                    type="number"
                                                    value={formData.balance_sheet?.assets_current_cash || 0}
                                                    onChange={(e) => handleBSInputChange('assets_current_cash', parseInt(e.target.value) || 0)}
                                                    className="input-field h-8 text-sm"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-medium text-text-muted mb-1">売掛金</label>
                                                <input
                                                    type="number"
                                                    value={formData.balance_sheet?.assets_current_receivable || 0}
                                                    onChange={(e) => handleBSInputChange('assets_current_receivable', parseInt(e.target.value) || 0)}
                                                    className="input-field h-8 text-sm"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-medium text-text-muted mb-1">棚卸資産</label>
                                                <input
                                                    type="number"
                                                    value={formData.balance_sheet?.assets_current_inventory || 0}
                                                    onChange={(e) => handleBSInputChange('assets_current_inventory', parseInt(e.target.value) || 0)}
                                                    className="input-field h-8 text-sm"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-medium text-text-muted mb-1">固定資産</label>
                                                <input
                                                    type="number"
                                                    value={formData.balance_sheet?.assets_fixed_total || 0}
                                                    onChange={(e) => handleBSInputChange('assets_fixed_total', parseInt(e.target.value) || 0)}
                                                    className="input-field h-8 text-sm"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-medium text-text-muted mb-1">買掛金</label>
                                                <input
                                                    type="number"
                                                    value={formData.balance_sheet?.liabilities_current_payable || 0}
                                                    onChange={(e) => handleBSInputChange('liabilities_current_payable', parseInt(e.target.value) || 0)}
                                                    className="input-field h-8 text-sm"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-medium text-text-muted mb-1">短期借入</label>
                                                <input
                                                    type="number"
                                                    value={formData.balance_sheet?.liabilities_short_term_loans || 0}
                                                    onChange={(e) => handleBSInputChange('liabilities_short_term_loans', parseInt(e.target.value) || 0)}
                                                    className="input-field h-8 text-sm"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-medium text-text-muted mb-1">長期借入</label>
                                                <input
                                                    type="number"
                                                    value={formData.balance_sheet?.liabilities_long_term_loans || 0}
                                                    onChange={(e) => handleBSInputChange('liabilities_long_term_loans', parseInt(e.target.value) || 0)}
                                                    className="input-field h-8 text-sm"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-text-muted mb-1">資産合計</label>
                                        <input
                                            type="number"
                                            value={formData.balance_sheet?.assets_total || 0}
                                            onChange={(e) => handleBSInputChange('assets_total', parseInt(e.target.value) || 0)}
                                            className="input-field"
                                            placeholder="資産の部 合計"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-text-muted mb-1">負債合計</label>
                                        <input
                                            type="number"
                                            value={formData.balance_sheet?.liabilities_total || 0}
                                            onChange={(e) => handleBSInputChange('liabilities_total', parseInt(e.target.value) || 0)}
                                            className="input-field"
                                            placeholder="負債の部 合計"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-primary mb-1">純資産合計 (Net Assets)</label>
                                        <input
                                            type="number"
                                            value={formData.balance_sheet?.net_assets_total || 0}
                                            onChange={(e) => handleBSInputChange('net_assets_total', parseInt(e.target.value) || 0)}
                                            className="input-field border-primary/50 bg-surface font-bold"
                                            placeholder="自己資本 / 元入金"
                                        />
                                    </div>
                                </div>
                                <p className="text-[10px] text-text-muted mt-2">
                                    ※ 損益計算書のみの書類でも、下部に「純資産」等の記載があればAIが自動的に抽出します。
                                </p>
                            </div>

                            <div className="border-t border-border pt-6 mt-6">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div>
                                        <label className="block text-xs font-medium text-text-muted mb-1">特別利益</label>
                                        <input
                                            type="number"
                                            value={formData.extraordinary_income}
                                            onChange={(e) => handleInputChange('extraordinary_income', parseInt(e.target.value))}
                                            className="input-field"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-text-muted mb-1">特別損失</label>
                                        <input
                                            type="number"
                                            value={formData.extraordinary_loss}
                                            onChange={(e) => handleInputChange('extraordinary_loss', parseInt(e.target.value))}
                                            className="input-field"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-primary mb-1">当期純利益</label>
                                        <input
                                            type="number"
                                            value={formData.net_income}
                                            onChange={(e) => handleInputChange('net_income', parseInt(e.target.value))}
                                            className="input-field border-primary/50 bg-primary/5 font-bold"
                                        />
                                    </div>
                                </div>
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
                                前年度{businessType === 'corporation' ? '決算データ' : '申告データ'}の保存が完了しました。<br />
                                経営分析の比較データとして利用されます。
                            </p>
                            <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
                                <button
                                    onClick={onClose}
                                    className="btn-ghost h-10 px-5 justify-center"
                                >
                                    閉じる
                                </button>
                                <button
                                    onClick={handleReset}
                                    className="btn-primary h-10 px-5 justify-center"
                                >
                                    続けてインポートする
                                </button>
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

export default PreviousYearImportModal;
