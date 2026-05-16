require('dotenv').config();
const fs = require('fs');

async function waitApify() {
    const token = process.env.apify_token;
    if (!token) {
        console.error("No apify_token in environment.");
        process.exit(1);
    }

    const runId = process.argv[2];
    const outputPath = process.argv[3];
    
    if (!runId || !outputPath) {
        console.error("Usage: node wait_apify.js <run_id> <output_results.json>");
        process.exit(1);
    }
    
    console.log(`Polling status for run ${runId}...`);
    
    while (true) {
        const url = `https://api.apify.com/v2/actor-runs/${runId}?token=${token}`;
        const res = await fetch(url);
        const result = await res.json();
        const status = result.data.status;
        
        if (status === 'SUCCEEDED') {
            console.log(`Run succeeded! Dataset ID: ${result.data.defaultDatasetId}`);
            
            console.log(`Fetching dataset...`);
            const datasetUrl = `https://api.apify.com/v2/datasets/${result.data.defaultDatasetId}/items?token=${token}`;
            const dsRes = await fetch(datasetUrl);
            const items = await dsRes.json();
            
            fs.writeFileSync(outputPath, JSON.stringify(items, null, 2));
            console.log(`Saved ${items.length} results to ${outputPath}`);
            break;
        } else if (status === 'FAILED' || status === 'ABORTED' || status === 'TIMED-OUT') {
            console.error(`Run finished with status: ${status}`);
            process.exit(1);
        }
        
        console.log(`Status: ${status}, waiting 10s...`);
        await new Promise(r => setTimeout(r, 10000));
    }
}

waitApify().catch(console.error);
