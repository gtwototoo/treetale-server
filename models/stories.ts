import mongoose, { type Document } from 'mongoose';
import { DEFAULT_COLOR, GENRES_LIST } from '../constants.js';
import type { TRGB } from '../utils/contrast.js';

export interface IStoryOffset {
	x: number;
	y: number;
}

export type TComparisonOperator = '=' | '≥' | '≤' | '>' | '<' | '≠';
export type TMathOperator = '+' | '-' | '/' | '*' | '=';

interface IOperation {
	value: string;
	variable: string;
}

export interface ILogicOperation extends IOperation {
	symbol: TComparisonOperator;
}

export interface IMathOperation extends IOperation {
	symbol: TMathOperator;
}

export interface IFrameChoice {
	choiceId: number;
	frameId?: number | null;
	asInput: boolean;
	text: string;
}

export interface IFrameModificator {
	type: 'logic' | 'math';
	choiceId?: number;
	modificatorId: number;
	variable: string | null;
	value: string | null;
	symbol: string;
}

export interface IStoryFramePublic {
	frameId: number;
	imageUrl: string | null;
	soundUrl: string | null;
	text: string;
	choices: IFrameChoice[];
}

export interface IStoryComment {
	commentId: number;
	x: number;
	y: number;
	text: string;
}

export interface IStoryFrame extends IStoryFramePublic {
	title: string;
	x: number;
	y: number;
	hidden: boolean;
	modificators: IFrameModificator[];
}

export type TAllowedVariables = 'Строка' | 'Число' | 'Логика';

export type TStoryStatus =
	| 'draft'
	| 'review'
	| 'published'
	| 'current'
	| 'archived';

export interface IStoryVars {
	name: string | null;
	expect: TAllowedVariables;
	value: string | null;
}

export interface INote {
	tags: string[];
	text: string;
}

export type TGenre = (typeof GENRES_LIST)[number];

export type TStoryFormat = 'canvas' | 'frames' | 'novella';

export interface IStorySchema {
	_id: string;
	storyId: number;
	userId: number;
	version: string;
	format: TStoryFormat;
	imageUrl: string | null;
	title: string | null;
	description: string | null;
	tags: string[];
	color: TRGB;
	genre: TGenre;
	status: TStoryStatus;
	darkTheme: boolean;
	vars: IStoryVars[];
	notes: INote[];
	frames: IStoryFrame[];
	comments: IStoryComment[];
	offset: IStoryOffset;
	zoom: number;
	likes: number[];
	created: number;
	updated: number;
	published?: number;
}

export type IDocumentStories =
	| (Document<unknown, unknown, IStorySchema> &
			IStorySchema &
			Required<{
				_id: string;
			}>)
	| null;

const storiesSchema = new mongoose.Schema<IStorySchema>({
	storyId: {
		type: Number,
		required: true,
	},
	userId: {
		type: Number,
		required: true,
	},
	version: {
		type: String,
		default: '1.0',
	},
	imageUrl: {
		type: String,
		default: null,
	},
	title: {
		type: String,
		default: null,
	},
	description: {
		type: String,
		default: null,
	},
	tags: {
		required: true,
		type: [
			{
				_id: false,
				type: String,
				required: true,
			},
		],
	},
	color: {
		type: [
			{
				_id: false,
				type: Number,
				required: true,
			},
		],
		default: DEFAULT_COLOR,
	},
	status: {
		type: String,
		default: 'draft',
	},
	format: {
		type: String,
		default: 'canvas',
	},
	genre: {
		type: String,
		default: 'adventure',
	},
	darkTheme: {
		type: Boolean,
	},
	notes: {
		required: true,
		type: [
			{
				_id: false,
				text: {
					type: String,
					default: null,
				},
				tags: {
					type: [
						{
							_id: false,
							type: String,
							required: true,
						},
					],
					default: [],
				},
			},
		],
	},
	vars: [
		{
			_id: false,
			name: {
				type: String,
				default: null,
			},
			expect: {
				type: String,
				required: true,
			},
			value: {
				type: String,
				default: null,
			},
		},
	],
	comments: [
		{
			_id: false,
			commentId: {
				type: Number,
				required: true,
			},
			x: {
				type: Number,
				default: 0,
			},
			y: {
				type: Number,
				default: 0,
			},
			text: {
				type: String,
				default: '',
			},
		},
	],
	frames: [
		{
			_id: false,
			frameId: {
				type: Number,
				required: true,
			},
			modificators: [
				{
					_id: false,
					type: {
						type: String,
						default: 'logic',
					},
					modificatorId: {
						type: Number,
						required: true,
					},
					choiceId: {
						type: Number,
						default: null,
					},
					variable: {
						type: String,
						default: null,
					},
					value: {
						type: String,
						default: null,
					},
					symbol: {
						type: String,
						default: null,
					},
				},
			],
			imageUrl: {
				type: String,
				default: null,
			},
			soundUrl: {
				type: String,
				default: null,
			},
			title: {
				type: String,
				default: '',
			},
			text: {
				type: String,
				default: '',
			},
			x: {
				type: Number,
				default: 0,
			},
			y: {
				type: Number,
				default: 0,
			},
			hidden: {
				type: Boolean,
				default: false,
			},
			choices: [
				{
					_id: false,
					choiceId: {
						type: Number,
						required: true,
					},
					asInput: {
						type: Boolean,
						default: false,
					},
					inputText: {
						type: String,
						default: '',
					},
					frameId: {
						type: Number,
						default: null,
					},
					text: {
						type: String,
						default: '',
					},
				},
			],
		},
	],
	offset: {
		x: {
			type: Number,
			default: 0,
		},
		y: {
			type: Number,
			default: 0,
		},
	},
	zoom: {
		type: Number,
		default: 100,
	},
	likes: [
		{
			_id: false,
			type: Number,
			required: true,
		},
	],
	created: {
		type: Number,
		default: Date.now,
	},
	updated: {
		type: Number,
		default: Date.now,
	},
	published: {
		type: Number,
		default: Date.now,
	},
});

