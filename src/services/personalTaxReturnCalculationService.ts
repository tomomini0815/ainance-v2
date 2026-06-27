import type { TaxFormData } from './pdfAutoFillService';
import type { BlueReturnFilingOptions, TaxReturnInputData } from '../types/taxReturnInput';
import type { Transaction } from '../types/transaction';

export type PreflightSeverity = 'error' | 'warning' | 'info';

export interface PreflightIssue {
  severity: PreflightSeverity;
  title: string;
  detail: string;
  action: string;
}

export interface YearlyTaxRule {
  fiscalYearFrom: number;
  fiscalYearTo?: number;
  basicDeductionRules: { maxIncome: number; amount: number }[];
  notes: {
    basicDeduction: string;
    salaryIncomeDeduction: string;
    dependents: string;
    specialDependent: string;
  };
}

export interface BlueReturnEligibility {
  requestedDeduction: 650000 | 550000 | 100000;
  eligibleTier: 650000 | 550000 | 100000;
  cappedDeduction: number;
  unmetConditions: string[];
}

export interface TransferSummarySection {
  title: string;
  rows: { label: string; value: string }[];
}

export interface PersonalTaxReturnSummary {
  revenue: number;
  expenses: number;
  expensesByCategory: { category: string; amount: number }[];
  businessIncomeBeforeBlue: number;
  requestedBlueReturnDeduction: 650000 | 550000 | 100000;
  eligibleBlueReturnDeduction: 650000 | 550000 | 100000;
  blueReturnDeduction: number;
  blueReturnUnmetConditions: string[];
  businessIncome: number;
  otherIncome: number;
  totalIncome: number;
  totalDeductions: number;
  taxableIncome: number;
  incomeTax: number;
  reconstructionTax: number;
  estimatedTax: number;
  withholdingTax: number;
  payableTax: number;
  refundableTax: number;
  basicDeduction: number;
  taxRule: YearlyTaxRule;
  transferSummary: TransferSummarySection[];
  issues: PreflightIssue[];
}

const TAX_BRACKETS = [
  { over: 40000000, rate: 0.45, deduction: 4796000 },
  { over: 18000000, rate: 0.40, deduction: 2796000 },
  { over: 9000000, rate: 0.33, deduction: 1536000 },
  { over: 6950000, rate: 0.23, deduction: 636000 },
  { over: 3300000, rate: 0.20, deduction: 427500 },
  { over: 1950000, rate: 0.10, deduction: 97500 },
  { over: 0, rate: 0.05, deduction: 0 },
];

export const TAX_RULES_BY_YEAR: YearlyTaxRule[] = [
  {
    fiscalYearFrom: 2025,
    basicDeductionRules: [
      { maxIncome: 1320000, amount: 950000 },
      { maxIncome: 3360000, amount: 880000 },
      { maxIncome: 4890000, amount: 680000 },
      { maxIncome: 6550000, amount: 630000 },
      { maxIncome: 23500000, amount: 580000 },
      { maxIncome: 24000000, amount: 480000 },
      { maxIncome: 24500000, amount: 320000 },
      { maxIncome: 25000000, amount: 160000 },
      { maxIncome: Number.POSITIVE_INFINITY, amount: 0 },
    ],
    notes: {
      basicDeduction: '令和7年分以後の基礎控除テーブルを適用します。',
      salaryIncomeDeduction: '給与所得控除は給与収入額に応じて別途確認してください。',
      dependents: '扶養控除の所得要件、年齢要件、同一生計要件は申告年分で確認してください。',
      specialDependent: '特定親族特別控除は令和7年分以後の要件確認が必要です。',
    },
  },
  {
    fiscalYearFrom: 2020,
    fiscalYearTo: 2024,
    basicDeductionRules: [
      { maxIncome: 24000000, amount: 480000 },
      { maxIncome: 24500000, amount: 320000 },
      { maxIncome: 25000000, amount: 160000 },
      { maxIncome: Number.POSITIVE_INFINITY, amount: 0 },
    ],
    notes: {
      basicDeduction: '令和2年分から令和6年分までの基礎控除テーブルを適用します。',
      salaryIncomeDeduction: '給与所得控除は給与収入額に応じて別途確認してください。',
      dependents: '扶養控除の所得要件、年齢要件、同一生計要件は申告年分で確認してください。',
      specialDependent: 'この年度では特定親族特別控除の入力対象外として扱います。',
    },
  },
];

