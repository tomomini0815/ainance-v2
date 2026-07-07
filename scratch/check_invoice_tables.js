const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5hZ2xzd3phbGp2bm9hemthc2ZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA2NjQyMjgsImV4cCI6MjA3NjI0MDIyOH0.uZC9KmpavWV3GC4hyVUn5ndfDoxGU8LDplxQNnKEgv0';
const baseUrl = 'https://naglswzaljvnoazkasfr.supabase.co/rest/v1';

async function checkTable(tableName) {
    const url = `${baseUrl}/${tableName}?limit=1`;
    try {
        const response = await fetch(url, {
            headers: {
                'apikey': anonKey,
                'Authorization': `Bearer ${anonKey}`
            }
        });
        console.log(`Table '${tableName}' status:`, response.status, response.statusText);
        if (response.status === 200) {
            const data = await response.json();
            console.log(`  Data template for '${tableName}':`, data);
        }
    } catch (err) {
        console.error(`Error checking '${tableName}':`, err);
    }
}

async function run() {
    await checkTable('customers');
    await checkTable('bank_accounts');
    await checkTable('invoices');
    await checkTable('invoice_items');
}

run();
