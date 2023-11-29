import Joi from 'joi';

export const ProgressSchema = Joi.object({
	choiceId: Joi.number().integer().required(),
});
