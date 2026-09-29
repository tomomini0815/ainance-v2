/**
 * Supabase Keep-Alive Ping Script
 * 
 * Supabase無料プランの7日間非アクティブによる自動休止（Project Paused）を防止するためのスクリプトです。
 * データベースに対して最小限のクエリを発行し、アクティビティを維持します。
 */

import 'dotenv/config';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://naglswzaljvnoazkasfr.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5hZ2xzd3phbGp2bm9hemthc2ZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA2NjQyMjgsImV4cCI6MjA3NjI0MDIyOH0.uZC9KmpavWV3GC4hyVUn5ndfDoxGU8LDplxQNnKEgv0';

async function keepAlive() {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] 🔄 Supabase Keep-Alive Ping 開始...`);
  console.log(`Target: ${SUPABASE_URL}`);

  const endpoint = `${SUPABASE_URL}/rest/v1/individual_transactions?select=id&limit=1`;

  const startTime = Date.now();
  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
    });

    const elapsed = Date.now() - startTime;

    if (res.ok) {
      const data = await res.json();
      console.log(`[${new Date().toISOString()}] ✅ Supabase Ping 成功! (HTTP ${res.status}, ${elapsed}ms)`);
      console.log(`レスポンス行数: ${Array.isArray(data) ? data.length : 0}`);
      console.log('プロジェクトのアクティブ状態が正常に更新されました。');
    } else {
      const text = await res.text();
      console.error(`[${new Date().toISOString()}] ❌ Ping 失敗: HTTP ${res.status} - ${text}`);
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(`[${new Date().toISOString()}] ❌ 通信エラー:`, error);
    process.exitCode = 1;
  }
}

keepAlive();