const DEFAULT_TAX_RULE = TAX_RULES_BY_YEAR[TAX_RULES_BY_YEAR.length - 1];

export const getTaxRuleForYear = (fiscalYear: number): YearlyTaxRule => {
  return (
    TAX_RULES_BY_YEAR.find((rule) => {
      const starts = fiscalYear >= rule.fiscalYearFrom;
      const ends = rule.fiscalYearTo === undefined || fiscalYear <= rule.fiscalYearTo;
      return starts && ends;
    }) || DEFAULT_TAX_RULE
  );
};

const parseAmount = (value: unknown): number => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') {
    const parsed = Number(value.replace(/[^\d.-]/g, ''));
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const absAmount = (value: unknown): number => Math.abs(parseAmount(value));

const isTargetYearTransaction = (transaction: Transaction, fiscalYear: number): boolean => {
  if (transaction.approval_status === 'rejected') return false;
  const date = new Date(transaction.date);
  return !Number.isNaN(date.getTime()) && date.getFullYear() === fiscalYear;
};

export const summarizePersonalTaxTransactions = (transactions: Transaction[], fiscalYear: number) => {
  const targetTransactions = transactions.filter((transaction) =>
    isTargetYearTransaction(transaction, fiscalYear)
  );
  const expensesByCategoryMap = new Map<string, number>();

  const revenue = targetTransactions
    .filter((transaction) => transaction.type === 'income' || parseAmount(transaction.amount) > 0)
    .reduce((sum, transaction) => sum + absAmount(transaction.amount), 0);

  const expenses = targetTransactions
    .filter((transaction) => transaction.type === 'expense' || parseAmount(transaction.amount) < 0)
    .reduce((sum, transaction) => {
      const amount = absAmount(transaction.amount);
      const category = transaction.category || '未分類';
      expensesByCategoryMap.set(category, (expensesByCategoryMap.get(category) || 0) + amount);
      return sum + amount;
    }, 0);

  return {
    count: targetTransactions.length,
    revenue,
    expenses,
    expensesByCategory: Array.from(expensesByCategoryMap.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount),
  };
};

export const calculateBasicDeduction = (fiscalYear: number, totalIncome: number): number => {
  const taxRule = getTaxRuleForYear(fiscalYear);
  return taxRule.basicDeductionRules.find((rule) => totalIncome <= rule.maxIncome)?.amount || 0;
};

export const getEligibleBlueReturnDeductionFromOptions = (
  options: BlueReturnFilingOptions | undefined,
  businessIncomeBeforeBlue: number,
  isBlueReturn: boolean
): BlueReturnEligibility => {
  const requestedDeduction = options?.selected_deduction || 650000;

  if (!isBlueReturn) {
    return {
      requestedDeduction,
      eligibleTier: 100000,
      cappedDeduction: 0,
      unmetConditions: [],
    };
  }

  const unmetConditions: string[] = [];
  const commonConditions = [
    ['複式簿記で記帳している', options?.uses_double_entry_bookkeeping],
    ['損益計算書を作成できる', options?.has_profit_and_loss_statement],
    ['貸借対照表を作成できる', options?.has_balance_sheet],
    ['期限内に申告する予定がある', options?.filing_by_due_date],
  ] as const;

  commonConditions.forEach(([label, passed]) => {
    if (!passed) unmetConditions.push(label);
  });

  const canUse550000 = commonConditions.every(([, passed]) => passed);
  const canUse650000 = canUse550000 && Boolean(options?.uses_etax_or_electronic_books);

  let eligibleTier: 650000 | 550000 | 100000 = 100000;
  if (requestedDeduction === 650000) {
    if (!options?.uses_etax_or_electronic_books) {
      unmetConditions.push('e-Tax送信または電子帳簿保存に対応している');
    }
    eligibleTier = canUse650000 ? 650000 : canUse550000 ? 550000 : 100000;
  } else if (requestedDeduction === 550000) {
    eligibleTier = canUse550000 ? 550000 : 100000;
  }

  const cappedDeduction = Math.min(eligibleTier, Math.max(0, businessIncomeBeforeBlue));
  return {
    requestedDeduction,
    eligibleTier,
    cappedDeduction,
    unmetConditions: Array.from(new Set(unmetConditions)),
  };
};

