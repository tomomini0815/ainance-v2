import React, { useState, useMemo } from 'react'
import { Bar } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js'
import { useTheme } from '../context/ThemeContext'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
)

interface RevenueChartProps {
  transactions: any[];
  selectedYear?: number;
}

type Period = 'monthly' | 'quarterly' | 'yearly';

const RevenueChart: React.FC<RevenueChartProps> = ({ transactions, selectedYear }) => {
  const [period, setPeriod] = useState<Period>('monthly');
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const chartData = useMemo(() => {
    const data: { [key: string]: { revenue: number; expense: number; count: number } } = {};
    let labels: string[] = [];

    const now = new Date();
    const effectiveYear = selectedYear || now.getFullYear();

    if (period === 'monthly') {
      for (let m = 0; m < 12; m++) {
        const d = new Date(effectiveYear, m, 1);
        const key = `${d.getFullYear()}年${d.getMonth() + 1}月`;
        labels.push(key);
        data[key] = { revenue: 0, expense: 0, count: 0 };
      }
    } else if (period === 'quarterly') {
      for (let q = 1; q <= 4; q++) {
        const key = `${effectiveYear}年 Q${q}`;
        labels.push(key);
        data[key] = { revenue: 0, expense: 0, count: 0 };
      }
    } else if (period === 'yearly') {
      for (let i = 4; i >= 0; i--) {
        const y = effectiveYear - i;
        const key = `${y}年`;
        labels.push(key);
        data[key] = { revenue: 0, expense: 0, count: 0 };
      }
    }

    // トランザクション集計（既存ロジック維持）
    transactions.forEach(transaction => {
      if (transaction.approval_status === 'pending') return;

      const amountVal = transaction.amount;
      const amount = typeof amountVal === 'number' ? amountVal : parseFloat(String(amountVal || '0').replace(/,/g, ''));
      const date = new Date(transaction.date);
      const tYear = date.getFullYear();
      const tMonth = date.getMonth() + 1;
      let key = '';

      if (period === 'monthly') {
        key = `${tYear}年${tMonth}月`;
      } else if (period === 'quarterly') {
        const q = Math.ceil(tMonth / 3);
        key = `${tYear}年 Q${q}`;
      } else if (period === 'yearly') {
        key = `${tYear}年`;
      }

      if (data[key]) {
        data[key].count += 1;
        let finalAmount = amount;

        if (transaction.tags?.includes('depreciation_asset')) {
          const depMatch = transaction.description?.match(/今期\(\d+年\)償却額:¥([\d,]+)/);
          if (depMatch) {
            finalAmount = parseInt(depMatch[1].replace(/,/g, ''), 10);
          } else {
            const oldMatch = transaction.description?.match(/年間償却費: ¥([\d,]+)/);
            if (oldMatch) {
              finalAmount = parseInt(oldMatch[1].replace(/,/g, ''), 10);
            }
          }
        }

        if (transaction.type === 'income') {
          data[key].revenue += Math.abs(finalAmount);
        } else if (transaction.type === 'expense') {
          data[key].expense += Math.abs(finalAmount);
        } else if (finalAmount > 0) {
          data[key].revenue += finalAmount;
        } else if (finalAmount < 0) {
          data[key].expense += Math.abs(finalAmount);
        }
      }
    });

    const revenueData = labels.map(label => data[label].revenue);
    const expenseData = labels.map(label => data[label].expense);
    const profitData = labels.map(label => data[label].revenue - data[label].expense);
    const countData = labels.map(label => data[label].count);

    // 月次ラベルは画面で見やすいよう「1月〜12月」に短縮表示
    const displayLabels = period === 'monthly'
      ? labels.map(l => l.replace(/^\d+年/, ''))
      : labels;

    return {
      labels: displayLabels,
      revenue: revenueData,
      expense: expenseData,
      profit: profitData,
      count: countData
    };
  }, [transactions, period, selectedYear]);

  const { labels, revenue, expense, profit, count } = chartData;

  const totalRevenue = revenue.reduce((sum: number, amount: number) => sum + amount, 0);
  const totalExpense = expense.reduce((sum: number, amount: number) => sum + amount, 0);
  const totalProfit = totalRevenue - totalExpense;
  const totalCount = count.reduce((sum: number, c: number) => sum + c, 0);

  // Executive Cobalt Chart Palette
  const cobaltPrimary = isDark ? '#3B82F6' : '#1D4ED8';
  const slateSecondary = isDark ? '#334155' : '#CBD5E1';
  const tealAccent = isDark ? '#2DD4BF' : '#0D9488';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.1)' : '#F1F5F9';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  const data = {
    labels,
    datasets: [
      {
        label: '収益',
        data: revenue,
        backgroundColor: cobaltPrimary,
        hoverBackgroundColor: isDark ? '#60A5FA' : '#1E40AF',
        borderRadius: 4,
        borderSkipped: false as const,
        maxBarThickness: 22,
      },
      {
        label: '支出',
        data: expense,
        backgroundColor: slateSecondary,
        hoverBackgroundColor: isDark ? '#475569' : '#94A3B8',
        borderRadius: 4,
        borderSkipped: false as const,
        maxBarThickness: 22,
      },
      {
        label: '利益',
        data: profit,
        backgroundColor: tealAccent,
        hoverBackgroundColor: isDark ? '#5EEAD4' : '#0F766E',
        borderRadius: 4,
        borderSkipped: false as const,
        maxBarThickness: 22,
      },
    ],
  };

  const options = {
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
          padding: 16,
          color: tickColor,
          font: {
            size: 11.5,
            family: 'Inter, Noto Sans JP, sans-serif',
            weight: 500 as const,
          },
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
          label: function (context: any) {
            const label = context.dataset.label || '';
            const val = context.parsed.y !== null ? context.parsed.y.toLocaleString() : '0';
            return ` ${label}: ¥${val}`;
          }
        }
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        border: {
          display: false,
        },
        ticks: {
          color: tickColor,
          font: {
            size: 11,
            family: 'Inter, Noto Sans JP, sans-serif',
          },
        },
      },
      y: {
        grace: '8%',
        grid: {
          color: gridColor,
        },
        border: {
          display: false,
        },
        ticks: {
          color: tickColor,
          font: {
            size: 11,
            family: 'Inter, sans-serif',
          },
          callback: function (value: any) {
            const num = Number(value);
            if (Math.abs(num) >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
            if (Math.abs(num) >= 10000) return `${Math.round(num / 10000)}万`;
            if (Math.abs(num) >= 1000) return `${Math.round(num / 1000)}k`;
            return value;
          },
        },
      },
    },
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
  };

  return (
    <div className="bg-surface rounded-xl p-3.5 sm:p-5 border border-border shadow-xs h-full flex flex-col min-w-0 overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 sm:mb-4 gap-2">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-text-main tracking-tight">
            収益・支出・利益推移 {selectedYear ? `(${selectedYear}年度)` : ''}
          </h3>
          <p className="text-[11px] sm:text-xs text-text-muted mt-0.5 hidden sm:block">
            期間別のキャッシュフロー比較
          </p>
        </div>
        <div className="grid grid-cols-3 sm:inline-flex p-0.5 bg-surface-highlight border border-border rounded-lg w-full sm:w-fit">
          <button
            onClick={() => setPeriod('monthly')}
            className={`whitespace-nowrap text-xs px-2.5 sm:px-3 py-1.5 sm:py-1 rounded-md font-medium transition-colors text-center ${
              period === 'monthly'
                ? 'bg-surface text-text-main font-semibold shadow-xs'
                : 'text-text-secondary hover:text-text-main'
            }`}
          >
            月次
          </button>
          <button
            onClick={() => setPeriod('quarterly')}
            className={`whitespace-nowrap text-xs px-2.5 sm:px-3 py-1.5 sm:py-1 rounded-md font-medium transition-colors text-center ${
              period === 'quarterly'
                ? 'bg-surface text-text-main font-semibold shadow-xs'
                : 'text-text-secondary hover:text-text-main'
            }`}
          >
            四半期
          </button>
          <button
            onClick={() => setPeriod('yearly')}
            className={`whitespace-nowrap text-xs px-2.5 sm:px-3 py-1.5 sm:py-1 rounded-md font-medium transition-colors text-center ${
              period === 'yearly'
                ? 'bg-surface text-text-main font-semibold shadow-xs'
                : 'text-text-secondary hover:text-text-main'
            }`}
          >
            年次
          </button>
        </div>
      </div>

      <div className="chart-container h-48 sm:h-64 w-full flex-shrink-0">
        <Bar data={data} options={options} />
      </div>

      {/* Executive Cobalt Summary Strip */}
      <div className="mt-5 pt-4 border-t border-border">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
            統計サマリー（{period === 'yearly' ? '過去5年' : `${selectedYear || new Date().getFullYear()}年度`}）
          </h4>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-surface-highlight border border-border rounded-lg p-3">
            <span className="block text-[11px] font-medium text-text-muted mb-1">総取引数</span>
            <p className="text-base font-bold text-text-main tabular-nums">{totalCount.toLocaleString()}件</p>
          </div>

          <div className="bg-surface-highlight border border-border rounded-lg p-3">
            <span className="block text-[11px] font-medium text-text-muted mb-1">総収益</span>
            <p className="text-base font-bold text-text-main tabular-nums">¥{totalRevenue.toLocaleString()}</p>
          </div>

          <div className="bg-surface-highlight border border-border rounded-lg p-3">
            <span className="block text-[11px] font-medium text-text-muted mb-1">総支出</span>
            <p className="text-base font-bold text-text-main tabular-nums">¥{totalExpense.toLocaleString()}</p>
          </div>

          <div className="bg-surface-highlight border border-border rounded-lg p-3">
            <span className="block text-[11px] font-medium text-text-muted mb-1">純利益</span>
            <p className={`text-base font-bold tabular-nums ${totalProfit >= 0 ? 'text-secondary' : 'text-error'}`}>
              {totalProfit < 0 ? '-' : ''}¥{Math.abs(totalProfit).toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RevenueChart;
