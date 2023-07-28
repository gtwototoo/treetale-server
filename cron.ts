import {
	parseCronExpression,
} from 'cron-schedule';
import { TimerBasedCronScheduler as scheduler } from 'cron-schedule/schedulers/timer-based.js';
import { got } from 'got';

import { isDevelopment } from './helpers.js';
import { authLinksModel, deleteImagesModel } from './models/index.js';

scheduler.setInterval(parseCronExpression('*/10 * * * *'), async () => {
	await authLinksModel.deleteMany({
		expired: {
			$lte: Date.now(),
		},
	});
});

scheduler.setInterval(parseCronExpression('0 * * * *'), async () => {
	const images = await deleteImagesModel.find();

	for (const image of images) {
		await got.delete(
			`${process.env.TIMAGES_API_URL}/${image.imageId}?dev=${isDevelopment}`,
			{
				headers: {
					authorization: process.env.TIMAGES_API_KEY,
				},
			}
		);

		await image.deleteOne();
	}
});
