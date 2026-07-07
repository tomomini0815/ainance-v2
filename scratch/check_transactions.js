const url = 'https://naglswzaljvnoazkasfr.supabase.co/rest/v1/individual_transactions?select=id,date,item,amount,type';
const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5hZ2xzd3phbGp2bm9hemthc2ZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA2NjQyMjgsImV4cCI6MjA3NjI0MDIyOH0.uZC9KmpavWV3GC4hyVUn5ndfDoxGU8LDplxQNnKEgv0';

async function check() {
    try {
        const response = await fetch(url, {
            headers: {
                'apikey': anonKey,
                'Authorization': `Bearer ${anonKey}`
            }
        });
        const data = await response.json();
        console.log('--- individual_transactions ---');
        console.log('Total count:', data.length);
        const dates = data.map(d => d.date);
        console.log('Unique years:', [...new Set(dates.map(d => d.split('-')[0]))]);
        
        // 5025を含むデータがあるか確認
        const problemData = data.filter(d => d.date.includes('5025'));
        console.log('Problem data (5025):', problemData);

        // corporation_transactions もチェック
        const corpUrl = 'https://naglswzaljvnoazkasfr.supabase.co/rest/v1/corporation_transactions?select=id,date,item,amount,type';
        const corpResponse = await fetch(corpUrl, {
            headers: {
                'apikey': anonKey,
                'Authorization': `Bearer ${anonKey}`
            }
        });
        const corpData = await corpResponse.json();
        console.log('\n--- corporation_transactions ---');
        console.log('Total count:', corpData.length);
        const corpDates = corpData.map(d => d.date);
        console.log('Unique years:', [...new Set(corpDates.map(d => d.split('-')[0]))]);
        const corpProblemData = corpData.filter(d => d.date.includes('5025'));
        console.log('Problem data (5025) in corp:', corpProblemData);

    } catch (err) {
        console.error('Error:', err);
    }
}

check();
