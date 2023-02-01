import cron from 'node-cron';

import { authLinksModel } from './models/index.js';

cron.schedule('*/10 * * * *', async () => {
	await authLinksModel.deleteMany({
		expired: {
			$lte: Date.now(),
		},
	});
});
