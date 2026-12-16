import React, { useState, useMemo, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Sidebar from './Sidebar';
import Header from './Header';
import MobileBottomNav from './MobileBottomNav';
import OmniEntryPortal from './OmniEntryPortal';
import { useAuth } from '../hooks/useAuth';
import { useFiscalYear } from '../context/FiscalYearContext';
import { getPageMeta } from '../utils/pageMeta';

const SIDEBAR_STORAGE_KEY = 'ainance_sidebar_expanded';

const Layout: React.FC = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
    const [isSidebarExpanded, setIsSidebarExpanded] = useState<boolean>(() => {
        try {
            const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
            return saved !== null ? saved === 'true' : true;
        } catch {
            return true;
        }
    });
    const { user } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const { selectedYear } = useFiscalYear();
    const pageMeta = getPageMeta(location.pathname, selectedYear);

    const handleBack = () => {
        if (window.history.length > 1) {
            navigate(-1);
        } else {
            navigate('/dashboard');
        }
    };

    useEffect(() => {
        try {
            localStorage.setItem(SIDEBAR_STORAGE_KEY, String(isSidebarExpanded));
        } catch {
            // ignore storage errors
        }
    }, [isSidebarExpanded]);

    const userId = useMemo(() => {
        return user?.id || "00000000-0000-0000-0000-000000000000";
    }, [user?.id]);

    const toggleSidebarExpand = () => {
        setIsSidebarExpanded((prev) => !prev);
    };

    const toggleMobileSidebar = () => {
        setIsSidebarOpen((prev) => !prev);
    };

    const closeMobileSidebar = () => {
        setIsSidebarOpen(false);
    };

    return (
        <div className="min-h-dvh bg-background text-text-main font-sans selection:bg-primary/20">
            <Sidebar
                isOpen={isSidebarOpen}
                isExpanded={isSidebarExpanded}
                onToggleExpand={toggleSidebarExpand}
                onCloseMobile={closeMobileSidebar}
                userId={userId}
            />

            <div
                className={`flex flex-col min-h-dvh transition-[padding] duration-200 ease-out ${
                    isSidebarExpanded ? 'md:pl-64' : 'md:pl-[72px]'
                }`}
            >
                <Header onMenuClick={toggleMobileSidebar} />

                <main className="flex-1 px-3 py-3 sm:px-6 sm:py-5 lg:px-8 overflow-x-hidden pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-6">
                    <div className="max-w-7xl mx-auto">
                        {pageMeta.showPageTitle && (
                            <div className="flex items-start gap-2.5 sm:gap-3 mb-3.5 sm:mb-5">
                                {pageMeta.showBack && (
                                    <button
                                        onClick={handleBack}
                                        className="mt-0.5 inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border bg-surface text-text-secondary hover:text-text-main hover:bg-surface-highlight transition-colors shrink-0 active:scale-95"
                                        title="前の画面へ戻る"
                                        aria-label="前の画面へ戻る"
                                    >
                                        <ArrowLeft className="w-4 h-4" />
                                    </button>
                                )}
                                <div className="min-w-0">
                                    <h1 className="text-lg sm:text-2xl font-bold text-text-main tracking-tight leading-snug">
                                        {pageMeta.title}
                                    </h1>
                                    {pageMeta.subtitle && (
                                        <p className="text-xs sm:text-sm text-text-muted mt-0.5 leading-relaxed">
                                            {pageMeta.subtitle}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}
                        <Outlet />
                    </div>
                </main>
            </div>

            <MobileBottomNav onOpenRecordModal={() => setIsRecordModalOpen(true)} />

            {isRecordModalOpen && (
                <OmniEntryPortal
                    onClose={() => setIsRecordModalOpen(false)}
                    onSuccess={() => {
                        window.dispatchEvent(new CustomEvent('transactionRecorded'));
                    }}
                />
            )}
        </div>
    );
};

export default Layout;
