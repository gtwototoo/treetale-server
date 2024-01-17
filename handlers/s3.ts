import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { imageSchema, type TAllowedFolders } from '../schemas/images.js';

import FormData from 'form-data';
import type { ValidationError } from 'yup';
import { useUser } from '../hooks.js';
import { storiesModel } from '../models/index.js';
import { throwError } from '../utils/error.js';
import { validateSA } from './_images-validation.js';

const S3 = new S3Client({
	region: 'auto',
	endpoint: process.env.CLOUDFLARE_S3_ENDPOINT!,
	credentials: {
		accessKeyId: process.env.CLOUDFLARE_ACCESS_KEY_ID!,
		secretAccessKey: process.env.CLOUDFLARE_SECRET_ACCESS_KEY!,
	},
});

// async function deletePhoto(folderName: TFolderName, fileName: string) {
// 	if (!folderName || !fileName) return;

// 	const key = `${folderName}/${fileName}.jpg`;

// 	const deleteCommand = new DeleteObjectCommand({
// 		Bucket: process.env.CLOUDFLARE_BUCKET_NAME!,
// 		Key: key,
// 	});

// 	await S3.send(deleteCommand);
// }

async function uploadPhoto(
	photoBuffer: Buffer,
	folderName: TAllowedFolders,
	fileName: string,
	contentType: string,
) {
	if (!folderName || !fileName) return;

	const key = `${folderName}/${fileName}`;

	const putCommand = new PutObjectCommand({
		Bucket: process.env.CLOUDFLARE_BUCKET_NAME!,
		Key: key,
		Body: photoBuffer,
		ContentType: contentType,
	});

	await S3.send(putCommand);

	return `${process.env.CLOUDFLARE_BUCKET_URL}/${key}`;
}

export interface IQueryStory {
	storyId?: string;
	frameId?: string;
}

async function uploadImageHandler(
	request: FastifyRequest<{
		Querystring: {
			folder: TAllowedFolders;
		} & IQueryStory;
	}>,
	reply: FastifyReply,
) {
	const user = await useUser(request);

	if (!user) return throwError(reply, 401, 'Не авторизован');

	const file = await request.file();

	if (!file) return throwError(reply, 400);

	try {
		await imageSchema.validate(request.query);
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
	}

	const buffer = await file.toBuffer();

	if (file.file.truncated) return throwError(reply, 413);

	const form = new FormData();

	form.append('image', buffer, {
		knownLength: Buffer.byteLength(buffer),
	});

	const { folder, storyId, frameId } = request.query;

	const fileNames: Record<TAllowedFolders, string> = {
		avatars: `${user.userId}`,
		stories: `${storyId}`,
		frames: `${storyId}:${frameId}`,
	};

	const fileName = fileNames[folder];

	const imageUrl = await uploadPhoto(
		buffer,
		folder,
		`${fileName}-${Date.now()}.${file.filename.split('.').pop()}`,
		file.mimetype,
	);

	if (!imageUrl) return throwError(reply, 400);

	if (folder === 'avatars') {
		user.imageUrl = imageUrl;

		await user.save();
	}

	if (folder === 'frames' || folder === 'stories') {
		const story = await validateSA(
			true,
			folder,
			{
				storyId,
				frameId,
			},
			reply,
		);

		if (story) {
			if (folder === 'stories') {
				story.imageUrl = imageUrl;

				await story.save();
			}

			if (folder === 'frames' && frameId) {
				await storiesModel.updateOne(
					{
						'frames.frameId': +frameId,
					},
					{
						$set: {
							'frames.$.imageUrl': imageUrl,
						},
					},
				);
			}
		} else {
			return;
		}
	}

	reply.send({
		error: false,
		imageUrl,
	});
}

async function deleteImageHandler(
	request: FastifyRequest<{
		Body: {
			folder: TAllowedFolders;
		} & IQueryStory;
	}>,
	reply: FastifyReply,
) {
	const user = await useUser(request);

	if (!user) return throwError(reply, 401);

	try {
		await imageSchema.validate(request.query);
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
	}

	const { folder, storyId, frameId } = request.body;

	// await deleteImagesModel.create({
	// 	imageUrl: id,
	// });

	if (folder === 'avatars') {
		user.imageUrl = null;

		await user.save();
	}

	if (folder === 'frames' || folder === 'stories') {
		const story = await validateSA(
			false,
			folder,
			{
				storyId,
				frameId,
			},
			reply,
		);

		if (story) {
			if (folder === 'stories') {
				story.imageUrl = null;

				await story.save();
			}

			if (folder === 'frames' && frameId) {
				await storiesModel.updateOne(
					{
						'frames.frameId': +frameId,
					},
					{
						$set: {
							'frames.$.imageUrl': null,
						},
					},
				);
			}
		} else {
			return;
		}
	}

	reply.send({
		error: false,
	});
}

export const images = {
	uploadImageHandler,
	deleteImageHandler,
};
