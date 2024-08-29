import type { TAllowedFolders } from '../../schemas/files.js';

export type TFileType = 'image' | 'sound';

export interface IStoryFile {
	storyId?: string;
	frameId?: string;
	folder: TAllowedFolders;
	type: TFileType;
}