export const storiesModel = mongoose.model<IStorySchema>(
	'stories',
	storiesSchema,
);

// export const storiesModel = mongoose.model<IStorySchema>(
// 	'stories',
// 	new mongoose.Schema<IStorySchema>({
// 		storyId: {
// 			type: Number,
// 			required: true,
// 		},
// 		userId: {
// 			type: Number,
// 			required: true,
// 		},
// 		version: {
// 			type: String,
// 			default: '1.0',
// 		},
// 		status: {
// 			type: String,
// 			default: 'draft',
// 		},
// 		info: {
// 			imageUrl: {
// 				type: String,
// 				default: null,
// 			},
// 			title: {
// 				type: String,
// 				default: null,
// 			},
// 			description: {
// 				type: String,
// 				default: null,
// 			},
// 			tags: {
// 				type: [
// 					{
// 						_id: false,
// 						type: String,
// 						required: true,
// 					},
// 				],
// 			},
// 			color: {
// 				type: [
// 					{
// 						_id: false,
// 						type: Number,
// 						required: true,
// 					},
// 				],
// 				default: DEFAULT_COLOR,
// 			},
// 			genre: {
// 				type: String,
// 				default: 'adventure',
// 			},
// 		}
// 		darkTheme: {
// 			type: Boolean,
// 		},
// 		notes: [
// 			{
// 				_id: false,
// 				text: {
// 					type: String,
// 					default: null,
// 				},
// 				tags: {
// 					type: [
// 						{
// 							_id: false,
// 							type: String,
// 							required: true,
// 						},
// 					],
// 					default: [],
// 				},
// 			},
// 		],
// 		vars: [
// 			{
// 				_id: false,
// 				name: {
// 					type: String,
// 					default: null,
// 				},
// 				expect: {
// 					type: String,
// 					required: true,
// 				},
// 				value: {
// 					type: String,
// 					default: null,
// 				},
// 			},
// 		],
// 		frames: [
// 			{
// 				_id: false,
// 				frameId: {
// 					type: Number,
// 					required: true,
// 				},
// 				imageUrl: {
// 					type: String,
// 					default: null,
// 				},
// 				title: {
// 					type: String,
// 					default: null,
// 				},
// 				text: {
// 					type: String,
// 					default: null,
// 				},
// 				x: {
// 					type: Number,
// 					default: 0,
// 				},
// 				y: {
// 					type: Number,
// 					default: 0,
// 				},
// 				hidden: {
// 					type: Boolean,
// 					default: false,
// 				},
// 				choices: [
// 					{
// 						_id: false,
// 						choiceId: {
// 							type: Number,
// 							required: true,
// 						},
// 						logicOperations: [
// 							{
// 								_id: false,
// 								variable: {
// 									type: String,
// 									default: null,
// 								},
// 								value: {
// 									type: String,
// 									default: null,
// 								},
// 								symbol: {
// 									type: String,
// 									default: null,
// 								},
// 							},
// 						],
// 						mathOperations: [
// 							{
// 								_id: false,
// 								variable: {
// 									type: String,
// 									default: null,
// 								},
// 								value: {
// 									type: String,
// 									default: null,
// 								},
// 								symbol: {
// 									type: String,
// 									default: null,
// 								},
// 							},
// 						],
// 						frameId: {
// 							type: Number,
// 							default: null,
// 						},
// 						text: {
// 							type: String,
// 							default: null,
// 						},
// 					},
// 				],
// 			},
// 		],
// 		offset: {
// 			x: {
// 				type: Number,
// 				default: 0,
// 			},
// 			y: {
// 				type: Number,
// 				default: 0,
// 			},
// 		},
// 		zoom: {
// 			type: Number,
// 			default: 100,
// 		},
// 		likes: [
// 			{
// 				_id: false,
// 				type: Number,
// 				required: true,
// 			},
// 		],
// 		created: {
// 			type: Number,
// 			default: Date.now,
// 		},
// 	}),
// );
