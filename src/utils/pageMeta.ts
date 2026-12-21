export interface PageMeta {
  title: string;
  subtitle: string;
  showBack?: boolean;
  showPageTitle?: boolean;
}

export const getPageMeta = (pathname: string, selectedYear: number): PageMeta => {
  const map: Record<string, PageMeta> = {
    '/dashboard': {
      title: 'ダッシュボード',
      subtitle: '',
      showBack: false,
      showPageTitle: false,
    },
    '/chat-to-book': {
      title: '音声で記録',
      subtitle: '音声やテキスト入力から取引をすばやく記帳できます',
      showBack: true,
      showPageTitle: true,
    },
    '/receipt-processing': {
      title: 'レシート処理',
      subtitle: 'レシートの読取・確認・仕訳登録を行えます',
      showBack: true,
      showPageTitle: true,
    },
    '/quick-scan': {
      title: 'クイックスキャン',
      subtitle: 'レシートを連続スキャンして取り込めます',
      showBack: true,
      showPageTitle: false,
    },
    '/invoice-creation': {
      title: '書類作成管理',
      subtitle: '請求書・見積書などの作成とPDF出力を行えます',
      showBack: true,
      showPageTitle: true,
    },
    '/csv-import': {
      title: 'CSV入出力管理',
      subtitle: '取引データの一括インポート・エクスポートを行えます',
      showBack: true,
      showPageTitle: true,
    },
    '/business-analysis': {
      title: '経営分析',
      subtitle: `${selectedYear}年度の収支推移と損益計算書を確認できます`,
      showBack: true,
      showPageTitle: false,
    },
    '/budget-analysis': {
      title: '予算管理',
      subtitle: '月次・累計の予算消化状況を確認できます',
      showBack: true,
      showPageTitle: true,
    },
    '/cumulative-analysis': {
      title: '累積分析',
      subtitle: '累計の収支推移を分析できます',
      showBack: true,
      showPageTitle: false,
    },
    '/settlement-history': {
      title: '過去データ・引継ぎ管理',
      subtitle: '過去の決算・申告履歴を確認・管理できます',
      showBack: true,
      showPageTitle: true,
    },
    '/transaction-history': {
      title: '取引履歴',
      subtitle: 'すべての取引履歴を検索・編集・管理できます',
      showBack: true,
      showPageTitle: false,
    },
    '/transaction-inbox': {
      title: '確認待ちインボックス',
      subtitle: '未承認の取引を確認して確定できます',
      showBack: true,
      showPageTitle: true,
    },
    '/expense-breakdown': {
      title: '支出カテゴリ詳細',
      subtitle: `${selectedYear}年度の勘定科目別支出内訳を確認できます`,
      showBack: true,
      showPageTitle: true,
    },
    '/corporate-tax': {
      title: '法人税申告サポート',
      subtitle: '法人税申告に必要な書類作成と提出を案内します',
      showBack: true,
      showPageTitle: false,
    },
    '/corporate-tax-input': {
      title: '法人税申告書 直接編集',
      subtitle: '法人税申告書の各項目を直接編集できます',
      showBack: true,
      showPageTitle: true,
    },
    '/tax-filing-wizard': {
      title: '確定申告サポート',
      subtitle: '確定申告の作成から提出までを案内します',
      showBack: true,
      showPageTitle: false,
    },
    '/tax-return-input': {
      title: '確定申告書 直接編集',
      subtitle: '確定申告書の各項目を直接編集できます',
      showBack: true,
      showPageTitle: true,
    },
    '/quick-tax-filing': {
      title: '即日申告',
      subtitle: '集計済みデータから申告書をすばやく作成できます',
      showBack: true,
      showPageTitle: true,
    },
    '/subsidy-matching': {
      title: '補助金マッチング',
      subtitle: '事業内容に適した補助金の確認と申請準備ができます',
      showBack: true,
      showPageTitle: true,
    },
    '/integration-settings': {
      title: '連携・アプリ設定',
      subtitle: '外部サービス連携やAPIキーを管理できます',
      showBack: true,
      showPageTitle: true,
    },
    '/account-settings': {
      title: 'アカウント設定',
      subtitle: 'プロフィールや通知設定を管理できます',
      showBack: true,
      showPageTitle: true,
    },
    '/ai-transactions': {
      title: '仕訳分析一覧',
      subtitle: '自動仕訳された取引の確認・承認を行えます',
      showBack: true,
      showPageTitle: false,
    },
    '/ai-transaction-list': {
      title: '仕訳分析一覧',
      subtitle: '自動仕訳された取引の確認・承認を行えます',
      showBack: true,
      showPageTitle: false,
    },
    '/business-conversion': {
      title: '業態変換',
      subtitle: '個人事業主と法人の切り替え・変換を管理できます',
      showBack: true,
      showPageTitle: false,
    },
    '/corporate-tax-guide': {
      title: '法人税申告ガイド',
      subtitle: '法人税申告の流れと手順を確認できます',
      showBack: true,
      showPageTitle: false,
    },
    '/tax-filing-guide': {
      title: '確定申告ガイド',
      subtitle: '確定申告の流れと手順を確認できます',
      showBack: true,
      showPageTitle: false,
    },
    '/tax-report': {
      title: '納税予測レポート',
      subtitle: '年間納税予測額と税目別の内訳を確認できます',
      showBack: true,
      showPageTitle: false,
    },
    '/database-test': {
      title: 'データベース接続テスト',
      subtitle: '',
      showBack: true,
      showPageTitle: false,
    },
  };

  return map[pathname] || {
    title: 'Ainance',
    subtitle: `${selectedYear}年度 経理・財務ワークスペース`,
    showBack: pathname !== '/dashboard',
    showPageTitle: pathname !== '/dashboard',
  };
};
