require('dotenv').config();
const fs = require('fs');

async function runApify() {
    const token = process.env.apify_token;
    if (!token) {
        console.error("No apify_token in environment.");
        process.exit(1);
    }
    
    const inputPath = process.argv[2];
    if (!inputPath) {
        console.error("Usage: node run_apify.js <input_urls.json>");
        process.exit(1);
    }

    const inputJson = fs.readFileSync(inputPath, 'utf8');
    
    // vulnv/linkedin-email-finder
    const actorId = 'vulnv~linkedin-email-finder';
    const url = `https://api.apify.com/v2/acts/${actorId}/runs?token=${token}`;
    
    console.log(`Starting Apify run...`);
    
    const res = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: inputJson
    });
    
    if (!res.ok) {
        const text = await res.text();
        console.error(`Failed to start run: ${res.status} ${text}`);
        process.exit(1);
    }
    
    const result = await res.json();
    console.log(`Run started successfully.`);
    console.log(`Run ID: ${result.data.id}`);
    console.log(`Dataset ID: ${result.data.defaultDatasetId}`);
    console.log(`You can view it here: https://console.apify.com/actors/runs/${result.data.id}`);
    
    // Write run details to a file for later
    fs.writeFileSync('/tmp/apify_run.json', JSON.stringify(result.data, null, 2));
    console.log('Run details saved to /tmp/apify_run.json');
}

runApify().catch(console.error);
