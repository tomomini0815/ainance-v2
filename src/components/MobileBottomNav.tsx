import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, FileText, Plus, Mic, Camera } from 'lucide-react';

interface MobileBottomNavProps {
  onOpenRecordModal: () => void;
}

const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ onOpenRecordModal }) => {
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path;

  const leftItems = [
    { path: '/dashboard', label: 'ホーム', icon: Home },
    { path: '/transaction-history', label: '履歴', icon: FileText },
  ];

  const rightItems = [
    { path: '/chat-to-book', label: '音声', icon: Mic },
    { path: '/receipt-processing', label: 'レシート', icon: Camera },
  ];

  const renderTab = (item: { path: string; label: string; icon: React.ComponentType<{ className?: string }> }) => {
    const active = isActive(item.path);
    const Icon = item.icon;
    return (
      <Link
        key={item.path}
        to={item.path}
        className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 min-w-0 flex-1 transition-colors active:scale-95 ${
          active
            ? 'text-primary font-semibold'
            : 'text-text-muted hover:text-text-main font-medium'
        }`}
        aria-current={active ? 'page' : undefined}
      >
        {active && (
          <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-primary" />
        )}
        <Icon className={`w-5 h-5 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
        <span className="text-[10px] leading-tight tracking-tight truncate">{item.label}</span>
      </Link>
    );
  };

  return (
    <nav
      aria-label="モバイルナビゲーション"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 dark:bg-[#0d1424]/95 backdrop-blur-md border-t border-border shadow-[0_-4px_20px_rgba(15,23,42,0.06)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.45)] pb-[env(safe-area-inset-bottom,0px)]"
    >
      <div className="grid grid-cols-5 items-end h-[58px] px-1 max-w-lg mx-auto">
        {leftItems.map(renderTab)}

        {/* 中央：取引を記録するメインボタン */}
        <div className="flex flex-col items-center justify-end pb-1">
          <button
            type="button"
            onClick={onOpenRecordModal}
            aria-label="取引を記録する"
            className="-mt-5 w-12 h-12 rounded-full bg-primary hover:bg-primary-hover text-white flex items-center justify-center shadow-lg shadow-primary/30 ring-4 ring-surface dark:ring-[#0d1424] active:scale-95 transition-transform"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
          <span className="text-[10px] font-semibold text-primary leading-tight mt-0.5">
            記録
          </span>
        </div>

        {rightItems.map(renderTab)}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
