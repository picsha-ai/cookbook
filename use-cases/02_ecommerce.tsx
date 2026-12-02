import { PicshaImage } from '@picsha-ai/react';

/**
 * Use Case: E-Commerce & Retail
 *
 * 1. Infinite Aspect Ratios Without Storage Bloat
 * 2. Smart Framing
 * 3. Automated Background Removal and generative backgrounds
 *
 * npm install @picsha-ai/react
 */

const PICSHA = 'https://api.picsha.ai';

/**
 * Catalog tile. Resizing, cropping and format conversion are plain
 * transformations: the URL is public and needs no signature.
 */
export default function ProductCard({ assetId, productName }: { assetId: string; productName: string }) {
  return (
    <div className="product-card">
      <PicshaImage
        deliveryEndpoint={PICSHA}
        assetId={assetId}
        alt={`Buy ${productName}`}

        // Dynamically size and crop
        width={600}
        aspectRatio="1:1"
        fit="contain"
        background="white"

        // Ensure the absolute best compression formats are used
        format="auto"
        className="w-full h-auto rounded-lg shadow-sm"
      />
      <h3>{productName}</h3>
    </div>
  );
}

/**
 * Cut-out on white. Background removal is a generative (billed) operation, so
 * an unsigned request is refused with 401. Sign the exact parameters on your
 * server (see `signCutout` below) and pass the signature to the component.
 */
export function ProductCutout({ assetId, productName, sig }: { assetId: string; productName: string; sig: string }) {
  return (
    <PicshaImage
      deliveryEndpoint={PICSHA}
      assetId={assetId}
      alt={productName}
      {...CUTOUT_PROPS}
      sig={sig}
    />
  );
}

// One definition of the transformation, shared by the component and the signer,
// so the signed parameters always match the rendered URL.
const CUTOUT_PROPS = {
  width: 600,
  aspectRatio: '1:1',
  fit: 'contain',
  removeBackground: true,
  background: 'white',
} as const;

/**
 * SERVER ONLY (a route handler, a server component, getServerSideProps...).
 * Never ship your API key to the browser.
 */
export async function signCutout(assetId: string): Promise<string> {
  const { buildPicshaQueryParams } = await import('@picsha-ai/react');

  const res = await fetch(`${PICSHA}/v1/assets/${assetId}/sign-delivery`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.PICSHA_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      urlPath: `/v1/assets/${assetId}/render`,
      queryParams: buildPicshaQueryParams(CUTOUT_PROPS),
    }),
  });
  if (!res.ok) throw new Error(`sign-delivery failed: ${res.status}`);

  const { signature } = await res.json();
  return signature;
}

// Next you could swap the background for social formats (like TikTok 9:16).
// `mimiBg` keeps the product and generates the scene; it is generative too, so
// sign it the same way:
// <PicshaImage ... aspectRatio="9:16" mimiBg="realistic product studio background" sig={sig} />
