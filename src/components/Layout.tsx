import React, { useState, useMemo, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { useAuth } from '../hooks/useAuth';

const SIDEBAR_STORAGE_KEY = 'ainance_sidebar_expanded';

const Layout: React.FC = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isSidebarExpanded, setIsSidebarExpanded] = useState<boolean>(() => {
        try {
            const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
            return saved !== null ? saved === 'true' : true;
        } catch {
            return true;
        }
    });
    const { user } = useAuth();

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

                <main className="flex-1 px-2.5 py-2.5 sm:px-6 sm:py-5 lg:px-8 overflow-x-hidden pb-[max(1rem,env(safe-area-inset-bottom))]">
                    <div className="max-w-7xl mx-auto">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
};

export default Layout;
