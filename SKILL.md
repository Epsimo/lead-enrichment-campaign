---
name: lead-enrichment-campaign
description: End-to-end B2B lead enrichment pipeline. Extracts missing emails from LinkedIn profiles using Apify, syncs them back to LeadGenius CRM, and pushes the enriched prospects to a Woodpecker email campaign.
---

# Lead Enrichment & Campaign Pipeline

This skill automates the process of finding missing emails for LinkedIn leads, updating them in your CRM (LeadGenius), and immediately enrolling them in an active Woodpecker outbound campaign.

## Workflow

The typical execution workflow is:

1. **Extract Target Leads**: Identify leads in LeadGenius that have a `linkedinUrl` but are missing an `email`. Create a JSON array of these leads.
2. **Run Apify Email Finder**: Feed the LinkedIn URLs into the `vulnv/linkedin-email-finder` Apify actor to retrieve valid business emails.
3. **Wait & Retrieve Results**: Wait for the Apify run to complete and fetch the dataset.
4. **Process & Sync to LeadGenius**: Map the found emails back to the original leads and perform a batch upsert to LeadGenius to save the emails.
5. **Push to Woodpecker**: Format the enriched prospects and push them to a specified Woodpecker campaign using the Woodpecker API.

## Requirements
- `apify_token` in `.env`
- `lgp_api` (LeadGenius API Key) in `.env`
- `woodpecker_api` in `.env`

## Helper Scripts

Inside the `scripts/` directory, you will find the following scripts to execute the pipeline step-by-step:

### 1. `run_apify.js`
Takes a JSON file of target URLs and starts the Apify extraction.
**Usage:** `node scripts/run_apify.js <input_urls.json>`
*Note: The input should be a JSON array of objects with a `url` property (e.g. `[{"url": "https://linkedin.com/in/..."}]`)*

### 2. `wait_apify.js`
Polls the Apify API until the run finishes, then downloads the results.
**Usage:** `node scripts/wait_apify.js <run_id> <output_results.json>`

### 3. `process_results.js`
Merges the Apify results with your original full lead objects.
**Usage:** `node scripts/process_results.js <original_leads.json> <apify_results.json> <enriched_leads_output.json>`

### 4. `upload_lgp.js`
Takes the enriched leads and uploads them to LeadGenius in safe batch sizes (e.g., 20 leads/batch) to avoid 504 Gateway Timeouts.
**Usage:** `node scripts/upload_lgp.js <enriched_leads.json>`

### 5. `push_woodpecker.js`
Takes the enriched leads, formats them for Woodpecker, and pushes them to a specific Campaign ID.
**Usage:** `node scripts/push_woodpecker.js <enriched_leads.json> <campaign_id>`

## Triggers

Use this skill when the user asks to:
- "Enrich leads and push to woodpecker"
- "Find missing emails for a lead list and run a campaign"
- "Update my LeadGenius leads with Apify and send them to Woodpecker"
