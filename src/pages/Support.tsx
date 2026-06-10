import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Search, User, Settings, AlertCircle, MessageSquare, ExternalLink, X, FileText, ChevronRight } from 'lucide-react';
import { isSupportFeaturePlanned } from '../utils/supportFeatureStatus';

interface SearchArticle {
    title: string;
    path: string;
    category: string;
    keywords: string[];
}

const Support: React.FC = () => {
    const navigate = useNavigate();
    const [searchQuery, setSearchQuery] = useState('');

    const categories = [
        {
            icon: User,
            title: 'アカウント・登録',
            description: '登録方法、パスワードリセット、アカウント設定など',
            color: 'text-blue-400',
            bg: 'bg-blue-500/10',
            path: '/support/account'
        },
        {
            icon: Settings,
            title: '機能・操作方法',
            description: 'レシート読取、チャット経理、確定申告機能の使い方',
            color: 'text-indigo-400',
            bg: 'bg-indigo-500/10',
            path: '/support/features'
        },
        {
            icon: AlertCircle,
            title: 'トラブルシューティング',
            description: 'エラーが表示される場合や、動作が遅い場合の対処法',
            color: 'text-rose-400',
            bg: 'bg-rose-500/10',
            path: '/support/troubleshooting'
        }
    ];

    const popularArticles = [
        { title: '領収書の読み取り精度を上げるコツは？', path: '/support/receipt-tips' },
        { title: 'インボイス制度への対応について', path: '/support/invoice-compliance' },
        { title: '退会方法とデータの取り扱いについて', path: '/support/account-deletion' },
        { title: '複数のデバイスで利用できますか？', path: '/support/multi-device' }
    ];

    const allArticles: SearchArticle[] = [
        // アカウント・登録
        { title: '新規登録の方法について', path: '/support/account', category: 'アカウント・登録', keywords: ['登録', '新規', 'アカウント', '作成', 'はじめ方'] },
        { title: 'ログインできない場合の対処法', path: '/support/account', category: 'アカウント・登録', keywords: ['ログイン', '失敗', 'エラー', '入れない', 'パスワード'] },
        { title: 'ソーシャルログイン（Google連携）について', path: '/support/account', category: 'アカウント・登録', keywords: ['google', 'ソーシャル', '連携', 'グーグル', 'ログイン'] },
        { title: '2段階認証（MFA）の設定方法', path: '/support/account', category: 'アカウント・登録', keywords: ['2段階', '二段階', '認証', 'セキュリティ', 'mfa', 'スマホ'] },
        { title: 'パスワードの変更手順', path: '/support/account', category: 'アカウント・登録', keywords: ['パスワード', '変更', '設定', 'リセット'] },
        { title: 'パスワードを忘れた場合', path: '/support/account', category: 'アカウント・登録', keywords: ['パスワード', '忘れた', '紛失', '再設定', 'リセット'] },
        { title: 'ログイン履歴の確認方法', path: '/support/account', category: 'アカウント・登録', keywords: ['履歴', 'ログイン', '確認', 'アクセス', 'セキュリティ'] },
        { title: '不審なアクティビティを検知した場合', path: '/support/account', category: 'アカウント・登録', keywords: ['不審', '不正', 'アクセス', 'ハッキング', '乗っ取り'] },
        { title: 'プロフィールの編集（名前などの変更）', path: '/support/account', category: 'アカウント・登録', keywords: ['プロフィール', '名前', '変更', '編集', '設定'] },
        { title: 'メールアドレスの変更手順', path: '/support/account', category: 'アカウント・登録', keywords: ['メール', 'アドレス', '変更', '設定'] },
        { title: '通知設定（メール・プッシュ）の変更', path: '/support/account', category: 'アカウント・登録', keywords: ['通知', '設定', 'メール', '変更', '停止', '受信'] },
        
        // 機能・操作方法
        { title: '領収書・レシートの写真撮影ガイド', path: '/support/receipt-tips', category: '機能・操作方法', keywords: ['レシート', '領収書', '撮影', 'コツ', '写真', 'カメラ', 'ocr'] },
        { title: '取引の手動入力方法', path: '/support/features', category: '機能・操作方法', keywords: ['手動', '入力', '取引', '登録', '手入力'] },
        { title: 'CSVファイルでの一括インポート', path: '/support/features', category: '機能・操作方法', keywords: ['csv', 'インポート', '取り込み', '一括', 'ファイル'] },
        { title: 'AIチャット経理機能の使い方', path: '/support/features', category: '機能・操作方法', keywords: ['ai', 'チャット', '対話', '音声', '入力', '会話'] },
        { title: '音声入力のコツ', path: '/support/features', category: '機能・操作方法', keywords: ['音声', '入力', 'マイク', 'コツ', '話す'] },
        { title: '「未分類」取引の仕訳方法', path: '/support/features', category: '機能・操作方法', keywords: ['未分類', '仕訳', 'カテゴリ', '勘定科目', '分類'] },
        { title: '確定申告書Bの自動作成手順', path: '/support/features', category: '機能・操作方法', keywords: ['確定申告', '自動作成', '申告書B', '申告', '作成', '手順'] },
        { title: 'e-Tax（国税電子申告）とのデータ連携', path: '/support/features', category: '機能・操作方法', keywords: ['e-tax', 'イータックス', '連携', '国税', '送信', '電子申告'] },
        { title: '請求書・見積書の作成・送付方法', path: '/support/invoice-compliance', category: '機能・操作方法', keywords: ['請求書', '見積書', '作成', '送付', 'インボイス', 'pdf'] },
        { title: 'テンプレート各種のダウンロード', path: '/support/features', category: '機能・操作方法', keywords: ['テンプレート', 'ダウンロード', 'フォーマット', 'ファイル', 'pdf'] },
        { title: 'ダッシュボード画面の見方', path: '/support/features', category: '機能・操作方法', keywords: ['ダッシュボード', '見方', 'グラフ', '収支', '利益', '予算'] },
        { title: '経営レポートの出力・分析方法', path: '/support/features', category: '機能・操作方法', keywords: ['レポート', '経営', '分析', '出力', 'エクスポート', 'pdf'] },
        { title: 'キャッシュフロー予測の使い方', path: '/support/features', category: '機能・操作方法', keywords: ['キャッシュフロー', '予測', '資金繰り', 'グラフ'] },
        { title: 'カスタムタグによる取引管理', path: '/support/features', category: '機能・操作方法', keywords: ['タグ', 'カスタム', '管理', '絞り込み', '分類'] },
        
        // トラブルシューティング
        { title: '「ログインに失敗しました」と表示される場合の対処法', path: '/support/troubleshooting', category: 'トラブルシューティング', keywords: ['ログイン', '失敗', 'エラー', 'ロック', 'パスワード'] },
        { title: '画像のアップロードができない・失敗する場合', path: '/support/troubleshooting', category: 'トラブルシューティング', keywords: ['画像', 'アップロード', '失敗', 'サイズ', '形式', 'heic'] },
        { title: '画面が真っ白になり進まない・フリーズする', path: '/support/troubleshooting', category: 'トラブルシューティング', keywords: ['真っ白', 'フリーズ', '動かない', '白画面', 'ロード', 'エラー'] },
        { title: '「オフラインモード」と表示され同期できない', path: '/support/troubleshooting', category: 'トラブルシューティング', keywords: ['オフライン', 'オフラインモード', 'ネット', '通信', '同期', 'wi-fi'] },
        { title: 'データがデバイス間で同期されない場合の確認方法', path: '/support/troubleshooting', category: 'トラブルシューティング', keywords: ['同期', '反映', '反映されない', 'データ', 'デバイス'] },
        { title: 'アプリの動作が非常に遅い・重いと感じる場合', path: '/support/troubleshooting', category: 'トラブルシューティング', keywords: ['遅い', '重い', 'パフォーマンス', '動作', 'キャッシュ', '容量'] },
        { title: '推奨動作環境の確認', path: '/support/troubleshooting', category: 'トラブルシューティング', keywords: ['推奨', '環境', '動作環境', '対応', 'ブラウザ', 'スマホ'] },
        { title: 'キャッシュのクリア手順（Chrome, Safari, Edge）', path: '/support/troubleshooting', category: 'トラブルシューティング', keywords: ['キャッシュ', 'クリア', '削除', '閲覧履歴', 'ブラウザ'] },
        { title: 'システムのバグや不具合の報告手順', path: '/support/troubleshooting', category: 'トラブルシューティング', keywords: ['バグ', '報告', '不具合', 'エラー', '問い合わせ', 'サポート'] },
    ];

    const filteredArticles = searchQuery.trim() === '' 
        ? [] 
        : allArticles.filter(art => {
            const query = searchQuery.toLowerCase();
            return (
                art.title.toLowerCase().includes(query) ||
                art.category.toLowerCase().includes(query) ||
                art.keywords.some(kw => kw.toLowerCase().includes(query))
            );
        });

    return (
        <div className="min-h-screen bg-slate-950 text-white font-sans">
            {/* Header */}
            <div className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-xl border-b border-white/5">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                    <button
                        onClick={() => navigate('/')}
                        className="flex items-center space-x-2 text-slate-400 hover:text-white transition-colors group"
                    >
                        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                        <span>ホームに戻る</span>
                    </button>
                </div>
            </div>

            {/* Hero Section */}
            <div className="bg-slate-900 border-b border-white/5 py-20 px-4 relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.08)_0%,transparent_70%)] pointer-events-none"></div>
                <div className="max-w-3xl mx-auto text-center relative z-10">
                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-4xl font-bold mb-6 bg-gradient-to-r from-white via-white to-slate-400 bg-clip-text text-transparent"
                    >
                        サポートセンター
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="text-slate-400 mb-10 text-lg"
                    >
                        困ったときは、まずこちらをご確認ください
                    </motion.p>

                    {/* Search Bar */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="relative max-w-xl mx-auto"
                    >
                        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                            <Search className="w-5 h-5 text-slate-500" />
                        </div>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-12 pr-12 py-4 bg-slate-800 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all shadow-lg shadow-black/30"
                            placeholder="キーワードで検索（例：パスワード、インボイス）"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                className="absolute inset-y-0 right-4 flex items-center text-slate-500 hover:text-white transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        )}
                    </motion.div>
                </div>
            </div>

            {/* Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                <AnimatePresence mode="wait">
                    {searchQuery.trim() !== '' ? (
                        /* Search Results */
                        <motion.div
                            key="search-results"
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -15 }}
                            transition={{ duration: 0.2 }}
                        >
                            <div className="flex items-center justify-between mb-8">
                                <h2 className="text-2xl font-bold">
                                    「{searchQuery}」の検索結果 ({filteredArticles.length}件)
                                </h2>
                                <button 
                                    onClick={() => setSearchQuery('')}
                                    className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors flex items-center space-x-1"
                                >
                                    <span>検索をクリア</span>
                                </button>
                            </div>

                            {filteredArticles.length > 0 ? (
                                <div className="bg-slate-900/50 rounded-2xl border border-white/5 p-6 mb-20 shadow-xl">
                                    <ul className="divide-y divide-white/5">
                                        {filteredArticles.map((article, index) => (
                                            <li key={index}>
                                                <button
                                                    onClick={() => navigate(article.path)}
                                                    className="w-full flex items-center justify-between py-5 text-left hover:text-indigo-400 transition-all group px-2 rounded-xl hover:bg-white/[0.02]"
                                                >
                                                    <div className="flex items-center space-x-4">
                                                        <div className="w-10 h-10 bg-indigo-500/10 rounded-xl flex items-center justify-center flex-shrink-0 text-indigo-400 group-hover:scale-110 transition-transform">
                                                            <FileText className="w-5 h-5" />
                                                        </div>
                                                        <div>
                                                            <div className="mb-1 flex flex-wrap items-center gap-2">
                                                                <span className="text-slate-300 group-hover:text-indigo-300 font-medium">{article.title}</span>
                                                                {isSupportFeaturePlanned(article.title) && (
                                                                    <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-xs font-medium text-amber-300">
                                                                        今後実装予定
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <span className="text-xs text-slate-500 bg-slate-800/80 px-2 py-0.5 rounded border border-white/5">{article.category}</span>
                                                        </div>
                                                    </div>
                                                    <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all" />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ) : (
                                <div className="text-center py-20 bg-slate-900/30 rounded-2xl border border-white/5 border-dashed mb-20">
                                    <AlertCircle className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                                    <p className="text-slate-400 text-lg font-medium">該当する記事が見つかりませんでした</p>
                                    <p className="text-slate-600 text-sm mt-2">別のキーワードでお試しいただくか、カテゴリーからお探しください。</p>
                                </div>
                            )}
                        </motion.div>
                    ) : (
                        /* Categories & Popular Articles (Default) */
                        <motion.div
                            key="default-content"
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -15 }}
                            transition={{ duration: 0.2 }}
                        >
                            {/* Categories */}
                            <h2 className="text-2xl font-bold mb-8">カテゴリーから探す</h2>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
                                {categories.map((cat, index) => (
                                    <motion.div
                                        key={index}
                                        initial={{ opacity: 0, y: 20 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: index * 0.1 }}
                                        onClick={() => navigate(cat.path)}
                                        className="p-6 rounded-2xl border bg-slate-900/50 border-white/5 hover:border-white/10 hover:bg-slate-900 cursor-pointer group shadow-lg hover:shadow-indigo-500/5 transition-all"
                                    >
                                        <div className="flex flex-col items-center text-center">
                                            <div className={`w-14 h-14 rounded-2xl ${cat.bg} flex items-center justify-center flex-shrink-0 group-hover:scale-115 transition-transform mb-4`}>
                                                <cat.icon className={`w-7 h-7 ${cat.color}`} />
                                            </div>
                                            <h3 className="text-lg font-bold group-hover:text-indigo-400 transition-colors mb-2">{cat.title}</h3>
                                            <p className="text-slate-400 text-sm leading-relaxed">{cat.description}</p>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>

                            {/* Popular Articles */}
                            <h2 className="text-2xl font-bold mb-8">よく見られている記事</h2>
                            <div className="bg-slate-900/50 rounded-2xl border border-white/5 p-6 mb-20 shadow-lg">
                                <ul className="divide-y divide-white/5">
                                    {popularArticles.map((article, index) => (
                                        <li key={index}>
                                            <button
                                                onClick={() => navigate(article.path)}
                                                className="w-full flex items-center justify-between py-4 text-left hover:text-indigo-400 transition-colors group px-2 rounded-lg hover:bg-white/[0.01]"
                                            >
                                                <span className="text-slate-300 group-hover:text-indigo-400">{article.title}</span>
                                                <ExternalLink className="w-4 h-4 text-slate-600 group-hover:text-indigo-400" />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Contact CTA */}
                <div className="text-center bg-indigo-900/10 border border-indigo-500/20 rounded-3xl p-10 md:p-16 relative overflow-hidden">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.05)_0%,transparent_70%)] pointer-events-none"></div>
                    <div className="relative z-10">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-indigo-500/20 mb-6">
                            <MessageSquare className="w-8 h-8 text-indigo-400" />
                        </div>
                        <h2 className="text-2xl md:text-3xl font-bold mb-4 animate-pulse" style={{ animationDuration: '4s' }}>解決しない場合</h2>
                        <p className="text-slate-400 mb-8 max-w-xl mx-auto leading-relaxed">
                            お問い合わせフォームより状況をお知らせください。<br />
                            内容を確認のうえ、順次ご案内いたします。
                        </p>
                        <button
                            onClick={() => navigate('/contact')}
                            className="px-8 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 active:scale-[0.98] transform"
                        >
                            お問い合わせフォーム
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default Support;

