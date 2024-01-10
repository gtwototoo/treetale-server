const authHtml = (
	text: string,
	authLinkHref: string,
	buttonText: string,
	img: string,
) => `
<div style="background: #fed7aa; border-radius: 1rem; padding: 2rem">
	<img src="${img}" style="height: 2rem; width: auto; margin: auto; display: block; margin-bottom: 32px;" />
	<div
		style="
			background: white;
			border-radius: 0.75rem;
			max-width: 36rem;
			padding: 2rem;
			text-align: left;
			font-size: 1.125rem;
			line-height: 1.75rem;
			margin: auto;
		"
	>
		<div>${text}</div>
		<a
			href="${authLinkHref}"
			style="margin-top: 1.5rem; cursor: pointer; display: block"
		>
			<button
				style="
					width: 100%;
					background: #fed7aa;
					padding-left: 1.5rem;
					padding-right: 1.5rem;
					padding-top: 0.75rem;
					padding-bottom: 0.75rem;
					border-radius: 0.5rem;
					text-align: left;
					border: none;
					font: inherit;
					cursor: pointer;
					color: black;
				"
			>
				${buttonText}
			</button>
		</a>
	</div>
</div>
`;

export default authHtml;
