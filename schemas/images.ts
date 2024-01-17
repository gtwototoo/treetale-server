import { number, object, string } from 'yup';

export type TAllowedFolders = 'avatars' | 'frames' | 'stories';

export const imageSchema = object({
	folder: string<TAllowedFolders>().required(),
	storyId: number().integer(),
	frameId: number().integer(),
}).required();
