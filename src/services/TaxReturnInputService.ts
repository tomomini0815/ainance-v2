import { TaxReturnInputData, initialTaxReturnInputData } from '../types/taxReturnInput';
import { summarizePersonalTaxTransactions } from './personalTaxReturnCalculationService';

const LEGACY_STORAGE_KEY = 'ainance_tax_return_input_data';
const STORAGE_KEY_PREFIX = 'ainance_tax_return_input_data_by_year';

const getDefaultFiscalYear = () => initialTaxReturnInputData.fiscalYear;

const getStorageKey = (fiscalYear: number) => `${STORAGE_KEY_PREFIX}_${fiscalYear}`;

const normalizeData = (data: Partial<TaxReturnInputData> | null | undefined, fiscalYear: number): TaxReturnInputData => ({
    ...initialTaxReturnInputData,
    ...data,
    fiscalYear,
    income: {
        ...initialTaxReturnInputData.income,
        ...data?.income,
    },
    deductions: {
        ...initialTaxReturnInputData.deductions,
        ...data?.deductions,
    },
    tax_calculation: {
        ...initialTaxReturnInputData.tax_calculation,
        ...data?.tax_calculation,
    },
    refund_account: {
        ...initialTaxReturnInputData.refund_account,
        ...data?.refund_account,
    },
    insurance_premium_details: {
        life_insurance: data?.insurance_premium_details?.life_insurance || [],
        earthquake_insurance: data?.insurance_premium_details?.earthquake_insurance || [],
        social_insurance: data?.insurance_premium_details?.social_insurance || [],
    },
    family_details: {
        spouse: data?.family_details?.spouse || null,
        dependents: data?.family_details?.dependents || [],
    },
    resident_tax: {
        ...initialTaxReturnInputData.resident_tax,
        ...data?.resident_tax,
    },
    blue_return_pl: {
        ...initialTaxReturnInputData.blue_return_pl,
        ...data?.blue_return_pl,
    },
    blue_return_bs: {
        items: data?.blue_return_bs?.items || initialTaxReturnInputData.blue_return_bs.items,
    },
    blue_return_options: {
        ...initialTaxReturnInputData.blue_return_options,
        ...data?.blue_return_options,
    },
    withholding_tax_details: data?.withholding_tax_details || [],
    employee_salaries: data?.employee_salaries || [],
});

