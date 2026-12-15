export interface DemoTransaction {
  id: string;
  item: string;
  amount: number;
  date: string;
  category: string;
  type: 'income' | 'expense';
  description?: string;
  creator: string;
  approval_status: 'approved' | 'pending';
  tags?: string[];
  recurring?: boolean;
  recurring_frequency?: 'monthly' | 'yearly';
}

export const DEMO_YEAR = 2026;

export const INITIAL_DEMO_TRANSACTIONS: DemoTransaction[] = [
  // 2026年 売上データ（1月〜12月）
  { id: 'demo-inc-01', item: '株式会社アルファ 業務委託売上', amount: 680000, date: '2026-01-31', category: '業務委託収入', type: 'income', description: 'Webアプリ設計・開発（1月分）', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-inc-02', item: '株式会社ネクスト UIデザイン顧問', amount: 180000, date: '2026-01-25', category: '顧問報酬', type: 'income', description: 'デザインシステム支援', creator: 'demo', approval_status: 'approved', recurring: true, recurring_frequency: 'monthly' },
  { id: 'demo-inc-03', item: '株式会社アルファ 業務委託売上', amount: 720000, date: '2026-02-28', category: '業務委託収入', type: 'income', description: 'フロントエンド実装（2月分）', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-inc-04', item: '株式会社ネクスト UIデザイン顧問', amount: 180000, date: '2026-02-25', category: '顧問報酬', type: 'income', creator: 'demo', approval_status: 'approved', recurring: true, recurring_frequency: 'monthly' },
  { id: 'demo-inc-05', item: '株式会社アルファ 業務委託売上', amount: 850000, date: '2026-03-31', category: '業務委託収入', type: 'income', description: 'リリース対応・性能改善（3月分）', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-inc-06', item: '株式会社ネクスト UIデザイン顧問', amount: 180000, date: '2026-03-25', category: '顧問報酬', type: 'income', creator: 'demo', approval_status: 'approved', recurring: true, recurring_frequency: 'monthly' },
  { id: 'demo-inc-07', item: '株式会社ベータ 新規LP制作', amount: 420000, date: '2026-04-20', category: '制作売上', type: 'income', description: 'コーポレートLP刷新', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-inc-08', item: '株式会社アルファ 業務委託売上', amount: 650000, date: '2026-04-30', category: '業務委託収入', type: 'income', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-inc-09', item: '株式会社アルファ 業務委託売上', amount: 740000, date: '2026-05-31', category: '業務委託収入', type: 'income', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-inc-10', item: '株式会社ネクスト UIデザイン顧問', amount: 180000, date: '2026-05-25', category: '顧問報酬', type: 'income', creator: 'demo', approval_status: 'approved', recurring: true, recurring_frequency: 'monthly' },
  { id: 'demo-inc-11', item: '株式会社ガンマ SaaS開発支援', amount: 920000, date: '2026-06-30', category: '業務委託収入', type: 'income', description: '管理画面刷新プロジェクト', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-inc-12', item: '株式会社アルファ 業務委託売上', amount: 710000, date: '2026-07-31', category: '業務委託収入', type: 'income', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-inc-13', item: '株式会社ネクスト UIデザイン顧問', amount: 180000, date: '2026-07-25', category: '顧問報酬', type: 'income', creator: 'demo', approval_status: 'approved', recurring: true, recurring_frequency: 'monthly' },
  { id: 'demo-inc-14', item: '株式会社ガンマ SaaS開発支援', amount: 680000, date: '2026-08-31', category: '業務委託収入', type: 'income', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-inc-15', item: '株式会社アルファ 業務委託売上', amount: 790000, date: '2026-09-30', category: '業務委託収入', type: 'income', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-inc-16', item: '株式会社デルタ コンサルティング', amount: 580000, date: '2026-10-31', category: '業務委託収入', type: 'income', creator: 'demo', approval_status: 'approved' },

  // 2026年 経費データ
  { id: 'demo-exp-01', item: 'コワーキングオフィス月額家賃', amount: 88000, date: '2026-01-27', category: '地代家賃', type: 'expense', creator: 'demo', approval_status: 'approved', recurring: true, recurring_frequency: 'monthly' },
  { id: 'demo-exp-02', item: 'AWS / Vercel クラウド利用料', amount: 34200, date: '2026-01-15', category: '通信費', type: 'expense', creator: 'demo', approval_status: 'approved', recurring: true, recurring_frequency: 'monthly' },
  { id: 'demo-exp-03', item: 'コワーキングオフィス月額家賃', amount: 88000, date: '2026-02-27', category: '地代家賃', type: 'expense', creator: 'demo', approval_status: 'approved', recurring: true, recurring_frequency: 'monthly' },
  { id: 'demo-exp-04', item: '大阪クライアント訪問 新幹線代', amount: 29440, date: '2026-02-14', category: '旅費交通費', type: 'expense', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-exp-05', item: 'Figma / GitHub / AIツール利用料', amount: 24800, date: '2026-03-10', category: '通信費', type: 'expense', creator: 'demo', approval_status: 'approved', recurring: true, recurring_frequency: 'monthly' },
  { id: 'demo-exp-06', item: 'コワーキングオフィス月額家賃', amount: 88000, date: '2026-03-27', category: '地代家賃', type: 'expense', creator: 'demo', approval_status: 'approved', recurring: true, recurring_frequency: 'monthly' },
  { id: 'demo-exp-07', item: 'パートナー企業 打ち合わせ会食', amount: 18600, date: '2026-04-12', category: '接待交際費', type: 'expense', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-exp-08', item: '外注エンジニア デザイン実装費', amount: 240000, date: '2026-04-28', category: '外注工賃', type: 'expense', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-exp-09', item: 'コワーキングオフィス月額家賃', amount: 88000, date: '2026-05-27', category: '地代家賃', type: 'expense', creator: 'demo', approval_status: 'approved', recurring: true, recurring_frequency: 'monthly' },
  { id: 'demo-exp-10', item: '4Kモニター・周辺機器購入', amount: 76500, date: '2026-05-18', category: '消耗品費', type: 'expense', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-exp-11', item: '外注デザイナー LPイラスト制作', amount: 185000, date: '2026-06-22', category: '外注工賃', type: 'expense', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-exp-12', item: 'コワーキングオフィス月額家賃', amount: 88000, date: '2026-06-27', category: '地代家賃', type: 'expense', creator: 'demo', approval_status: 'approved', recurring: true, recurring_frequency: 'monthly' },
  { id: 'demo-exp-13', item: 'AWS / Vercel クラウド利用料', amount: 39800, date: '2026-07-15', category: '通信費', type: 'expense', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-exp-14', item: 'コワーキングオフィス月額家賃', amount: 88000, date: '2026-07-27', category: '地代家賃', type: 'expense', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-exp-15', item: '福岡カンファレンス出張 航空券・宿泊', amount: 64200, date: '2026-08-19', category: '旅費交通費', type: 'expense', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-exp-16', item: 'コワーキングオフィス月額家賃', amount: 88000, date: '2026-08-27', category: '地代家賃', type: 'expense', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-exp-17', item: '技術書籍・専門資料購入', amount: 14800, date: '2026-09-08', category: '新聞図書費', type: 'expense', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-exp-18', item: 'コワーキングオフィス月額家賃', amount: 88000, date: '2026-09-27', category: '地代家賃', type: 'expense', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-exp-19', item: '税理士 決算事前相談料', amount: 55000, date: '2026-10-14', category: '支払手数料', type: 'expense', creator: 'demo', approval_status: 'approved' },
  { id: 'demo-exp-20', item: 'Google広告 テスト配信費', amount: 95000, date: '2026-10-21', category: '広告宣伝費', type: 'expense', creator: 'demo', approval_status: 'approved' },

  // 確認待ちインボックス用（未承認3件）
  { id: 'demo-pend-01', item: 'スターバックス 渋谷スクランブル店', amount: 1280, date: '2026-10-28', category: '会議費', type: 'expense', description: 'クライアント事前打合せ（AIレシート読取）', creator: 'demo', approval_status: 'pending', tags: ['receipt_created'] },
  { id: 'demo-pend-02', item: 'JR東日本 モバイルSuicaチャージ', amount: 10000, date: '2026-10-29', category: '旅費交通費', type: 'expense', description: '音声入力で記録', creator: 'demo', approval_status: 'pending', tags: ['voice'] },
  { id: 'demo-pend-03', item: 'Amazon.co.jp USB-Cハブ・ケーブル', amount: 6480, date: '2026-10-30', category: '消耗品費', type: 'expense', description: '備品購入（AIレシート読取）', creator: 'demo', approval_status: 'pending', tags: ['receipt_created'] },
];
