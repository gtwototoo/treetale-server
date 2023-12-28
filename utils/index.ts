import type { IStoryFrame } from '../models/stories.js';

export const isDevelopment = process.env.NODE_ENV === 'development';
export const isProduction = process.env.NODE_ENV === 'production';

export const getFrameFromId = <T extends IStoryFrame>(
	frames: Array<T>,
	frameId: number,
) => {
	const frame = frames.find((frame) => frame.frameId === frameId);

	return frame;
};

export const getChoiceFromId = (frame: IStoryFrame, choiceId: number) => {
	if (!frame) return;

	const choice = frame.choices.find((choice) => choice.choiceId === choiceId);

	return choice;
};