export const getEligibleBlueReturnDeduction = (
  data: TaxReturnInputData,
  businessIncomeBeforeBlue: number,
  isBlueReturn: boolean
): BlueReturnEligibility =>
  getEligibleBlueReturnDeductionFromOptions(
    data.blue_return_options,
    businessIncomeBeforeBlue,
    isBlueReturn
  );

export const calculatePersonalIncomeTax = (taxableIncome: number): number => {
  const roundedTaxableIncome = Math.floor(Math.max(0, taxableIncome) / 1000) * 1000;
  const bracket = TAX_BRACKETS.find((item) => roundedTaxableIncome > item.over);
  if (!bracket) return 0;
  return Math.max(0, Math.floor(roundedTaxableIncome * bracket.rate - bracket.deduction));
};

export const calculateReconstructionIncomeTax = (incomeTax: number): number =>
  Math.floor(Math.max(0, incomeTax) * 0.021);

const sumManualDeductions = (data: TaxReturnInputData, basicDeduction: number): number => {
  return (
    data.deductions.medical_expenses +
    data.deductions.social_insurance +
    data.deductions.small_business_mutual_aid +
    data.deductions.life_insurance +
    data.deductions.earthquake_insurance +
    data.deductions.donation +
    data.deductions.widow_single_parent +
    data.deductions.working_student +
    data.deductions.spouse +
    data.deductions.dependents +
    basicDeduction
  );
};

const getRefundAccountTypeLabel = (type: TaxReturnInputData['refund_account']['account_type']): string => {
  if (type === 'current') return '当座';
  if (type === 'saving') return '貯蓄';
  return '普通';
};

const buildTransferSummary = (
  data: TaxReturnInputData,
  summary: Omit<PersonalTaxReturnSummary, 'issues' | 'transferSummary'>
): TransferSummarySection[] => {
  return [
    {
      title: '1. 収入・所得',
      rows: [
        { label: '収入金額等 > 事業（営業等）', value: formatCurrency(summary.revenue) },
        { label: '青色申告決算書 > 売上金額', value: formatCurrency(summary.revenue) },
        { label: '青色申告決算書 > 経費合計', value: formatCurrency(summary.expenses) },
        { label: '青色申告決算書 > 青色申告特別控除額', value: formatCurrency(summary.blueReturnDeduction) },
        { label: '所得金額等 > 事業所得', value: formatCurrency(summary.businessIncome) },
      ],
    },
    {
      title: '2. 所得控除',
      rows: [
        { label: '社会保険料控除', value: formatCurrency(data.deductions.social_insurance) },
        { label: '小規模企業共済等掛金控除', value: formatCurrency(data.deductions.small_business_mutual_aid) },
        { label: '生命保険料控除', value: formatCurrency(data.deductions.life_insurance) },
        { label: '地震保険料控除', value: formatCurrency(data.deductions.earthquake_insurance) },
        { label: '医療費控除', value: formatCurrency(data.deductions.medical_expenses) },
        { label: '寄附金控除', value: formatCurrency(data.deductions.donation) },
        { label: '配偶者控除・配偶者特別控除', value: formatCurrency(data.deductions.spouse) },
        { label: '扶養控除', value: formatCurrency(data.deductions.dependents) },
        { label: '基礎控除', value: formatCurrency(summary.basicDeduction) },
      ],
    },
    {
      title: '3. 税金の計算',
      rows: [
        { label: '課税される所得金額', value: formatCurrency(summary.taxableIncome) },
        { label: '所得税', value: formatCurrency(summary.incomeTax) },
        { label: '復興特別所得税', value: formatCurrency(summary.reconstructionTax) },
        { label: '源泉徴収税額', value: formatCurrency(summary.withholdingTax) },
        { label: '外国税額控除', value: formatCurrency(data.tax_calculation.foreign_tax_credit) },
        { label: summary.refundableTax > 0 ? '還付される税金' : '納める税金', value: formatCurrency(summary.refundableTax > 0 ? summary.refundableTax : summary.payableTax) },
      ],
    },
    {
      title: '4. 還付口座',
      rows: [
        { label: '金融機関名', value: data.refund_account.bank_name || '未入力' },
        { label: '支店名', value: data.refund_account.branch_name || '未入力' },
        { label: '預金種類', value: getRefundAccountTypeLabel(data.refund_account.account_type) },
        { label: '口座番号', value: data.refund_account.account_number || '未入力' },
      ],
    },
  ];
};

