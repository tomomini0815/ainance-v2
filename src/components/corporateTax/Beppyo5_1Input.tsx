import React, { useEffect } from 'react';
import { CorporateTaxInputData, Beppyo5Data } from '../../types/corporateTaxInput';
import { MoneyInput } from '../common/MoneyInput';

interface Props {
    data: CorporateTaxInputData;
    onChange: (updates: Partial<CorporateTaxInputData>) => void;
}

export const Beppyo5_1Input: React.FC<Props> = ({ data, onChange }) => {
    const { beppyo5 } = data;

    const handleItemChange = (id: string, field: keyof typeof beppyo5.retainedEarningsItems[0], value: any) => {
        onChange({
            beppyo5: {
                ...beppyo5,
                retainedEarningsItems: beppyo5.retainedEarningsItems.map(item =>
                    item.id === id ? { ...item, [field]: value } : item
                )
            }
        });
    };

    const handleMainFieldChange = (field: keyof Beppyo5Data, value: number) => {
        onChange({
            beppyo5: {
                ...beppyo5,
                [field]: value
            }
        });
    };

    // 自動計算
    useEffect(() => {
        const updatedItems = beppyo5.retainedEarningsItems.map(item => ({
            ...item,
            endAmount: (item.beginAmount || 0) + (item.increase || 0) - (item.decrease || 0)
        }));

        const totalBegin = updatedItems.reduce((sum, item) => sum + item.beginAmount, 0);
        const totalIncrease = updatedItems.reduce((sum, item) => sum + item.increase, 0);
        const totalDecrease = updatedItems.reduce((sum, item) => sum + item.decrease, 0);
        const totalEnd = updatedItems.reduce((sum, item) => sum + item.endAmount, 0);
        const capitalEnd = (beppyo5.capitalBegin || 0) + (beppyo5.capitalIncrease || 0) - (beppyo5.capitalDecrease || 0);

        const hasItemChanges = updatedItems.some((item, i) => item.endAmount !== beppyo5.retainedEarningsItems[i].endAmount);

        if (hasItemChanges ||
            totalBegin !== beppyo5.retainedEarningsBegin ||
            totalEnd !== beppyo5.totalRetainedEarningsEnd ||
            capitalEnd !== beppyo5.capitalEnd) {

            onChange({
                beppyo5: {
                    ...beppyo5,
                    retainedEarningsItems: updatedItems,
                    retainedEarningsBegin: totalBegin,
                    currentIncrease: totalIncrease,
                    currentDecrease: totalDecrease,
                    totalRetainedEarningsEnd: totalEnd,
                    capitalEnd: capitalEnd
                }
            });
        }
    }, [
        beppyo5.retainedEarningsItems,
        beppyo5.capitalBegin,
        beppyo5.capitalIncrease,
        beppyo5.capitalDecrease
    ]);

    const cellInputClass =
        'w-full px-2 py-1.5 bg-transparent hover:bg-surface-highlight focus:bg-surface border border-transparent focus:border-primary rounded-md text-right font-mono tabular-nums text-sm outline-none transition-colors';

    const inputClass =
        'w-full px-3 py-2 bg-surface border border-border rounded-lg text-sm font-mono tabular-nums text-right text-text-main focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors';

    return (
        <div className="space-y-5">
            {/* I. 利益積立金額の計算 */}
            <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-text-muted tracking-wide">
                    I. 利益積立金額の計算
                </h3>

                <div className="bg-surface rounded-xl border border-border overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[560px] text-left border-collapse">
                            <thead>
                                <tr className="bg-surface-highlight text-[11px] font-semibold text-text-muted border-b border-border">
                                    <th className="px-4 py-2.5 whitespace-nowrap">区分</th>
                                    <th className="px-3 py-2.5 text-right whitespace-nowrap">① 期首現在高</th>
                                    <th className="px-3 py-2.5 text-right whitespace-nowrap">② 当期中の減</th>
                                    <th className="px-3 py-2.5 text-right whitespace-nowrap">③ 当期中の増</th>
                                    <th className="px-4 py-2.5 text-right whitespace-nowrap">④ 翌期首現在高</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {beppyo5.retainedEarningsItems.map((item) => (
                                    <tr key={item.id} className="hover:bg-surface-highlight/50 transition-colors">
                                        <td className="px-4 py-2 text-xs sm:text-sm font-medium text-text-main whitespace-nowrap">
                                            {item.description}
                                        </td>
                                        <td className="px-2 py-1.5">
                                            <MoneyInput
                                                value={item.beginAmount}
                                                onChange={(val) => handleItemChange(item.id, 'beginAmount', val)}
                                                className={`${cellInputClass} text-text-main`}
                                            />
                                        </td>
                                        <td className="px-2 py-1.5">
                                            <MoneyInput
                                                value={item.decrease}
                                                onChange={(val) => handleItemChange(item.id, 'decrease', val)}
                                                className={`${cellInputClass} text-error`}
                                            />
                                        </td>
                                        <td className="px-2 py-1.5">
                                            <MoneyInput
                                                value={item.increase}
                                                onChange={(val) => handleItemChange(item.id, 'increase', val)}
                                                className={`${cellInputClass} text-secondary`}
                                            />
                                        </td>
                                        <td className="px-4 py-2 text-right font-mono tabular-nums text-sm font-semibold text-text-main whitespace-nowrap">
                                            {item.endAmount.toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="bg-surface-highlight/70 border-t border-border font-semibold text-sm">
                                    <td className="px-4 py-3 text-xs text-text-secondary whitespace-nowrap">合計</td>
                                    <td className="px-4 py-3 text-right font-mono tabular-nums text-text-main whitespace-nowrap">
                                        {beppyo5.retainedEarningsBegin.toLocaleString()}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono tabular-nums text-error whitespace-nowrap">
                                        {beppyo5.currentDecrease > 0 ? `−${beppyo5.currentDecrease.toLocaleString()}` : '0'}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono tabular-nums text-secondary whitespace-nowrap">
                                        {beppyo5.currentIncrease.toLocaleString()}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono tabular-nums text-primary font-bold whitespace-nowrap">
                                        {beppyo5.totalRetainedEarningsEnd.toLocaleString()}
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            </section>

            {/* II. 資本金等の額の計算 */}
            <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-text-muted tracking-wide">
                    II. 資本金等の額の計算
                </h3>

                <div className="bg-surface rounded-xl border border-border overflow-hidden">
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        <div className="min-w-0">
                            <label className="block text-xs font-medium text-text-secondary mb-1.5">
                                期首資本金等の額
                            </label>
                            <MoneyInput
                                value={beppyo5.capitalBegin}
                                onChange={(val) => handleMainFieldChange('capitalBegin', val)}
                                className={inputClass}
                            />
                        </div>
                        <div className="min-w-0">
                            <label className="block text-xs font-medium text-text-secondary mb-1.5">
                                当期中の増
                            </label>
                            <MoneyInput
                                value={beppyo5.capitalIncrease}
                                onChange={(val) => handleMainFieldChange('capitalIncrease', val)}
                                className={inputClass}
                            />
                        </div>
                        <div className="min-w-0">
                            <label className="block text-xs font-medium text-text-secondary mb-1.5">
                                当期中の減
                            </label>
                            <MoneyInput
                                value={beppyo5.capitalDecrease}
                                onChange={(val) => handleMainFieldChange('capitalDecrease', val)}
                                className={inputClass}
                            />
                        </div>
                    </div>

                    <div className="px-4 py-3 bg-surface-highlight border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <div>
                            <span className="text-xs sm:text-sm font-semibold text-text-main">
                                翌期首現在資本金等の額
                            </span>
                            <span className="ml-2 text-[11px] text-text-muted">
                                （別表一「資本金等の額」と一致）
                            </span>
                        </div>
                        <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-primary sm:text-right">
                            ¥{beppyo5.capitalEnd.toLocaleString()}
                        </div>
                    </div>
                </div>
            </section>

            <p className="text-xs text-text-muted leading-relaxed">
                ※「翌期首現在利益積立金額」が翌期の期首現在高と一致することを確認してください。未払法人税等は別表四の申告調整と連動します。
            </p>
        </div>
    );
};
