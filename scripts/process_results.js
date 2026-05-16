const fs = require('fs');

function processResults() {
    const originalLeadsPath = process.argv[2];
    const apifyResultsPath = process.argv[3];
    const outputPath = process.argv[4];

    if (!originalLeadsPath || !apifyResultsPath || !outputPath) {
        console.error("Usage: node process_results.js <original_leads.json> <apify_results.json> <enriched_leads_output.json>");
        process.exit(1);
    }

    if (!fs.existsSync(apifyResultsPath)) {
        console.error(`Apify results not found at ${apifyResultsPath}`);
        process.exit(1);
    }
    if (!fs.existsSync(originalLeadsPath)) {
        console.error(`Original leads not found at ${originalLeadsPath}`);
        process.exit(1);
    }

    const results = JSON.parse(fs.readFileSync(apifyResultsPath, 'utf8'));
    const missingLeads = JSON.parse(fs.readFileSync(originalLeadsPath, 'utf8'));

    // Create a map of URL to emails
    const emailMap = new Map();
    for (const r of results) {
        if (r.linkedin_url && r.found && r.email) {
            emailMap.set(r.linkedin_url.toLowerCase().replace(/\/$/, ''), r.email);
            emailMap.set(r.linkedin_url, r.email);
        }
    }

    let enrichedCount = 0;
    const finalProspects = [];

    for (const lead of missingLeads) {
        const url = lead.linkedinUrl || lead.linkedin_url;
        let email = null;
        if (url) {
            email = emailMap.get(url) || emailMap.get(url.toLowerCase().replace(/\/$/, ''));
        }
        
        if (email) {
            enrichedCount++;
            finalProspects.push({
                client_id: lead.client_id || lead.clientId,
                email: email,
                firstName: lead.firstName || lead.first_name || "",
                lastName: lead.lastName || lead.last_name || "",
                companyName: lead.companyName || lead.company || "",
                title: lead.title || "",
                linkedinUrl: url || ""
            });
        }
    }

    console.log(`Successfully enriched ${enrichedCount} leads with email addresses out of ${missingLeads.length} original leads.`);
    fs.writeFileSync(outputPath, JSON.stringify(finalProspects, null, 2));
    console.log(`Saved enriched leads to ${outputPath}`);
}

processResults();
