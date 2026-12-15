import React, { useEffect, useState, Suspense, useMemo } from 'react'
import { Link } from 'react-router-dom'
import QuickActions from '../components/QuickActions'
import { useTransactions } from '../hooks/useTransactions'
import { useAuth } from '../hooks/useAuth'
import { Plus, Inbox } from 'lucide-react'
import { getReceipts } from '../services/receiptService'
import { Receipt } from '../services/receiptService'

// Lazy load heavy components
const RevenueChart = React.lazy(() => import('../components/RevenueChart'));
const ExpenseChart = React.lazy(() => import('../components/ExpenseChart'));
const TransactionTable = React.lazy(() => import('../components/TransactionTable'));
const OmniEntryPortal = React.lazy(() => import('../components/OmniEntryPortal'));
const DashboardChatbot = React.lazy(() => import('../components/DashboardChatbot'));
import BudgetControlCard from '../components/BudgetControlCard';

// Preload components
// これらのコンポーネントはReact.lazyで遅延読み込みされるため、明示的なプリロードは不要です

import { useBusinessTypeContext } from '../context/BusinessTypeContext'
import { useFiscalYear } from '../context/FiscalYearContext';

const Dashboard: React.FC = () => {
  const { currentBusinessType } = useBusinessTypeContext();
  const { selectedYear } = useFiscalYear();
  const { isAuthenticated, user: authUser, loading: authLoading } = useAuth();
  const { transactions: allTransactions, loading, fetchTransactions } = useTransactions(authUser?.id, currentBusinessType?.business_type);
  const [allReceipts, setAllReceipts] = useState<Receipt[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // フィルタリングされたデータ
  const transactions = useMemo(() => {
    return allTransactions.filter(t => {
      const d = new Date(t.date);
      return d.getFullYear() === selectedYear;
    });
  }, [allTransactions, selectedYear]);

  const receipts = useMemo(() => {
    return allReceipts.filter(r => {
      const d = new Date(r.date);
      return d.getFullYear() === selectedYear;
    });
  }, [allReceipts, selectedYear]);

  console.log('ダッシュボード - currentBusinessType:', currentBusinessType);
  console.log('ダッシュボード - transactions:', transactions);
  console.log('ダッシュボード - loading:', loading);
  console.log('ダッシュボード - authUser:', authUser);

  useEffect(() => {
    const handleOpenModal = () => setShowCreateForm(true);
    window.addEventListener('openCreateTransactionModal', handleOpenModal);

    return () => {
      window.removeEventListener('openCreateTransactionModal', handleOpenModal);
    };
  }, []);

  // データの再取得
  useEffect(() => {
    if (!authLoading) {
      console.log('ダッシュボード - 取引データの読み込みを開始');
      fetchTransactions();
    }
  }, [authLoading, fetchTransactions]);

  // transactionsの状態変化を監視
  useEffect(() => {
    console.log('ダッシュボード - transactions状態が更新されました:', transactions);
  }, [transactions]);

  // レシートデータの取得
  const fetchReceiptsData = async () => {
    if (authUser?.id) {
      const data = await getReceipts(authUser.id);
      // 未承認・未却下のもののみ
      setAllReceipts(data.filter(r => r.status === 'pending'));
    }
  };

  useEffect(() => {
    if (!authLoading && authUser?.id) {
      fetchReceiptsData();
    }
  }, [authLoading, authUser?.id]);

  // カスタムイベントリスナーを追加して、取引が記録されたときにデータを再取得
  useEffect(() => {
    const handleTransactionRecorded = async () => {
      console.log('ダッシュボード - transactionRecordedイベントを受信');
      if (currentBusinessType?.id) {
        // 少し遅延させてからデータを再取得する
        await new Promise(resolve => setTimeout(resolve, 100));
        fetchTransactions();
      }
    };

    window.addEventListener('transactionRecorded', handleTransactionRecorded);

    return () => {
      window.removeEventListener('transactionRecorded', handleTransactionRecorded);
    };
  }, [currentBusinessType, fetchTransactions]);

  // 承認イベントリスナーを追加して、取引が承認されたときにデータを再取得
  useEffect(() => {
    const handleTransactionApproved = async () => {
      console.log('ダッシュボード - transactionApprovedイベントを受信');
      if (currentBusinessType?.id) {
        // 少し遅延させてからデータを再取得する
        await new Promise(resolve => setTimeout(resolve, 100));
        fetchTransactions();
      }
    };

    window.addEventListener('transactionApproved', handleTransactionApproved);

  }, [currentBusinessType, fetchTransactions]);

  // 統計情報
  const stats = useMemo(() => {
    console.log('ダッシュボード - 取引データ:', transactions);

    // 各取引の詳細情報を出力
    transactions.forEach((t, index) => {
      console.log(`ダッシュボード - 取引 ${index + 1}:`, {
        id: t.id,
        item: t.item,
        amount: t.amount,
        amountType: typeof t.amount,
        amountStructure: typeof t.amount === 'object' ? Object.keys(t.amount) : 'N/A',
        date: t.date,
        category: t.category,
        type: t.type
      });
    });

    // amountの値を安全に取得するヘルパー関数
    const getAmountValue = (amount: any): number => {
      if (typeof amount === 'number') return amount;
      if (typeof amount === 'string') {
        const parsed = parseFloat(amount.replace(/,/g, ''));
        return isNaN(parsed) ? 0 : parsed;
      }
      if (typeof amount === 'object' && amount !== null) {
        const objValue = amount.value || amount.amount || amount.number || 0;
        return getAmountValue(objValue);
      }
      return 0;
    };

    // 金額を確実に数値に変換して計算
    const incomeTransactions = transactions.filter(t => {
      // typeが'income'の場合を優先
      if (t.type === 'income') {
        return true;
      }

      // typeが'expense'の場合は除外
      if (t.type === 'expense') {
        return false;
      }

      // typeが指定されていない場合のみ、amountが正の数値の場合を収入として扱う
      const amount = getAmountValue(t.amount);
      const isValid = !isNaN(amount) && isFinite(amount) && amount > 0;
      console.log(`ダッシュボード - 取引ID ${t.id}: type=${t.type}, 元のamount=${JSON.stringify(t.amount)}, 数値化後=${amount}, 収入判定=${isValid}`);
      return isValid;
    });

    const expenseTransactions = transactions.filter(t => {
      // typeが'expense'の場合を優先
      if (t.type === 'expense') {
        return true;
      }

      // typeが'income'の場合は除外
      if (t.type === 'income') {
        return false;
      }

      // typeが指定されていない場合のみ、amountが負の数値の場合を支出として扱う
      const amount = getAmountValue(t.amount);
      const isValid = !isNaN(amount) && isFinite(amount) && amount < 0;
      console.log(`ダッシュボード - 取引ID ${t.id}: type=${t.type}, 元のamount=${JSON.stringify(t.amount)}, 数値化後=${amount}, 支出判定=${isValid}`);
      return isValid;
    });

    const totalIncome = incomeTransactions.reduce((sum, t) => {
      let amount = getAmountValue(t.amount);
      if (t.tags?.includes('depreciation_asset')) {
        const depMatch = t.description?.match(/今期\(\d+年\)償却額:¥([\d,]+)/);
        if (depMatch) {
          amount = parseInt(depMatch[1].replace(/,/g, ''), 10);
        } else {
          const oldMatch = t.description?.match(/年間償却費: ¥([\d,]+)/);
          if (oldMatch) {
            amount = parseInt(oldMatch[1].replace(/,/g, ''), 10);
          }
        }
      }
      const validAmount = !isNaN(amount) && isFinite(amount) ? Math.abs(amount) : 0;
      return sum + validAmount;
    }, 0);

    const totalExpense = expenseTransactions.reduce((sum, t) => {
      let amount = getAmountValue(t.amount);

      // 減価償却資産の場合、全額ではなく「今期償却額」を加算する
      if (t.tags?.includes('depreciation_asset')) {
        const depMatch = t.description?.match(/今期\(\d+年\)償却額:¥([\d,]+)/);
        if (depMatch) {
          const depAmount = parseInt(depMatch[1].replace(/,/g, ''), 10);
          console.log(`ダッシュボード - 減価償却資産を検知 (ID: ${t.id}): 全額 ${amount} -> 今期償却額 ${depAmount} を適用`);
          amount = depAmount;
        } else {
          // 旧形式のフォールバック
          const oldMatch = t.description?.match(/年間償却費: ¥([\d,]+)/);
          if (oldMatch) {
            const depAmount = parseInt(oldMatch[1].replace(/,/g, ''), 10);
            amount = depAmount;
          }
        }
      }

      // 支出は常に正の値として計算
      const validAmount = !isNaN(amount) && isFinite(amount) ? Math.abs(amount) : 0;
      console.log(`ダッシュボード - 支出計算: ${sum} + ${validAmount} = ${sum + validAmount}`);
      return sum + validAmount;
    }, 0);

    const result = {
      total: transactions.length,
      income: totalIncome,
      expense: totalExpense,
      balance: totalIncome - totalExpense,
      pendingCount: transactions.filter(t => t.approval_status === 'pending').length
    };

    console.log('ダッシュボード - 統計情報計算結果:', result);
    console.log('ダッシュボード - 収入取引:', incomeTransactions);
    console.log('ダッシュボード - 支出取引:', expenseTransactions);

    return result;
  }, [transactions]);

  // Skeleton Loader Component
  const DashboardSkeleton = () => (
    <div className="min-h-screen animate-pulse space-y-5">
      <div className="flex justify-between items-center">
        <div>
          <div className="h-7 w-44 bg-border rounded-lg mb-2"></div>
          <div className="h-4 w-64 bg-border/70 rounded-md"></div>
        </div>
        <div className="flex gap-2.5">
          <div className="h-9 w-28 bg-border rounded-lg"></div>
          <div className="h-9 w-28 bg-border rounded-lg"></div>
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 bg-surface border border-border rounded-xl"></div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="h-80 bg-surface border border-border rounded-xl"></div>
        <div className="h-80 bg-surface border border-border rounded-xl"></div>
      </div>
    </div>
  );

  if (authLoading) {
    console.log('ダッシュボードをスケルトンローディングで表示中 - authLoading:', authLoading);
    return <DashboardSkeleton />;
  }

  const profitMargin = stats.income > 0 ? ((stats.balance / stats.income) * 100).toFixed(1) : '0.0';

  return (
    <div className="min-h-dvh space-y-2.5 sm:space-y-5">
      {/* Page Section Header (財務サマリー + ダッシュボード説明 + アクション) */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-xl font-bold text-text-main tracking-tight truncate">
            {selectedYear}年度 財務サマリー
          </h2>
          <p className="text-[11px] sm:text-xs text-text-muted mt-0.5 truncate hidden sm:block">
            ダッシュボード — 収支状況の概要と最新の取引を確認できます
          </p>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <Link
            to="/transaction-inbox"
            className={`relative inline-flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-sm font-medium transition-colors border whitespace-nowrap ${
              stats.pendingCount > 0
                ? 'border-error/30 text-error bg-error-light hover:bg-error/10'
                : 'border-border hover:border-border-strong text-text-secondary bg-surface hover:bg-surface-highlight'
            }`}
          >
            <Inbox className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>確認待ち</span>
            <span className={`inline-flex items-center justify-center min-w-[16px] sm:min-w-[18px] h-4 sm:h-5 px-1 sm:px-1.5 rounded text-[10px] sm:text-[11px] font-semibold tabular-nums ${
              stats.pendingCount > 0 ? 'bg-error text-white' : 'bg-surface-highlight text-text-muted'
            }`}>
              {stats.pendingCount}
            </span>
          </Link>
          <button
            onClick={() => setShowCreateForm(true)}
            className="inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-[11px] sm:text-sm font-semibold transition-colors shadow-xs whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="sm:hidden">登録</span>
            <span className="hidden sm:inline">取引を登録</span>
          </button>
        </div>
      </div>

      {/* Executive Cobalt KPI Cards - Restrained Monochrome Hierarchy */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        <div className="bg-surface border border-border rounded-xl p-2.5 sm:p-5 shadow-xs">
          <div className="text-[11px] sm:text-xs font-medium text-text-secondary mb-0.5 sm:mb-2">売上・収入合計</div>
          <div className="text-base sm:text-2xl font-bold text-text-main tabular-nums tracking-tight truncate">
            ¥{stats.income.toLocaleString()}
          </div>
          <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1">{selectedYear}年度 累計</div>
        </div>

        <div className="bg-surface border border-border rounded-xl p-2.5 sm:p-5 shadow-xs">
          <div className="text-[11px] sm:text-xs font-medium text-text-secondary mb-0.5 sm:mb-2">経費・支出合計</div>
          <div className="text-base sm:text-2xl font-bold text-text-main tabular-nums tracking-tight truncate">
            ¥{stats.expense.toLocaleString()}
          </div>
          <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1">{selectedYear}年度 累計</div>
        </div>

        <div className="bg-surface border border-border rounded-xl p-2.5 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-1 mb-0.5 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-medium text-text-secondary truncate">収支バランス</span>
            {stats.income > 0 && (
              <span className={`text-[10px] sm:text-[11px] font-semibold tabular-nums shrink-0 ${
                stats.balance >= 0 ? 'text-secondary' : 'text-error'
              }`}>
                {profitMargin}%
              </span>
            )}
          </div>
          <div className={`text-base sm:text-2xl font-bold tabular-nums tracking-tight truncate ${
            stats.balance >= 0 ? 'text-text-main' : 'text-error'
          }`}>
            {stats.balance < 0 ? '-' : ''}¥{Math.abs(stats.balance).toLocaleString()}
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
            {stats.total.toLocaleString()}<span className="text-xs sm:text-sm font-medium text-text-muted ml-0.5 sm:ml-1">件</span>
          </div>
          <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1 truncate">未処理レシート {receipts.length}件</div>
        </div>
      </section>

      <QuickActions />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        <Suspense fallback={<div className="h-[340px] lg:h-[580px] bg-surface border border-border rounded-xl flex items-center justify-center"><div className="text-text-muted text-sm">読み込み中...</div></div>}>
          <div className="lg:h-[580px]">
            <RevenueChart transactions={transactions} selectedYear={selectedYear} />
          </div>
        </Suspense>
        <Suspense fallback={<div className="h-[340px] lg:h-[580px] bg-surface border border-border rounded-xl flex items-center justify-center"><div className="text-text-muted text-sm">読み込み中...</div></div>}>
          <div className="lg:h-[580px]">
            <ExpenseChart transactions={transactions} selectedYear={selectedYear} />
          </div>
        </Suspense>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        <Suspense fallback={<div className="h-[320px] lg:h-[480px] bg-surface border border-border rounded-xl flex items-center justify-center"><div className="text-text-muted text-sm">読み込み中...</div></div>}>
          <div className="lg:h-[480px]">
            <TransactionTable
              transactions={transactions}
              onOpenCreateModal={() => setShowCreateForm(true)}
              showCreateButton={false}
              disableEdit={true}
            />
          </div>
        </Suspense>
        <Suspense fallback={<div className="h-[320px] lg:h-[480px] bg-surface border border-border rounded-xl flex items-center justify-center"><div className="text-text-muted text-sm">読み込み中...</div></div>}>
          <div className="lg:h-[480px]">
            <BudgetControlCard
              transactions={transactions}
              receipts={receipts}
              businessType={currentBusinessType?.business_type}
              selectedYear={selectedYear}
            />
          </div>
        </Suspense>
      </div>

      {showCreateForm && (
        <Suspense fallback={null}>
          <OmniEntryPortal
            onClose={() => setShowCreateForm(false)}
            onSuccess={() => fetchTransactions()}
          />
        </Suspense>
      )}

      <Suspense fallback={null}>
        <DashboardChatbot />
      </Suspense>
    </div>
  )
}

export default Dashboard;