export const buildPersonalTaxReturnSummary = (
  data: TaxReturnInputData,
  transactions: Transaction[],
  isBlueReturn: boolean
): PersonalTaxReturnSummary => {
  const transactionSummary = summarizePersonalTaxTransactions(transactions, data.fiscalYear);
  const revenue = data.income.business_agriculture || transactionSummary.revenue;
  const expenses = transactionSummary.expenses;
  const businessIncomeBeforeBlue = Math.max(0, revenue - expenses);
  const blueEligibility = getEligibleBlueReturnDeduction(data, businessIncomeBeforeBlue, isBlueReturn);
  const blueReturnDeduction = blueEligibility.cappedDeduction;
  const businessIncome = Math.max(0, businessIncomeBeforeBlue - blueReturnDeduction);
  const otherIncome =
    data.income.real_estate +
    data.income.employment +
    data.income.miscellaneous_public_pension +
    data.income.miscellaneous_other +
    data.income.capital_gains +
    data.income.occasional;
  const totalIncome = businessIncome + otherIncome;
  const basicDeduction = calculateBasicDeduction(data.fiscalYear, totalIncome);
  const totalDeductions = sumManualDeductions(data, basicDeduction);
  const taxableIncome = Math.max(0, totalIncome - totalDeductions);
  const incomeTax = calculatePersonalIncomeTax(taxableIncome);
  const reconstructionTax = calculateReconstructionIncomeTax(incomeTax);
  const estimatedTax = Math.max(0, incomeTax + reconstructionTax - data.tax_calculation.foreign_tax_credit);
  const withholdingTax = data.tax_calculation.withholding_tax;
  const payableTax = Math.max(0, estimatedTax - withholdingTax);
  const refundableTax = Math.max(0, withholdingTax - estimatedTax);
  const taxRule = getTaxRuleForYear(data.fiscalYear);

  const summaryBase = {
    revenue,
    expenses,
    expensesByCategory: transactionSummary.expensesByCategory,
    businessIncomeBeforeBlue,
    requestedBlueReturnDeduction: blueEligibility.requestedDeduction,
    eligibleBlueReturnDeduction: blueEligibility.eligibleTier,
    blueReturnDeduction,
    blueReturnUnmetConditions: blueEligibility.unmetConditions,
    businessIncome,
    otherIncome,
    totalIncome,
    totalDeductions,
    taxableIncome,
    incomeTax,
    reconstructionTax,
    estimatedTax,
    withholdingTax,
    payableTax,
    refundableTax,
    basicDeduction,
    taxRule,
  };

  const issues = buildPreflightIssues({
    data,
    transactionCount: transactionSummary.count,
    transactionRevenue: transactionSummary.revenue,
    revenue,
    expenses,
    businessIncomeBeforeBlue,
    isBlueReturn,
    blueEligibility,
    blueReturnDeduction,
    basicDeduction,
    withholdingTax,
    estimatedTax,
  });

  return {
    ...summaryBase,
    transferSummary: buildTransferSummary(data, summaryBase),
    issues,
  };
};

