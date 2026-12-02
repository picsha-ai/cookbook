// Picsha AI: Semantic Search
// This script demonstrates how to query the Picsha AI platform using natural language to retrieve highly relevant images.
//
// Run: PICSHA_API_KEY=sk_... node basics/02_semantic_search.js

const API_URL = "https://api.picsha.ai/v1";
const API_KEY = process.env.PICSHA_API_KEY || "YOUR_API_KEY_HERE";

async function searchAssets() {
    const query = "a dog running in a park";
    console.log(`Searching for: '${query}'...`);

    // `page` and `limit` go in the query string; everything else in the JSON body.
    const response = await fetch(`${API_URL}/search?limit=3`, {
        method: 'POST',
        headers: {
            "Authorization": `Bearer ${API_KEY}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            query,
            // "ai" matches on meaning (what the image shows) as well as words.
            // "standard" (the default) matches words in names, tags and metadata.
            mode: "ai",
            // Optional: narrow the search, e.g. to images only.
            filters: { type: "image" }
        })
    });

    if (response.ok) {
        const data = await response.json();
        const results = data.results || [];
        const total = data.pagination ? data.pagination.total : results.length;
        console.log(`\nShowing ${results.length} of ${total} results for: '${query}'\n`);

        results.forEach(asset => {
            console.log(`✅ Asset ID: ${asset.id}`);
            if (asset.matchScore !== undefined) console.log(`📊 Match score: ${asset.matchScore}`);
            // A resized WebP of the asset, straight from the delivery pipeline:
            console.log(`🔗 Delivery URL: ${API_URL}/assets/${asset.id}/render?w=800&fmt=webp\n`);
        });
    } else {
        const text = await response.text();
        console.error(`Error: ${response.status} - ${text}`);
    }
}

searchAssets();
