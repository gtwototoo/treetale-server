const authHtml = (
	text: string,
	authLinkHref: string,
	buttonText: string,
	img: string,
) => `
<div style="background:#fff7ee;border-radius:16px;padding:32px"><img src="${img}" style="height:28px;width:auto;display:block"><div style="max-width:512px;text-align:left;font-size:24px;line-height:1.375;margin:auto;margin-top:24px"><div style="border-left:1px solid #fed7aa;padding:0 16px;color:#000">${text}</div><a href="${authLinkHref}" style="margin-top:24px;cursor:pointer;text-decoration:none;display:inline-block;background:#fed7aa;padding:12px 24px;border-radius:8px;border:none;font:inherit;cursor:pointer;color:#000">${buttonText}</a></div></div>`;

export default authHtml;
