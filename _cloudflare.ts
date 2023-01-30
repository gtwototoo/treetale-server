import { CloudflareClient } from 'cloudflare-images';

export const cloudflare = new CloudflareClient({
	accountId: `${process.env.CLOUDFLARE_ACCOUNT_ID}`,
	apiKey: `${process.env.CLOUDFLARE_API_KEY}`,
});
