/**
 * Use Case: Digital Asset Management (DAM)
 *
 * Demonstrates how to use Picsha API as a Headless DAM.
 *
 * Run: PICSHA_API_KEY=sk_... node use-cases/03_headless_dam.js <documentAssetId> <sourceAssetId> <variantAssetId>
 */

const API_KEY = process.env.PICSHA_API_KEY || "sk_your_api_key";
const BASE_URL = "https://api.picsha.ai/v1";

const headers = {
  'Authorization': `Bearer ${API_KEY}`,
  'Content-Type': 'application/json'
};

async function damWorkflows(documentId, sourceId, variantId) {
  // 1. Document Summaries
  // Returns the stored summary, or queues the analysis if there is none yet.
  const summaryRes = await fetch(`${BASE_URL}/assets/${documentId}/summarize`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${API_KEY}` }
  });
  const summary = await summaryRes.json();
  if (summaryRes.status === 200) {
    console.log("Summary:", summary.summary);
  } else if (summaryRes.status === 202) {
    // Queued: read it later from GET /v1/assets/{id}
    console.log("Summary queued:", summary.message);
  } else {
    throw new Error(`summarize failed: ${summaryRes.status} ${JSON.stringify(summary)}`);
  }

  // 2. Utilizing DAM Relationships & Groups
  // Explicitly link an optimized web image back to its giant source RAW file
  const relRes = await fetch(`${BASE_URL}/dam/relationships`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      sourceAssetId: variantId,
      targetAssetId: sourceId,
      relationshipType: "variant_of"
    })
  });
  if (!relRes.ok) throw new Error(`relationship failed: ${relRes.status} ${await relRes.text()}`);
  console.log("DAM relationship created:", await relRes.json());

  // Collect related assets in a named group (collection)
  const groupRes = await fetch(`${BASE_URL}/dam/groups`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ name: "Spring campaign" })
  });
  if (!groupRes.ok) throw new Error(`group failed: ${groupRes.status} ${await groupRes.text()}`);
  console.log("DAM group created:", await groupRes.json());
}

const [documentId, sourceId, variantId] = process.argv.slice(2);
if (!documentId || !sourceId || !variantId) {
  console.error("Usage: node use-cases/03_headless_dam.js <documentAssetId> <sourceAssetId> <variantAssetId>");
  process.exit(1);
}
damWorkflows(documentId, sourceId, variantId).catch(err => {
  console.error(err);
  process.exit(1);
});

/*
 * 3. Native Agentic Searching (MCP)
 * If your enterprise deploys internal Claude Desktop agents, you can configure the MCP server:
 * {
 *   "mcpServers": {
 *     "picsha-internal-dam": {
 *       "command": "npx",
 *       "args": ["-y", "@picsha-ai/mcp-server@latest"],
 *       "env": { "PICSHA_API_TOKEN": "sk_your_api_key" }
 *     }
 *   }
 * }
 *
 * With an organization key the agent can read the whole organization's library.
 * See https://github.com/picsha-ai/mcp-server for per-user isolation.
 */