export const TaxReturnInputService = {
    // データを保存
    saveData: (data: TaxReturnInputData): void => {
        try {
            localStorage.setItem(getStorageKey(data.fiscalYear), JSON.stringify(data));
        } catch (error) {
            console.error('Failed to save tax return input data:', error);
        }
    },

    // データを取得
    getData: (fiscalYear: number = getDefaultFiscalYear()): TaxReturnInputData => {
        try {
            const storedData = localStorage.getItem(getStorageKey(fiscalYear));
            if (storedData) {
                const parsed = JSON.parse(storedData);
                // マージして新しいフィールドがあれば初期値で補完
                return normalizeData(parsed, fiscalYear);
            }

            const legacyStoredData = localStorage.getItem(LEGACY_STORAGE_KEY);
            if (legacyStoredData) {
                const parsed = JSON.parse(legacyStoredData);
                const legacyFiscalYear = Number(parsed?.fiscalYear || getDefaultFiscalYear());
                if (legacyFiscalYear === fiscalYear) {
                    const migratedData = normalizeData(parsed, fiscalYear);
                    TaxReturnInputService.saveData(migratedData);
                    return migratedData;
                }
            }
        } catch (error) {
            console.error('Failed to load tax return input data:', error);
        }
        return normalizeData(null, fiscalYear);
    },

    // データをリセット
    resetData: (fiscalYear: number = getDefaultFiscalYear()): void => {
        try {
            localStorage.removeItem(getStorageKey(fiscalYear));
        } catch (error) {
            console.error('Failed to reset tax return input data:', error);
        }
    },

    // 特定のフィールドを更新 (Deep Merge的な簡易実装)
    updateData: (updates: Partial<TaxReturnInputData>, fiscalYear: number = getDefaultFiscalYear()): TaxReturnInputData => {
        const currentData = TaxReturnInputService.getData(fiscalYear);
        const newData = { ...currentData, ...updates };
        TaxReturnInputService.saveData(newData);
        return newData;
    },

    calculateDataFromTransactions: (transactions: any[], fiscalYear: number = getDefaultFiscalYear()): Partial<TaxReturnInputData> => {
        const currentData = TaxReturnInputService.getData(fiscalYear);
        const transactionSummary = summarizePersonalTaxTransactions(transactions, currentData.fiscalYear);
        const result: Partial<TaxReturnInputData> = {
            fiscalYear: currentData.fiscalYear,
            income: { ...initialTaxReturnInputData.income },
            deductions: { ...initialTaxReturnInputData.deductions },
            withholding_tax_details: [],
            insurance_premium_details: {
                social_insurance: [],
                life_insurance: [],
                earthquake_insurance: [],
            },
        };

        // 金額のパース用ヘルパー
        const getAmount = (t: any) => {
            if (typeof t.amount === 'number') return t.amount;
            if (typeof t.amount === 'string') return parseFloat(t.amount.replace(/,/g, ''));
            return 0;
        };
        const isTargetYearTransaction = (t: any) => {
            const date = new Date(t.date);
            return !Number.isNaN(date.getTime()) && date.getFullYear() === currentData.fiscalYear && t.approval_status !== 'rejected';
        };

        // 1. 事業収入の計算
        const businessIncome = transactionSummary.revenue;
        
        if (result.income) {
            result.income.business_agriculture = businessIncome;
        }

        // 2. 控除の計算（カテゴリ名による簡易マッチング）と第二表の明細の抽出
        transactions.filter(t => isTargetYearTransaction(t) && (t.type === 'expense' || getAmount(t) < 0)).forEach((t, i) => {
            const amount = Math.abs(getAmount(t));
            const category = (t.category || '').toString();
            const item = (t.item || '').toString();
            const description = (t.description || '').toString();
            const textToSearch = `${category} ${item} ${description}`;

            if (result.deductions) {
                if (textToSearch.includes('医療費')) {
                    result.deductions.medical_expenses += amount;
                } else if (textToSearch.includes('社会保険') || textToSearch.includes('年金') || textToSearch.includes('健康保険')) {
                    result.deductions.social_insurance += amount;
                    result.insurance_premium_details?.social_insurance.push({
                        id: `soc-${i}`,
                        type: textToSearch.includes('年金') ? '国民年金' : (textToSearch.includes('健康保険') ? '国民健康保険' : '社会保険料'),
                        amount: amount
                    });
                } else if (textToSearch.includes('生命保険')) {
                    result.deductions.life_insurance += amount;
                    result.insurance_premium_details?.life_insurance.push({
                        id: `life-${i}`,
                        insurance_company: description || '生命保険会社',
                        payment_amount: amount,
                        insurance_type: '一般',
                        term: '',
                        beneficiary: '',
                        classification: 'general'
                    });
                } else if (textToSearch.includes('地震保険')) {
                    result.deductions.earthquake_insurance += amount;
                    result.insurance_premium_details?.earthquake_insurance.push({
                        id: `eq-${i}`,
                        insurance_company: description || '損害保険会社',
                        payment_amount: amount,
                        insurance_type: '地震',
                        term: '',
                        beneficiary: '',
                        classification: 'earthquake'
                    });
                } else if (textToSearch.includes('寄付') || textToSearch.includes('ふるさと納税')) {
                    result.deductions.donation += amount;
                }
            }
        });

        // 3. 源泉徴収税額の抽出 (売上から引かれている、または「源泉」というキーワードがある場合)
        transactions.filter(t => isTargetYearTransaction(t) && (t.type === 'income' || getAmount(t) > 0)).forEach((t, i) => {
            const amount = Math.abs(getAmount(t));
            const category = (t.category || '').toString();
            const item = (t.item || '').toString();
            const description = (t.description || '').toString();
            const textToSearch = `${category} ${item} ${description}`;

            // 源泉徴収の記録がある、または摘要に「源泉」などが含まれる場合
            // Note: 実際のデータ構造に依存しますが、ここでは簡易的にキーワード判定または税額フィールドがあるかチェックします
            const withholdingTax = t.withholdingTax || t.taxAmount || 0;
            if (withholdingTax > 0 || textToSearch.includes('源泉') || textToSearch.includes('報酬')) {
                // 文字列から税額を推定する簡易ロジック（実際は明示的な入力欄が必要）
                const estimatedTax = withholdingTax > 0 ? withholdingTax : Math.floor(amount * 0.1021); 
                
                if (estimatedTax > 0) {
                     result.withholding_tax_details?.push({
                        id: `withhold-${i}`,
                        income_category: '事業', // または報酬など
                        payer_name: description || '支払者',
                        revenue_amount: amount,
                        tax_amount: estimatedTax,
                     });
                     
                     // 第一表の源泉徴収税額にも加算
                     if (!result.tax_calculation) {
                         result.tax_calculation = { ...initialTaxReturnInputData.tax_calculation };
                     }
                     result.tax_calculation.withholding_tax = (result.tax_calculation.withholding_tax || 0) + estimatedTax;
                }
            }
        });

        return result;
    }
};
