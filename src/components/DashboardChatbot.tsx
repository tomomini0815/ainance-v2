import React, { useState, useRef, useEffect } from 'react';
import { Send, X, MessageCircle, Minimize2, Calendar } from 'lucide-react';
import { useTransactions } from '../hooks/useTransactions';
import { useAuth } from '../hooks/useAuth';
import { useBusinessTypeContext } from '../context/BusinessTypeContext';
import { parseChatTransactionWithAI } from '../services/geminiAIService';
import { determineCategoryByKeyword, standardizeItemName } from '../services/keywordCategoryService';

const getLocalTodayString = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const DashboardChatbot: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState('');
    const [selectedDate, setSelectedDate] = useState<string>(getLocalTodayString);
    const [isDateManuallySelected, setIsDateManuallySelected] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const dateInputRef = useRef<HTMLInputElement>(null);
    const [messages, setMessages] = useState<{ role: 'user' | 'assistant', content: string }[]>([
        { role: 'assistant', content: 'こんにちは！AIアシスタントです。\n「タクシー代 2500円」のように入力すると、自動で帳簿に記録します。' }
    ]);

    const { user } = useAuth();
    const { currentBusinessType } = useBusinessTypeContext();
    const { createTransaction } = useTransactions(user?.id, currentBusinessType?.business_type);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOpen]);

    const handleSubmit = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!input.trim() || isProcessing) return;

        const userMessage = input;
        setInput('');
        setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
        setIsProcessing(true);

        try {
            if (!user?.id) throw new Error('ログインが必要です');

            // AI解析
            const aiData = await parseChatTransactionWithAI(userMessage);
            let transactionData;

            // テキスト内に明示的な日付表現があるか簡易判定
            const hasExplicitDateInText = /(\d{1,2}\s*[月\/\-]\s*\d{1,2}|昨日|一昨日|おととい|きのう|今日|きょう|先週|先月)/.test(userMessage);
            const resolvedDate = isDateManuallySelected
                ? selectedDate
                : (hasExplicitDateInText && aiData?.date ? aiData.date : selectedDate);

            if (aiData) {
                transactionData = {
                    item: aiData.item || 'AIチャット入力',
                    description: aiData.description || aiData.item,
                    amount: aiData.amount,
                    date: resolvedDate,
                    category: aiData.category || '未分類',
                    type: (aiData.type as 'income' | 'expense') || 'expense',
                    creator: user.id,
                    approval_status: 'pending' as const,
                    tags: ['ai-chat']
                };
            } else {
                // フォールバックロジック
                // (Optional: Implement fallback similar to OmniEntryPortal if needed, or rely on AI)
                // Simplified fallback for now
                let amount = 0;
                const amountTextMatch = userMessage.match(/((?:\d+[,\s]?)+(?:万(?:\s?\d+)*)?(?:千(?:\s?\d+)*)?円?)/);
                if (amountTextMatch) {
                    let text = amountTextMatch[1].replace(/円|,/g, '');
                    if (text.includes('万')) {
                        const parts = text.split('万');
                        amount = (parseFloat(parts[0]) || 0) * 10000;
                        if (parts[1]) amount += (parseFloat(parts[1].replace('千', '')) || 0) * 1000;
                    } else {
                        amount = parseFloat(text) || 0;
                    }
                }
                const detectedCategory = determineCategoryByKeyword(userMessage) || '未分類';

                const incomeKeywords = ['売上', '売り上げ', '収入', '入金', '給与', '給料', '賞与', 'ボーナス', '受取'];
                const isIncome = incomeKeywords.some(keyword => userMessage.includes(keyword));

                // 金額部分を説明から除去
                let cleanDescription = userMessage;
                if (amountTextMatch) {
                    cleanDescription = userMessage.replace(amountTextMatch[0], '').trim();
                }

                transactionData = {
                    item: standardizeItemName(cleanDescription || userMessage, detectedCategory),
                    description: cleanDescription || userMessage,
                    amount: amount,
                    date: selectedDate,
                    category: detectedCategory,
                    type: (isIncome ? 'income' : 'expense') as 'income' | 'expense',
                    creator: user.id,
                    approval_status: 'pending' as const,
                    tags: ['ai-chat', 'fallback']
                };
            }

            // 取引記録
            const result = await createTransaction(transactionData);
            if (result.error) throw result.error;

            setMessages(prev => [...prev, {
                role: 'assistant',
                content: `✅ 記録しました！\n日付: ${transactionData.date}\n科目: ${transactionData.category}\n金額: ¥${transactionData.amount.toLocaleString()}\n(確認待ちに追加されました)`
            }]);

            window.dispatchEvent(new CustomEvent('transactionRecorded'));

        } catch (error: any) {
            console.error('AI Chat Error:', error);
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: `❌ エラーが発生しました: ${error.message}`
            }]);
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] right-4 md:bottom-6 md:right-6 z-40 flex flex-col items-end transition-all duration-200 pointer-events-none">
            {/* Chat Window */}
            {isOpen && (
                <div className="relative bg-surface border border-border shadow-xl rounded-xl w-80 sm:w-96 h-[480px] mb-3 flex flex-col overflow-hidden pointer-events-auto">
                    <div className="flex-1 flex flex-col overflow-hidden bg-surface">
                        {/* Header */}
                        <div className="bg-slate-800 dark:bg-slate-900 px-4 py-3 border-b border-slate-700 flex justify-between items-center">
                            <div className="flex items-center gap-2">
                                <MessageCircle className="w-4 h-4 text-slate-200" />
                                <h3 className="text-sm font-semibold text-white">クイック記帳</h3>
                            </div>
                            <button onClick={() => setIsOpen(false)} className="text-slate-300 hover:text-white p-1 rounded-md hover:bg-white/10 transition-colors" aria-label="閉じる">
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-surface-highlight/30">
                            {messages.map((msg, idx) => (
                                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${msg.role === 'user'
                                        ? 'bg-primary text-white rounded-tr-none'
                                        : 'bg-surface border border-border text-text-main rounded-tl-none shadow-sm'
                                        }`}>
                                        {msg.content}
                                    </div>
                                </div>
                            ))}
                            {isProcessing && (
                                <div className="flex justify-start">
                                    <div className="bg-surface border border-border text-text-main rounded-2xl rounded-tl-none px-4 py-3 shadow-sm flex items-center gap-2">
                                        <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                        <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                        <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input */}
                        <form onSubmit={handleSubmit} className="p-3 border-t border-border bg-surface">
                            <div className="flex items-center gap-2">
                                {/* Date Picker Button */}
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => dateInputRef.current?.showPicker()}
                                        className={`p-2.5 rounded-xl transition-all ${isDateManuallySelected || selectedDate !== getLocalTodayString()
                                            ? 'bg-primary text-white shadow-lg shadow-primary/25'
                                            : 'bg-surface-highlight text-text-muted hover:text-text-main hover:bg-surface-highlight/80'
                                            }`}
                                        title={`日付を選択 (${selectedDate})`}
                                    >
                                        <Calendar className="w-5 h-5" />
                                    </button>
                                    {(isDateManuallySelected || selectedDate !== getLocalTodayString()) && (
                                        <span className="absolute -top-1 -right-1 flex h-3 w-3 pointer-events-none">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                                        </span>
                                    )}
                                    <input
                                        type="date"
                                        ref={dateInputRef}
                                        value={selectedDate}
                                        onChange={(e) => {
                                            if (e.target.value) {
                                                setSelectedDate(e.target.value);
                                                setIsDateManuallySelected(true);
                                            }
                                        }}
                                        onClick={(e) => {
                                            try {
                                                e.currentTarget.showPicker?.();
                                            } catch {
                                                // showPicker未対応ブラウザではネイティブ挙動に委ねる
                                            }
                                        }}
                                        aria-label="日付を選択 (基準日)"
                                        title="日付を選択 (基準日)"
                                        className="absolute inset-0 w-full h-full min-h-0 opacity-0 cursor-pointer z-10 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                                    />
                                </div>

                                <div className="relative flex-1">
                                    <input
                                        type="text"
                                        value={input}
                                        onChange={(e) => setInput(e.target.value)}
                                        placeholder="例: ランチ 1000円"
                                        className="w-full pl-4 pr-12 py-3 bg-surface-highlight border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 text-text-main text-sm"
                                        disabled={isProcessing}
                                    />
                                    <button
                                        type="submit"
                                        disabled={!input.trim() || isProcessing}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                                    >
                                        <Send className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center justify-center gap-2 h-12 w-12 sm:h-auto sm:w-auto sm:px-4 sm:py-2.5 rounded-xl shadow-md transition-all duration-150 pointer-events-auto border active:scale-95 ${isOpen
                    ? 'bg-surface text-text-secondary border-border hover:bg-surface-highlight'
                    : 'bg-[#0F172A] dark:bg-primary text-white border-slate-800 dark:border-primary hover:bg-slate-800 dark:hover:bg-primary-hover'
                    }`}
                aria-label={isOpen ? 'クイック記帳を閉じる' : 'クイック記帳を開く'}
            >
                {isOpen ? (
                    <>
                        <Minimize2 className="w-5 h-5" />
                        <span className="font-semibold text-xs sm:text-sm hidden sm:inline">閉じる</span>
                    </>
                ) : (
                    <>
                        <MessageCircle className="w-6 h-6 sm:w-5 sm:h-5" />
                        <span className="font-semibold text-xs sm:text-sm hidden sm:inline">クイック記帳</span>
                    </>
                )}
            </button>
        </div>
    );
};

export default DashboardChatbot;
