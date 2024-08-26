import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { fileSchema, type TAllowedFolders } from '../schemas/files.js';

import FormData from 'form-data';
import type { ValidationError } from 'yup';
import { useUser } from '../hooks.js';
import { storiesModel } from '../models/index.js';
import { throwError } from '../utils/error.js';
import { validateSA } from './_images-validation.js';

export type TFileType = 'image' | 'sound';

export interface IStoryFile {
	storyId?: string;
	frameId?: string;
	folder: TAllowedFolders;
	type: TFileType;
}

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

async function uploadFile(
	type: TFileType,
	fileBuffer: Buffer,
	folderName: TAllowedFolders,
	fileName: string,
	contentType: string,
) {
	if (!folderName || !fileName) return;

	const key = `${type}/${folderName}/${fileName}`;

	const putCommand = new PutObjectCommand({
		Bucket: process.env.CLOUDFLARE_BUCKET_NAME!,
		Key: key,
		Body: fileBuffer,
		ContentType: contentType,
	});

	await S3.send(putCommand);

	return `${process.env.CLOUDFLARE_BUCKET_URL}/${key}`;
}

async function uploadFileHandler(
	request: FastifyRequest<{
		Querystring: IStoryFile;
	}>,
	reply: FastifyReply,
): Promise<void> {
	const { folder, storyId, frameId, type } = request.query;
	const user = await useUser(request);
	const file = await request.file();

	if (!user) return throwError(reply, 401, 'Не авторизован');
	if (!file) return throwError(reply, 400);

	try {
		await fileSchema.validate(request.query);
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
	}

	const buffer = await file.toBuffer();

	if (file.file.truncated) return throwError(reply, 413);

	const form = new FormData();

	form.append(type, buffer, {
		knownLength: Buffer.byteLength(buffer),
	});

	const fileNames: Record<TAllowedFolders, string> = {
		avatars: `${user.userId}`,
		stories: `${storyId}`,
		frames: `${storyId}:${frameId}`,
	};

	const fileName = fileNames[folder];
	const fileUrl = await uploadFile(
		type,
		buffer,
		folder,
		`${fileName}-${Date.now()}.${file.filename.split('.').pop()}`,
		file.mimetype,
	);

	if (!fileUrl) return throwError(reply, 400);

	if (folder === 'avatars') {
		user.imageUrl = fileUrl;

		await user.save();
	}

	if (folder === 'frames' || folder === 'stories') {
		const story = await validateSA(
			true,
			{
				storyId,
				frameId,
				folder,
				type,
			},
			reply,
		);

		if (!story) {
			return throwError(reply, 400, 'История не найдена');
		}

		if (folder === 'stories') {
			story.imageUrl = fileUrl;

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
						[setString]: fileUrl,
					},
				},
			);
		}
	}

	reply.send({
		error: false,
		message: {
			fileUrl,
		},
	});
}

async function deleteFileHandler(
	request: FastifyRequest<{
		Body: IStoryFile;
	}>,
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

export const s3 = {
	uploadFileHandler,
	deleteFileHandler,
};