const buildPreflightIssues = (params: {
  data: TaxReturnInputData;
  transactionCount: number;
  transactionRevenue: number;
  revenue: number;
  expenses: number;
  businessIncomeBeforeBlue: number;
  isBlueReturn: boolean;
  blueEligibility: BlueReturnEligibility;
  blueReturnDeduction: number;
  basicDeduction: number;
  withholdingTax: number;
  estimatedTax: number;
}): PreflightIssue[] => {
  const issues: PreflightIssue[] = [];
  const {
    data,
    transactionCount,
    transactionRevenue,
    revenue,
    expenses,
    businessIncomeBeforeBlue,
    isBlueReturn,
    blueEligibility,
    blueReturnDeduction,
    basicDeduction,
    withholdingTax,
    estimatedTax,
  } = params;

  if (transactionCount === 0) {
    issues.push({
      severity: 'warning',
      title: '対象年度の取引データがありません',
      detail: `${data.fiscalYear}年分の取引が見つからないため、売上と経費の自動整合チェックができません。`,
      action: '取引データを登録するか、年度が正しいか確認してください。',
    });
  }

  if (transactionRevenue > 0 && Math.abs(data.income.business_agriculture - transactionRevenue) > 1000) {
    issues.push({
      severity: 'warning',
      title: '事業収入と取引データの売上合計が一致していません',
      detail: `入力値は${formatCurrency(data.income.business_agriculture)}、取引データ集計は${formatCurrency(transactionRevenue)}です。`,
      action: '「取引データ転記」で再集計するか、手入力値の根拠を確認してください。',
    });
  }

  if (expenses === 0 && transactionRevenue > 0) {
    issues.push({
      severity: 'warning',
      title: '必要経費が0円です',
      detail: '売上はありますが、対象年度の経費取引が集計されていません。',
      action: '経費取引の登録漏れ、年度、取引区分を確認してください。',
    });
  }

  if (isBlueReturn && blueEligibility.requestedDeduction > blueEligibility.eligibleTier) {
    issues.push({
      severity: 'error',
      title: '選択した青色申告特別控除の条件を満たしていません',
      detail: `${formatCurrency(blueEligibility.requestedDeduction)}を希望していますが、現在のチェック内容では${formatCurrency(blueEligibility.eligibleTier)}までの適用に下がります。未確認: ${blueEligibility.unmetConditions.join('、')}`,
      action: '条件を満たす項目にチェックするか、控除区分を55万円または10万円に変更してください。',
    });
  }

  if (isBlueReturn && data.blue_return_options.has_balance_sheet) {
    const hasBalanceSheetInput = data.blue_return_bs.items.some(
      (item) => item.beginning_balance !== 0 || item.ending_balance !== 0
    );
    if (!hasBalanceSheetInput) {
      issues.push({
        severity: 'warning',
        title: '貸借対照表の作成予定がありますが残高入力がありません',
        detail: '65万円または55万円控除では貸借対照表の作成が前提になります。',
        action: '青色申告決算書タブで貸借対照表を入力してください。',
      });
    }
  }

  if (isBlueReturn && businessIncomeBeforeBlue > 0 && blueReturnDeduction < blueEligibility.eligibleTier) {
    issues.push({
      severity: 'info',
      title: '青色申告特別控除は所得金額が上限です',
      detail: `控除前の事業所得が${formatCurrency(businessIncomeBeforeBlue)}のため、控除額は${formatCurrency(blueReturnDeduction)}までです。`,
      action: 'PDF出力では控除後の所得がマイナスにならないように反映します。',
    });
  }

  if (data.deductions.basic !== basicDeduction) {
    issues.push({
      severity: 'warning',
      title: '基礎控除の入力値が年度ルールと異なります',
      detail: `入力値は${formatCurrency(data.deductions.basic)}、計算上の目安は${formatCurrency(basicDeduction)}です。`,
      action: '申告年分と合計所得に応じた基礎控除額へ更新してください。',
    });
  }

  if (data.withholding_tax_details.length > 0) {
    const detailTotal = data.withholding_tax_details.reduce((sum, item) => sum + item.tax_amount, 0);
    if (Math.abs(detailTotal - withholdingTax) > 0) {
      issues.push({
        severity: 'warning',
        title: '源泉徴収税額の合計と明細が一致していません',
        detail: `第一表の源泉徴収税額は${formatCurrency(withholdingTax)}、第二表明細の合計は${formatCurrency(detailTotal)}です。`,
        action: '第二表の明細を合計して、第一表の源泉徴収税額に反映してください。',
      });
    }
  }

  if (estimatedTax === 0 && revenue > 0 && withholdingTax === 0) {
    issues.push({
      severity: 'info',
      title: '納付税額が0円見込みです',
      detail: '所得控除後の課税所得が0円、または税額が発生しない状態です。',
      action: '控除額と所得金額に入力漏れがないか確認してください。',
    });
  }

  return issues;
};

