# Supabase 自動一時停止（Inactivity Pause）防止ガイド

## 概要
Supabaseの無料プラン（Free Tier）では、**7日間連続してプロジェクトへのアクセス（データベースクエリやAPIリクエスト）がない場合、自動的にプロジェクトが休止（Paused）** されます。

プロジェクトが休止すると、アプリからの接続がエラーとなり、Supabaseダッシュボードから手動で「Restore project」を実行するまで復旧しません。

本プロジェクトでは、これを防止するための**完全自動化対策**および**外部監視設定**を用意しています。

---

## 対策方法 1: GitHub Actions による自動Ping（設定済み・推奨）

本リポジトリの [`.github/workflows/keep-supabase-alive.yml`](../.github/workflows/keep-supabase-alive.yml) により、**毎日午前9時（日本時間）** に Supabase REST API に対して最小限のクエリ（`limit=1`）を自動発行します。

### 特徴
- **完全自動**: GitHub リポジトリに push するだけで毎日定期実行されます。
- **軽量**: Ubuntu ランナーで `curl` を叩くだけなので、実行時間は数秒、GitHub Actionsの無料枠（月2000分）を消費しません（月2分程度）。
- **60日休止防止対応**: GitHub Actions はリポジトリに60日間コミットがないと cron ワークフローが自動停止する仕様がありますが、`keepalive-workflow` を組み込んでいるため自動停止を防止します。

### GitHub Secrets の設定（推奨）
リポジトリの **Settings > Secrets and variables > Actions** にて以下を登録しておくと、環境変数を安全に参照できます（未設定でも `.env` のデフォルト値にフォールバックします）：
- `VITE_SUPABASE_URL`: `https://<your-project-id>.supabase.co`
- `VITE_SUPABASE_ANON_KEY`: `<your-anon-key>`

### 手動での疎通テスト
GitHubの **Actions** タブ > **Supabase Keep-Alive** > **Run workflow** をクリックすれば、いつでも即時テストできます。

---

## 対策方法 2: ローカル / CLI からの手動Ping

開発環境やデプロイ前などに、手動で疎通とアクティブ化を行いたい場合は以下を実行できます：

```bash
npm run supabase:ping
```

実行例：
```
🔄 Supabase Keep-Alive Ping 開始...
Target: https://naglswzaljvnoazkasfr.supabase.co
✅ Supabase Ping 成功! (HTTP 200, 128ms)
プロジェクトのアクティブ状態が正常に更新されました。
```

---

## 対策方法 3: 外部の無料スケジューラーサービス（二重化・完全放置用）

GitHub に依存せず、完全無料でノーメンテナンスで動かしたい場合は、[cron-job.org](https://cron-job.org/) などの無料cronサービスに登録しておくのが最も確実です。

### cron-job.org の設定手順（5分で完了）
1. [cron-job.org](https://cron-job.org/) に無料アカウント登録
2. **Create Cronjob** をクリック
3. 基本設定：
   - **Title**: `Ainance Supabase Keep-Alive`
   - **URL**: `https://<あなたのプロジェクトID>.supabase.co/rest/v1/individual_transactions?select=id&limit=1`
   - **Schedule**: `Every 2 days`（2日ごと）または `Every day`（毎日）
4. **Advanced Settings (詳細設定)** > **Headers** に以下2点を追加：
   - `apikey`: `<あなたのSupabase anonキー>`
   - `Authorization`: `Bearer <あなたのSupabase anonキー>`
5. **Create** をクリックして保存

これで、万が一GitHub Actionsが停止した場合やコミットが長期間途絶えた場合でも、外部から確実に定期アクセスが維持されます。
