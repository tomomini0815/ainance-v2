import React, { useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Inbox, Plus, Mic, Camera } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useBusinessTypeContext } from '../context/BusinessTypeContext';
import { useTransactions } from '../hooks/useTransactions';

interface MobileBottomNavProps {
  onOpenRecordModal: () => void;
}

const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ onOpenRecordModal }) => {
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();
  const { currentBusinessType } = useBusinessTypeContext();
  const { transactions, fetchTransactions } = useTransactions(user?.id, currentBusinessType?.business_type);

  // 認証完了後や画面遷移時に確認待ち件数を最新化
  useEffect(() => {
    if (!authLoading && user?.id && currentBusinessType?.business_type) {
      fetchTransactions({ silent: true });
    }
  }, [authLoading, user?.id, currentBusinessType?.business_type, location.pathname, fetchTransactions]);

  const pendingCount = useMemo(
    () => transactions.filter((t) => t.approval_status === 'pending').length,
    [transactions]
  );

  const isActive = (path: string) => location.pathname === path;

  const leftItems = [
    { path: '/dashboard', label: 'ホーム', icon: Home },
    { path: '/transaction-inbox', label: '確認待ち', icon: Inbox, badge: pendingCount },
  ];

  const rightItems = [
    { path: '/chat-to-book', label: '音声', icon: Mic },
    { path: '/receipt-processing', label: 'レシート', icon: Camera },
  ];

  const renderTab = (item: {
    path: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }) => {
    const active = isActive(item.path);
    const Icon = item.icon;
    return (
      <Link
        key={item.path}
        to={item.path}
        className={`relative flex flex-col items-center justify-end gap-1 h-full pb-2.5 min-w-0 flex-1 transition-colors active:scale-95 ${
          active
            ? 'text-primary font-semibold'
            : 'text-text-secondary hover:text-text-main font-medium'
        }`}
        aria-current={active ? 'page' : undefined}
      >
        {active && (
          <span className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-0.5 rounded-full bg-primary" />
        )}
        <div className="relative">
          <Icon className={`w-5 h-5 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
          {item.badge !== undefined && item.badge > 0 && (
            <span className="absolute -top-1.5 -right-2.5 z-10 min-w-[16px] h-4 px-1 rounded-full bg-error text-white text-[9px] leading-none font-bold flex items-center justify-center tabular-nums pointer-events-none">
              {item.badge > 99 ? '99+' : item.badge}
            </span>
          )}
        </div>
        <span className="text-[11px] leading-none tracking-tight whitespace-nowrap">{item.label}</span>
      </Link>
    );
  };

  return (
    <nav
      aria-label="モバイルナビゲーション"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 dark:bg-[#0d1424]/95 backdrop-blur-md border-t border-border shadow-[0_-4px_20px_rgba(15,23,42,0.06)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.45)] pt-1 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))]"
    >
      <div className="grid grid-cols-5 items-end h-14 px-1.5 max-w-lg mx-auto">
        {leftItems.map(renderTab)}

        {/* 中央：取引を記録するメインボタン */}
        <div className="relative flex flex-col items-center justify-end h-full pb-2.5">
          <button
            type="button"
            onClick={onOpenRecordModal}
            aria-label="取引を記録する"
            className="absolute -top-7 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-primary hover:bg-primary-hover text-white flex items-center justify-center shadow-lg shadow-primary/30 ring-4 ring-surface dark:ring-[#0d1424] active:scale-95 transition-transform"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
          <span className="text-[11px] font-semibold text-primary leading-none tracking-tight whitespace-nowrap">
            記録
          </span>
        </div>

        {rightItems.map(renderTab)}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
