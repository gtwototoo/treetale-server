import cron from 'node-cron';

import { authLinksModel, deleteImagesModel } from './models/index.js';
import { cloudflare } from './_cloudflare.js';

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
		let deleted = false;

		try {
			await cloudflare.deleteImage(image.imageId);

			deleted = true;
		} catch (e) {
			if (`${e}`.includes('Image not found')) {
				deleted = true;
			} else {
				console.error(e);
			}
		}

		if (deleted) {
			await image.remove();
		}
	}
});
