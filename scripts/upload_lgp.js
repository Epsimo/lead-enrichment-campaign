require('dotenv').config();
const fs = require('fs');
const https = require('https');

const lgpApiKey = process.env.lgp_api;
if (!lgpApiKey) {
    console.error("Missing lgp_api in environment.");
    process.exit(1);
}

function uploadBatch(leads) {
    return new Promise((resolve, reject) => {
        const payload = JSON.stringify({ leads: leads });
        const options = {
            hostname: 'api.leadgenius.app',
            path: '/api/automation/leads/import',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-API-Key': lgpApiKey,
                'Content-Length': Buffer.byteLength(payload)
            }
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    try {
                        const json = JSON.parse(data);
                        resolve(json);
                    } catch (e) {
                        reject(new Error(`Invalid JSON response: ${data}`));
                    }
                } else {
                    reject(new Error(`API Error ${res.statusCode}: ${data}`));
                }
            });
        });

        req.on('error', reject);
        req.write(payload);
        req.end();
    });
}

async function run() {
    const inputPath = process.argv[2];
    if (!inputPath) {
        console.error("Usage: node upload_lgp.js <enriched_leads.json>");
        process.exit(1);
    }

    if (!fs.existsSync(inputPath)) {
        console.error(`File ${inputPath} not found.`);
        process.exit(1);
    }
    const leads = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
    console.log(`Starting upload for ${leads.length} leads to LeadGenius...`);

    const BATCH_SIZE = 20;
    for (let i = 0; i < leads.length; i += BATCH_SIZE) {
        const batch = leads.slice(i, i + BATCH_SIZE);
        console.log(`Uploading batch ${Math.floor(i / BATCH_SIZE) + 1} of ${Math.ceil(leads.length / BATCH_SIZE)} (${batch.length} leads)...`);
        try {
            const result = await uploadBatch(batch);
            console.log(`Batch result: ${JSON.stringify(result.data)}`);
            // Small delay to prevent rate limits
            await new Promise(r => setTimeout(r, 1000));
        } catch (e) {
            console.error(`Error uploading batch: ${e.message}`);
        }
    }
    console.log("Upload complete.");
}

run();
