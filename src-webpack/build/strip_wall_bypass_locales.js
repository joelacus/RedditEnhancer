// ────────────────────────────────────────────────────────────────────────────
// Build helper / Strip wall-bypass locale keys
//
// The optional wall-bypass keys are removed from messages.json in the default
// build. Used two ways:
//   - as a webpack loader, because the popup and content bundles require every
//     locale file, so stripping only the copied files would leave the strings
//     inside popup.js and content.js
//   - as a CopyPlugin transform for dist/_locales
// ────────────────────────────────────────────────────────────────────────────

const WALL_BYPASS_KEY = /^(BypassOldRedditLoginWall|OldRedditLoginWall)/;

module.exports = function stripWallBypassLocales(source) {
	if (this && typeof this.cacheable === 'function') this.cacheable();
	const text = Buffer.isBuffer(source) ? source.toString('utf8') : source;
	const messages = JSON.parse(text);
	for (const key of Object.keys(messages)) {
		if (WALL_BYPASS_KEY.test(key)) delete messages[key];
	}
	return JSON.stringify(messages, null, '\t');
};
