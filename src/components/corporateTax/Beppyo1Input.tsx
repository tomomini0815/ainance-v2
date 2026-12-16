import React, { useState } from 'react';
import { CorporateTaxInputData } from '../../types/corporateTaxInput';
import { MoneyInput } from '../common/MoneyInput';
import { RotateCcw, ChevronDown } from 'lucide-react';

interface Props {
    data: CorporateTaxInputData;
    onChange: (updates: Partial<CorporateTaxInputData>) => void;
}

export const Beppyo1Input: React.FC<Props> = ({ data, onChange }) => {
    const [showCalibration, setShowCalibration] = useState(false);

    const handleChange = (field: keyof typeof data.beppyo1, value: number) => {
        onChange({
            beppyo1: {
                ...data.beppyo1,
                [field]: value
            }
        });
    };

    const handleCalibrationChange = (field: 'globalShiftX' | 'globalShiftY', value: number) => {
        onChange({
            calibration: {
                globalShiftX: data.calibration?.globalShiftX || 0,
                globalShiftY: data.calibration?.globalShiftY || 0,
                [field]: value
            }
        });
    };

    const resetCalibration = () => {
        onChange({
            calibration: {
                globalShiftX: 0,
                globalShiftY: 0
            }
        });
    };

    const finalNationalTax =
        data.beppyo1.corporateTaxAmount -
        data.beppyo1.specialTaxCredit -
        data.beppyo1.nationalInterimPayment;

    const inputClass =
        'w-full px-3 py-2 bg-surface border border-border rounded-lg text-sm font-mono tabular-nums text-right text-text-main focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors';

    return (
        <div className="space-y-5">
            {/* 国税（法人税・地方法人税） */}
            <section className="space-y-3">
                <h3 className="text-xs font-semibold text-text-muted tracking-wide">
                    国税（法人税・地方法人税）
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 bg-surface border border-border rounded-xl">
                    <div className="min-w-0">
                        <label className="flex items-center gap-1.5 text-xs font-medium text-text-secondary mb-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-surface-highlight border border-border text-[10px] font-semibold text-text-muted tabular-nums">1</span>
                            <span>法人税 課税標準額</span>
                        </label>
                        <MoneyInput
                            value={data.beppyo1.taxableIncome}
                            onChange={(val) => handleChange('taxableIncome', val)}
                            className={inputClass}
                        />
                    </div>
                    <div className="min-w-0">
                        <label className="flex items-center gap-1.5 text-xs font-medium text-text-secondary mb-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-surface-highlight border border-border text-[10px] font-semibold text-text-muted tabular-nums">2</span>
                            <span>法人税 算出税額</span>
                        </label>
                        <MoneyInput
                            value={data.beppyo1.corporateTaxAmount}
                            onChange={(val) => handleChange('corporateTaxAmount', val)}
                            className={inputClass}
                        />
                    </div>
                    <div className="min-w-0">
                        <label className="flex items-center gap-1.5 text-xs font-medium text-text-secondary mb-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-surface-highlight border border-border text-[10px] font-semibold text-text-muted tabular-nums">10</span>
                            <span>法人税 税額控除額</span>
                        </label>
                        <MoneyInput
                            value={data.beppyo1.specialTaxCredit}
                            onChange={(val) => handleChange('specialTaxCredit', val)}
                            className={inputClass}
                        />
                    </div>
                    <div className="min-w-0">
                        <label className="flex items-center gap-1.5 text-xs font-medium text-text-secondary mb-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-surface-highlight border border-border text-[10px] font-semibold text-text-muted tabular-nums">12</span>
                            <span>法人税 中間納付額</span>
                        </label>
                        <MoneyInput
                            value={data.beppyo1.nationalInterimPayment}
                            onChange={(val) => handleChange('nationalInterimPayment', val)}
                            className={inputClass}
                        />
                    </div>
                    <div className="min-w-0 sm:pt-2 sm:border-t sm:border-border">
                        <label className="block text-xs font-medium text-text-secondary mb-1.5">
                            地方法人税 算出税額（法人税×10.3%）
                        </label>
                        <MoneyInput
                            value={data.beppyo1.localCorporateTaxAmount}
                            onChange={(val) => handleChange('localCorporateTaxAmount', val)}
                            className={inputClass}
                        />
                    </div>
                    <div className="min-w-0 sm:pt-2 sm:border-t sm:border-border">
                        <label className="block text-xs font-medium text-text-secondary mb-1.5">
                            地方法人税 中間納付額
                        </label>
                        <MoneyInput
                            value={data.beppyo1.localInterimPayment}
                            onChange={(val) => handleChange('localInterimPayment', val)}
                            className={inputClass}
                        />
                    </div>
                </div>
            </section>

            {/* 地方税（住民税・事業税） */}
            <section className="space-y-3">
                <h3 className="text-xs font-semibold text-text-muted tracking-wide">
                    地方税（住民税・事業税）
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 bg-surface border border-border rounded-xl">
                    <div className="min-w-0">
                        <label className="block text-xs font-medium text-text-secondary mb-1.5">
                            法人住民税（都道府県民税）
                        </label>
                        <MoneyInput
                            value={data.beppyo1.prefecturalTax}
                            onChange={(val) => handleChange('prefecturalTax', val)}
                            className={inputClass}
                        />
                    </div>
                    <div className="min-w-0">
                        <label className="block text-xs font-medium text-text-secondary mb-1.5">
                            法人住民税（市区町村民税）
                        </label>
                        <MoneyInput
                            value={data.beppyo1.municipalTax}
                            onChange={(val) => handleChange('municipalTax', val)}
                            className={inputClass}
                        />
                    </div>
                    <div className="min-w-0">
                        <label className="block text-xs font-medium text-text-secondary mb-1.5">
                            法人事業税
                        </label>
                        <MoneyInput
                            value={data.beppyo1.enterpriseTax}
                            onChange={(val) => handleChange('enterpriseTax', val)}
                            className={inputClass}
                        />
                    </div>
                    <div className="min-w-0">
                        <label className="block text-xs font-medium text-text-secondary mb-1.5">
                            特別法人事業税
                        </label>
                        <MoneyInput
                            value={data.beppyo1.specialLocalEnterpriseTax}
                            onChange={(val) => handleChange('specialLocalEnterpriseTax', val)}
                            className={inputClass}
                        />
                    </div>
                    <div className="min-w-0 sm:pt-2 sm:border-t sm:border-border">
                        <label className="block text-xs font-medium text-text-secondary mb-1.5">
                            住民税 中間納付額
                        </label>
                        <MoneyInput
                            value={data.beppyo1.inhabitantInterimPayment}
                            onChange={(val) => handleChange('inhabitantInterimPayment', val)}
                            className={inputClass}
                        />
                    </div>
                    <div className="min-w-0 sm:pt-2 sm:border-t sm:border-border">
                        <label className="block text-xs font-medium text-text-secondary mb-1.5">
                            事業税 中間納付額
                        </label>
                        <MoneyInput
                            value={data.beppyo1.enterpriseInterimPayment}
                            onChange={(val) => handleChange('enterpriseInterimPayment', val)}
                            className={inputClass}
                        />
                    </div>
                </div>
            </section>

            {/* 確定税額サマリー */}
            <div className="p-4 bg-surface-highlight border border-border rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[11px] font-bold tabular-nums">13</span>
                        <h3 className="text-sm sm:text-base font-bold text-text-main">
                            差引所得に対する法人税額
                        </h3>
                    </div>
                    <p className="text-xs text-text-muted mt-1">
                        算出税額(2) − 税額控除額(10) − 中間納付額(12)
                    </p>
                </div>
                <div className="sm:text-right">
                    <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-primary">
                        ¥{Math.max(0, finalNationalTax).toLocaleString()}
                    </div>
                    {finalNationalTax < 0 && (
                        <div className="mt-1 text-xs font-semibold text-secondary tabular-nums">
                            還付税額: ¥{Math.abs(finalNationalTax).toLocaleString()}
                        </div>
                    )}
                </div>
            </div>

            {/* 印字位置の微調整（折りたたみ式） */}
            <div className="border border-border rounded-xl bg-surface overflow-hidden">
                <button
                    type="button"
                    onClick={() => setShowCalibration((prev) => !prev)}
                    className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-surface-highlight/60 transition-colors"
                    aria-expanded={showCalibration}
                >
                    <div>
                        <span className="text-xs font-semibold text-text-main">PDF印字位置の微調整</span>
                        <span className="ml-2 text-[11px] text-text-muted">
                            X: {(data.calibration?.globalShiftX || 0).toFixed(1)} / Y: {(data.calibration?.globalShiftY || 0).toFixed(1)}
                        </span>
                    </div>
                    <ChevronDown
                        className={`w-4 h-4 text-text-muted transition-transform duration-200 ${showCalibration ? 'rotate-180' : ''}`}
                    />
                </button>

                {showCalibration && (
                    <div className="px-4 pb-4 pt-3 border-t border-border space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <div className="flex justify-between items-center text-xs">
                                    <label className="font-medium text-text-secondary">左右方向</label>
                                    <span className="font-mono font-semibold text-text-main tabular-nums">
                                        {(data.calibration?.globalShiftX || 0).toFixed(1)}
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min="-100"
                                    max="100"
                                    step="0.5"
                                    value={data.calibration?.globalShiftX || 0}
                                    onChange={(e) => handleCalibrationChange('globalShiftX', parseFloat(e.target.value))}
                                    className="w-full accent-primary h-1.5 rounded-lg appearance-none bg-border cursor-pointer"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex justify-between items-center text-xs">
                                    <label className="font-medium text-text-secondary">上下方向</label>
                                    <span className="font-mono font-semibold text-text-main tabular-nums">
                                        {(data.calibration?.globalShiftY || 0).toFixed(1)}
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min="-100"
                                    max="100"
                                    step="0.5"
                                    value={data.calibration?.globalShiftY || 0}
                                    onChange={(e) => handleCalibrationChange('globalShiftY', parseFloat(e.target.value))}
                                    className="w-full accent-primary h-1.5 rounded-lg appearance-none bg-border cursor-pointer"
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-1">
                            <p className="text-[11px] text-text-muted">
                                公式PDFの印字がズレる場合のみ調整してください。
                            </p>
                            <button
                                type="button"
                                onClick={resetCalibration}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-text-secondary hover:text-text-main hover:bg-surface-highlight rounded-lg border border-border transition-colors shrink-0"
                            >
                                <RotateCcw className="w-3 h-3" />
                                リセット
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
