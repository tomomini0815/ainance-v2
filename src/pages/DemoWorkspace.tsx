import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Home,
  BarChart3,
  Inbox,
  FileText,
  Plus,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  ArrowLeft,
  Check,
  CheckCircle,
  Edit,
  Trash2,
  Search,
  Building2,
  User,
  Sparkles,
  Mic,
  Camera,
  FileSpreadsheet,
  Target,
  ChevronRight,
  ChevronDown,
  Download,
} from 'lucide-react';
import { Bar } from 'react-chartjs-2';
import toast from 'react-hot-toast';
import BrandLogo from '../components/BrandLogo';
import RevenueChart from '../components/RevenueChart';
import ConfirmDialog from '../components/common/ConfirmDialog';
import ExpenseChart from '../components/ExpenseChart';
import BudgetControlCard from '../components/BudgetControlCard';
import TransactionForm from '../components/TransactionForm';
import TransactionIcon from '../components/TransactionIcon';
import { useTheme } from '../context/ThemeContext';
import { INITIAL_DEMO_TRANSACTIONS, DEMO_YEAR, DemoTransaction } from '../data/demoData';

type DemoTab = 'dashboard' | 'transactions' | 'inbox' | 'analysis';

const DemoWorkspace: React.FC = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const isEmbedPreview = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('embed') === '1';

  const [activeTab, setActiveTab] = useState<DemoTab>(() => {
    const tabParam = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('tab') : null;
    if (tabParam === 'dashboard' || tabParam === 'transactions' || tabParam === 'inbox' || tabParam === 'analysis') {
      return tabParam;
    }
    return 'dashboard';
  });
  const [analysisSubTab, setAnalysisSubTab] = useState<'analysis' | 'pl'>(() => {
    const subParam = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('subtab') : null;
    return subParam === 'pl' ? 'pl' : 'analysis';
  });
  const [businessType, setBusinessType] = useState<'individual' | 'corporation'>('individual');
  const [transactions, setTransactions] = useState<DemoTransaction[]>(INITIAL_DEMO_TRANSACTIONS);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(!isEmbedPreview);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<DemoTransaction | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // 統計計算
  const stats = useMemo(() => {
    const approved = transactions.filter((t) => t.approval_status === 'approved');
    const income = approved.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = approved.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const pendingCount = transactions.filter((t) => t.approval_status === 'pending').length;
    return {
      total: approved.length,
      income,
      expense,
      balance: income - expense,
      pendingCount,
    };
  }, [transactions]);

  const profitMargin = stats.income > 0 ? ((stats.balance / stats.income) * 100).toFixed(1) : '0.0';
  const approvedTransactions = useMemo(
    () =>
      transactions
        .filter((t) => t.approval_status === 'approved')
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [transactions]
  );

  const pendingTransactions = useMemo(
    () => transactions.filter((t) => t.approval_status === 'pending'),
    [transactions]
  );

  const filteredTransactions = useMemo(() => {
    return approvedTransactions.filter((t) => {
      const matchSearch =
        !searchTerm ||
        t.item.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat = !categoryFilter || t.category === categoryFilter;
      return matchSearch && matchCat;
    });
  }, [approvedTransactions, searchTerm, categoryFilter]);

  const categories = useMemo(
    () => Array.from(new Set(approvedTransactions.map((t) => t.category))),
    [approvedTransactions]
  );

  const categoryBreakdown = useMemo(() => {
    const map: Record<string, { amount: number; count: number }> = {};
    approvedTransactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        if (!map[t.category]) map[t.category] = { amount: 0, count: 0 };
        map[t.category].amount += t.amount;
        map[t.category].count += 1;
      });
    return Object.entries(map)
      .map(([category, v]) => ({
        category,
        amount: v.amount,
        count: v.count,
        pct: stats.expense > 0 ? (v.amount / stats.expense) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [approvedTransactions, stats.expense]);

  const incomeCategoryBreakdown = useMemo(() => {
    const map: Record<string, { amount: number; count: number }> = {};
    approvedTransactions
      .filter((t) => t.type === 'income')
      .forEach((t) => {
        if (!map[t.category]) map[t.category] = { amount: 0, count: 0 };
        map[t.category].amount += t.amount;
        map[t.category].count += 1;
      });
    return Object.entries(map)
      .map(([category, v]) => ({
        category,
        amount: v.amount,
        count: v.count,
        pct: stats.income > 0 ? (v.amount / stats.income) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [approvedTransactions, stats.income]);

  const monthlyAnalysis = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    return months.map((m) => {
      const mStr = m.toString().padStart(2, '0');
      const mTx = approvedTransactions.filter((t) => t.date.startsWith(`${DEMO_YEAR}-${mStr}`));
      const revenue = mTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const expense = mTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      return { month: `${m}月`, revenue, expense, profit: revenue - expense };
    });
  }, [approvedTransactions]);

  const isDark = theme === 'dark';
  const analysisGridColor = isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.06)';
  const analysisTickColor = isDark ? '#94A3B8' : '#64748B';

  const analysisCashflowData = useMemo(
    () => ({
      labels: monthlyAnalysis.map((d) => d.month),
      datasets: [
        {
          label: '売上高',
          data: monthlyAnalysis.map((d) => d.revenue),
          backgroundColor: isDark ? '#3B82F6' : '#1D4ED8',
          borderRadius: 4,
          maxBarThickness: 18,
        },
        {
          label: '経費',
          data: monthlyAnalysis.map((d) => d.expense),
          backgroundColor: isDark ? '#475569' : '#CBD5E1',
          borderRadius: 4,
          maxBarThickness: 18,
        },
      ],
    }),
    [monthlyAnalysis, isDark]
  );

  const analysisProfitData = useMemo(
    () => ({
      labels: monthlyAnalysis.map((d) => d.month),
      datasets: [
        {
          label: '営業利益',
          data: monthlyAnalysis.map((d) => d.profit),
          backgroundColor: monthlyAnalysis.map((d) =>
            d.profit >= 0 ? (isDark ? '#2DD4BF' : '#0D9488') : isDark ? '#FB7185' : '#E11D48'
          ),
          borderRadius: 4,
          maxBarThickness: 18,
        },
      ],
    }),
    [monthlyAnalysis, isDark]
  );

  const analysisChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top' as const,
          align: 'end' as const,
          labels: { usePointStyle: true, pointStyle: 'rectRounded', boxWidth: 8, boxHeight: 8, color: analysisTickColor, font: { size: 11 } },
        },
      },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { color: analysisTickColor, font: { size: 10.5 } } },
        y: {
          grid: { color: analysisGridColor },
          border: { display: false },
          ticks: {
            color: analysisTickColor,
            font: { size: 10.5 },
            callback: (val: any) => {
              const n = Number(val);
              if (Math.abs(n) >= 10000) return `${Math.round(n / 10000)}万`;
              return n;
            },
          },
        },
      },
    }),
    [analysisTickColor, analysisGridColor]
  );

  const analysisProfitOptions = useMemo(
    () => ({
      ...analysisChartOptions,
      plugins: { ...analysisChartOptions.plugins, legend: { display: false } },
    }),
    [analysisChartOptions]
  );

  const incomeCount = approvedTransactions.filter((t) => t.type === 'income').length;
  const expenseCount = approvedTransactions.filter((t) => t.type === 'expense').length;

  const handleAddDemoTransaction = (data: any) => {
    const newTx: DemoTransaction = {
      id: `demo-new-${Date.now()}`,
      item: data.item || '新規取引',
      amount: Math.abs(Number(data.amount) || 0),
      date: data.date || `${DEMO_YEAR}-10-31`,
      category: data.category || '消耗品費',
      type: data.type === 'income' ? 'income' : 'expense',
      description: data.description || '',
      creator: 'demo',
      approval_status: 'approved',
      tags: ['manual_created'],
    };
    setTransactions((prev) => [newTx, ...prev]);
    setShowCreateModal(false);
    toast.success('デモデータに取引を追加しました（グラフに即時反映されます）');
  };

  const handleUpdateDemoTransaction = (data: any) => {
    if (!editingTransaction) return;
    setTransactions((prev) =>
      prev.map((t) =>
        t.id === editingTransaction.id
          ? {
              ...t,
              item: data.item || t.item,
              amount: Math.abs(Number(data.amount) || 0),
              date: data.date || t.date,
              category: data.category || t.category,
              type: data.type === 'income' ? 'income' : 'expense',
              description: data.description ?? t.description,
            }
          : t
      )
    );
    setEditingTransaction(null);
    toast.success('取引を更新しました（グラフに即時反映されます）');
  };

  const handleApprove = (id: string) => {
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, approval_status: 'approved' } : t))
    );
    toast.success('取引を承認し、帳簿に反映しました');
  };

  const handleApproveAll = () => {
    setTransactions((prev) => prev.map((t) => ({ ...t, approval_status: 'approved' })));
    toast.success('すべての確認待ち取引を承認しました');
  };

  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);

  const handleDelete = (id: string) => {
    const target = transactions.find((t) => t.id === id);
    const label = target ? `「${target.item}（¥${target.amount.toLocaleString()}）」` : 'この取引';
    setDeleteTarget({ id, label });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    setTransactions((prev) => prev.filter((t) => t.id !== deleteTarget.id));
    setDeleteTarget(null);
    toast.success('取引を削除しました');
  };

  const navItems: { id: DemoTab; label: string; icon: React.ComponentType<{ size?: number; className?: string }>; badge?: number }[] = [
    { id: 'dashboard', label: 'ダッシュボード', icon: Home },
    { id: 'transactions', label: '取引履歴', icon: FileText },
    { id: 'inbox', label: '確認待ちインボックス', icon: Inbox, badge: stats.pendingCount },
    { id: 'analysis', label: '経営分析', icon: BarChart3 },
  ];

  const demoCompanyName = businessType === 'corporation' ? '株式会社Ainanceデモ' : '山田 太郎（デモ）';

  const pageMeta: Record<DemoTab, { title: string; subtitle: string }> = {
    dashboard: { title: demoCompanyName, subtitle: '' },
    transactions: { title: '取引履歴', subtitle: 'すべての取引履歴を検索・管理できます' },
    inbox: { title: '確認待ちインボックス', subtitle: 'AI読取・音声入力の未承認データを確認して確定できます' },
    analysis: { title: '経営分析', subtitle: `${DEMO_YEAR}年度の収支推移とカテゴリ内訳を確認できます` },
  };

  const showExpanded = isSidebarExpanded || isMobileSidebarOpen;

  return (
    <div className="min-h-dvh bg-background text-text-main font-sans flex flex-col overflow-x-hidden">
      {/* Top Demo Banner (Fixed exact 40px height) */}
      {!isEmbedPreview && (
      <div className="fixed top-0 left-0 right-0 z-50 h-10 bg-[#0B1120] text-white border-b border-slate-800 px-3 sm:px-5 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded bg-primary text-white text-[10px] font-bold tracking-wider uppercase shrink-0">
            LIVE DEMO
          </span>
          <span className="text-slate-300 truncate">
            サンプルデータで実画面を体験中（登録・承認・グラフ切替を自由にお試しいただけます）
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/"
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>LPへ戻る</span>
          </Link>
          <Link
            to="/signup"
            className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-primary hover:bg-primary-hover text-white font-semibold transition-colors whitespace-nowrap"
          >
            <span>無料で始める</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
      )}

      <div className="flex-1 flex relative">
        {/* Mobile Sidebar Overlay */}
        {isMobileSidebarOpen && (
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 md:hidden"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
        )}

        {/* Executive Cobalt Dark Navy Sidebar */}
        <aside
          className={`fixed ${isEmbedPreview ? 'top-0' : 'top-10'} bottom-0 left-0 z-40 bg-[#0F172A] dark:bg-[#070C17] border-r border-slate-800/80 transition-[width,transform] duration-200 ease-out ${
            isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
          } ${showExpanded ? 'w-64' : 'w-[72px]'}`}
        >
          <div className="flex flex-col h-full">
            <div className={`flex items-center h-16 border-b border-slate-800/80 shrink-0 ${showExpanded ? 'justify-between px-4' : 'justify-center px-2'}`}>
              <button
                onClick={() => setActiveTab('dashboard')}
                className="flex items-center gap-2.5 min-w-0"
              >
                <BrandLogo size={34} variant="mark" surface="dark" />
                {showExpanded && (
                  <span className="text-[18px] font-bold tracking-tight text-white truncate">Ainance</span>
                )}
              </button>
              {showExpanded && (
                <button
                  onClick={() => setIsSidebarExpanded(false)}
                  className="hidden md:flex items-center justify-center w-8 h-8 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                  title="サイドメニューを折りたたむ"
                >
                  <PanelLeftClose size={19} />
                </button>
              )}
              <button
                onClick={() => setIsMobileSidebarOpen(false)}
                className="md:hidden p-1.5 text-slate-400 hover:text-white rounded-md"
              >
                <X size={21} />
              </button>
            </div>

            {!showExpanded && (
              <div className="hidden md:flex justify-center pt-3 pb-1">
                <button
                  onClick={() => setIsSidebarExpanded(true)}
                  className="flex items-center justify-center w-10 h-10 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                  title="サイドメニューを展開"
                >
                  <PanelLeftOpen size={20} />
                </button>
              </div>
            )}

            <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1.5">
              {showExpanded && (
                <div className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  デモメニュー
                </div>
              )}
              {navItems.map((item) => {
                const active = activeTab === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setIsMobileSidebarOpen(false);
                    }}
                    title={!showExpanded ? item.label : undefined}
                    className={`relative w-full flex items-center text-[13px] font-medium transition-colors ${
                      showExpanded ? 'px-3 py-2.5 rounded-lg justify-between' : 'justify-center w-10 h-10 mx-auto rounded-lg'
                    } ${active ? 'bg-white/10 text-white font-semibold' : 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-100'}`}
                  >
                    {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-blue-500" />}
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon size={20} className={`shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                      {showExpanded && <span className="truncate">{item.label}</span>}
                    </span>
                    {showExpanded && item.badge !== undefined && item.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-error text-white text-[10px] font-bold tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              {showExpanded && (
                <div className="pt-5">
                  <div className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    本登録で利用可能
                  </div>
                  {[
                    { label: '音声で記録', icon: Mic },
                    { label: 'レシート処理', icon: Camera },
                    { label: 'CSV入出力管理', icon: FileSpreadsheet },
                    { label: '補助金マッチング', icon: Target },
                    { label: '確定申告・法人税申告', icon: Sparkles },
                  ].map((locked) => (
                    <button
                      key={locked.label}
                      onClick={() => toast('無料アカウント登録ですべての機能がご利用いただけます', { icon: '✨' })}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] text-slate-500 hover:text-slate-300 hover:bg-white/[0.04] transition-colors"
                    >
                      <span className="flex items-center gap-3 truncate">
                        <locked.icon size={19} className="shrink-0 text-slate-500" />
                        <span className="truncate">{locked.label}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </nav>

            <div className="p-3 border-t border-slate-800/80 space-y-1.5">
              <button
                onClick={toggleTheme}
                className={`w-full flex items-center text-xs font-medium text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors ${
                  showExpanded ? 'px-3 py-2 gap-3' : 'justify-center w-10 h-10 mx-auto'
                }`}
              >
                {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                {showExpanded && <span>{theme === 'dark' ? 'ライトモード' : 'ダークモード'}</span>}
              </button>
              <button
                onClick={() => navigate('/')}
                className={`w-full flex items-center text-xs font-medium text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors ${
                  showExpanded ? 'px-3 py-2 gap-3' : 'justify-center w-10 h-10 mx-auto'
                }`}
              >
                <ArrowLeft size={20} />
                {showExpanded && <span>LPトップへ戻る</span>}
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <div
          className={`flex-1 flex flex-col min-w-0 w-full transition-[padding] duration-200 ease-out ${
            isEmbedPreview ? '' : 'pt-10'
          } ${
            isSidebarExpanded ? 'md:pl-64' : 'md:pl-[72px]'
          }`}
        >
          {/* Workspace Header (モバイル時は濃紺ダークモード) */}
          <header className={`sticky ${isEmbedPreview ? 'top-0' : 'top-10'} z-30 bg-[#0F172A] border-b border-slate-800/80 md:bg-surface md:border-border h-[52px] sm:h-16 px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2`}>
            {/* Left: Mobile Logo / Desktop Workspace Name (ページタイトルはページ内に配置) */}
            <div className="flex items-center gap-2 min-w-0">
              <button
                onClick={() => setActiveTab('dashboard')}
                className="md:hidden inline-flex items-center gap-2 shrink-0"
                aria-label="Ainance"
              >
                <BrandLogo size={26} variant="mark" surface="dark" />
                <span className="text-[15px] font-bold tracking-tight text-white">Ainance</span>
              </button>
              <div className="hidden md:block min-w-0">
                <span className="text-sm font-semibold text-text-main tracking-tight truncate block">
                  {businessType === 'corporation' ? '株式会社デモテック' : '山田デザイン事務所'}
                </span>
              </div>
            </div>

            {/* Right: Simple & Clean */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <span className="inline-flex items-center px-2.5 h-8 bg-white/[0.08] border border-white/15 md:bg-surface md:border-border rounded-lg text-xs font-semibold text-white md:text-text-main tabular-nums">
                {DEMO_YEAR}
                <span className="hidden sm:inline">年度</span>
              </span>

              {/* Mobile Business Type Pull-down */}
              <div className="relative md:hidden">
                <div className="flex items-center h-8 px-2.5 rounded-lg bg-white/[0.08] border border-white/15 hover:bg-white/[0.14] active:scale-[0.98] transition-all">
                  <span className="text-xs font-semibold text-white mr-1">
                    {businessType === 'corporation' ? '法人' : '個人'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
                </div>
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value as 'individual' | 'corporation')}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  aria-label="個人・法人を切り替え"
                >
                  <option value="individual" className="bg-surface text-text-main">個人事業主</option>
                  <option value="corporation" className="bg-surface text-text-main">法人</option>
                </select>
              </div>

              {/* Desktop Business Type Segment */}
              <div className="hidden md:inline-flex p-0.5 bg-surface-highlight border border-border rounded-lg text-[11px] h-8 items-center">
                <button
                  type="button"
                  onClick={() => setBusinessType('individual')}
                  className={`inline-flex items-center px-2 py-1 rounded-md transition-colors whitespace-nowrap ${
                    businessType === 'individual'
                      ? 'bg-surface text-text-main font-semibold'
                      : 'text-text-secondary hover:text-text-main font-medium'
                  }`}
                >
                  個人
                </button>
                <button
                  type="button"
                  onClick={() => setBusinessType('corporation')}
                  className={`inline-flex items-center px-2 py-1 rounded-md transition-colors whitespace-nowrap ${
                    businessType === 'corporation'
                      ? 'bg-surface text-text-main font-semibold'
                      : 'text-text-secondary hover:text-text-main font-medium'
                  }`}
                >
                  法人
                </button>
              </div>

              {/* Mobile Menu Button (Right Edge) */}
              <button
                onClick={() => setIsMobileSidebarOpen(true)}
                className="md:hidden inline-flex items-center justify-center w-9 h-9 -mr-1 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors shrink-0 active:scale-95"
                aria-label="メニューを開く"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>
          </header>

          {/* Content */}
          <main className="flex-1 px-3 py-3 sm:px-6 sm:py-5 lg:px-8 overflow-x-hidden pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-6">
            <div className="max-w-7xl mx-auto">
              {activeTab !== 'dashboard' && (
                <div className="flex items-start justify-between gap-2.5 mb-3.5 sm:mb-5">
                  <div className="min-w-0">
                    <h1 className="text-lg sm:text-2xl font-bold text-text-main tracking-tight leading-snug truncate">
                      {pageMeta[activeTab].title}
                    </h1>
                    {pageMeta[activeTab].subtitle && (
                      <p className="text-xs sm:text-sm text-text-muted mt-0.5 leading-relaxed">
                        {pageMeta[activeTab].subtitle}
                      </p>
                    )}
                  </div>
                  {activeTab === 'analysis' && (
                    <button
                      onClick={() => toast.success('デモ用レポートCSVをダウンロードしました（プレビュー）')}
                      className="inline-flex items-center justify-center gap-1.5 h-9 px-3 sm:px-3.5 bg-primary hover:bg-primary-hover text-white rounded-lg transition-colors text-xs sm:text-sm font-semibold shadow-xs whitespace-nowrap shrink-0 active:scale-[0.98]"
                    >
                      <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                      <span>CSV出力</span>
                    </button>
                  )}
                </div>
              )}

              {/* TAB 1: DASHBOARD */}
              {activeTab === 'dashboard' && (
                <div className="space-y-3 sm:space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <h1 className="text-base sm:text-xl font-bold text-text-main tracking-tight truncate">
                        {DEMO_YEAR}年度 財務サマリー
                      </h1>
                      <p className="text-[11px] sm:text-xs text-text-muted mt-0.5 truncate">
                        収支状況の概要と最新の取引を確認できます
                      </p>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto shrink-0">
                      <button
                        onClick={() => setActiveTab('inbox')}
                        className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-3 sm:px-3.5 rounded-lg text-[13px] sm:text-sm font-medium transition-all border whitespace-nowrap active:scale-[0.98] ${
                          stats.pendingCount > 0
                            ? 'border-error/30 text-error bg-error-light hover:bg-error/10'
                            : 'border-border text-text-secondary bg-surface hover:bg-surface-highlight'
                        }`}
                      >
                        <Inbox className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        <span>確認待ち</span>
                        <span className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded text-[11px] font-semibold tabular-nums ${
                          stats.pendingCount > 0 ? 'bg-error text-white' : 'bg-surface-highlight text-text-muted'
                        }`}>
                          {stats.pendingCount}
                        </span>
                      </button>
                      <button
                        onClick={() => setShowCreateModal(true)}
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-3.5 sm:px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-[13px] sm:text-sm font-semibold transition-all shadow-xs whitespace-nowrap active:scale-[0.98]"
                      >
                        <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        <span>取引を登録</span>
                      </button>
                    </div>
                  </div>

                  {/* 4 KPI Cards */}
                  <section className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                    <div className="bg-surface border border-border rounded-xl p-2.5 sm:p-5 shadow-xs">
                      <div className="text-[11px] sm:text-xs font-medium text-text-secondary mb-0.5 sm:mb-2">売上・収入合計</div>
                      <div className="text-base sm:text-2xl font-bold text-text-main tabular-nums tracking-tight truncate">
                        ¥{stats.income.toLocaleString()}
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1">{DEMO_YEAR}年度 累計</div>
                    </div>
                    <div className="bg-surface border border-border rounded-xl p-2.5 sm:p-5 shadow-xs">
                      <div className="text-[11px] sm:text-xs font-medium text-text-secondary mb-0.5 sm:mb-2">経費・支出合計</div>
                      <div className="text-base sm:text-2xl font-bold text-text-main tabular-nums tracking-tight truncate">
                        ¥{stats.expense.toLocaleString()}
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1">{DEMO_YEAR}年度 累計</div>
                    </div>
                    <div className="bg-surface border border-border rounded-xl p-2.5 sm:p-5 shadow-xs">
                      <div className="flex items-center justify-between gap-1 mb-0.5 sm:mb-2">
                        <span className="text-[11px] sm:text-xs font-medium text-text-secondary truncate">収支バランス</span>
                        <span className="text-[10px] sm:text-[11px] font-semibold text-secondary tabular-nums shrink-0">
                          {profitMargin}%
                        </span>
                      </div>
                      <div className={`text-base sm:text-2xl font-bold tabular-nums tracking-tight truncate ${stats.balance >= 0 ? 'text-text-main' : 'text-error'}`}>
                        ¥{stats.balance.toLocaleString()}
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1">売上 − 経費</div>
                    </div>
                    <div className="bg-surface border border-border rounded-xl p-2.5 sm:p-5 shadow-xs">
                      <div className="flex items-center justify-between gap-1 mb-0.5 sm:mb-2">
                        <span className="text-[11px] sm:text-xs font-medium text-text-secondary truncate">登録済み取引</span>
                        {stats.pendingCount > 0 && (
                          <span className="text-[10px] sm:text-[11px] font-semibold text-warning tabular-nums shrink-0">
                            未承認{stats.pendingCount}
                          </span>
                        )}
                      </div>
                      <div className="text-base sm:text-2xl font-bold text-text-main tabular-nums tracking-tight">
                        {stats.total}<span className="text-xs sm:text-sm font-medium text-text-muted ml-0.5">件</span>
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1">
                        {businessType === 'corporation' ? '法人アカウントデモ' : '個人事業主デモ'}
                      </div>
                    </div>
                  </section>

                  {/* Charts Row (Real Components!) */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 items-stretch">
                    <div className="min-w-0 overflow-hidden">
                      <RevenueChart transactions={approvedTransactions} selectedYear={DEMO_YEAR} />
                    </div>
                    <div className="min-w-0 overflow-hidden">
                      <ExpenseChart transactions={approvedTransactions} selectedYear={DEMO_YEAR} />
                    </div>
                  </div>

                  {/* Latest Transactions + Cockpit Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                    {/* Recent Transactions Card */}
                    <div className="min-w-0 bg-surface rounded-xl p-3.5 sm:p-5 border border-border shadow-xs lg:h-[480px] flex flex-col">
                      <div className="flex items-center justify-between mb-3 sm:mb-4">
                        <h3 className="text-sm sm:text-base font-semibold text-text-main tracking-tight">最新の取引履歴</h3>
                        <button
                          onClick={() => setActiveTab('transactions')}
                          className="inline-flex items-center text-xs font-semibold text-primary hover:text-primary-hover"
                        >
                          すべて見る
                          <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                        </button>
                      </div>
                      <div className="flex-1 overflow-y-auto divide-y divide-border">
                        {approvedTransactions.slice(0, 7).map((t) => (
                          <div key={t.id} className="py-2.5 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <TransactionIcon item={t.item} category={t.category} size="xs" />
                              <div className="min-w-0">
                                <div className="text-xs sm:text-sm font-medium text-text-main truncate">{t.item}</div>
                                <div className="text-[10px] sm:text-[11px] text-text-muted flex items-center gap-1.5">
                                  <span className="tabular-nums">{t.date}</span>
                                  <span>·</span>
                                  <span>{t.category}</span>
                                </div>
                              </div>
                            </div>
                            <div className={`text-xs sm:text-sm font-bold tabular-nums shrink-0 ${t.type === 'income' ? 'text-secondary' : 'text-text-main'}`}>
                              {t.type === 'income' ? '+' : '-'}¥{t.amount.toLocaleString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Real Budget & Tax Cockpit */}
                    <div className="min-w-0 lg:h-[480px]">
                      <BudgetControlCard
                        transactions={approvedTransactions}
                        receipts={[]}
                        businessType={businessType}
                        selectedYear={DEMO_YEAR}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: TRANSACTIONS */}
              {activeTab === 'transactions' && (
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1">
                      <div className="relative flex-1 sm:max-w-xs">
                        <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          placeholder="取引先・項目・科目で検索..."
                          className="w-full h-10 sm:h-9 pl-9 pr-3 bg-surface border border-border rounded-lg text-base sm:text-sm text-text-main outline-none focus:border-primary"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={categoryFilter}
                          onChange={(e) => setCategoryFilter(e.target.value)}
                          className="flex-1 sm:flex-none h-10 sm:h-9 px-2.5 bg-surface border border-border rounded-lg text-base sm:text-sm text-text-main outline-none"
                        >
                          <option value="">すべての科目</option>
                          {categories.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                        <button
                          onClick={() => setShowCreateModal(true)}
                          className="sm:hidden inline-flex items-center justify-center gap-1.5 h-10 px-3.5 bg-primary hover:bg-primary-hover text-white rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 active:scale-[0.98]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          新規追加
                        </button>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 bg-primary hover:bg-primary-hover text-white rounded-lg text-sm font-semibold whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      新規取引を追加
                    </button>
                  </div>

                  <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-xs">
                    {/* モバイル: カードリスト表示 */}
                    <div className="md:hidden divide-y divide-border">
                      {filteredTransactions.length === 0 ? (
                        <div className="px-4 py-10 text-center text-xs text-text-muted">
                          条件に一致する取引がありません
                        </div>
                      ) : (
                        filteredTransactions.map((t) => (
                          <div key={t.id} className="px-3 py-2.5 hover:bg-surface-highlight/50 transition-colors">
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <TransactionIcon item={t.item} category={t.category} size="xs" />
                                <span className="text-[13px] font-semibold text-text-main truncate">{t.item}</span>
                              </div>
                              <span className={`text-sm font-bold tabular-nums shrink-0 ${t.type === 'income' ? 'text-secondary' : 'text-text-main'}`}>
                                {t.type === 'income' ? '+' : '-'}¥{t.amount.toLocaleString()}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 pl-7">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-[11px] text-text-muted tabular-nums shrink-0">{t.date}</span>
                                <span className="px-1.5 py-0.5 rounded bg-surface-highlight border border-border text-[10px] font-medium text-text-secondary truncate">
                                  {t.category}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  onClick={() => setEditingTransaction(t)}
                                  className="tbl-mobile-btn"
                                  aria-label="編集"
                                  title="編集"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDelete(t.id)}
                                  className="tbl-mobile-btn-danger"
                                  aria-label="削除"
                                  title="削除"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* デスクトップ: テーブル表示 */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-surface-highlight border-b border-border">
                          <tr>
                            <th className="px-4 py-2.5 text-[11px] font-semibold text-text-muted">日付</th>
                            <th className="px-4 py-2.5 text-[11px] font-semibold text-text-muted">取引項目</th>
                            <th className="px-4 py-2.5 text-[11px] font-semibold text-text-muted">勘定科目</th>
                            <th className="px-4 py-2.5 text-[11px] font-semibold text-text-muted text-right">金額</th>
                            <th className="px-4 py-2.5 text-[11px] font-semibold text-text-muted text-right">操作</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {filteredTransactions.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-4 py-10 text-center text-sm text-text-muted">
                                条件に一致する取引がありません
                              </td>
                            </tr>
                          ) : (
                            filteredTransactions.map((t) => (
                              <tr key={t.id} className="hover:bg-surface-highlight/60 transition-colors">
                                <td className="px-4 py-2.5 text-xs text-text-muted tabular-nums whitespace-nowrap">{t.date}</td>
                                <td className="px-4 py-2.5 text-sm font-medium text-text-main">{t.item}</td>
                                <td className="px-4 py-2.5 whitespace-nowrap">
                                  <span className="px-2 py-0.5 rounded bg-surface-highlight border border-border text-[11px] text-text-secondary">
                                    {t.category}
                                  </span>
                                </td>
                                <td className={`px-4 py-2.5 text-sm font-bold text-right tabular-nums whitespace-nowrap ${t.type === 'income' ? 'text-secondary' : 'text-text-main'}`}>
                                  {t.type === 'income' ? '+' : '-'}¥{t.amount.toLocaleString()}
                                </td>
                                <td className="px-4 py-2.5 text-right whitespace-nowrap">
                                  <div className="flex justify-end gap-1.5">
                                    <button onClick={() => setEditingTransaction(t)} className="tbl-btn">
                                      編集
                                    </button>
                                    <button onClick={() => handleDelete(t.id)} className="tbl-btn-danger">
                                      削除
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: INBOX */}
              {activeTab === 'inbox' && (
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs sm:text-sm text-text-secondary">
                      未承認の取引 <strong className="text-text-main tabular-nums">{pendingTransactions.length}件</strong>
                    </p>
                    {pendingTransactions.length > 0 && (
                      <button
                        onClick={handleApproveAll}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs sm:text-sm font-semibold transition-colors"
                      >
                        <Check className="w-4 h-4" />
                        すべて承認する
                      </button>
                    )}
                  </div>

                  {pendingTransactions.length === 0 ? (
                    <div className="bg-surface border border-border rounded-xl p-10 text-center">
                      <p className="text-sm font-semibold text-text-main">すべての取引が承認されました</p>
                      <p className="text-xs text-text-muted mt-1">ダッシュボードの集計とグラフに自動反映されています。</p>
                      <button
                        onClick={() => setActiveTab('dashboard')}
                        className="mt-4 px-4 py-2 bg-primary text-white rounded-lg text-xs font-semibold"
                      >
                        ダッシュボードを見る
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {pendingTransactions.map((t) => (
                        <div key={t.id} className="bg-surface border border-border rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <TransactionIcon item={t.item} category={t.category} size="sm" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-text-main truncate">{t.item}</span>
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-primary/10 text-primary shrink-0">
                                  {t.tags?.includes('voice') ? '音声入力' : 'AIレシート読取'}
                                </span>
                              </div>
                              <div className="text-xs text-text-muted mt-0.5">
                                {t.date} · {t.category} · {t.description}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                            <span className="text-base font-bold text-text-main tabular-nums">-¥{t.amount.toLocaleString()}</span>
                            <div className="flex items-center gap-2 md:gap-1.5">
                              <button onClick={() => handleApprove(t.id)} className="tbl-mobile-btn-primary md:hidden" aria-label="承認" title="承認">
                                <CheckCircle className="w-4 h-4" />
                              </button>
                              <button onClick={() => handleDelete(t.id)} className="tbl-mobile-btn-danger md:hidden" aria-label="削除" title="削除">
                                <Trash2 className="w-4 h-4" />
                              </button>
                              <button onClick={() => handleApprove(t.id)} className="hidden md:inline-flex tbl-btn-primary">
                                承認
                              </button>
                              <button onClick={() => handleDelete(t.id)} className="hidden md:inline-flex tbl-btn-danger">
                                削除
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: ANALYSIS (BusinessAnalysis 実ページ準拠) */}
              {activeTab === 'analysis' && (
                <div className="space-y-3 sm:space-y-5">
                  {/* 3 Action Controls in 1 Horizontal Row */}
                  <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                    <div className="inline-flex items-center justify-center gap-1.5 h-9 bg-surface border border-border rounded-lg px-2.5 text-[11px] sm:text-xs shrink-0">
                      <span className="font-semibold text-text-main tabular-nums whitespace-nowrap">{DEMO_YEAR}年度</span>
                      <span className="text-border">|</span>
                      <span className="text-text-secondary whitespace-nowrap">通期</span>
                    </div>
                    <button
                      onClick={() => toast('デモ画面では前年度PL取込のプレビューを表示します')}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center h-9 px-2 sm:px-3 bg-surface text-text-secondary hover:text-text-main border border-border rounded-lg hover:bg-surface-highlight transition-colors text-[11px] sm:text-xs font-medium whitespace-nowrap active:scale-[0.98]"
                    >
                      前年度PL取込
                    </button>
                    <button
                      onClick={() => toast('デモ画面ではBS取込のプレビューを表示します')}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center h-9 px-2 sm:px-3 bg-surface text-text-secondary hover:text-text-main border border-border rounded-lg hover:bg-surface-highlight transition-colors text-[11px] sm:text-xs font-medium whitespace-nowrap active:scale-[0.98]"
                    >
                      BS取込
                    </button>
                  </div>

                  {/* Integrated Underline Tabs + Content Card */}
                  <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-xs">
                    <div className="border-b border-border bg-surface-highlight/40">
                      <nav className="grid grid-cols-2 sm:inline-flex sm:space-x-6 sm:px-6 -mb-px">
                        <button
                          onClick={() => setAnalysisSubTab('analysis')}
                          className={`py-3 sm:py-3.5 px-3 sm:px-1 border-b-2 text-sm sm:text-base transition-colors text-center whitespace-nowrap ${
                            analysisSubTab === 'analysis'
                              ? 'border-primary text-primary font-semibold bg-surface sm:bg-transparent'
                              : 'border-transparent text-text-muted hover:text-text-main font-medium'
                          }`}
                        >
                          経営分析
                        </button>
                        <button
                          onClick={() => setAnalysisSubTab('pl')}
                          className={`py-3 sm:py-3.5 px-3 sm:px-1 border-b-2 text-sm sm:text-base transition-colors text-center whitespace-nowrap ${
                            analysisSubTab === 'pl'
                              ? 'border-primary text-primary font-semibold bg-surface sm:bg-transparent'
                              : 'border-transparent text-text-muted hover:text-text-main font-medium'
                          }`}
                        >
                          損益計算書 (P&L)
                        </button>
                      </nav>
                    </div>

                  {analysisSubTab === 'analysis' ? (
                    <div className="p-3 sm:p-5 space-y-3 sm:space-y-5">
                      {/* 4-Column Executive KPI Strip */}
                      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                        <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                          <div className="flex items-center justify-between mb-1 sm:mb-2">
                            <span className="text-[11px] sm:text-xs font-medium text-text-secondary">売上高</span>
                            <span className="text-[10px] sm:text-[11px] font-semibold text-secondary tabular-nums">+18.4%</span>
                          </div>
                          <div className="text-base sm:text-2xl font-bold text-text-main tabular-nums tracking-tight truncate">
                            ¥{stats.income.toLocaleString()}
                          </div>
                          <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1 tabular-nums">売上 {incomeCount}件</div>
                        </div>

                        <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                          <div className="flex items-center justify-between mb-1 sm:mb-2">
                            <span className="text-[11px] sm:text-xs font-medium text-text-secondary">経費合計</span>
                            <span className="text-[10px] sm:text-[11px] font-semibold text-secondary tabular-nums">-4.2%</span>
                          </div>
                          <div className="text-base sm:text-2xl font-bold text-text-main tabular-nums tracking-tight truncate">
                            ¥{stats.expense.toLocaleString()}
                          </div>
                          <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1 tabular-nums">経費 {expenseCount}件</div>
                        </div>

                        <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                          <div className="flex items-center justify-between mb-1 sm:mb-2">
                            <span className="text-[11px] sm:text-xs font-medium text-text-secondary">営業利益</span>
                            <span className="text-[10px] sm:text-[11px] font-semibold text-secondary tabular-nums">+32.6%</span>
                          </div>
                          <div className={`text-base sm:text-2xl font-bold tabular-nums tracking-tight truncate ${stats.balance >= 0 ? 'text-text-main' : 'text-error'}`}>
                            ¥{stats.balance.toLocaleString()}
                          </div>
                          <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1">売上 − 経費</div>
                        </div>

                        <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                          <div className="text-[11px] sm:text-xs font-medium text-text-secondary mb-1 sm:mb-2">利益率</div>
                          <div className={`text-base sm:text-2xl font-bold tabular-nums tracking-tight ${stats.balance >= 0 ? 'text-secondary' : 'text-error'}`}>
                            {profitMargin}%
                          </div>
                          <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1 tabular-nums">総取引 {stats.total}件</div>
                        </div>
                      </section>

                      {/* Charts: 2-Column Executive Layout */}
                      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
                        <div className="lg:col-span-7 bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                          <div className="mb-2 sm:mb-3">
                            <h2 className="text-xs sm:text-base font-semibold text-text-main tracking-tight">月次 売上・経費推移</h2>
                            <p className="text-[11px] sm:text-xs text-text-muted mt-0.5">{DEMO_YEAR}年度 1月〜12月</p>
                          </div>
                          <div className="h-48 sm:h-64 w-full">
                            <Bar data={analysisCashflowData} options={analysisChartOptions} />
                          </div>
                        </div>

                        <div className="lg:col-span-5 bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                          <div className="mb-2 sm:mb-3">
                            <h2 className="text-xs sm:text-base font-semibold text-text-main tracking-tight">月次 利益推移</h2>
                            <p className="text-[11px] sm:text-xs text-text-muted mt-0.5">黒字はティール・赤字はローズで表示</p>
                          </div>
                          <div className="h-48 sm:h-64 w-full">
                            <Bar data={analysisProfitData} options={analysisProfitOptions} />
                          </div>
                        </div>
                      </section>

                      {/* カテゴリ別業績: 2-Column Side-by-Side */}
                      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                          <div className="flex items-center justify-between mb-2.5 sm:mb-4">
                            <h2 className="text-xs sm:text-base font-semibold text-text-main">売上カテゴリ</h2>
                            <span className="text-[11px] sm:text-xs text-text-muted tabular-nums">計 ¥{stats.income.toLocaleString()}</span>
                          </div>
                          <div className="space-y-2.5 sm:space-y-3.5">
                            {incomeCategoryBreakdown.map((cat) => (
                              <div key={cat.category}>
                                <div className="flex justify-between items-baseline text-xs sm:text-sm mb-1">
                                  <div className="flex items-baseline gap-1.5 min-w-0">
                                    <span className="font-medium text-text-main truncate">{cat.category}</span>
                                    <span className="text-[11px] text-text-muted shrink-0">{cat.count}件</span>
                                  </div>
                                  <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
                                    <span className="font-semibold text-text-main">¥{cat.amount.toLocaleString()}</span>
                                    <span className="text-xs text-text-muted w-10 text-right">{cat.pct.toFixed(1)}%</span>
                                  </div>
                                </div>
                                <div className="w-full bg-surface-highlight rounded-full h-1.5 overflow-hidden">
                                  <div className="bg-primary h-full rounded-full" style={{ width: `${cat.pct}%` }} />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
                          <div className="flex items-center justify-between mb-2.5 sm:mb-4">
                            <h2 className="text-xs sm:text-base font-semibold text-text-main">経費カテゴリ</h2>
                            <span className="text-[11px] sm:text-xs text-text-muted tabular-nums">計 ¥{stats.expense.toLocaleString()}</span>
                          </div>
                          <div className="space-y-2.5 sm:space-y-3.5">
                            {categoryBreakdown.map((cat) => (
                              <div key={cat.category}>
                                <div className="flex justify-between items-baseline text-xs sm:text-sm mb-1">
                                  <div className="flex items-baseline gap-1.5 min-w-0">
                                    <span className="font-medium text-text-main truncate">{cat.category}</span>
                                    <span className="text-[11px] text-text-muted shrink-0">{cat.count}件</span>
                                  </div>
                                  <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
                                    <span className="font-semibold text-text-main">¥{cat.amount.toLocaleString()}</span>
                                    <span className="text-xs text-text-muted w-10 text-right">{cat.pct.toFixed(1)}%</span>
                                  </div>
                                </div>
                                <div className="w-full bg-surface-highlight rounded-full h-1.5 overflow-hidden">
                                  <div className="bg-secondary h-full rounded-full" style={{ width: `${cat.pct}%` }} />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </section>
                    </div>
                  ) : (
                    /* 損益計算書 (P&L) テーブル（タブと一体化） */
                    <div>
                      <div className="px-4 sm:px-5 py-3.5 border-b border-border flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="text-sm sm:text-base font-semibold text-text-main truncate">
                            損益計算書（P&amp;L）プレビュー
                          </h2>
                          <p className="text-[11px] sm:text-xs text-text-muted mt-0.5">
                            {DEMO_YEAR}年度（{businessType === 'corporation' ? '法人決算' : '青色申告決算書ベース'}）
                          </p>
                        </div>
                        <span className="text-[11px] text-text-muted shrink-0">単位：円</span>
                      </div>

                      {/* モバイル: 縦積みカード型 P&L リスト */}
                      <div className="md:hidden divide-y divide-border">
                        <div className="px-3.5 py-3 bg-surface-highlight/50 flex items-baseline justify-between gap-2">
                          <span className="text-[13px] font-semibold text-text-main">売上高合計</span>
                          <div className="text-right tabular-nums shrink-0">
                            <div className="text-sm font-bold text-text-main">¥{stats.income.toLocaleString()}</div>
                            <div className="text-[10px] text-text-muted">売上比 100.0%</div>
                          </div>
                        </div>
                        {categoryBreakdown.map((cat) => (
                          <div key={cat.category} className="px-3.5 py-2.5 flex items-baseline justify-between gap-2">
                            <span className="text-[13px] text-text-secondary pl-2.5 truncate">{cat.category}</span>
                            <div className="text-right tabular-nums shrink-0">
                              <div className="text-[13px] font-semibold text-text-main">¥{cat.amount.toLocaleString()}</div>
                              <div className="text-[10px] text-text-muted">
                                {stats.income > 0 ? ((cat.amount / stats.income) * 100).toFixed(1) : '0.0'}%
                              </div>
                            </div>
                          </div>
                        ))}
                        <div className="px-3.5 py-3 bg-surface-highlight/50 flex items-baseline justify-between gap-2">
                          <span className="text-[13px] font-semibold text-text-main">販売費及び一般管理費 合計</span>
                          <div className="text-right tabular-nums shrink-0">
                            <div className="text-sm font-bold text-text-main">¥{stats.expense.toLocaleString()}</div>
                            <div className="text-[10px] text-text-muted">
                              売上比 {stats.income > 0 ? ((stats.expense / stats.income) * 100).toFixed(1) : '0.0'}%
                            </div>
                          </div>
                        </div>
                        <div className="px-3.5 py-3.5 bg-primary/5 border-t-2 border-primary/20 flex items-baseline justify-between gap-2">
                          <span className="text-[13px] font-bold text-text-main">営業利益（差引所得）</span>
                          <div className="text-right tabular-nums shrink-0">
                            <div className="text-base font-bold text-secondary">¥{stats.balance.toLocaleString()}</div>
                            <div className="text-[11px] font-semibold text-secondary">利益率 {profitMargin}%</div>
                          </div>
                        </div>
                      </div>

                      {/* デスクトップ: テーブル表示 */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead className="bg-surface-highlight border-b border-border">
                            <tr>
                              <th className="px-5 py-2.5 text-[11px] font-semibold text-text-muted whitespace-nowrap">勘定科目</th>
                              <th className="px-5 py-2.5 text-[11px] font-semibold text-text-muted text-right whitespace-nowrap">金額</th>
                              <th className="px-5 py-2.5 text-[11px] font-semibold text-text-muted text-right whitespace-nowrap">売上比</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border text-sm">
                            <tr className="bg-surface-highlight/40 font-semibold">
                              <td className="px-5 py-3 text-text-main whitespace-nowrap">売上高合計</td>
                              <td className="px-5 py-3 text-right tabular-nums text-text-main whitespace-nowrap">¥{stats.income.toLocaleString()}</td>
                              <td className="px-5 py-3 text-right tabular-nums text-text-muted whitespace-nowrap">100.0%</td>
                            </tr>
                            {categoryBreakdown.map((cat) => (
                              <tr key={cat.category} className="hover:bg-surface-highlight/50">
                                <td className="px-5 py-2.5 pl-9 text-text-secondary whitespace-nowrap">{cat.category}</td>
                                <td className="px-5 py-2.5 text-right tabular-nums text-text-main whitespace-nowrap">¥{cat.amount.toLocaleString()}</td>
                                <td className="px-5 py-2.5 text-right tabular-nums text-text-muted whitespace-nowrap">
                                  {stats.income > 0 ? ((cat.amount / stats.income) * 100).toFixed(1) : '0.0'}%
                                </td>
                              </tr>
                            ))}
                            <tr className="bg-surface-highlight/40 font-semibold">
                              <td className="px-5 py-3 text-text-main whitespace-nowrap">販売費及び一般管理費 合計</td>
                              <td className="px-5 py-3 text-right tabular-nums text-text-main whitespace-nowrap">¥{stats.expense.toLocaleString()}</td>
                              <td className="px-5 py-3 text-right tabular-nums text-text-muted whitespace-nowrap">
                                {stats.income > 0 ? ((stats.expense / stats.income) * 100).toFixed(1) : '0.0'}%
                              </td>
                            </tr>
                            <tr className="bg-primary/5 font-bold">
                              <td className="px-5 py-3.5 text-text-main whitespace-nowrap">営業利益（差引所得）</td>
                              <td className="px-5 py-3.5 text-right tabular-nums text-secondary whitespace-nowrap">¥{stats.balance.toLocaleString()}</td>
                              <td className="px-5 py-3.5 text-right tabular-nums text-secondary whitespace-nowrap">{profitMargin}%</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                  </div>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>

      {/* Create / Edit Transaction Modal (Reuses Real TransactionForm!) */}
      {(showCreateModal || editingTransaction) && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
          onClick={() => {
            setShowCreateModal(false);
            setEditingTransaction(null);
          }}
        >
          <div
            className="bg-surface border-t sm:border border-border rounded-t-2xl sm:rounded-2xl w-full max-w-2xl max-h-[92dvh] overflow-hidden shadow-xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center pt-2 pb-0.5">
              <div className="w-9 h-1 rounded-full bg-border-strong" />
            </div>
            <div className="px-4 sm:px-5 py-3 border-b border-border flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-text-main">
                {editingTransaction ? '取引を編集する（デモ）' : '取引を記録する（デモ）'}
              </h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingTransaction(null);
                }}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-main hover:bg-surface-highlight"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3.5 sm:px-5 pt-3 custom-scrollbar">
              <TransactionForm
                key={editingTransaction?.id || 'new'}
                transaction={editingTransaction as any}
                onSubmit={editingTransaction ? handleUpdateDemoTransaction : handleAddDemoTransaction}
                onCancel={() => {
                  setShowCreateModal(false);
                  setEditingTransaction(null);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* モバイル専用ボトムナビゲーション（本番と同一5項目・左右対称） */}
      <nav
        aria-label="デモモバイルナビゲーション"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 dark:bg-[#0d1424]/95 backdrop-blur-md border-t border-border shadow-[0_-4px_20px_rgba(15,23,42,0.06)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.45)] pt-1 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))]"
      >
        <div className="grid grid-cols-5 items-end h-14 px-1.5 max-w-lg mx-auto">
          {[
            { id: 'dashboard' as DemoTab, label: 'ホーム', icon: Home },
            { id: 'inbox' as DemoTab, label: '確認待ち', icon: Inbox, badge: stats.pendingCount },
          ].map((item) => {
            const active = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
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
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-error text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[11px] leading-none tracking-tight whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}

          {/* 中央：取引を記録するメインボタン */}
          <div className="relative flex flex-col items-center justify-end h-full pb-2.5">
            <button
              type="button"
              onClick={() => {
                setEditingTransaction(null);
                setShowCreateModal(true);
              }}
              aria-label="取引を記録する"
              className="absolute -top-7 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-primary hover:bg-primary-hover text-white flex items-center justify-center shadow-lg shadow-primary/30 ring-4 ring-surface dark:ring-[#0d1424] active:scale-95 transition-transform"
            >
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </button>
            <span className="text-[11px] font-semibold text-primary leading-none tracking-tight whitespace-nowrap">
              記録
            </span>
          </div>

          {[
            { label: '音声', icon: Mic },
            { label: 'レシート', icon: Camera },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => toast('無料アカウント登録ですべての機能がご利用いただけます', { icon: '✨' })}
                className="relative flex flex-col items-center justify-end gap-1 h-full pb-2.5 min-w-0 flex-1 text-text-secondary hover:text-text-main font-medium transition-colors active:scale-95"
              >
                <Icon className="w-5 h-5 stroke-[1.75]" />
                <span className="text-[11px] leading-none tracking-tight whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="取引を削除しますか？"
        message={
          deleteTarget
            ? `${deleteTarget.label}を削除します。\nこの操作は取り消せません。`
            : ''
        }
        confirmLabel="削除する"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default DemoWorkspace;
