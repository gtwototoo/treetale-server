import type { FastifyReply, FastifyRequest } from 'fastify';
import { fileSchema } from '../../schemas/files.js';

import type { ValidationError } from 'yup';
import { useUser } from '../../hooks.js';
import { storiesModel } from '../../models/index.js';
import { throwError } from '../../utils/error.js';
import { validateSA } from './imagesValidation.js';
import type { IStoryFile } from './types.js';

interface BodyFile {
	Body: IStoryFile;
}

// async function deletePhoto(folderName: TFolderName, fileName: string) {
// 	if (!folderName || !fileName) return;

// 	const key = `${folderName}/${fileName}.jpg`;

// 	const deleteCommand = new DeleteObjectCommand({
// 		Bucket: process.env.CLOUDFLARE_BUCKET_NAME!,
// 		Key: key,
// 	});

// 	await S3.send(deleteCommand);
// }

export async function deleteHandler(
	request: FastifyRequest<BodyFile>,
	reply: FastifyReply,
): Promise<void> {
	const user = await useUser(request);

	if (!user) return throwError(reply, 401);

	try {
		await fileSchema.validate(request.body);
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
	}

	const { folder, storyId, frameId, type } = request.body;

	// await deleteImagesModel.create({
	// 	fileUrl: id,
	// });

	if (folder === 'avatars') {
		user.imageUrl = null;

		await user.save();
	}

	if (folder === 'frames' || folder === 'stories') {
		const story = await validateSA(
			false,
			{ folder, storyId, frameId, type },
			reply,
		);

		if (!story) {
			return throwError(reply, 400, 'История не найдена');
		}

		if (folder === 'stories') {
			story.imageUrl = null;

			await story.save();
		}

		if (folder === 'frames' && frameId) {
			const setString =
				type === 'image' ? 'frames.$.imageUrl' : 'frames.$.soundUrl';

			await storiesModel.updateOne(
				{
					'frames.frameId': +frameId,
				},
				{
					$set: {
						[setString]: null,
					},
				},
			);
		}
	}

	reply.send({
		error: false,
	});
}
