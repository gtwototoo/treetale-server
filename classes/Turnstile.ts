import { gotScraping } from 'got-scraping';

interface TurnstileResponse {
	success: boolean;
	challenge_ts?: string;
	hostname?: string;
	'error-codes': Array<string>;
	action?: string;
	cdata?: string;
}

export class Turnstile {
	key: string;

	constructor(key: string) {
		this.key = key;
	}

	async validate(address: string, token: string) {
		const body = await gotScraping.post<TurnstileResponse>(
			'https://challenges.cloudflare.com/turnstile/v0/siteverify',
			{
				form: {
					secret: this.key,
					response: token,
					remoteip: address,
				},
				resolveBodyOnly: true,
				responseType: 'json',
			}
		);

		const errors = body['error-codes'];

		if (errors?.length) {
			throw new Error(
				`Turnstile: Cloudflare returned one or more error codes: ${errors.join(
					', '
				)}`
			);
		}

		if (!body.success) {
			throw new Error(`Turnstile: Cloudflare could not verify the token`);
		}

		const { hostname } = new URL(`${process.env.CLIENT_URL}`);

		if (hostname !== body.hostname) {
			throw new Error(
				`Turnstile: hostname mismatch: expected ${hostname}, got ${body.hostname}`
			);
		}

		return body;
	}
}

export const turnstile = new Turnstile(
	`${process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY}`
);
