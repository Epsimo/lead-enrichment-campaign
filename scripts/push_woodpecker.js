require('dotenv').config();
const fs = require('fs');
const https = require('https');

const WOODPECKER_API_KEY = process.env.woodpecker_api;

if (!WOODPECKER_API_KEY) {
    console.error("Missing woodpecker_api in environment.");
    process.exit(1);
}

const inputPath = process.argv[2];
const campaignId = process.argv[3];

if (!inputPath || !campaignId) {
    console.error("Usage: node push_woodpecker.js <enriched_leads.json> <campaign_id>");
    process.exit(1);
}

if (!fs.existsSync(inputPath)) {
    console.error(`File ${inputPath} not found.`);
    process.exit(1);
}

const rawData = fs.readFileSync(inputPath, 'utf8');
let prospects = JSON.parse(rawData);

// Filter out leads without email just to be safe
prospects = prospects.filter(p => p.email && p.email.trim() !== "");

console.log(`Loaded ${prospects.length} prospects to push to Woodpecker Campaign ID: ${campaignId}.`);

const BATCH_SIZE = 50;
let currentIndex = 0;

function uploadBatch() {
    if (currentIndex >= prospects.length) {
        console.log('All prospects uploaded to Woodpecker successfully.');
        return;
    }

    const batch = prospects.slice(currentIndex, currentIndex + BATCH_SIZE);
    
    // Map leads to Woodpecker schema if needed
    const mappedBatch = batch.map(lead => ({
        email: lead.email,
        first_name: lead.firstName || lead.first_name || "",
        last_name: lead.lastName || lead.last_name || "",
        company: lead.companyName || lead.company || "",
        title: lead.title || "",
        linkedin_url: lead.linkedinUrl || lead.linkedin_url || ""
    }));

    const payload = JSON.stringify({
        campaign: {
            campaign_id: parseInt(campaignId, 10)
        },
        update: "true",
        prospects: mappedBatch
    });

    const options = {
        hostname: 'api.woodpecker.co',
        port: 443,
        path: `/rest/v1/add_prospects_campaign`,
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload),
            'Authorization': 'Basic ' + Buffer.from(WOODPECKER_API_KEY + ':').toString('base64')
        }
    };

    const req = https.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => {
            data += chunk;
        });
        res.on('end', () => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
                console.log(`Successfully uploaded batch ${Math.floor(currentIndex / BATCH_SIZE) + 1} (${batch.length} leads).`);
                currentIndex += BATCH_SIZE;
                setTimeout(uploadBatch, 1000); // 1 sec delay between batches
            } else {
                console.error(`Failed to upload batch. Status code: ${res.statusCode}`);
                console.error(`Response: ${data}`);
                // Retry logic or abort
            }
        });
    });

    req.on('error', (e) => {
        console.error(`Problem with request: ${e.message}`);
    });

    req.write(payload);
    req.end();
}

uploadBatch();
