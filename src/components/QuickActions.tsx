import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, BarChart2, Camera, Mic, Link as LinkIcon, Sparkles, PieChart, FileSpreadsheet, ChevronDown, LayoutGrid } from 'lucide-react';
import { useBusinessTypeContext } from '../context/BusinessTypeContext';

const QuickActions: React.FC = () => {
  const { currentBusinessType } = useBusinessTypeContext();
  const isCorporation = currentBusinessType?.business_type === 'corporation';
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);

  const actions = [
    {
      title: '音声で記録',
      description: '音声で取引を記録',
      icon: Mic,
      link: '/chat-to-book',
    },
    {
      title: 'レシート処理',
      description: 'レシートをスキャン',
      icon: Camera,
      link: '/receipt-processing',
    },
    {
      title: '取引履歴',
      description: 'すべての取引を確認',
      icon: BarChart2,
      link: '/transaction-history',
    },
    {
      title: '請求書作成',
      description: '新しい請求書を作成',
      icon: FileText,
      link: '/invoice-creation',
    },
    {
      title: 'CSV入出力管理',
      description: 'データの一括取込・出力',
      icon: FileSpreadsheet,
      link: '/csv-import',
    },
    {
      title: '経営分析',
      description: '事業の状況を分析',
      icon: PieChart,
      link: '/business-analysis',
    },
    {
      title: '補助金マッチング',
      description: 'AI補助金提案',
      icon: LinkIcon,
      link: '/subsidy-matching',
    },
    {
      title: isCorporation ? '即日法人税申告' : '即日確定申告',
      description: 'ご自身で既にデータがある方向け',
      icon: Sparkles,
      link: '/quick-tax-filing',
    },
    {
      title: isCorporation ? '法人税申告サポート' : '確定申告サポート',
      description: 'Ainanceのデータで書類作成',
      icon: Sparkles,
      link: isCorporation ? '/corporate-tax' : '/tax-filing-wizard',
    }
  ];

  return (
    <div className="mb-2 sm:mb-3.5">
      {/* モバイル用プルダウントグル（初期は省略表示） */}
      <button
        type="button"
        onClick={() => setIsMobileExpanded((prev) => !prev)}
        className="md:hidden w-full h-10 flex items-center justify-between px-3 bg-surface border border-border rounded-lg text-[13px] font-semibold text-text-main hover:bg-surface-highlight transition-colors shadow-xs active:scale-[0.99]"
        aria-expanded={isMobileExpanded}
      >
        <span className="inline-flex items-center gap-2">
          <LayoutGrid className="w-3.5 h-3.5 text-primary" />
          <span>クイック移動</span>
          <span className="text-[11px] font-medium text-text-muted bg-surface-highlight border border-border px-1.5 py-0.5 rounded-md tabular-nums">
            {actions.length}メニュー
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-text-muted transition-transform duration-200 ${isMobileExpanded ? 'rotate-180' : ''}`}
        />
      </button>

      {/* メニューグリッド（モバイルはプルダウン展開時のみ表示、md以上は常時表示） */}
      <div
        className={`${isMobileExpanded ? 'grid mt-2' : 'hidden'} md:grid grid-cols-3 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-1.5 sm:gap-4`}
      >
        {actions.map((action, index) => (
          <Link
            key={index}
            to={action.link}
            className="bg-surface rounded-xl py-2 px-1 sm:p-2 hover:bg-surface-highlight transition-all duration-200 group border border-border hover:border-border-strong hover:-translate-y-0.5 shadow-xs hover:shadow-sm"
          >
            <div className="flex flex-col items-center text-center h-full justify-start sm:justify-center">
              <div className="w-7 h-7 sm:w-10 sm:h-10 bg-primary/10 rounded-full flex items-center justify-center mb-1 sm:mb-2 group-hover:scale-105 transition-transform duration-200">
                <action.icon className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-primary" />
              </div>
              <h3 className="font-medium text-text-main mb-0 sm:mb-1 text-[10px] sm:text-xs leading-tight">{action.title}</h3>
              <p className="hidden sm:block text-[10px] text-text-muted leading-tight">{action.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default QuickActions;