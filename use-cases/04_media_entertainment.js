/**
 * Use Case: Media & Entertainment
 *
 * npm install tus-js-client
 */
import * as tus from "tus-js-client";

const API_KEY = process.env.PICSHA_API_KEY || "sk_your_api_key";
const BASE_URL = "https://api.picsha.ai/v1";

// 1. Registering Cast Members for Facial Recognition
// Tell the intelligence layer who a specific actor or public figure is.
// Faces are detected when an asset is ingested. The hosted MCP server's
// `list_asset_faces` tool lists an asset's face ids.
export async function nameFace(faceId, name) {
  const res = await fetch(`${BASE_URL}/rekognition/faces/${faceId}`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json'
    },
    // Future searches for this name match the face, and the name is carried
    // over to similar faces across your library.
    body: JSON.stringify({ name })
  });
  if (!res.ok) throw new Error(`name face failed: ${res.status} ${await res.text()}`);
  return res.json();
}

// 2. TUS Resumable Uploads for Massive Video Files
// Safely stream chunks directly to the bucket, useful for unstable remote sets.
// `file` is a browser File, or a Node stream/Buffer with name and type supplied.
export function uploadMassiveVideo(file, { name = file.name, type = file.type } = {}) {
  return new Promise((resolve, reject) => {
    const upload = new tus.Upload(file, {
      endpoint: `${BASE_URL}/upload/resumable/`,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      // Chunks must be a whole multiple of 64 MiB.
      chunkSize: 64 * 1024 * 1024,
      headers: {
        Authorization: `Bearer ${API_KEY}`,
      },
      // `name` is required: the upload is refused without it.
      metadata: {
        name,
        filetype: type || 'application/octet-stream'
      },
      onError: reject,
      onSuccess: async () => {
        try {
          // The upload is stored but is not an asset yet. Register it by its
          // storage key, which is the part of the upload URL after /resumable/.
          const s3Key = decodeURIComponent(upload.url.split('/upload/resumable/')[1]);

          const res = await fetch(`${BASE_URL}/assets`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${API_KEY}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              s3Key,
              originalName: name,
              tags: ["dailies"],
              // Transcode to an adaptive HLS stream as part of ingest
              config: { adaptive_stream: true }
            })
          });
          if (!res.ok) throw new Error(`register failed: ${res.status} ${await res.text()}`);

          const asset = await res.json();
          console.log("Registered asset:", asset.id);
          resolve(asset);
        } catch (err) {
          reject(err);
        }
      }
    });

    upload.start();
  });
}

/**
 * 3. Delivering Dynamically Watermarked Screeners
 * The watermark is another asset in your library, referenced by its id.
 *
 * Original:    https://api.picsha.ai/v1/assets/{assetId}/render
 * Watermarked: https://api.picsha.ai/v1/assets/{assetId}/render?wm={watermarkAssetId}&wm_pos=southeast&w=1920&fmt=webp
 */
export function watermarkedUrl(assetId, watermarkAssetId) {
  const params = new URLSearchParams({ wm: watermarkAssetId, wm_pos: 'southeast', w: '1920', fmt: 'webp' });
  return `${BASE_URL}/assets/${assetId}/render?${params}`;
}