export const buildTaxFormData = (
  data: TaxReturnInputData,
  transactions: Transaction[],
  isBlueReturn: boolean,
  profile: {
    name?: string;
    address?: string;
    phone?: string;
    tradeName?: string;
  }
): TaxFormData => {
  const summary = buildPersonalTaxReturnSummary(data, transactions, isBlueReturn);

  return {
    name: profile.name || '',
    address: profile.address || '',
    phone: profile.phone || '',
    tradeName: profile.tradeName || '',
    year: new Date().getFullYear(),
    month: 3,
    day: 15,
    revenue: summary.revenue,
    expenses: summary.expenses,
    netIncome: summary.businessIncome,
    expensesByCategory: summary.expensesByCategory,
    deductions: {
      socialInsurance: data.deductions.social_insurance,
      smallBusinessMutual: data.deductions.small_business_mutual_aid,
      lifeInsurance: data.deductions.life_insurance,
      earthquakeInsurance: data.deductions.earthquake_insurance,
      spouse: data.deductions.spouse,
      dependents: data.deductions.dependents,
      basic: summary.basicDeduction,
      blueReturn: summary.blueReturnDeduction,
      withholdingTax: summary.withholdingTax,
    },
    medicalExpenses: data.deductions.medical_expenses,
    blueReturnDeduction: summary.blueReturnDeduction,
    businessIncome: summary.businessIncome,
    salaryIncome: data.income.employment,
    totalIncome: summary.totalIncome,
    taxableIncome: summary.taxableIncome,
    estimatedTax: summary.incomeTax,
    fiscalYear: data.fiscalYear,
    isBlueReturn,
    withholdingTaxDetails: data.withholding_tax_details
      .filter((item) => item.payer_name || item.revenue_amount > 0)
      .map((item) => ({
        incomeCategory: item.income_category,
        payerName: item.payer_name,
        revenueAmount: item.revenue_amount,
        taxAmount: item.tax_amount,
      })),
    socialInsuranceDetails: data.insurance_premium_details.social_insurance
      .filter((item) => item.type || item.amount > 0)
      .map((item) => ({
        type: item.type,
        amount: item.amount,
      })),
    lifeInsuranceDetails: data.insurance_premium_details.life_insurance
      .filter((item) => item.insurance_company || item.payment_amount > 0)
      .map((item) => ({
        companyName: item.insurance_company,
        paymentAmount: item.payment_amount,
      })),
    earthquakeInsuranceDetails: data.insurance_premium_details.earthquake_insurance
      .filter((item) => item.insurance_company || item.payment_amount > 0)
      .map((item) => ({
        companyName: item.insurance_company,
        paymentAmount: item.payment_amount,
      })),
    spouseName: data.family_details.spouse?.name || undefined,
    dependentNames: data.family_details.dependents
      .filter((item) => item.name)
      .map((item) => `${item.name} (${item.relationship})`),
    residentTaxMethod: data.resident_tax.collection_method,
    employeeSalaries: data.employee_salaries.map((employee) => ({
      name: employee.name,
      monthsWorked: employee.months_worked,
      salaryAmount: employee.salary_amount,
      bonusAmount: employee.bonus_amount,
      withholdingTax: employee.withholding_tax,
    })),
  };
};

export const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('ja-JP', {
    style: 'currency',
    currency: 'JPY',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
