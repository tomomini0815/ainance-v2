import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Loader2, ChevronDown } from 'lucide-react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { useTransactions } from '../hooks/useTransactions';
import { useAuth } from '../hooks/useAuth';
import { useBusinessTypeContext } from '../context/BusinessTypeContext';
import { useFiscalYear } from '../context/FiscalYearContext';
import { useTheme } from '../context/ThemeContext';
import { yearlySettlementService, YearlySettlement } from '../services/yearlySettlementService';
import { yearlyBalanceSheetService, YearlyBalanceSheet } from '../services/yearlyBalanceSheetService';
import PreviousYearImportModal from '../components/PreviousYearImportModal';
import BalanceSheetImportModal from '../components/BalanceSheetImportModal';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// 型定義
interface MonthlyData {
  month: string;
  monthKey: string;
  revenue: number;
  expense: number;
  profit: number;
}

interface CategoryData {
  category: string;
  amount: number;
  count: number;
  percentage: number;
}

// 月名を日本語に変換
const getJapaneseMonth = (monthNum: number): string => {
  return `${monthNum}月`;
};

// 勘定科目マッピングヘルパー
const categorizeExpense = (category: string): 'cost_of_sales' | 'operating_expenses' | 'other' => {
  const c = category.trim();
  if (['仕入', '仕入高', '当期商品仕入高', '売上原価', '外注工賃', '外注費'].some(k => c.includes(k))) {
    return 'cost_of_sales';
  }
  return 'operating_expenses';
};

