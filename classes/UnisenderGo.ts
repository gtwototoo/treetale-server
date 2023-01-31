import { gotScraping, type OptionsOfJSONResponseBody } from 'got-scraping';

interface IUnisenderGoResponse {
	status: 'success' | 'error';
	code?: number;
	message?: string;
}

type IUnisenderGoLanguages =
	| 'be'
	| 'de'
	| 'en'
	| 'es'
	| 'fr'
	| 'it'
	| 'pl'
	| 'pt'
	| 'ru'
	| 'ua';

type IUnisenderGoTemplates = 'simple' | 'velocity' | 'none';

export interface IUnisenderGoBody {
	html?: string;
	plaintext?: string;
	amp?: string;
}

interface IUnisenderGoEmailSendRequest {
	message: {
		recipients: Array<{
			email: string;
			substitutions?: unknown;
			metadata?: {
				[key: string]: string;
			};
		}>;
		template_id?: string;
		tags?: Array<string>;
		skip_unsubscribe?: 0 | 1;
		global_language?: IUnisenderGoLanguages;
		template_engine?: IUnisenderGoTemplates;
		global_substitutions?: unknown;
		global_metadata?: {
			[key: string]: string;
		};
		body: IUnisenderGoBody;
		subject: string;
		from_email?: string; // обязательно поле при отсутствие template_id
		from_name?: string;
		reply_to?: string;
		track_links?: 0 | 1;
		track_read?: 0 | 1;
		headers?: {
			'X-UNISENDER-GO-Global-Language'?: IUnisenderGoLanguages;
			'X-UNISENDER-GO-Template-Engine'?: IUnisenderGoTemplates;
		};
		attachments?: Array<{
			type: string;
			name: string;
			content: string;
		}>;
		inline_attachments?: Array<{
			type: string;
			name: string;
			content: string;
		}>;
		options?: unknown;
		send_at?: string;
		unsubscribe_url?: string;
		custom_backend_id?: number;
		smtp_pool_id?: string;
	};
}

interface IUnisenderGoEmailSendResponse {
	job_id: string;
	emails: Array<string>;
	failed_emails: {
		[key: string]:
			| 'unsubscribed'
			| 'invalid'
			| 'duplicate'
			| 'temporary_unavailable'
			| 'permanent_unavailable'
			| 'complained'
			| 'blocked';
	};
}

export class UnisenderGo {
	key: string;

	constructor(key: string) {
		this.key = key;
	}

	r<T>(path: string, options: OptionsOfJSONResponseBody) {
		return gotScraping.post<IUnisenderGoResponse & T>(
			`${process.env.UNISENDER_GO_API_URL}/${path}`,
			{
				...options,
				headers: {
					'X-API-KEY': this.key,
				},
				resolveBodyOnly: true,
				responseType: 'json',
			}
		);
	}

	async sendEmail(json: IUnisenderGoEmailSendRequest) {
		const body = await this.r<IUnisenderGoEmailSendResponse>(
			'email/send.json',
			{
				json,
			}
		);

		if (body.status === 'error') {
			throw new Error(`UnisenderGoError/error: ${body.code}`);
		}

		const [recipient] = json.message.recipients;

		if (!body.emails.includes(recipient.email)) {
			throw new Error(
				`UnisenderGoError/sender: ${body.code}, ${recipient.email}, ${
					body.failed_emails[recipient.email]
				}`
			);
		}

		return body;
	}
}

export const unisenderGo = new UnisenderGo(
	`${process.env.UNISENDER_GO_API_KEY}`
);
