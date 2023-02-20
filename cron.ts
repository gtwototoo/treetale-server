import { got } from 'got';
import cron from 'node-cron';

import { authLinksModel, deleteImagesModel } from './models/index.js';

cron.schedule('*/10 * * * *', async () => {
	await authLinksModel.deleteMany({
		expired: {
			$lte: Date.now(),
		},
	});
});

cron.schedule('0 * * * *', async () => {
	const images = await deleteImagesModel.find();

	for (const image of images) {
		await got.delete(`${process.env.TIMAGES_API_URL}/${image.imageId}`, {
			headers: {
				authorization: process.env.TIMAGES_API_KEY,
			},
			responseType: 'json',
		});

		await image.remove();
	}
});
