import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Upload,
    FileText,
    Download,
    Check,
    CheckCircle,
    XCircle,
    AlertTriangle,
    ArrowLeft,
    Trash2,
    RefreshCw,
    FileSpreadsheet,
    ArrowRight,
} from 'lucide-react';
import {
    importCSVFile,
    downloadCSVTemplate,
    CSVRow,
    ImportResult,
    DEFAULT_COLUMN_MAPPING,
    convertToTransactions,
} from '../services/csvImportService';
import { useTransactions } from '../hooks/useTransactions';
import { useAuth } from '../hooks/useAuth';
import ConfirmDialog from '../components/common/ConfirmDialog';

type ImportStep = 'upload' | 'preview' | 'result';

const CSVImportPage: React.FC = () => {
    const navigate = useNavigate();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [step, setStep] = useState<ImportStep>('upload');
    const [deleteRowIndex, setDeleteRowIndex] = useState<number | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [importResult, setImportResult] = useState<ImportResult | null>(null);
    const [previewData, setPreviewData] = useState<CSVRow[]>([]);
    const [error, setError] = useState<string | null>(null);

    // データ取得（エクスポート用）
    const { user } = useAuth();
    const { transactions } = useTransactions(user?.id);

    // CSVエクスポート機能
    const handleExport = useCallback(() => {
        if (!transactions || transactions.length === 0) {
            alert('エクスポートするデータがありません');
            return;
        }

        const headers = ['日付', '説明', '金額', 'カテゴリ', 'タイプ', 'ステータス'];
        const rows = transactions.map(t => [
            t.date,
            `"${t.description || t.item}"`,
            t.amount.toString(),
            `"${t.category}"`,
            t.type,
            t.approval_status || 'approved'
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');

        const blob = new Blob(['\ufeff', csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `取引データ_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, [transactions]);

    // ファイルアップロード処理
    const handleFileSelect = useCallback(async (selectedFile: File) => {
        setError(null);
        setFile(selectedFile);

        // ファイル形式チェック
        if (!selectedFile.name.endsWith('.csv')) {
            setError('CSVファイルのみアップロード可能です');
            return;
        }

        // ファイルサイズチェック（10MB以下）
        if (selectedFile.size > 10 * 1024 * 1024) {
            setError('ファイルサイズは10MB以下にしてください');
            return;
        }

        setIsProcessing(true);
        try {
            const result = await importCSVFile(selectedFile, DEFAULT_COLUMN_MAPPING);
            setImportResult(result);
            setPreviewData(result.importedData);
            setStep('preview');
        } catch (err) {
            setError('ファイルの読み込みに失敗しました');
        } finally {
            setIsProcessing(false);
        }
    }, []);

    // ドラッグ＆ドロップ処理
    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);

        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFileSelect(files[0]);
        }
    }, [handleFileSelect]);

    // ファイル選択ダイアログ
    const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            handleFileSelect(files[0]);
        }
    }, [handleFileSelect]);

    // インポート実行
    const handleImport = useCallback(async () => {
        if (!importResult || previewData.length === 0) return;

        setIsProcessing(true);
        try {
            // 取引データに変換
            const transactions = convertToTransactions(previewData);

            // ここで実際のデータベースに保存する処理を追加
            // 現時点ではローカルストレージに保存するデモ
            const existingData = localStorage.getItem('ainance_transactions');
            const existing = existingData ? JSON.parse(existingData) : [];
            const merged = [...existing, ...transactions];
            localStorage.setItem('ainance_transactions', JSON.stringify(merged));

            setStep('result');
        } catch (err) {
            setError('インポートに失敗しました');
        } finally {
            setIsProcessing(false);
        }
    }, [importResult, previewData]);

    // リセット
    const handleReset = useCallback(() => {
        setStep('upload');
        setFile(null);
        setImportResult(null);
        setPreviewData([]);
        setError(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    }, []);

    // プレビューから行を削除（確認ダイアログを開く）
    const handleRemoveRow = useCallback((index: number) => {
        setDeleteRowIndex(index);
    }, []);

    const handleConfirmRemoveRow = useCallback(() => {
        if (deleteRowIndex === null) return;
        setPreviewData(prev => prev.filter((_, i) => i !== deleteRowIndex));
        setDeleteRowIndex(null);
    }, [deleteRowIndex]);

    return (
        <div className="min-h-dvh bg-background">
            <main className="w-full px-0 sm:px-4 lg:px-5 py-1 sm:py-3">
                {/* ステッププログレス & アクション（確定申告サポートと同一仕様） */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 mb-3">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                            {[
                                { id: 'upload' as ImportStep, title: 'ファイル選択', shortTitle: '選択', icon: Upload },
                                { id: 'preview' as ImportStep, title: 'プレビュー確認', shortTitle: '確認', icon: FileSpreadsheet },
                                { id: 'result' as ImportStep, title: '完了', shortTitle: '完了', icon: CheckCircle },
                            ].map((s, index) => {
                                const currentIndex = ['upload', 'preview', 'result'].indexOf(step);
                                const isCompleted = index < currentIndex;
                                const isCurrent = index === currentIndex;
                                const StepIcon = s.icon;
                                return (
                                    <React.Fragment key={s.id}>
                                        <div className="flex flex-col items-center">
                                            <div
                                                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all ${
                                                    isCompleted
                                                        ? 'bg-success text-white'
                                                        : isCurrent
                                                            ? 'bg-primary text-white'
                                                            : 'bg-surface-highlight text-text-muted border border-border'
                                                }`}
                                            >
                                                {isCompleted ? (
                                                    <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                                ) : (
                                                    <StepIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                                )}
                                            </div>
                                            <span
                                                className={`text-[10px] sm:text-xs mt-1 whitespace-nowrap ${
                                                    index <= currentIndex ? 'text-text-main font-semibold' : 'text-text-muted'
                                                }`}
                                            >
                                                <span className="sm:hidden">{s.shortTitle}</span>
                                                <span className="hidden sm:inline">{s.title}</span>
                                            </span>
                                        </div>
                                        {index < 2 && (
                                            <div
                                                className={`flex-1 h-0.5 mx-1.5 sm:mx-2 rounded -mt-4 sm:-mt-5 ${
                                                    isCompleted ? 'bg-success' : 'bg-slate-400 dark:bg-slate-600'
                                                }`}
                                            />
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
                        <button
                            onClick={handleExport}
                            className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-3 sm:px-3.5 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors text-[13px] sm:text-xs font-semibold whitespace-nowrap active:scale-[0.98]"
                        >
                            <Download className="w-3.5 h-3.5 shrink-0" />
                            <span>エクスポート</span>
                        </button>
                        <button
                            onClick={() => downloadCSVTemplate()}
                            className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-3 sm:px-3.5 bg-surface border border-border text-text-main rounded-lg hover:bg-surface-highlight transition-colors text-[13px] sm:text-xs font-medium whitespace-nowrap active:scale-[0.98]"
                        >
                            <FileText className="w-3.5 h-3.5 text-text-muted shrink-0" />
                            <span>テンプレート</span>
                        </button>
                    </div>
                </div>

                {/* メインコンテンツ */}
                <AnimatePresence mode="wait">
                    {/* ステップ1: ファイルアップロード */}
                    {step === 'upload' && (
                        <motion.div
                            key="upload"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-6"
                        >
                            {/* ドロップゾーン */}
                            <div
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                                onClick={() => fileInputRef.current?.click()}
                                className={`border-2 border-dashed rounded-2xl p-6 sm:p-12 text-center cursor-pointer transition-all ${isDragging
                                    ? 'border-primary bg-primary/5'
                                    : 'border-border hover:border-primary/50 bg-surface'
                                    }`}
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".csv"
                                    onChange={handleFileInputChange}
                                    className="hidden"
                                />
                                <div className="flex flex-col items-center">
                                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${isDragging ? 'bg-primary/20' : 'bg-surface'
                                        }`}>
                                        <Upload className={`w-8 h-8 ${isDragging ? 'text-primary' : 'text-text-muted'}`} />
                                    </div>
                                    <p className="text-lg font-medium text-text-main mb-2">
                                        {isDragging ? 'ここにドロップ' : 'CSVファイルをドラッグ＆ドロップ'}
                                    </p>
                                    <p className="text-text-muted text-sm mb-4">
                                        または<span className="text-primary mx-1">クリック</span>してファイルを選択
                                    </p>
                                    <p className="text-text-muted text-xs">
                                        対応形式: CSV（UTF-8）、最大10MB
                                    </p>
                                </div>
                            </div>

                            {/* エラー表示 */}
                            {error && (
                                <div className="flex items-center p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                                    <XCircle className="w-5 h-5 text-red-500 mr-3" />
                                    <span className="text-red-500">{error}</span>
                                </div>
                            )}

                            {/* 処理中表示 */}
                            {isProcessing && (
                                <div className="flex items-center justify-center p-8">
                                    <RefreshCw className="w-8 h-8 text-primary animate-spin mr-4" />
                                    <span className="text-text-main">ファイルを解析中...</span>
                                </div>
                            )}

                            {/* 使い方ガイド */}
                            <div className="bg-surface rounded-xl border border-border p-6">
                                <h3 className="font-bold text-text-main mb-4 flex items-center">
                                    <FileSpreadsheet className="w-5 h-5 mr-2 text-primary" />
                                    CSVファイルの形式について
                                </h3>
                                <div className="grid md:grid-cols-2 gap-6">
                                    <div>
                                        <h4 className="font-medium text-text-main mb-2">必須カラム</h4>
                                        <ul className="text-text-muted text-sm space-y-1">
                                            <li>• <strong>日付</strong>: 2024/01/01 形式など</li>
                                            <li>• <strong>摘要</strong>: 取引の説明</li>
                                            <li>• <strong>金額</strong>: 数値（カンマ区切り可）</li>
                                            <li>• <strong>種別</strong>: 収入 or 支出</li>
                                            <li>• <strong>勘定科目</strong>: 経費カテゴリ</li>
                                        </ul>
                                    </div>
                                    <div>
                                        <h4 className="font-medium text-text-main mb-2">オプションカラム</h4>
                                        <ul className="text-text-muted text-sm space-y-1">
                                            <li>• <strong>メモ</strong>: 補足情報</li>
                                            <li>• <strong>取引先</strong>: 取引先名</li>
                                        </ul>
                                        <div className="mt-4 p-3 bg-blue-500/10 rounded-lg">
                                            <p className="text-blue-400 text-sm">
                                                💡 テンプレートをダウンロードすると、正しい形式がわかります
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* ステップ2: プレビュー */}
                    {step === 'preview' && (
                        <motion.div
                            key="preview"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-6"
                        >
                            {/* サマリー */}
                            <div className="grid grid-cols-4 gap-4">
                                <div className="bg-surface rounded-xl border border-border p-4">
                                    <p className="text-text-muted text-sm mb-1">総行数</p>
                                    <p className="text-2xl font-bold text-text-main">{importResult?.totalRows || 0}</p>
                                </div>
                                <div className="bg-surface rounded-xl border border-border p-4">
                                    <p className="text-text-muted text-sm mb-1">成功</p>
                                    <p className="text-2xl font-bold text-green-500">{previewData.length}</p>
                                </div>
                                <div className="bg-surface rounded-xl border border-border p-4">
                                    <p className="text-text-muted text-sm mb-1">エラー</p>
                                    <p className="text-2xl font-bold text-red-500">{importResult?.errorCount || 0}</p>
                                </div>
                                <div className="bg-surface rounded-xl border border-border p-4">
                                    <p className="text-text-muted text-sm mb-1">ファイル</p>
                                    <p className="text-sm font-medium text-text-main truncate">{file?.name}</p>
                                </div>
                            </div>

                            {/* エラー一覧 */}
                            {importResult && importResult.errors.length > 0 && (
                                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                                    <h3 className="font-bold text-red-400 mb-3 flex items-center">
                                        <AlertTriangle className="w-5 h-5 mr-2" />
                                        バリデーションエラー ({importResult.errors.length}件)
                                    </h3>
                                    <div className="max-h-40 overflow-y-auto space-y-1">
                                        {importResult.errors.slice(0, 10).map((err, index) => (
                                            <p key={index} className="text-red-300 text-sm">
                                                行 {err.row}: {err.message}
                                            </p>
                                        ))}
                                        {importResult.errors.length > 10 && (
                                            <p className="text-red-400 text-sm">
                                                他 {importResult.errors.length - 10} 件のエラー...
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* プレビューテーブル */}
                            <div className="bg-surface rounded-xl border border-border overflow-hidden">
                                <div className="p-4 border-b border-border flex justify-between items-center">
                                    <h3 className="font-bold text-text-main">
                                        インポートデータのプレビュー
                                    </h3>
                                    <span className="text-text-muted text-sm">
                                        {previewData.length}件のデータ
                                    </span>
                                </div>
                                {/* モバイル: カードリスト表示 */}
                                <div className="md:hidden divide-y divide-border max-h-96 overflow-y-auto">
                                    {previewData.slice(0, 50).map((row, index) => (
                                        <div key={index} className="px-3 py-2.5 hover:bg-background/50 transition-colors">
                                            <div className="flex items-center justify-between gap-2 mb-1">
                                                <div className="text-[13px] font-semibold text-text-main truncate flex-1">
                                                    {row.description}
                                                </div>
                                                <div className={`text-sm font-bold tabular-nums shrink-0 ${row.type === 'income' ? 'text-secondary' : 'text-text-main'}`}>
                                                    {row.type === 'income' ? '+' : '-'}¥{row.amount.toLocaleString()}
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                                    <span className="text-[11px] text-text-muted tabular-nums">{row.date}</span>
                                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${row.type === 'income'
                                                        ? 'bg-success/10 text-success'
                                                        : 'bg-surface-highlight text-text-secondary border border-border'
                                                        }`}>
                                                        {row.type === 'income' ? '収入' : '支出'}
                                                    </span>
                                                    <span className="px-1.5 py-0.5 rounded bg-surface-highlight border border-border text-[10px] text-text-secondary truncate max-w-[120px]">
                                                        {row.category}
                                                    </span>
                                                </div>
                                                <button
                                                    onClick={() => handleRemoveRow(index)}
                                                    className="tbl-mobile-btn-danger shrink-0"
                                                    aria-label="削除"
                                                    title="削除"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                    {previewData.length > 50 && (
                                        <div className="p-3 text-center text-text-muted text-xs">
                                            他 {previewData.length - 50} 件のデータがあります...
                                        </div>
                                    )}
                                </div>

                                {/* デスクトップ: テーブル表示 */}
                                <div className="hidden md:block overflow-x-auto max-h-96">
                                    <table className="w-full text-sm">
                                        <thead className="bg-background sticky top-0">
                                            <tr>
                                                <th className="text-left px-4 py-3 text-text-muted font-medium">日付</th>
                                                <th className="text-left px-4 py-3 text-text-muted font-medium">摘要</th>
                                                <th className="text-right px-4 py-3 text-text-muted font-medium">金額</th>
                                                <th className="text-center px-4 py-3 text-text-muted font-medium">種別</th>
                                                <th className="text-left px-4 py-3 text-text-muted font-medium">勘定科目</th>
                                                <th className="text-right px-4 py-3 text-text-muted font-semibold">操作</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {previewData.slice(0, 50).map((row, index) => (
                                                <tr key={index} className="hover:bg-background/50">
                                                    <td className="px-4 py-3 text-text-main">{row.date}</td>
                                                    <td className="px-4 py-3 text-text-main max-w-xs truncate">{row.description}</td>
                                                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                                                        <span className={row.type === 'income' ? 'text-secondary' : 'text-text-main'}>
                                                            {row.type === 'income' ? '+' : '-'}¥{row.amount.toLocaleString()}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        <span className={`px-2 py-0.5 rounded-md text-xs font-medium ${row.type === 'income'
                                                            ? 'bg-success/10 text-success'
                                                            : 'bg-surface-highlight text-text-secondary border border-border'
                                                            }`}>
                                                            {row.type === 'income' ? '収入' : '支出'}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-text-main">{row.category}</td>
                                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                                        <div className="flex justify-end">
                                                            <button
                                                                onClick={() => handleRemoveRow(index)}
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
                                    {previewData.length > 50 && (
                                        <div className="p-4 text-center text-text-muted text-sm">
                                            他 {previewData.length - 50} 件のデータがあります...
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* アクションボタン */}
                            <div className="grid grid-cols-2 sm:flex sm:justify-between gap-2 sm:gap-3">
                                <button
                                    onClick={handleReset}
                                    className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-11 px-3 sm:px-5 bg-surface border border-border rounded-lg hover:bg-surface-highlight transition-colors text-[13px] sm:text-sm font-medium text-text-main active:scale-[0.98]"
                                >
                                    <ArrowLeft className="w-4 h-4 shrink-0" />
                                    <span>やり直す</span>
                                </button>
                                <button
                                    onClick={handleImport}
                                    disabled={previewData.length === 0 || isProcessing}
                                    className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-11 px-3 sm:px-5 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors text-[13px] sm:text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
                                >
                                    {isProcessing ? (
                                        <>
                                            <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                                            <span>インポート中...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>インポート実行</span>
                                            <ArrowRight className="w-4 h-4 shrink-0" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* ステップ3: 完了 */}
                    {step === 'result' && (
                        <motion.div
                            key="result"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="text-center py-12"
                        >
                            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-500/20 mb-6">
                                <CheckCircle className="w-10 h-10 text-green-500" />
                            </div>
                            <h2 className="text-2xl font-bold text-text-main mb-4">
                                インポート完了
                            </h2>
                            <p className="text-text-muted mb-8">
                                {previewData.length}件の取引データを正常にインポートしました
                            </p>
                            <div className="flex flex-col sm:flex-row justify-center gap-2 sm:gap-3 max-w-md mx-auto">
                                <button
                                    onClick={handleReset}
                                    className="inline-flex items-center justify-center gap-2 h-10 sm:h-11 px-5 bg-surface border border-border rounded-lg hover:bg-surface-highlight transition-colors text-[13px] sm:text-sm font-medium text-text-main active:scale-[0.98]"
                                >
                                    <Upload className="w-4 h-4 shrink-0" />
                                    <span>別のファイルをインポート</span>
                                </button>
                                <button
                                    onClick={() => navigate('/transaction-history')}
                                    className="inline-flex items-center justify-center gap-2 h-10 sm:h-11 px-5 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors text-[13px] sm:text-sm font-semibold active:scale-[0.98]"
                                >
                                    <FileText className="w-4 h-4 shrink-0" />
                                    <span>取引履歴を確認</span>
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>

            <ConfirmDialog
                isOpen={deleteRowIndex !== null}
                title="この行を削除しますか？"
                message={
                    deleteRowIndex !== null && previewData[deleteRowIndex]
                        ? `「${previewData[deleteRowIndex].item || 'この行'}（¥${Math.abs(previewData[deleteRowIndex].amount || 0).toLocaleString()}）」をインポート対象から削除します。`
                        : 'この行をインポート対象から削除します。'
                }
                confirmLabel="削除する"
                onConfirm={handleConfirmRemoveRow}
                onCancel={() => setDeleteRowIndex(null)}
            />
        </div>
    );
};

export default CSVImportPage;
