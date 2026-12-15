import React, { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, ChevronLeft, Plus, FileText, Repeat, Calendar } from 'lucide-react'
import TransactionIcon from './TransactionIcon'
import { useTransactions } from '../hooks/useTransactions'
import { useBusinessTypeContext } from '../context/BusinessTypeContext'
import { useAuth } from '../hooks/useAuth'
import ReceiptResultModal from './ReceiptResultModal';

interface Transaction {
  id: string | number
  item: string
  amount: number
  date: string
  category: string
  type: string
  description?: string
  receipt_url?: string
  creator: string
  created_at?: string
  updated_at?: string
  tags?: string[]
  location?: string
  recurring?: boolean
  recurring_frequency?: 'daily' | 'weekly' | 'monthly' | 'yearly'
  approval_status?: 'pending' | 'approved' | 'rejected'
}

interface TransactionTableProps {
  transactions: Transaction[];
  onOpenCreateModal?: () => void;
  showCreateButton?: boolean;
  disableEdit?: boolean;
}

const TransactionTable: React.FC<TransactionTableProps> = ({ transactions, onOpenCreateModal, showCreateButton = true, disableEdit = false }) => {
  const { currentBusinessType } = useBusinessTypeContext();
  const { user: authUser } = useAuth();
  const { transactions: fetchedTransactions, loading, fetchTransactions } = useTransactions(authUser?.id, currentBusinessType?.business_type);
  const [selectedTransaction, setSelectedTransaction] = React.useState<any>(null); // 編集用

  // データの再取得
  useEffect(() => {
    if (currentBusinessType?.id) {
      fetchTransactions();
    }
  }, [currentBusinessType, fetchTransactions]);

  // カスタムイベントリスナーを追加して、取引が記録されたときにデータを再取得
  useEffect(() => {
    const handleTransactionRecorded = () => {
      if (currentBusinessType?.id) {
        fetchTransactions(); // _TRANSACTION_TABLE_FETCH_TRANSACTIONS_
      }
    };

    const handleTransactionApproved = () => {
      if (currentBusinessType?.id) {
        fetchTransactions();
      }
    };

    window.addEventListener('transactionRecorded', handleTransactionRecorded);
    window.addEventListener('transactionApproved', handleTransactionApproved);

    return () => {
      window.removeEventListener('transactionRecorded', handleTransactionRecorded);
      window.removeEventListener('transactionApproved', handleTransactionApproved);
    };
  }, [currentBusinessType, fetchTransactions]);

  const latestTransactions = [...(Array.isArray(transactions) ? transactions : fetchedTransactions)]
    .filter(t => t.approval_status !== 'pending')
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const [currentPage, setCurrentPage] = React.useState(1);
  const itemsPerPage = 5;

  const totalPages = Math.ceil(latestTransactions.length / itemsPerPage);
  const paginatedTransactions = latestTransactions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleRowClick = (transaction: Transaction) => {
    // Descriptionから明細（Items）を復元する簡易ロジック
    // 形式: "店舗名での購入\n【内訳】\n・品名: ¥価格\n..."
    let items: any[] = [];
    if (transaction.description && transaction.description.includes('【内訳】')) {
      const parts = transaction.description.split('【内訳】');
      const itemsPart = parts[1];
      if (itemsPart) {
        items = itemsPart.trim().split('\n').map(line => {
          const match = line.match(/・(.+): ¥([\d,]+)/);
          if (match) {
            return {
              name: match[1].trim(),
              price: parseInt(match[2].replace(/,/g, '')),
              line_total: parseInt(match[2].replace(/,/g, '')),
              qty: 1
            };
          }
          return null;
        }).filter(i => i !== null);
      }
    }

    // ReceiptResultModal形式にデータを変換
    const receiptData = {
      merchant: transaction.item,
      date: transaction.date.split('T')[0], // YYYY-MM-DD
      amount: Math.abs(transaction.amount),
      category: transaction.category,
      taxRate: 10,
      confidence: 100, // 編集なので100%
      items: items
    };

    setSelectedTransaction({
      id: transaction.id,
      data: receiptData
    });
  };

  if (loading) {
    return (
      <div className="bg-surface rounded-xl p-4 sm:p-5 border border-border shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm sm:text-base font-semibold text-text-main">最近の履歴</h3>
          <div className="h-4 w-16 bg-border rounded animate-pulse"></div>
        </div>
        <div className="space-y-2.5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex items-center justify-between p-2.5 bg-surface-highlight rounded-lg animate-pulse">
              <div className="flex items-center">
                <div className="w-7 h-7 rounded-full bg-border mr-2.5"></div>
                <div>
                  <div className="h-3.5 w-24 bg-border rounded mb-1.5"></div>
                  <div className="h-3 w-16 bg-border/70 rounded"></div>
                </div>
              </div>
              <div className="h-3.5 w-16 bg-border rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface rounded-xl p-3.5 sm:p-5 border border-border shadow-xs h-full flex flex-col">
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <h3 className="text-sm sm:text-base font-semibold text-text-main tracking-tight">取引履歴</h3>
        <div className="flex items-center space-x-3">
          <Link
            to="/transaction-history"
            className="inline-flex items-center text-xs font-semibold text-primary hover:text-primary-hover transition-colors"
          >
            詳細一覧
            <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
          </Link>
          {showCreateButton && onOpenCreateModal && (
            <button
              onClick={onOpenCreateModal}
              className="flex items-center px-3 py-1.5 bg-primary text-white text-sm rounded-lg hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
            >
              <Plus className="w-4 h-4 mr-1" />
              新規作成
            </button>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {selectedTransaction && (
        <ReceiptResultModal
          mode="edit"
          transactionId={selectedTransaction.id}
          receiptData={selectedTransaction.data}
          onClose={() => setSelectedTransaction(null)}
          onSave={() => {
            fetchTransactions();
            setSelectedTransaction(null);
          }}
        />
      )}

      {/* モバイル: カード表示 */}
      <div className="block md:hidden flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-3">
        {paginatedTransactions.length > 0 ? (
          paginatedTransactions.slice(0, 5).map((transaction) => {
            let amount = 0;
            if (typeof transaction.amount === 'string') {
              amount = parseFloat(transaction.amount);
            } else if (typeof transaction.amount === 'number') {
              amount = transaction.amount;
            }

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

            const isValidAmount = !isNaN(amount) && isFinite(amount);
            const isExplicitIncome = transaction.type === 'income';
            const isExplicitExpense = transaction.type === 'expense';

            const isFinalIncome = isExplicitIncome ? true : (isExplicitExpense ? false : (isValidAmount && amount > 0));
            const isDepreciation = transaction.tags?.includes('depreciation_asset');

            return (
              <div
                key={transaction.id}
                onClick={() => !disableEdit && handleRowClick(transaction)}
                className={`${disableEdit ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'} bg-surface-highlight/50 rounded-lg px-2.5 py-2 border border-border hover:border-border-strong transition-colors`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center flex-1 min-w-0 gap-2">
                    <TransactionIcon item={transaction.item} category={transaction.category} size="xs" />
                    <div className="font-semibold text-text-main text-xs truncate">{transaction.item}</div>
                    {transaction.recurring && (
                      <span className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-primary/10 text-primary text-[9px] font-semibold shrink-0">
                        <Repeat className="w-2.5 h-2.5" />
                        {{
                          'daily': '毎日',
                          'weekly': '毎週',
                          'monthly': '毎月',
                          'yearly': '毎年'
                        }[transaction.recurring_frequency || 'monthly']}
                      </span>
                    )}
                  </div>
                  <div className={`font-bold text-xs sm:text-sm tabular-nums shrink-0 ${isFinalIncome ? 'text-secondary' : isDepreciation ? 'text-primary' : 'text-text-main'}`}>
                    {isFinalIncome ? '+' : '-'}¥{isValidAmount ? Math.abs(amount).toLocaleString() : 'N/A'}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pl-7">
                  <span className="text-[10px] text-text-muted tabular-nums">
                    {new Date(transaction.date).toLocaleDateString('ja-JP', {
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit'
                    })}
                  </span>
                  <span className="inline-flex px-1.5 py-0.5 text-[10px] font-medium rounded bg-surface text-text-secondary border border-border truncate max-w-[120px]">
                    {transaction.category}
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-10 text-center">
            <div className="flex flex-col items-center justify-center">
              <div className="w-10 h-10 rounded-full bg-surface-highlight flex items-center justify-center mb-2">
                <FileText className="w-5 h-5 text-text-muted" />
              </div>
              <p className="text-text-muted text-xs">取引がありません</p>
            </div>
          </div>
        )}
      </div>

      {/* デスクトップ: テーブル表示 */}
      <div className="hidden md:block flex-1 min-h-0 overflow-auto custom-scrollbar border border-border rounded-lg">
        <table className="w-full border-collapse">
          <thead className="bg-surface-highlight border-b border-border sticky top-0 z-10">
            <tr>
              <th className="text-left py-2.5 px-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider">項目</th>
              <th className="text-right py-2.5 px-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider">金額</th>
              <th className="text-left py-2.5 px-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider">日付</th>
              <th className="text-center py-2.5 px-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider">カテゴリ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-surface">
            {paginatedTransactions.length > 0 ? (
              paginatedTransactions.map((transaction) => {
                let amount = 0;
                if (typeof transaction.amount === 'string') {
                  amount = parseFloat(transaction.amount);
                } else if (typeof transaction.amount === 'number') {
                  amount = transaction.amount;
                }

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

                const isValidAmount = !isNaN(amount) && isFinite(amount);
                const isExplicitIncome = transaction.type === 'income';
                const isExplicitExpense = transaction.type === 'expense';
                const isFinalIncome = isExplicitIncome ? true : (isExplicitExpense ? false : (isValidAmount && amount > 0));
                const isDepreciation = transaction.tags?.includes('depreciation_asset');

                return (
                  <tr
                    key={transaction.id}
                    className={`hover:bg-surface-highlight transition-colors group ${disableEdit ? 'cursor-default' : 'cursor-pointer'}`}
                    onClick={() => !disableEdit && handleRowClick(transaction)}
                  >
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div className="font-medium text-text-main text-xs sm:text-sm group-hover:text-primary transition-colors">{transaction.item}</div>
                        {transaction.recurring && (
                          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-surface-highlight text-text-secondary text-[10px] font-medium border border-border">
                            <Repeat className="w-2.5 h-2.5" />
                            <span>{{
                              'daily': '毎日',
                              'weekly': '毎週',
                              'monthly': '毎月',
                              'yearly': '毎年'
                            }[transaction.recurring_frequency || 'monthly']}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                      <span className={`${isFinalIncome ? 'text-secondary' : isDepreciation ? 'text-primary' : 'text-text-main'}`}>
                        {isFinalIncome ? '+' : '-'}{isValidAmount ? Math.abs(amount).toLocaleString() : 'N/A'}円
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-text-muted tabular-nums">
                      {new Date(transaction.date).toLocaleDateString('ja-JP', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="whitespace-nowrap inline-flex px-2 py-0.5 text-[11px] font-medium rounded-md bg-surface-highlight text-text-secondary border border-border">
                        {transaction.category}
                      </span>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={4} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-surface-highlight flex items-center justify-center mb-3">
                      <FileText className="w-6 h-6 text-slate-600" />
                    </div>
                    <p className="text-text-muted text-sm">取引がありません</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ページネーション */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center mt-6 space-x-2">
          {/* ... pagination (same) ... */}
          <button
            onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className={`p-2 rounded-lg transition-colors ${currentPage === 1
              ? 'text-text-disabled cursor-not-allowed'
              : 'text-text-muted hover:text-text-main hover:bg-surface-highlight'
              }`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {(() => {
            let startPage = Math.max(1, currentPage - 2);
            let endPage = Math.min(totalPages, startPage + 4);

            if (endPage - startPage < 4) {
              startPage = Math.max(1, endPage - 4);
            }

            const buttons = Array.from({ length: endPage - startPage + 1 }).map((_, i) => {
              const pageNumber = startPage + i;
              return (
                <button
                  key={pageNumber}
                  onClick={() => handlePageChange(pageNumber)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm transition-colors tabular-nums ${currentPage === pageNumber
                    ? 'text-primary font-bold border border-primary bg-transparent'
                    : 'text-text-muted font-medium hover:text-text-main hover:bg-surface-highlight border border-transparent bg-transparent'
                    }`}
                >
                  {pageNumber}
                </button>
              );
            });

            if (endPage < totalPages) {
              buttons.push(
                <span key="ellipsis" className="w-8 h-8 flex items-center justify-center text-text-muted">
                  ...
                </span>
              );
            }

            return buttons;
          })()}

          <button
            onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className={`p-2 rounded-lg transition-colors ${currentPage === totalPages
              ? 'text-text-disabled cursor-not-allowed'
              : 'text-text-muted hover:text-text-main hover:bg-surface-highlight'
              }`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  )
}

export default TransactionTable