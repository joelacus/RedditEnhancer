// ────────────────────────────────────────────────────────────────────────────
// Build helper / Register the wall-bypass ruleset
//
// The source manifests do not register rv1_ua_ruleset. Only the optional
// wall-bypass build injects it, so a normal build can never ship it by accident.
// ────────────────────────────────────────────────────────────────────────────

module.exports = function addWallBypassManifest(content) {
	const text = Buffer.isBuffer(content) ? content.toString('utf8') : content;
	const manifest = JSON.parse(text);
	manifest.declarative_net_request.rule_resources.push({
		id: 'rv1_ua_ruleset',
		enabled: false,
		path: 'rules/rv1_ua_ruleset.json',
	});
	return JSON.stringify(manifest, null, '\t') + '\n';
};