// 金額をフォーマット
const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('ja-JP', {
    style: 'currency',
    currency: 'JPY',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};

// パーセンテージ変化を計算
const calculatePercentageChange = (current: number, previous: number): number => {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
};

const BusinessAnalysis: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currentBusinessType } = useBusinessTypeContext();
  const { selectedYear } = useFiscalYear();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // selectedYearを文字列として扱うためのエイリアス
  const year = selectedYear.toString();

  const businessType = currentBusinessType?.business_type || 'individual';

  const { transactions, loading } = useTransactions(user?.id, businessType);
  const [activeTab, setActiveTab] = useState<'analysis' | 'pl'>('analysis');

  const [period, setPeriod] = useState<'yearly' | 'monthly' | 'quarterly'>('yearly');
  const [month, setMonth] = useState((new Date().getMonth() + 1).toString().padStart(2, '0'));

  // 前年度決算データの状態
  const [yearlySettlements, setYearlySettlements] = useState<YearlySettlement[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [yearlyBalanceSheets, setYearlyBalanceSheets] = useState<YearlyBalanceSheet[]>([]);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isBSModalOpen, setIsBSModalOpen] = useState(false);

  // 決算データを取得
  const fetchSettlements = React.useCallback(async () => {
    if (user?.id) {
      try {
        const [plData, bsData] = await Promise.all([
          yearlySettlementService.getAllByBusinessType(user.id, businessType),
          yearlyBalanceSheetService.getAllByBusinessType(user.id, businessType)
        ]);
        setYearlySettlements(plData);
        setYearlyBalanceSheets(bsData);
      } catch (error) {
        console.error('Fetch Settlements/BS Error:', error);
      }
    }
  }, [user?.id, businessType]);

  React.useEffect(() => {
    fetchSettlements();
  }, [fetchSettlements]);

  // 期間でフィルタリングされたトランザクション
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const transactionDate = new Date(t.date);
      const transactionYear = transactionDate.getFullYear().toString();
      const transactionMonth = (transactionDate.getMonth() + 1).toString().padStart(2, '0');

      if (period === 'yearly') {
        return transactionYear === year;
      } else if (period === 'monthly') {
        return transactionYear === year && transactionMonth === month;
      } else if (period === 'quarterly') {
        const quarterMonth = Math.floor((transactionDate.getMonth()) / 3) + 1;
        const selectedQuarter = Math.floor((parseInt(month) - 1) / 3) + 1;
        return transactionYear === year && quarterMonth === selectedQuarter;
      }
      return true;
    });
  }, [transactions, period, year, month]);

  // 月次データを計算
  const monthlyData = useMemo((): MonthlyData[] => {
    const dataByMonth: { [key: string]: { revenue: number; expense: number } } = {};

    // 選択年の12ヶ月分を初期化
    for (let i = 1; i <= 12; i++) {
      const monthKey = `${year}-${i.toString().padStart(2, '0')}`;
      dataByMonth[monthKey] = { revenue: 0, expense: 0 };
    }

    // トランザクションを集計
    transactions.forEach(t => {
      const date = new Date(t.date);
      if (date.getFullYear().toString() === year) {
        const monthKey = `${year}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
        if (dataByMonth[monthKey]) {
          if (t.type === 'income') {
            dataByMonth[monthKey].revenue += t.amount;
          } else {
            dataByMonth[monthKey].expense += t.amount;
          }
        }
      }
    });

    return Object.entries(dataByMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([monthKey, data]) => ({
        month: getJapaneseMonth(parseInt(monthKey.split('-')[1])),
        monthKey,
        revenue: data.revenue,
        expense: data.expense,
        profit: data.revenue - data.expense
      }));
  }, [transactions, year]);

  // 合計値を計算
  const totals = useMemo(() => {
    const revenue = filteredTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const expense = filteredTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    return {
      revenue,
      expense,
      profit: revenue - expense
    };
  }, [filteredTransactions]);

  // 前期間との比較を計算
  const comparison = useMemo(() => {
    const getPreviousPeriodTransactions = () => {
      const prevYear = period === 'yearly' ? (parseInt(year) - 1).toString() : year;
      const prevMonth = period === 'monthly'
        ? (parseInt(month) === 1 ? '12' : (parseInt(month) - 1).toString().padStart(2, '0'))
        : month;

      return transactions.filter(t => {
        const transactionDate = new Date(t.date);
        const transactionYear = transactionDate.getFullYear().toString();
        const transactionMonth = (transactionDate.getMonth() + 1).toString().padStart(2, '0');

        if (period === 'yearly') {
          return transactionYear === prevYear;
        } else if (period === 'monthly') {
          const checkYear = parseInt(month) === 1 ? (parseInt(year) - 1).toString() : year;
          return transactionYear === checkYear && transactionMonth === prevMonth;
        }
        return false;
      });
    };

    const prevTransactions = getPreviousPeriodTransactions();
    let prevRevenue = prevTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    let prevExpense = prevTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

    // 取引データがない場合、決算データテーブルから補完（年次の時のみ）
    if (period === 'yearly' && prevRevenue === 0 && prevExpense === 0) {
      const prevYear = parseInt(year) - 1;
      const s = yearlySettlements.find(item => item.year === prevYear);
      if (s) {
        prevRevenue = s.revenue;
        prevExpense = s.operating_expenses + s.cost_of_sales;
      }
    }

    const prevProfit = prevRevenue - prevExpense;

    return {
      revenue: calculatePercentageChange(totals.revenue, prevRevenue),
      expense: calculatePercentageChange(totals.expense, prevExpense),
      profit: calculatePercentageChange(totals.profit, prevProfit),
      hasPreviousData: prevRevenue > 0 || prevExpense > 0
    };
  }, [transactions, totals, period, year, month, yearlySettlements]);

  // カテゴリ別データを計算
  const categoryData = useMemo((): { income: CategoryData[]; expense: CategoryData[] } => {
    const incomeByCategory: { [key: string]: { amount: number; count: number } } = {};
    const expenseByCategory: { [key: string]: { amount: number; count: number } } = {};

    filteredTransactions.forEach(t => {
      const category = t.category || 'その他';
      if (t.type === 'income') {
        if (!incomeByCategory[category]) {
          incomeByCategory[category] = { amount: 0, count: 0 };
        }
        incomeByCategory[category].amount += t.amount;
        incomeByCategory[category].count += 1;
      } else {
        if (!expenseByCategory[category]) {
          expenseByCategory[category] = { amount: 0, count: 0 };
        }
        expenseByCategory[category].amount += t.amount;
        expenseByCategory[category].count += 1;
      }
    });

    const processCategory = (data: { [key: string]: { amount: number; count: number } }, total: number): CategoryData[] => {
      return Object.entries(data)
        .map(([category, { amount, count }]) => ({
          category,
          amount,
          count,
          percentage: total > 0 ? (amount / total) * 100 : 0
        }))
        .sort((a, b) => b.amount - a.amount);
    };

    return {
      income: processCategory(incomeByCategory, totals.revenue),
      expense: processCategory(expenseByCategory, totals.expense)
    };
  }, [filteredTransactions, totals]);

  // 推定BSデータの計算 (期首BS + 今期損益)
  const estimatedBS = useMemo(() => {
    // 選択された年度の「前期」のBSを探す
    const prevYear = parseInt(year) - 1;
    const baseBS = yearlyBalanceSheets.find(bs => bs.year === prevYear);

    if (!baseBS) return null;

    const currentProfit = totals.revenue - totals.expense;

    // 単純計算: 現金 ＝ 期首現金 ＋ 売上 ー 経費
    const estimatedCash = baseBS.assets_current_cash + currentProfit;

    // 利益剰余金 ＝ 期首利益剰余金 ＋ 今期利益
    const estimatedRetainedEarnings = baseBS.net_assets_retained_earnings + currentProfit;

    // 資産合計 ＝ 期首資産合計 ＋ 今期利益分（現金増加と仮定）
    const estimatedAssets = baseBS.assets_total + currentProfit;

    // 純資産合計 ＝ 期首純資産合計 ＋ 今期利益
    const estimatedNetAssets = baseBS.net_assets_total + currentProfit;

    // 自己資本比率の計算
    const equityRatio = estimatedAssets > 0 ? (estimatedNetAssets / estimatedAssets) * 100 : 0;
    const prevEquityRatio = baseBS.assets_total > 0 ? (baseBS.net_assets_total / baseBS.assets_total) * 100 : 0;

    return {
      baseYear: prevYear,
      cash: estimatedCash,
      retainedEarnings: estimatedRetainedEarnings,
      assets: estimatedAssets,
      netAssets: estimatedNetAssets,
      equityRatio,
      equityRatioChange: equityRatio - prevEquityRatio,
      cashChange: currentProfit
    };
  }, [yearlyBalanceSheets, year, totals]);

  const exportReport = () => {
    // CSVエクスポートロジック
    const csvContent = [
      ['期間', period === 'yearly' ? `${year}年` : `${year}年${month}月`],
      [''],
      ['サマリー'],
      ['売上高', totals.revenue],
      ['経費', totals.expense],
      ['利益', totals.profit],
      [''],
      ['月次データ'],
      ['月', '売上高', '経費', '利益'],
      ...monthlyData.map(d => [d.month, d.revenue, d.expense, d.profit]),
      [''],
      ['カテゴリ別売上'],
      ['カテゴリ', '金額', '件数', '割合'],
      ...categoryData.income.map(d => [d.category, d.amount, d.count, `${d.percentage.toFixed(1)}%`]),
      [''],
      ['カテゴリ別経費'],
      ['カテゴリ', '金額', '件数', '割合'],
      ...categoryData.expense.map(d => [d.category, d.amount, d.count, `${d.percentage.toFixed(1)}%`])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `経営分析レポート_${year}${period === 'monthly' ? month : ''}.csv`;
    link.click();
  };

  // P&Lデータの計算ロジック
  const plData = useMemo(() => {
    // 今期データの集計
    let currentRevenue = 0;
    let currentCostOfSales = 0;
    let currentOperatingExpenses = 0;
    const currentBreakdown: { [key: string]: number } = {};

    filteredTransactions.forEach(t => {
      // P&Lは基本的に「通期」または「選択月」の概念で計算するが、
      // 決算書プレビューとしては「選択年度の全期間」を集計するのが一般的。
      // ただし、ユーザーが月次フィルタしている場合はその範囲で出すべきか？
      // ここでは「選択年度(year)の全データ」を対象とする（決算書なので）。
      // そのため filteredTransactions ではなく raw transactions から当該年度分を再抽出するか、
      // あるいは filteredTransactions が year でフィルタされていることを前提とする。
      // period state が 'yearly' 以外の場合、filteredTransactions は絞り込まれている。
      // 決算書タブでは常に「通期」で見たいニーズが高いが、四半期決算も見たいかもしれない。
      // ここでは現状の filteredTransactions（画面の期間設定に従う）を使用する。

      const category = t.category || 'その他';
      if (t.type === 'income') {
        currentRevenue += t.amount;
        currentBreakdown[category] = (currentBreakdown[category] || 0) + t.amount;
      } else {
        const expenseType = categorizeExpense(category);
        if (expenseType === 'cost_of_sales') {
          currentCostOfSales += t.amount;
        } else {
          currentOperatingExpenses += t.amount;
        }
        currentBreakdown[category] = (currentBreakdown[category] || 0) + t.amount;
      }
    });

    const currentGrossProfit = currentRevenue - currentCostOfSales;
    const currentOperatingProfit = currentGrossProfit - currentOperatingExpenses;
    // 営業外・特別損益は区分できないため0とする（将来的に拡張）
    const currentOrdinaryProfit = currentOperatingProfit;
    const currentIncomeBeforeTax = currentOrdinaryProfit;
    const currentNetIncome = currentIncomeBeforeTax;

    // 前期データの取得
    const prevYearData = yearlySettlements.find(y => y.year === parseInt(year) - 1);

    return {
      current: {
        revenue: currentRevenue,
        costOfSales: currentCostOfSales,
        grossProfit: currentGrossProfit,
        operatingExpenses: currentOperatingExpenses,
        operatingProfit: currentOperatingProfit,
        ordinaryProfit: currentOrdinaryProfit,
        incomeBeforeTax: currentIncomeBeforeTax,
        netIncome: currentNetIncome,
        breakdown: currentBreakdown
      },
      prev: prevYearData ? {
        revenue: prevYearData.revenue,
        costOfSales: prevYearData.cost_of_sales,
        grossProfit: prevYearData.revenue - prevYearData.cost_of_sales,
        operatingExpenses: prevYearData.operating_expenses,
        operatingProfit: (prevYearData.revenue - prevYearData.cost_of_sales) - prevYearData.operating_expenses,
        ordinaryProfit: prevYearData.income_before_tax,
        incomeBeforeTax: prevYearData.income_before_tax,
        netIncome: prevYearData.net_income
      } : null
    };
  }, [filteredTransactions, yearlySettlements, year]);

  const exportPLCSV = () => {
    const rows = [
      ['項目', '当期金額', '前期金額', '前年比'],
      ['売上高', plData.current.revenue, plData.prev?.revenue || 0, calculatePercentageChange(plData.current.revenue, plData.prev?.revenue || 0).toFixed(1) + '%'],
      ['売上原価', plData.current.costOfSales, plData.prev?.costOfSales || 0, calculatePercentageChange(plData.current.costOfSales, plData.prev?.costOfSales || 0).toFixed(1) + '%'],
      ['売上総利益', plData.current.grossProfit, plData.prev?.grossProfit || 0, calculatePercentageChange(plData.current.grossProfit, plData.prev?.grossProfit || 0).toFixed(1) + '%'],
      ['販売費及び一般管理費', plData.current.operatingExpenses, plData.prev?.operatingExpenses || 0, calculatePercentageChange(plData.current.operatingExpenses, plData.prev?.operatingExpenses || 0).toFixed(1) + '%'],
      ['営業利益', plData.current.operatingProfit, plData.prev?.operatingProfit || 0, calculatePercentageChange(plData.current.operatingProfit, plData.prev?.operatingProfit || 0).toFixed(1) + '%'],
      ['経常利益', plData.current.ordinaryProfit, plData.prev?.ordinaryProfit || 0, calculatePercentageChange(plData.current.ordinaryProfit, plData.prev?.ordinaryProfit || 0).toFixed(1) + '%'],
      ['税引前当期純利益', plData.current.incomeBeforeTax, plData.prev?.incomeBeforeTax || 0, calculatePercentageChange(plData.current.incomeBeforeTax, plData.prev?.incomeBeforeTax || 0).toFixed(1) + '%'],
      ['当期純利益', plData.current.netIncome, plData.prev?.netIncome || 0, calculatePercentageChange(plData.current.netIncome, plData.prev?.netIncome || 0).toFixed(1) + '%'],
    ];

    const csvContent = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `損益計算書_${year}年度.csv`;
    link.click();
  };

  // Executive Cobalt Chart.js データ・オプション
  const cobaltPrimary = isDark ? '#3B82F6' : '#1D4ED8';
  const slateSecondary = isDark ? '#334155' : '#CBD5E1';
  const tealPositive = isDark ? '#2DD4BF' : '#0D9488';
  const roseNegative = isDark ? '#FB7185' : '#E11D48';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.1)' : '#F1F5F9';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  const cashflowChartData = useMemo(() => ({
    labels: monthlyData.map(d => d.month),
    datasets: [
      {
        label: '売上高',
        data: monthlyData.map(d => d.revenue),
        backgroundColor: cobaltPrimary,
        hoverBackgroundColor: isDark ? '#60A5FA' : '#1E40AF',
        borderRadius: 4,
        borderSkipped: false as const,
        maxBarThickness: 20,
      },
      {
        label: '経費',
        data: monthlyData.map(d => d.expense),
        backgroundColor: slateSecondary,
        hoverBackgroundColor: isDark ? '#475569' : '#94A3B8',
        borderRadius: 4,
        borderSkipped: false as const,
        maxBarThickness: 20,
      },
    ],
  }), [monthlyData, cobaltPrimary, slateSecondary, isDark]);

  const profitChartData = useMemo(() => ({
    labels: monthlyData.map(d => d.month),
    datasets: [
      {
        label: '月次利益',
        data: monthlyData.map(d => d.profit),
        backgroundColor: monthlyData.map(d => (d.profit >= 0 ? tealPositive : roseNegative)),
        borderRadius: 4,
        borderSkipped: false as const,
        maxBarThickness: 22,
      },
    ],
  }), [monthlyData, tealPositive, roseNegative]);

  const baseChartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        align: 'end' as const,
        labels: {
          usePointStyle: true,
          pointStyle: 'rectRounded',
          boxWidth: 8,
          boxHeight: 8,
          padding: 14,
          color: tickColor,
          font: { size: 11.5, family: 'Inter, Noto Sans JP, sans-serif' },
        },
      },
      tooltip: {
        mode: 'index' as const,
        intersect: false,
        backgroundColor: '#0F172A',
        titleColor: '#F8FAFC',
        bodyColor: '#E2E8F0',
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
        callbacks: {
          label: (ctx: any) => ` ${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y ?? 0)}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { color: tickColor, font: { size: 11, family: 'Inter, Noto Sans JP, sans-serif' } },
      },
      y: {
        grid: { color: gridColor },
        border: { display: false },
        ticks: {
          color: tickColor,
          font: { size: 11, family: 'Inter, sans-serif' },
          callback: (value: any) => {
            const num = Number(value);
            if (Math.abs(num) >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
            if (Math.abs(num) >= 10000) return `${Math.round(num / 10000)}万`;
            if (Math.abs(num) >= 1000) return `${Math.round(num / 1000)}k`;
            return value;
          },
        },
      },
    },
    interaction: { mode: 'index' as const, intersect: false },
  }), [gridColor, tickColor]);

  const profitChartOptions = useMemo(() => ({
    ...baseChartOptions,
    plugins: {
      ...baseChartOptions.plugins,
      legend: { display: false },
    },
  }), [baseChartOptions]);

  const profitMargin = totals.revenue > 0 ? ((totals.profit / totals.revenue) * 100).toFixed(1) : '0.0';
  const incomeCount = filteredTransactions.filter(t => t.type === 'income').length;
  const expenseCount = filteredTransactions.filter(t => t.type === 'expense').length;

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto" />
          <p className="mt-3 text-sm text-text-muted">データを読み込み中...</p>
        </div>
      </div>
    );
  }

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="space-y-3 sm:space-y-5">
      {/* Page Title Row + CSV Export Button on Right Edge */}
      <div className="flex items-start justify-between gap-2.5 sm:gap-3">
        <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
          <button
            onClick={handleBack}
            className="mt-0.5 inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border bg-surface text-text-secondary hover:text-text-main hover:bg-surface-highlight transition-colors shrink-0 active:scale-95"
            title="前の画面へ戻る"
            aria-label="前の画面へ戻る"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-bold text-text-main tracking-tight leading-snug truncate">
              経営分析
            </h1>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5 leading-relaxed">
              {year}年度の収支推移と損益計算書を確認できます
            </p>
          </div>
        </div>
        <button
          onClick={activeTab === 'analysis' ? exportReport : exportPLCSV}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-3 sm:px-3.5 bg-primary hover:bg-primary-hover text-white rounded-lg transition-colors text-xs sm:text-sm font-semibold shadow-xs whitespace-nowrap shrink-0 active:scale-[0.98]"
        >
          <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>CSV出力</span>
        </button>
      </div>

      {/* 3 Action Controls in 1 Horizontal Row */}
      <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
        {/* 1. Period Selector */}
        <div className="inline-flex items-center justify-center gap-1 sm:gap-1.5 h-9 bg-surface border border-border rounded-lg px-2 sm:px-2.5 shrink-0">
          <span className="text-[11px] sm:text-xs font-semibold text-text-main tabular-nums whitespace-nowrap">{year}年度</span>
          <span className="text-border">|</span>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as any)}
            className="bg-transparent text-[11px] sm:text-xs font-medium text-text-secondary hover:text-text-main focus:outline-none cursor-pointer"
          >
            <option value="yearly" className="bg-surface text-text-main">通期</option>
            <option value="quarterly" className="bg-surface text-text-main">四半期</option>
            <option value="monthly" className="bg-surface text-text-main">月次</option>
          </select>
          {period === 'monthly' && (
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="bg-surface-highlight border border-border rounded px-1 py-0.5 text-[11px] sm:text-xs text-text-main focus:outline-none"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                <option key={m} value={m.toString().padStart(2, '0')} className="bg-surface text-text-main">
                  {m}月
                </option>
              ))}
            </select>
          )}
        </div>

        {/* 2. Previous Year PL Import */}
        <button
          onClick={() => setIsImportModalOpen(true)}
          className="flex-1 sm:flex-none inline-flex items-center justify-center h-9 px-2 sm:px-3 bg-surface text-text-secondary hover:text-text-main border border-border rounded-lg hover:bg-surface-highlight transition-colors text-[11px] sm:text-xs font-medium whitespace-nowrap active:scale-[0.98]"
        >
          前年度PL取込
        </button>

        {/* 3. BS Import */}
        <button
          onClick={() => setIsBSModalOpen(true)}
          className="flex-1 sm:flex-none inline-flex items-center justify-center h-9 px-2 sm:px-3 bg-surface text-text-secondary hover:text-text-main border border-border rounded-lg hover:bg-surface-highlight transition-colors text-[11px] sm:text-xs font-medium whitespace-nowrap active:scale-[0.98]"
        >
          BS取込
        </button>
      </div>

      {/* Integrated Underline Tabs + Content Card */}
      <div className="bg-surface rounded-xl shadow-xs border border-border overflow-hidden">
        <div className="border-b border-border bg-surface-highlight/40">
          <nav className="grid grid-cols-2 sm:inline-flex sm:space-x-6 sm:px-6 -mb-px">
            <button
              onClick={() => setActiveTab('analysis')}
              className={`py-3 sm:py-3.5 px-3 sm:px-1 border-b-2 text-sm sm:text-base transition-colors text-center whitespace-nowrap ${
                activeTab === 'analysis'
                  ? 'border-primary text-primary font-semibold bg-surface sm:bg-transparent'
                  : 'border-transparent text-text-muted hover:text-text-main font-medium'
              }`}
            >
              経営分析
            </button>
            <button
              onClick={() => setActiveTab('pl')}
              className={`py-3 sm:py-3.5 px-3 sm:px-1 border-b-2 text-sm sm:text-base transition-colors text-center whitespace-nowrap ${
                activeTab === 'pl'
                  ? 'border-primary text-primary font-semibold bg-surface sm:bg-transparent'
                  : 'border-transparent text-text-muted hover:text-text-main font-medium'
              }`}
            >
              損益計算書 (P&L)
            </button>
          </nav>
        </div>

      {activeTab === 'analysis' ? (
        <div className="p-3 sm:p-5 space-y-3 sm:space-y-5">
          {transactions.length === 0 && (
            <div className="bg-surface rounded-xl border border-border p-8 text-center">
              <h3 className="text-base font-semibold text-text-main mb-1.5">取引データがありません</h3>
              <p className="text-xs sm:text-sm text-text-secondary mb-4">
                経営分析を表示するには、取引またはレシートを登録してください。
              </p>
              <Link
                to="/receipt-processing"
                className="inline-flex items-center px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors text-xs sm:text-sm font-semibold"
              >
                レシートを登録する
              </Link>
            </div>
          )}

          {/* Unified 4-Column Executive KPI Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
            <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between mb-1 sm:mb-2">
                <span className="text-[11px] sm:text-xs font-medium text-text-secondary">売上高</span>
                {comparison.hasPreviousData && (
                  <span className={`text-[10px] sm:text-[11px] font-semibold tabular-nums ${comparison.revenue >= 0 ? 'text-secondary' : 'text-error'}`}>
                    {comparison.revenue >= 0 ? '+' : ''}{comparison.revenue.toFixed(1)}%
                  </span>
                )}
              </div>
              <div className="text-base sm:text-2xl font-bold text-text-main tabular-nums tracking-tight truncate">
                {formatCurrency(totals.revenue)}
              </div>
              <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1 tabular-nums">売上 {incomeCount}件</div>
            </div>

            <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between mb-1 sm:mb-2">
                <span className="text-[11px] sm:text-xs font-medium text-text-secondary">経費合計</span>
                {comparison.hasPreviousData && (
                  <span className={`text-[10px] sm:text-[11px] font-semibold tabular-nums ${comparison.expense <= 0 ? 'text-secondary' : 'text-error'}`}>
                    {comparison.expense >= 0 ? '+' : ''}{comparison.expense.toFixed(1)}%
                  </span>
                )}
              </div>
              <div className="text-base sm:text-2xl font-bold text-text-main tabular-nums tracking-tight truncate">
                {formatCurrency(totals.expense)}
              </div>
              <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1 tabular-nums">経費 {expenseCount}件</div>
            </div>

            <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between mb-1 sm:mb-2">
                <span className="text-[11px] sm:text-xs font-medium text-text-secondary">営業利益</span>
                {comparison.hasPreviousData && (
                  <span className={`text-[10px] sm:text-[11px] font-semibold tabular-nums ${comparison.profit >= 0 ? 'text-secondary' : 'text-error'}`}>
                    {comparison.profit >= 0 ? '+' : ''}{comparison.profit.toFixed(1)}%
                  </span>
                )}
              </div>
              <div className={`text-base sm:text-2xl font-bold tabular-nums tracking-tight truncate ${totals.profit >= 0 ? 'text-text-main' : 'text-error'}`}>
                {formatCurrency(totals.profit)}
              </div>
              <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1">売上 − 経費</div>
            </div>

            <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
              <div className="text-[11px] sm:text-xs font-medium text-text-secondary mb-1 sm:mb-2">利益率</div>
              <div className={`text-base sm:text-2xl font-bold tabular-nums tracking-tight ${totals.profit >= 0 ? 'text-secondary' : 'text-error'}`}>
                {profitMargin}%
              </div>
              <div className="text-[10px] sm:text-[11px] text-text-muted mt-0.5 sm:mt-1 tabular-nums">総取引 {filteredTransactions.length}件</div>
            </div>
          </section>

          {/* 推定現在の財務状態 (BS連携時のみ表示) */}
          {estimatedBS && (
            <section className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between mb-2.5 sm:mb-4">
                <div>
                  <h2 className="text-xs sm:text-sm font-semibold text-text-main">推定現在の財務状態</h2>
                  <p className="text-[11px] sm:text-xs text-text-muted mt-0.5">{estimatedBS.baseYear}年度末BS ＋ 今期損益（自動計算）</p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
                <div>
                  <p className="text-[11px] sm:text-xs text-text-muted">推定現金残高</p>
                  <p className="text-sm sm:text-lg font-bold text-text-main tabular-nums mt-0.5 sm:mt-1 truncate">{formatCurrency(estimatedBS.cash)}</p>
                  <p className={`text-[11px] sm:text-xs tabular-nums mt-0.5 ${estimatedBS.cashChange >= 0 ? 'text-secondary' : 'text-error'}`}>
                    {estimatedBS.cashChange >= 0 ? '+' : ''}{formatCurrency(estimatedBS.cashChange)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] sm:text-xs text-text-muted">推定利益剰余金</p>
                  <p className="text-sm sm:text-lg font-bold text-text-main tabular-nums mt-0.5 sm:mt-1 truncate">{formatCurrency(estimatedBS.retainedEarnings)}</p>
                  <p className="text-[11px] sm:text-xs text-text-muted mt-0.5">当期純利益を加算</p>
                </div>
                <div>
                  <p className="text-[11px] sm:text-xs text-text-muted">自己資本比率</p>
                  <p className="text-sm sm:text-lg font-bold text-text-main tabular-nums mt-0.5 sm:mt-1">{estimatedBS.equityRatio.toFixed(1)}%</p>
                  <p className={`text-[11px] sm:text-xs tabular-nums mt-0.5 ${estimatedBS.equityRatioChange >= 0 ? 'text-secondary' : 'text-error'}`}>
                    前期比 {estimatedBS.equityRatioChange >= 0 ? '+' : ''}{estimatedBS.equityRatioChange.toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] sm:text-xs text-text-muted">推定純資産</p>
                  <p className="text-sm sm:text-lg font-bold text-text-main tabular-nums mt-0.5 sm:mt-1 truncate">{formatCurrency(estimatedBS.netAssets)}</p>
                  <p className="text-[11px] sm:text-xs text-text-muted mt-0.5 truncate">資産合計 {formatCurrency(estimatedBS.assets)}</p>
                </div>
              </div>
            </section>
          )}

          {/* Charts: 2-Column Executive Layout */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
            <div className="lg:col-span-7 bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
              <div className="mb-2 sm:mb-3">
                <h2 className="text-xs sm:text-base font-semibold text-text-main tracking-tight">月次 売上・経費推移</h2>
                <p className="text-[11px] sm:text-xs text-text-muted mt-0.5">{year}年度 1月〜12月</p>
              </div>
              <div className="h-48 sm:h-64 w-full">
                <Bar data={cashflowChartData} options={baseChartOptions} />
              </div>
            </div>

            <div className="lg:col-span-5 bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
              <div className="mb-2 sm:mb-3">
                <h2 className="text-xs sm:text-base font-semibold text-text-main tracking-tight">月次 利益推移</h2>
                <p className="text-[11px] sm:text-xs text-text-muted mt-0.5">黒字はティール・赤字はローズで表示</p>
              </div>
              <div className="h-48 sm:h-64 w-full">
                <Bar data={profitChartData} options={profitChartOptions} />
              </div>
            </div>
          </section>

          {/* カテゴリ別業績: 2-Column Side-by-Side */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between mb-2.5 sm:mb-4">
                <h2 className="text-xs sm:text-base font-semibold text-text-main">売上カテゴリ</h2>
                <span className="text-[11px] sm:text-xs text-text-muted tabular-nums">計 {formatCurrency(totals.revenue)}</span>
              </div>
              {categoryData.income.length > 0 ? (
                <div className="space-y-2.5 sm:space-y-3.5">
                  {categoryData.income.map((cat, index) => (
                    <div key={index}>
                      <div className="flex justify-between items-baseline text-xs sm:text-sm mb-1.5">
                        <div className="flex items-baseline gap-2 min-w-0">
                          <span className="font-medium text-text-main truncate">{cat.category}</span>
                          <span className="text-[11px] text-text-muted shrink-0">{cat.count}件</span>
                        </div>
                        <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
                          <span className="font-semibold text-text-main">{formatCurrency(cat.amount)}</span>
                          <span className="text-xs text-text-muted w-10 text-right">{cat.percentage.toFixed(1)}%</span>
                        </div>
                      </div>
                      <div className="w-full bg-surface-highlight rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-primary h-full rounded-full transition-all duration-300"
                          style={{ width: `${cat.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center text-xs text-text-muted bg-surface-highlight/50 rounded-lg border border-dashed border-border">
                  売上データがありません
                </div>
              )}
            </div>

            <div className="bg-surface border border-border rounded-xl p-3 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between mb-2.5 sm:mb-4">
                <h2 className="text-xs sm:text-base font-semibold text-text-main">経費カテゴリ</h2>
                <span className="text-[11px] sm:text-xs text-text-muted tabular-nums">計 {formatCurrency(totals.expense)}</span>
              </div>
              {categoryData.expense.length > 0 ? (
                <div className="space-y-2.5 sm:space-y-3.5">
                  {categoryData.expense.map((cat, index) => (
                    <div key={index}>
                      <div className="flex justify-between items-baseline text-xs sm:text-sm mb-1.5">
                        <div className="flex items-baseline gap-2 min-w-0">
                          <span className="font-medium text-text-main truncate">{cat.category}</span>
                          <span className="text-[11px] text-text-muted shrink-0">{cat.count}件</span>
                        </div>
                        <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
                          <span className="font-semibold text-text-main">{formatCurrency(cat.amount)}</span>
                          <span className="text-xs text-text-muted w-10 text-right">{cat.percentage.toFixed(1)}%</span>
                        </div>
                      </div>
                      <div className="w-full bg-surface-highlight rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-slate-500 dark:bg-slate-400 h-full rounded-full transition-all duration-300"
                          style={{ width: `${cat.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center text-xs text-text-muted bg-surface-highlight/50 rounded-lg border border-dashed border-border">
                  経費データがありません
                </div>
              )}
            </div>
          </section>

          {/* ビジネス成長アドバイスセクション */}
          <BusinessGrowthAdviceSection
            businessType={businessType}
            totals={totals}
            transactionCount={filteredTransactions.length}
          />
        </div>
      ) : (
        /* P&L タブの内容（タブと一体化） */
        <div>
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-text-main truncate">
                {year}年度 損益計算書（プレビュー）
              </h2>
              <p className="text-[11px] sm:text-xs text-text-muted mt-0.5">
                現在の取引データから算出された見込み決算書です
              </p>
            </div>
            <span className="text-[11px] text-text-muted shrink-0 hidden sm:inline">単位：円</span>
          </div>

          {/* モバイル: 縦積みカード型 P&L リスト */}
          <div className="md:hidden divide-y divide-border">
            {[
              { label: '売上高', current: plData.current.revenue, prev: plData.prev?.revenue || 0, emphasis: 'strong', invertTrend: false },
              { label: '売上原価', current: plData.current.costOfSales, prev: plData.prev?.costOfSales || 0, emphasis: 'sub', invertTrend: true },
              { label: '売上総利益', current: plData.current.grossProfit, prev: plData.prev?.grossProfit || 0, emphasis: 'subtotal', invertTrend: false },
              { label: '販売費及び一般管理費', current: plData.current.operatingExpenses, prev: plData.prev?.operatingExpenses || 0, emphasis: 'sub', invertTrend: true },
              { label: '営業利益', current: plData.current.operatingProfit, prev: plData.prev?.operatingProfit || 0, emphasis: 'subtotal', invertTrend: false },
              { label: '経常利益', current: plData.current.ordinaryProfit, prev: plData.prev?.ordinaryProfit || 0, emphasis: 'normal', invertTrend: false },
              { label: '税引前当期純利益', current: plData.current.incomeBeforeTax, prev: plData.prev?.incomeBeforeTax || 0, emphasis: 'normal', invertTrend: false },
              { label: '当期純利益', current: plData.current.netIncome, prev: plData.prev?.netIncome || 0, emphasis: 'total', invertTrend: false },
            ].map((row) => {
              const change = calculatePercentageChange(row.current, row.prev);
              const isPositive = row.invertTrend ? change <= 0 : change >= 0;
              return (
                <div
                  key={row.label}
                  className={`px-3.5 py-3 ${
                    row.emphasis === 'total'
                      ? 'bg-primary-light/60 border-t-2 border-primary/20'
                      : row.emphasis === 'subtotal'
                        ? 'bg-surface-highlight/70'
                        : ''
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`text-[13px] leading-snug ${
                        row.emphasis === 'total'
                          ? 'font-bold text-text-main'
                          : row.emphasis === 'subtotal' || row.emphasis === 'strong'
                            ? 'font-semibold text-text-main'
                            : row.emphasis === 'sub'
                              ? 'text-text-secondary pl-2.5'
                              : 'font-medium text-text-main'
                      }`}
                    >
                      {row.label}
                    </span>
                    <span
                      className={`text-sm font-bold tabular-nums shrink-0 ${
                        row.emphasis === 'total' ? 'text-primary text-base' : 'text-text-main'
                      }`}
                    >
                      {formatCurrency(row.current)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <span className={`text-[11px] text-text-muted tabular-nums ${row.emphasis === 'sub' ? 'pl-2.5' : ''}`}>
                      前期 ({parseInt(year) - 1}): {formatCurrency(row.prev)}
                    </span>
                    <span className={`text-[11px] font-semibold tabular-nums shrink-0 ${isPositive ? 'text-secondary' : 'text-error'}`}>
                      前年比 {change >= 0 ? '+' : ''}{change.toFixed(1)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* デスクトップ: テーブル表示 */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-highlight border-b border-border">
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted uppercase whitespace-nowrap">項目</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted uppercase text-right whitespace-nowrap">当期金額 ({year})</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted uppercase text-right whitespace-nowrap">前期金額 ({parseInt(year) - 1})</th>
                  <th className="px-6 py-3 text-xs font-semibold text-text-muted uppercase text-right whitespace-nowrap">前年比</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr className="hover:bg-surface-highlight transition-colors">
                  <td className="px-6 py-3.5 text-sm font-semibold text-text-main whitespace-nowrap">売上高</td>
                  <td className="px-6 py-3.5 text-sm font-semibold text-text-main text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.current.revenue)}</td>
                  <td className="px-6 py-3.5 text-sm text-text-muted text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.prev?.revenue || 0)}</td>
                  <td className={`px-6 py-3.5 text-sm text-right font-medium tabular-nums whitespace-nowrap ${calculatePercentageChange(plData.current.revenue, plData.prev?.revenue || 0) >= 0 ? 'text-secondary' : 'text-error'}`}>
                    {calculatePercentageChange(plData.current.revenue, plData.prev?.revenue || 0).toFixed(1)}%
                  </td>
                </tr>

                <tr className="hover:bg-surface-highlight transition-colors">
                  <td className="px-6 py-3.5 text-sm text-text-secondary pl-10 whitespace-nowrap">売上原価</td>
                  <td className="px-6 py-3.5 text-sm text-text-main text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.current.costOfSales)}</td>
                  <td className="px-6 py-3.5 text-sm text-text-muted text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.prev?.costOfSales || 0)}</td>
                  <td className={`px-6 py-3.5 text-sm text-right font-medium tabular-nums whitespace-nowrap ${calculatePercentageChange(plData.current.costOfSales, plData.prev?.costOfSales || 0) <= 0 ? 'text-secondary' : 'text-error'}`}>
                    {calculatePercentageChange(plData.current.costOfSales, plData.prev?.costOfSales || 0).toFixed(1)}%
                  </td>
                </tr>

                <tr className="bg-surface-highlight/60 font-semibold">
                  <td className="px-6 py-3.5 text-sm text-text-main whitespace-nowrap">売上総利益</td>
                  <td className="px-6 py-3.5 text-sm text-text-main text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.current.grossProfit)}</td>
                  <td className="px-6 py-3.5 text-sm text-text-muted text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.prev?.grossProfit || 0)}</td>
                  <td className={`px-6 py-3.5 text-sm text-right font-medium tabular-nums whitespace-nowrap ${calculatePercentageChange(plData.current.grossProfit, plData.prev?.grossProfit || 0) >= 0 ? 'text-secondary' : 'text-error'}`}>
                    {calculatePercentageChange(plData.current.grossProfit, plData.prev?.grossProfit || 0).toFixed(1)}%
                  </td>
                </tr>

                <tr className="hover:bg-surface-highlight transition-colors">
                  <td className="px-6 py-3.5 text-sm text-text-secondary pl-10 whitespace-nowrap">販売費及び一般管理費</td>
                  <td className="px-6 py-3.5 text-sm text-text-main text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.current.operatingExpenses)}</td>
                  <td className="px-6 py-3.5 text-sm text-text-muted text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.prev?.operatingExpenses || 0)}</td>
                  <td className={`px-6 py-3.5 text-sm text-right font-medium tabular-nums whitespace-nowrap ${calculatePercentageChange(plData.current.operatingExpenses, plData.prev?.operatingExpenses || 0) <= 0 ? 'text-secondary' : 'text-error'}`}>
                    {calculatePercentageChange(plData.current.operatingExpenses, plData.prev?.operatingExpenses || 0).toFixed(1)}%
                  </td>
                </tr>

                <tr className="bg-surface-highlight/60 font-semibold">
                  <td className="px-6 py-3.5 text-sm text-text-main whitespace-nowrap">営業利益</td>
                  <td className="px-6 py-3.5 text-sm text-text-main text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.current.operatingProfit)}</td>
                  <td className="px-6 py-3.5 text-sm text-text-muted text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.prev?.operatingProfit || 0)}</td>
                  <td className={`px-6 py-3.5 text-sm text-right font-medium tabular-nums whitespace-nowrap ${calculatePercentageChange(plData.current.operatingProfit, plData.prev?.operatingProfit || 0) >= 0 ? 'text-secondary' : 'text-error'}`}>
                    {calculatePercentageChange(plData.current.operatingProfit, plData.prev?.operatingProfit || 0).toFixed(1)}%
                  </td>
                </tr>

                <tr className="hover:bg-surface-highlight transition-colors">
                  <td className="px-6 py-3.5 text-sm text-text-main whitespace-nowrap">経常利益</td>
                  <td className="px-6 py-3.5 text-sm text-text-main text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.current.ordinaryProfit)}</td>
                  <td className="px-6 py-3.5 text-sm text-text-muted text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.prev?.ordinaryProfit || 0)}</td>
                  <td className={`px-6 py-3.5 text-sm text-right font-medium tabular-nums whitespace-nowrap ${calculatePercentageChange(plData.current.ordinaryProfit, plData.prev?.ordinaryProfit || 0) >= 0 ? 'text-secondary' : 'text-error'}`}>
                    {calculatePercentageChange(plData.current.ordinaryProfit, plData.prev?.ordinaryProfit || 0).toFixed(1)}%
                  </td>
                </tr>

                <tr className="hover:bg-surface-highlight transition-colors">
                  <td className="px-6 py-3.5 text-sm text-text-main whitespace-nowrap">税引前当期純利益</td>
                  <td className="px-6 py-3.5 text-sm text-text-main text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.current.incomeBeforeTax)}</td>
                  <td className="px-6 py-3.5 text-sm text-text-muted text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.prev?.incomeBeforeTax || 0)}</td>
                  <td className={`px-6 py-3.5 text-sm text-right font-medium tabular-nums whitespace-nowrap ${calculatePercentageChange(plData.current.incomeBeforeTax, plData.prev?.incomeBeforeTax || 0) >= 0 ? 'text-secondary' : 'text-error'}`}>
                    {calculatePercentageChange(plData.current.incomeBeforeTax, plData.prev?.incomeBeforeTax || 0).toFixed(1)}%
                  </td>
                </tr>

                <tr className="bg-primary-light/60 font-bold border-t-2 border-primary/20">
                  <td className="px-6 py-4 text-sm sm:text-base text-text-main whitespace-nowrap">当期純利益</td>
                  <td className="px-6 py-4 text-sm sm:text-base text-primary text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.current.netIncome)}</td>
                  <td className="px-6 py-4 text-sm sm:text-base text-text-muted text-right tabular-nums whitespace-nowrap">{formatCurrency(plData.prev?.netIncome || 0)}</td>
                  <td className={`px-6 py-4 text-sm text-right font-semibold tabular-nums whitespace-nowrap ${calculatePercentageChange(plData.current.netIncome, plData.prev?.netIncome || 0) >= 0 ? 'text-secondary' : 'text-error'}`}>
                    {calculatePercentageChange(plData.current.netIncome, plData.prev?.netIncome || 0).toFixed(1)}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="px-3.5 sm:px-6 py-3 sm:py-3.5 bg-surface-highlight/50 text-[11px] sm:text-xs text-text-muted border-t border-border leading-relaxed">
            ※ 現在の取引データに基づく概算値です。決算整理仕訳や税金計算は含まれていません。売上原価は「仕入」「原価」を含むカテゴリを集計し、それ以外を販管費として計算しています。
          </div>
        </div>
      )}
      </div>

      {/* インポートモーダル */}
      {user?.id && (
        <PreviousYearImportModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          userId={user.id}
          businessType={businessType}
          onImportSuccess={fetchSettlements}
        />
      )}

      {user?.id && (
        <BalanceSheetImportModal
          isOpen={isBSModalOpen}
          onClose={() => setIsBSModalOpen(false)}
          userId={user.id}
          businessType={businessType}
          onImportSuccess={fetchSettlements}
        />
      )}
    </div>
  );
};

// ビジネス成長アドバイスセクション（Executive Cobalt モノクロ統一）
const BusinessGrowthAdviceSection: React.FC<{
  businessType: string;
  totals: { revenue: number; expense: number; profit: number };
  transactionCount: number;
}> = ({ businessType, totals, transactionCount }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (transactionCount === 0) {
    return null;
  }

  const incorporationAdvice = {
    title: '法人化のメリット・検討ポイント',
    description: '事業規模の拡大に伴う法人化の判断目安を確認できます',
    benefits: [
      {
        title: '税制面のメリット',
        items: [
          '法人税率は最大23.2%（個人の最高税率45%より低い）',
          '役員報酬として給与所得控除が使える',
          '退職金の損金算入が可能',
          '家族を役員にして所得分散が可能',
        ]
      },
      {
        title: '社会的信用の向上',
        items: [
          '取引先への信用力アップ',
          '金融機関からの融資を受けやすい',
          '採用活動で有利になる',
        ]
      },
      {
        title: '事業継続性',
        items: [
          '法人は永続的に存続可能',
          '事業承継がスムーズ',
          '有限責任で個人資産を保護',
        ]
      }
    ],
    considerations: [
      { label: '法人化の目安年収', value: '所得が800万円〜1,000万円を超える場合' },
      { label: '設立費用', value: '約25万円〜30万円（株式会社の場合）' },
      { label: '維持費用', value: '税理士費用・社会保険料など年間50万円〜' },
      { label: '法人住民税', value: '赤字でも最低7万円/年が必要' },
    ],
    checkPoints: [
      '年間利益が500万円以上ある',
      '今後さらに事業を拡大したい',
      '社会的信用を高めたい',
      '従業員を雇用する予定がある',
      '事業を長期的に継続したい',
    ]
  };

  const multiCompanyAdvice = {
    title: '新規法人設立のメリット・検討ポイント',
    description: '事業の多角化やリスク分散のための判断目安を確認できます',
    benefits: [
      {
        title: '節税効果',
        items: [
          '法人ごとに800万円までの軽減税率を適用',
          '中小企業の特例を複数活用',
          '消費税の免税事業者の特例を活用',
          '交際費の損金算入枠を複数確保',
        ]
      },
      {
        title: 'リスク分散',
        items: [
          '事業ごとの責任を分離',
          '一つの事業が不調でも他に影響しにくい',
          '事業売却がしやすい',
        ]
      },
      {
        title: '経営の効率化',
        items: [
          '事業別の収益管理がしやすい',
          '意思決定の迅速化',
          '事業特性に合った運営が可能',
        ]
      }
    ],
    considerations: [
      { label: '持株会社の活用', value: 'グループ全体の経営を効率化' },
      { label: '設立費用', value: '約25万円〜30万円/法人' },
      { label: '管理コスト', value: '法人ごとに決算・申告が必要' },
      { label: '注意点', value: '税務調査でグループ間取引が注目される' },
    ],
    checkPoints: [
      '新しい事業分野への進出を検討している',
      '現在の事業と異なるリスクプロファイルの事業がある',
      '将来的に事業の一部を売却する可能性がある',
      '消費税の免税期間を活用したい',
      '複数の拠点や地域で事業を展開したい',
    ]
  };

  const advice = businessType === 'individual' ? incorporationAdvice : multiCompanyAdvice;

  return (
    <section className="bg-surface border border-border rounded-xl shadow-xs">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-surface-highlight/60 rounded-xl transition-colors"
      >
        <div>
          <h2 className="text-sm sm:text-base font-semibold text-text-main">{advice.title}</h2>
          <p className="text-xs text-text-muted mt-0.5">{advice.description}</p>
        </div>
        <ChevronDown className={`w-4 h-4 text-text-muted transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
      </button>

      {isExpanded && (
        <div className="px-5 pb-5 pt-2 space-y-5 border-t border-border">
          <div className="grid grid-cols-3 gap-3 bg-surface-highlight rounded-lg p-4 border border-border">
            <div>
              <p className="text-xs text-text-muted">年間売上</p>
              <p className="text-base font-bold text-text-main tabular-nums mt-0.5">{formatCurrency(totals.revenue)}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted">年間経費</p>
              <p className="text-base font-bold text-text-main tabular-nums mt-0.5">{formatCurrency(totals.expense)}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted">年間利益</p>
              <p className={`text-base font-bold tabular-nums mt-0.5 ${totals.profit >= 0 ? 'text-secondary' : 'text-error'}`}>
                {formatCurrency(totals.profit)}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">主なメリット</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {advice.benefits.map((benefit, index) => (
                <div key={index} className="bg-surface-highlight/60 rounded-lg p-4 border border-border">
                  <h4 className="text-sm font-semibold text-text-main mb-2">{benefit.title}</h4>
                  <ul className="space-y-1.5">
                    {benefit.items.map((item, i) => (
                      <li key={i} className="text-xs text-text-secondary flex items-start gap-1.5">
                        <span className="text-text-muted">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-3">検討ポイント</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {advice.considerations.map((item, index) => (
                <div key={index} className="bg-surface-highlight/60 rounded-lg p-3 border border-border">
                  <p className="text-[11px] text-text-muted">{item.label}</p>
                  <p className="text-xs sm:text-sm font-medium text-text-main mt-1">{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface-highlight/60 rounded-lg p-4 border border-border">
            <h3 className="text-sm font-semibold text-text-main mb-2">
              {businessType === 'individual' ? '法人化の検討チェックリスト' : '新規法人設立の検討チェックリスト'}
            </h3>
            <div className="space-y-1.5">
              {advice.checkPoints.map((point, index) => (
                <label key={index} className="flex items-center text-xs sm:text-sm text-text-secondary cursor-pointer hover:text-text-main py-1">
                  <input type="checkbox" className="w-4 h-4 text-primary rounded border-border mr-2.5" />
                  {point}
                </label>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border">
            <p className="text-xs text-text-secondary">
              {businessType === 'individual'
                ? '法人化のタイミングや手続きについては専門家への相談をおすすめします。'
                : '新規法人設立・グループ経営の税務最適化については専門家への相談をおすすめします。'}
            </p>
            <Link
              to="/contact"
              className="shrink-0 inline-flex items-center justify-center px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors text-xs font-semibold"
            >
              専門家に相談する
            </Link>
          </div>
        </div>
      )}
    </section>
  );
};

export default BusinessAnalysis;