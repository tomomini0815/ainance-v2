import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    Home, ReceiptJapaneseYen, FileText, BarChart3, MessageSquare, FileCheck2, Target,
    Settings, LogOut, PanelLeftClose, PanelLeftOpen, X, Upload, Edit, Sun, Moon,
    History as HistoryIcon, Building2, User, Inbox
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useBusinessTypeContext } from '../context/BusinessTypeContext';
import { useTheme } from '../context/ThemeContext';
import BrandLogo from './BrandLogo';

interface SidebarProps {
    isOpen: boolean;
    isExpanded: boolean;
    onToggleExpand: () => void;
    onCloseMobile: () => void;
    userId?: string;
}

interface NavItem {
    path: string;
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
}

interface NavGroup {
    title: string;
    items: NavItem[];
}

const Sidebar: React.FC<SidebarProps> = ({
    isOpen,
    isExpanded,
    onToggleExpand,
    onCloseMobile
}) => {
    const location = useLocation();
    const navigate = useNavigate();
    const { signOut } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const { currentBusinessType } = useBusinessTypeContext();

    const isCorporation = currentBusinessType?.business_type === 'corporation';
    const showExpanded = isExpanded || isOpen;

    const isActive = (path: string) => location.pathname === path;

    const navGroups: NavGroup[] = [
        {
            title: '概要',
            items: [
                { path: '/dashboard', label: 'ダッシュボード', icon: Home },
                { path: '/transaction-inbox', label: '確認待ち', icon: Inbox },
                { path: '/chat-to-book', label: '音声で記録', icon: MessageSquare },
                { path: '/receipt-processing', label: 'レシート処理', icon: ReceiptJapaneseYen },
            ],
        },
        {
            title: '業務・分析',
            items: [
                { path: '/invoice-creation', label: '書類作成管理', icon: FileText },
                { path: '/csv-import', label: 'CSV入出力管理', icon: Upload },
                { path: '/business-analysis', label: '経営分析', icon: BarChart3 },
                { path: '/settlement-history', label: '過去データ・引継ぎ', icon: HistoryIcon },
            ],
        },
        {
            title: '税務・支援',
            items: [
                {
                    path: isCorporation ? '/corporate-tax' : '/tax-filing-wizard',
                    label: isCorporation ? '法人税申告サポート' : '確定申告サポート',
                    icon: FileCheck2,
                },
                {
                    path: isCorporation ? '/corporate-tax-input' : '/tax-return-input',
                    label: '申告書直接編集',
                    icon: Edit,
                },
                { path: '/subsidy-matching', label: '補助金マッチング', icon: Target },
            ],
        },
    ];

    const handleSignOut = async () => {
        try {
            await signOut();
            navigate('/');
        } catch (error) {
            console.error('ログアウトエラー:', error);
        }
    };

    const getLinkClasses = (path: string) => {
        const active = isActive(path);
        return `
            group relative flex items-center text-[13px] font-medium transition-colors duration-150
            ${showExpanded ? 'px-3 py-2.5 rounded-lg gap-3' : 'justify-center w-10 h-10 mx-auto rounded-lg'}
            ${active
                ? 'bg-white/10 text-white font-semibold'
                : 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-100'
            }
        `;
    };

    return (
        <>
            {/* Mobile Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 md:hidden"
                    onClick={onCloseMobile}
                />
            )}

            {/* Sidebar Container - Executive Cobalt Dark Navy Rail */}
            <aside
                className={`
                    fixed top-0 left-0 h-dvh z-50
                    bg-[#0F172A] dark:bg-[#070C17] border-r border-slate-800/80
                    transition-[width,transform] duration-200 ease-out
                    ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
                    ${showExpanded ? 'w-72 md:w-64' : 'w-[72px]'}
                `}
            >
                <div className="flex flex-col h-full">
                    {/* Brand & Collapse Header */}
                    <div className={`flex items-center h-16 border-b border-slate-800/80 flex-shrink-0 ${showExpanded ? 'justify-between px-4' : 'justify-center px-2'}`}>
                        <Link
                            to="/dashboard"
                            onClick={onCloseMobile}
                            className="flex items-center gap-2.5 min-w-0"
                            title="Ainance"
                        >
                            <BrandLogo size={34} variant="mark" surface="dark" />
                            {showExpanded && (
                                <span className="text-[18px] font-bold tracking-tight text-white truncate">
                                    Ainance
                                </span>
                            )}
                        </Link>

                        {/* Desktop Collapse Button (when expanded) */}
                        {showExpanded && (
                            <button
                                onClick={onToggleExpand}
                                className="hidden md:flex items-center justify-center w-8 h-8 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                                title="サイドメニューを折りたたむ"
                                aria-label="サイドメニューを折りたたむ"
                            >
                                <PanelLeftClose size={19} />
                            </button>
                        )}

                        {/* Mobile Close Button */}
                        <button
                            onClick={onCloseMobile}
                            className="md:hidden p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-md transition-colors"
                            aria-label="メニューを閉じる"
                        >
                            <X size={21} />
                        </button>
                    </div>

                    {/* Desktop Expand Button (when collapsed) */}
                    {!showExpanded && (
                        <div className="hidden md:flex justify-center pt-3 pb-1">
                            <button
                                onClick={onToggleExpand}
                                className="flex items-center justify-center w-10 h-10 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                                title="サイドメニューを展開"
                                aria-label="サイドメニューを展開"
                            >
                                <PanelLeftOpen size={20} />
                            </button>
                        </div>
                    )}

                    {/* Current Entity Summary (Expanded only) */}
                    {showExpanded && currentBusinessType && (
                        <div className="px-3 pt-3.5 pb-1">
                            <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-white/[0.05] border border-white/[0.06]">
                                <div className="w-7 h-7 rounded-md bg-slate-800 text-white flex items-center justify-center flex-shrink-0">
                                    {isCorporation ? <Building2 size={16} /> : <User size={16} />}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="text-xs font-semibold text-slate-100 truncate">
                                        {currentBusinessType.company_name || 'マイ事業所'}
                                    </div>
                                    <div className="text-[11px] text-slate-400 truncate">
                                        {isCorporation ? '法人アカウント' : '個人事業主'}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Navigation Groups */}
                    <nav className={`flex-1 overflow-y-auto scrollbar-hide py-3.5 ${showExpanded ? 'px-3 space-y-6' : 'px-2 space-y-3'}`}>
                        {navGroups.map((group) => (
                            <div key={group.title}>
                                {showExpanded && (
                                    <div className="px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
                                        {group.title}
                                    </div>
                                )}
                                <div className="space-y-1.5">
                                    {group.items.map((item) => {
                                        const active = isActive(item.path);
                                        return (
                                            <Link
                                                key={item.path}
                                                to={item.path}
                                                className={getLinkClasses(item.path)}
                                                onClick={onCloseMobile}
                                                title={!showExpanded ? item.label : undefined}
                                            >
                                                {active && (
                                                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-blue-500" />
                                                )}
                                                <item.icon
                                                    size={20}
                                                    className={`flex-shrink-0 ${active ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`}
                                                />
                                                {showExpanded && (
                                                    <span className="truncate">{item.label}</span>
                                                )}
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </nav>

                    {/* Bottom Utility Actions */}
                    <div className={`border-t border-slate-800/80 py-3.5 space-y-1.5 flex-shrink-0 ${showExpanded ? 'px-3' : 'px-2'}`}>
                        <button
                            onClick={toggleTheme}
                            className={`w-full ${getLinkClasses('__theme__')}`}
                            title={!showExpanded ? (theme === 'dark' ? 'ライトモード' : 'ダークモード') : undefined}
                        >
                            {theme === 'dark' ? (
                                <Sun size={20} className="flex-shrink-0 text-slate-400 group-hover:text-slate-200" />
                            ) : (
                                <Moon size={20} className="flex-shrink-0 text-slate-400 group-hover:text-slate-200" />
                            )}
                            {showExpanded && (
                                <span className="truncate">{theme === 'dark' ? 'ライトモード' : 'ダークモード'}</span>
                            )}
                        </button>

                        <Link
                            to="/integration-settings"
                            className={getLinkClasses('/integration-settings')}
                            onClick={onCloseMobile}
                            title={!showExpanded ? '設定' : undefined}
                        >
                            <Settings size={20} className={`flex-shrink-0 ${isActive('/integration-settings') ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`} />
                            {showExpanded && <span className="truncate">設定</span>}
                        </Link>

                        <button
                            onClick={handleSignOut}
                            className={`w-full ${getLinkClasses('__logout__')}`}
                            title={!showExpanded ? 'ログアウト' : undefined}
                        >
                            <LogOut size={20} className="flex-shrink-0 text-slate-400 group-hover:text-rose-400" />
                            {showExpanded && <span className="truncate group-hover:text-rose-300">ログアウト</span>}
                        </button>
                    </div>
                </div>
            </aside>
        </>
    );
};

export default Sidebar;
