import { ObjectSchema, object, string } from 'yup';

import type { IStoryImage } from '../handlers/s3.js';

export type TAllowedFolders = 'avatars' | 'frames' | 'stories';

export const imageSchema: ObjectSchema<IStoryImage> = object({
	folder: string<TAllowedFolders>().required(),
	storyId: string().optional(),
	frameId: string().optional(),
}).required();
