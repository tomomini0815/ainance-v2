import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import toast from 'react-hot-toast';
import { addDays, addWeeks, addMonths, addYears } from 'date-fns';

const TRANSACTIONS_UPDATED_EVENT = 'transactionsUpdated';

interface Transaction {
  id: string;
  item: string;
  amount: number;
  date: string;
  category: string;
  type: 'income' | 'expense';
  description?: string;
  receipt_url?: string;
  creator: string;
  created_at?: string;
  updated_at?: string;
  tags?: string[];
  location?: string;
  recurring?: boolean;
  recurring_frequency?: 'daily' | 'weekly' | 'monthly' | 'yearly';
  recurring_start_date?: string; // Added this line
  recurring_end_date?: string;
  // 法人用追加フィールド
  department?: string;
  project_code?: string;
  approval_status?: 'pending' | 'approved' | 'rejected';
}

interface CreateTransactionResult {
  data: Transaction | null;
  error: Error | null;
}

interface UpdateTransactionResult {
  data: Transaction | null;
  error: Error | null;
}

interface DeleteTransactionResult {
  error: Error | null;
}

export const useTransactions = (userId?: string, businessType?: 'individual' | 'corporation') => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const instanceIdRef = useRef(`tx-${Math.random().toString(36).slice(2)}`);

  const notifyTransactionsUpdated = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(TRANSACTIONS_UPDATED_EVENT, {
          detail: { sourceId: instanceIdRef.current },
        })
      );
    }
  }, []);

  // 業態形態に応じてテーブル名を決定
  const getTableName = useCallback(() => {
    return businessType === 'corporation' ? 'corporation_transactions' : 'individual_transactions';
  }, [businessType]);

  // 取引データをSupabaseから取得
  // ユーザーIDの正規化（未ログイン時はデフォルトIDを使用）
  const creatorId = useMemo(() => userId || "00000000-0000-0000-0000-000000000000", [userId]);

  const fetchTransactions = useCallback(async (options?: { silent?: boolean }) => {
    const isSilent = Boolean(options && typeof options === 'object' && 'silent' in options && options.silent);
    if (!creatorId || !businessType) {
      console.log('fetchTransactions - ユーザーIDまたはビジネスタイプがありません。待機中...', { creatorId, businessType });
      if (!isSilent) setLoading(false);
      return;
    }

    try {
      if (!isSilent) setLoading(true);
      const tableName = getTableName();
      console.log('取引データを取得中:', { creatorId, businessType, tableName });
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .eq('creator', creatorId)
        .order('date', { ascending: false });

      if (error) throw error;

      console.log('取引データ取得成功:', { count: data?.length, data, tableName });

      // データの正規化: amountを数値に変換し、descriptionをマッピング
      const normalizedTransactions = (data || []).map((t: any) => {
        let amount = t.amount;
        if (typeof amount === 'string') {
          // カンマ、円記号、スペースなどを除去してパース
          amount = parseFloat(amount.replace(/[^\d.-]/g, ''));
        } else if (typeof amount === 'object' && amount !== null) {
          // オブジェクトの場合はvalueやamountプロパティを探す
          const val = String(amount.value || amount.amount || amount.number || 0);
          amount = parseFloat(val.replace(/[^\d.-]/g, ''));
        }

        return {
          ...t,
          amount: isNaN(amount) ? 0 : amount,
          description: t.description || t.item
        };
      });

      setTransactions(normalizedTransactions);
      if (!isSilent) setLoading(false);
    } catch (error: any) {
      console.error(`取引データの取得に失敗しました ${getTableName()}:`, error);
      toast.error(`取引データの取得に失敗しました: ${error.message || '不明なエラー'}`, { id: 'fetch-transactions' });
      setTransactions([]);
      if (!isSilent) setLoading(false);
    }
  }, [creatorId, businessType, getTableName]);

  // 新しい取引をSupabaseに保存
  const createTransaction = async (transaction: Omit<Transaction, 'id' | 'created_at' | 'updated_at'>): Promise<CreateTransactionResult> => {
    console.log('createTransaction - 開始:', transaction);
    if (!creatorId || !businessType) {
      console.log('createTransaction - ユーザーIDまたはビジネスタイプがありません:', { creatorId, businessType });
      return { data: null, error: new Error('ユーザーIDと業態形態が必要です') };
    }

    try {
      const { recurring_end_date, recurring_start_date, ...restOfTransaction } = transaction; // recurring_start_dateも除外
      const tableName = getTableName();

      const amountValue = Number(transaction.amount);

      // 開始日が指定されている場合はそれを使用、なければ取引日を使用
      const effectiveDate = transaction.recurring && recurring_start_date
        ? recurring_start_date
        : transaction.date;

      const transactionPayload: any = {
        ...restOfTransaction,
        item: transaction.item || '名称未設定',
        amount: isNaN(amountValue) ? 0 : amountValue,
        date: effectiveDate, // 開始日を適用
        creator: creatorId,
      };

      console.log('createTransaction - 保存開始:', { tableName, payload: transactionPayload });

      /* individual_transactionsでもapproval_statusカラムが存在することを確認したため削除を停止 */
      /* if (tableName === 'individual_transactions') {
        delete transactionPayload.approval_status;
        delete transactionPayload.department;
        delete transactionPayload.project_code;
      } */

      console.log('createTransaction - 実行詳細:', {
        tableName,
        payload: transactionPayload,
        originalTransaction: transaction
      });

      let createdData;

      if (transaction.recurring && transaction.recurring_end_date) {
        // 繰り返しデータの生成
        const bulkData = [transactionPayload];
        const startDate = new Date(effectiveDate); // effectiveDateを使用
        const endDate = new Date(transaction.recurring_end_date);

        let i = 1;
        while (true) {
          let nextDate: Date;

          if (transaction.recurring_frequency === 'daily') {
            nextDate = addDays(startDate, i);
          } else if (transaction.recurring_frequency === 'weekly') {
            nextDate = addWeeks(startDate, i);
          } else if (transaction.recurring_frequency === 'monthly') {
            nextDate = addMonths(startDate, i);
          } else if (transaction.recurring_frequency === 'yearly') {
            nextDate = addYears(startDate, i);
          } else {
            break; // 未知の頻度はループ終了
          }

          if (nextDate > endDate) break;

          bulkData.push({
            ...transactionPayload,
            date: nextDate.toISOString().split('T')[0]
          });

          i++;
        }

        console.log(`createTransaction - 一括保存実行 (${bulkData.length}件):`, bulkData);
        const { data, error } = await supabase
          .from(tableName)
          .insert(bulkData)
          .select();

        if (error) {
          console.error('createTransaction (bulk) - Supabaseエラー:', error);
          throw error;
        }
        createdData = data;
        toast.success(`${bulkData.length}件の取引を記録しました`, { id: 'transaction-create' });
      } else {
        const { data, error } = await supabase
          .from(tableName)
          .insert([transactionPayload])
          .select();

        if (error) {
          console.error('createTransaction - Supabase挿入エラー:', error);
          throw error;
        }
        console.log('createTransaction - 挿入成功:', data);
        createdData = data;
        toast.success('取引を記録しました', { id: 'transaction-create' });
      }

      // ローカル状態も正規化して追加
      if (!createdData || createdData.length === 0) {
        console.warn('createTransaction - 挿入されたデータが返されませんでした');
        // 最新データを再取得して同期を図る
        fetchTransactions();
        notifyTransactionsUpdated();
        return { data: null, error: null };
      }
      const normalizedNew = (createdData || []).map((d: any) => ({
        ...d,
        amount: Number(d.amount),
        description: d.description || d.item
      }));

      console.log('createTransaction - 正規化後の新規データ:', normalizedNew);

      setTransactions(prev => [...normalizedNew, ...prev]);
      notifyTransactionsUpdated();
      return { data: normalizedNew[0] || null, error: null };
    } catch (error: any) {
      console.error('取引の作成に失敗しました (useTransactions):', error);
      toast.error('取引の作成に失敗しました: ' + (error.message || '不明なエラー'), { id: 'transaction-create' });
      return { data: null, error };
    }
  };

  // 取引を更新
  const updateTransaction = async (id: string, updates: Partial<Transaction>): Promise<UpdateTransactionResult> => {
    if (!userId || !businessType) {
      return { data: null, error: new Error('ユーザーIDと業態形態が必要です') };
    }

    try {
      const tableName = getTableName();

      // creatorとrecurring_end_date, recurring_start_dateはDBカラムにないので除外
      const finalUpdates = { ...updates };
      if (finalUpdates.creator) {
        delete (finalUpdates as any).creator;
      }
      if ((finalUpdates as any).recurring_end_date) {
        delete (finalUpdates as any).recurring_end_date;
      }
      if ((finalUpdates as any).recurring_start_date) {
        delete (finalUpdates as any).recurring_start_date;
      }

      // 金額の正規化（もしあれば）
      if (finalUpdates.amount !== undefined) {
        if (typeof finalUpdates.amount === 'string') {
          finalUpdates.amount = parseFloat((finalUpdates.amount as string).replace(/,/g, ''));
        }
        if (isNaN(finalUpdates.amount as any)) finalUpdates.amount = 0;
      }

      const { data, error } = await supabase
        .from(tableName)
        .update(finalUpdates)
        .eq('id', id)
        .select()
        .single();


      if (error) throw error;

      const updatedTransaction: Transaction = data;
      setTransactions(prev =>
        prev.map(t => t.id === id ? { ...updatedTransaction, amount: Number(updatedTransaction.amount) } : t)
      );
      notifyTransactionsUpdated();
      toast.success('取引を更新しました', { id: 'transaction-update' });
      return { data: updatedTransaction, error: null };
    } catch (error) {
      console.error('取引の更新に失敗しました:', error);
      toast.error('取引の更新に失敗しました', { id: 'transaction-update' });
      return { data: null, error: error as Error };
    }
  };

  // 取引を削除
  const deleteTransaction = async (id: string): Promise<DeleteTransactionResult> => {
    if (!userId || !businessType) {
      return { error: new Error('ユーザーIDと業態形態が必要です') };
    }

    try {
      const tableName = getTableName();
      const { error } = await supabase
        .from(tableName)
        .delete()
        .eq('id', id);

      if (error) throw error;

      setTransactions(prev => prev.filter(t => t.id !== id));
      notifyTransactionsUpdated();
      toast.success('取引を削除しました', { id: 'transaction-delete' });
      return { error: null };
    } catch (error) {
      console.error('取引の削除に失敗しました:', error);
      toast.error('取引の削除に失敗しました', { id: 'transaction-delete' });
      return { error: error as Error };
    }
  };


  // 取引を承認
  const approveTransaction = async (id: string): Promise<UpdateTransactionResult> => {
    if (!userId || !businessType) {
      return { data: null, error: new Error('ユーザーIDと業態形態が必要です') };
    }

    try {
      const tableName = getTableName();
      const { data, error } = await supabase
        .from(tableName)
        .update({ approval_status: 'approved', updated_at: new Date().toISOString() })
        .eq('id', id)
        .eq('creator', userId)
        .select()
        .single();

      if (error) throw error;

      const updatedTransaction: Transaction = data;
      setTransactions(prev =>
        prev.map(t => t.id === id ? { ...updatedTransaction, amount: Number(updatedTransaction.amount) } : t)
      );
      notifyTransactionsUpdated();
      toast.success('取引を承認しました', { id: 'transaction-approve' });

      // 関連するレシートがあれば、それも承認する
      if (updatedTransaction.tags && Array.isArray(updatedTransaction.tags)) {
        const receiptIdTag = updatedTransaction.tags.find(tag => tag.startsWith('receipt_id:'));
        if (receiptIdTag) {
          const receiptId = receiptIdTag.split(':')[1];
          if (receiptId) {
            console.log('関連するレシートを承認します:', receiptId);
            // 動的にインポートして循環参照を回避、またはsupabase直接実行
            // ここではsupabase直接実行で対応
            await supabase
              .from('receipts')
              .update({ status: 'approved', updated_at: new Date().toISOString() })
              .eq('id', receiptId);
          }
        }
      }

      return { data: updatedTransaction, error: null };
    } catch (error) {
      console.error('取引の承認に失敗しました:', error);
      toast.error('取引の承認に失敗しました', { id: 'transaction-approve' });
      return { data: null, error: error as Error };
    }
  };

  // 初期読み込み
  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // 他のコンポーネントでの取引変更イベントを購読して自動同期
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const scheduleSilentRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        fetchTransactions({ silent: true });
      }, 100);
    };

    const handleTransactionsUpdated = (event: Event) => {
      const customEvent = event as CustomEvent<{ sourceId?: string }>;
      if (customEvent.detail?.sourceId === instanceIdRef.current) return;
      scheduleSilentRefresh();
    };

    window.addEventListener(TRANSACTIONS_UPDATED_EVENT, handleTransactionsUpdated);
    window.addEventListener('transactionRecorded', scheduleSilentRefresh);
    window.addEventListener('transactionApproved', scheduleSilentRefresh);

    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener(TRANSACTIONS_UPDATED_EVENT, handleTransactionsUpdated);
      window.removeEventListener('transactionRecorded', scheduleSilentRefresh);
      window.removeEventListener('transactionApproved', scheduleSilentRefresh);
    };
  }, [fetchTransactions]);

  return {
    transactions,
    loading,
    fetchTransactions,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    approveTransaction
  };
};