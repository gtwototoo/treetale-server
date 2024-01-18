import { USER_PUBLIC } from '../constants.js';
import type { IStorySchema } from '../models/stories.js';
import { usersModel, type IUser } from '../models/users.js';

export const loadUsers = async (stories: Array<IStorySchema>) => {
	return await Promise.all(
		[...new Set(stories.map(({ userId }) => userId))].map(
			async (userId: number) => {
				const author: IUser | null = await usersModel
					.findOne({
						userId: +userId,
					})
					.select(USER_PUBLIC)
					.lean();

				return author ? author : null;
			},
		),
	);
};
