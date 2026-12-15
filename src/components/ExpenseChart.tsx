import React from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { Doughnut } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { useTheme } from '../context/ThemeContext'

ChartJS.register(ArcElement, Tooltip, Legend)

interface ExpenseChartProps {
  transactions: any[];
  selectedYear?: number;
}

const ExpenseChart: React.FC<ExpenseChartProps> = ({ transactions, selectedYear }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const calculateExpenseByCategory = () => {
    const expenseTransactions = transactions.filter(t => t.type === 'expense' && t.approval_status !== 'pending');
    const categoryTotals: { [key: string]: { amount: number; count: number } } = {};

    expenseTransactions.forEach(transaction => {
      let amount = Math.abs(typeof transaction.amount === 'string' ? parseFloat(transaction.amount) : transaction.amount);

      if (transaction.tags?.includes('depreciation_asset')) {
        const depMatch = transaction.description?.match(/今期\(\d+年\)償却額:¥([\d,]+)/);
        if (depMatch) {
          amount = parseInt(depMatch[1].replace(/,/g, ''), 10);
        } else {
          const oldMatch = transaction.description?.match(/年間償却費: ¥([\d,]+)/);
          if (oldMatch) {
            amount = parseInt(oldMatch[1].replace(/,/g, ''), 10);
          }
        }
      }

      const category = transaction.category || 'その他';

      if (!categoryTotals[category]) {
        categoryTotals[category] = { amount: 0, count: 0 };
      }
      categoryTotals[category].amount += amount;
      categoryTotals[category].count += 1;
    });

    const totalAmount = Object.values(categoryTotals).reduce((sum, data) => sum + data.amount, 0);

    const percentages: { [key: string]: number } = {};
    Object.keys(categoryTotals).forEach(category => {
      percentages[category] = totalAmount > 0 ? Math.round((categoryTotals[category].amount / totalAmount) * 100) : 0;
    });

    return { categoryTotals, percentages, totalAmount };
  };

  const { percentages, categoryTotals, totalAmount } = calculateExpenseByCategory();

  const sortedLabels = Object.keys(percentages).sort(
    (a, b) => (categoryTotals[b]?.amount || 0) - (categoryTotals[a]?.amount || 0)
  );
  const percentageData = sortedLabels.map(label => percentages[label]);
  const amountData = sortedLabels.map(label => categoryTotals[label].amount);

  // Restrained Monochrome-Cobalt Tonal Palette (no rainbow hues)
  const colorPalette = isDark
    ? ['#3B82F6', '#60A5FA', '#2DD4BF', '#64748B', '#475569', '#94A3B8', '#334155']
    : ['#1D4ED8', '#3B82F6', '#0D9488', '#475569', '#64748B', '#94A3B8', '#CBD5E1'];

  const backgroundColors = sortedLabels.map((_, index) => colorPalette[index % colorPalette.length]);
  const hasData = totalAmount > 0 && sortedLabels.length > 0;

  const data = hasData
    ? {
        labels: sortedLabels,
        datasets: [
          {
            data: percentageData,
            backgroundColor: backgroundColors,
            borderWidth: 2,
            borderColor: isDark ? '#111827' : '#FFFFFF',
            cutout: '76%',
          },
        ],
      }
    : {
        labels: ['データなし'],
        datasets: [
          {
            data: [100],
            backgroundColor: [isDark ? '#1F2937' : '#E2E8F0'],
            borderWidth: 0,
            cutout: '76%',
          },
        ],
      };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        enabled: hasData,
        callbacks: {
          label: function (context: any) {
            const label = context.label || '';
            const amount = amountData[context.dataIndex] || 0;
            return ` ${label}: ${context.parsed}% (¥${amount.toLocaleString()})`;
          },
        },
        backgroundColor: '#0F172A',
        titleColor: '#F8FAFC',
        bodyColor: '#E2E8F0',
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
      },
    },
  };

  return (
    <div className="bg-surface rounded-xl p-3.5 sm:p-5 border border-border shadow-xs h-full flex flex-col min-w-0 overflow-hidden">
      <div className="flex justify-between items-start mb-3 sm:mb-4">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-text-main tracking-tight">
            支出カテゴリ {selectedYear ? `(${selectedYear}年度)` : ''}
          </h3>
          <p className="text-[11px] sm:text-xs text-text-muted mt-0.5 hidden sm:block">勘定科目別の構成比</p>
        </div>
        <Link
          to="/expense-breakdown"
          className="inline-flex items-center text-xs font-semibold text-primary hover:text-primary-hover transition-colors whitespace-nowrap"
        >
          詳細を見る
          <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
        </Link>
      </div>

      <div className="chart-container h-44 sm:h-52 w-full relative flex-shrink-0">
        <Doughnut data={data} options={options} />
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <p className="text-[11px] sm:text-xs font-medium text-text-muted">総支出</p>
          <p className="text-xl sm:text-2xl font-bold text-text-main tabular-nums tracking-tight mt-0.5">
            ¥{totalAmount.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="mt-3 sm:mt-5 pt-3 sm:pt-4 border-t border-border flex-1 min-h-0 flex flex-col">
        <div className="flex items-center justify-between mb-3 flex-shrink-0">
          <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
            カテゴリ別支出内訳
          </h4>
          {hasData && (
            <span className="text-xs text-text-muted tabular-nums">
              {sortedLabels.length}カテゴリ
            </span>
          )}
        </div>

        {hasData ? (
          <div className="space-y-3 overflow-y-auto pr-1 custom-scrollbar flex-1 max-h-[240px]">
            {sortedLabels.map((label, index) => (
              <div key={label} className="group">
                <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                      style={{ backgroundColor: backgroundColors[index] }}
                    />
                    <span className="font-medium text-text-main truncate">{label}</span>
                    <span className="text-[11px] text-text-muted flex-shrink-0">
                      ({categoryTotals[label].count || 0}件)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 tabular-nums">
                    <span className="font-semibold text-text-main">
                      ¥{amountData[index].toLocaleString()}
                    </span>
                    <span className="text-xs text-text-muted w-9 text-right">
                      {percentageData[index]}%
                    </span>
                  </div>
                </div>
                <div className="w-full h-1.5 bg-surface-highlight rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${percentageData[index]}%`,
                      backgroundColor: backgroundColors[index],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-6 bg-surface-highlight/60 rounded-lg border border-dashed border-border">
            <p className="text-xs font-medium text-text-secondary">
              {selectedYear ? `${selectedYear}年度の支出データはまだありません` : '支出データはまだありません'}
            </p>
            <p className="text-[11px] text-text-muted mt-1">
              取引またはレシートを登録すると自動で集計されます
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default ExpenseChart
