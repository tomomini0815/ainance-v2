const plannedSupportFeatures = new Set([
    'ソーシャルログインの設定',
    '二段階認証の設定方法',
    'プランの変更・アップグレード',
    '解約について',
    '利用可能なクレジットカード',
    'カード情報の変更',
    '銀行振込での支払い',
    'お支払い日の確認',
    '利用料金の請求書発行',
    '領収書のダウンロード',
    '適格請求書（インボイス）の発行',
    '過去の請求履歴の確認',
    'e-Taxへの連携方法',
    '資金繰り予測について',
    'カスタムレポートの作成',
    'ソーシャルログイン（Google連携）について',
    '2段階認証（MFA）の設定方法',
    'e-Tax（国税電子申告）とのデータ連携',
    'キャッシュフロー予測の使い方',
]);

export const isSupportFeaturePlanned = (title: string) => plannedSupportFeatures.has(title);
