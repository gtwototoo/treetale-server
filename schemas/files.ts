import { ObjectSchema, object, string } from 'yup';
import type { IStoryFile, TFileType } from '../handlers/s3/types.js';

export type TAllowedFolders = 'avatars' | 'frames' | 'stories';

export const fileSchema: ObjectSchema<IStoryFile> = object({
	type: string<TFileType>().default('image'),
	folder: string<TAllowedFolders>().required(),
	storyId: string().optional(),
	frameId: string().optional(),
}).required();
