// ────────────────────────────────────────────────────────────────────────────
// Build check / No wall-bypass references in a default build
//
// Fails if a normal distribution contains any string belonging to the optional
// old Reddit login-wall bypass. Run after build-c / build-f.
// ────────────────────────────────────────────────────────────────────────────

const fs = require('fs');
const path = require('path');

const FORBIDDEN = ['FeedFetcher', 'rv1_ua_ruleset', 'bypassOldRedditLoginWall', 'BypassOldRedditLoginWall', 'OldRedditLoginWall', 're_bypass', 'reason=lor2', 'old_reddit_login_wall', 'wall_bypass'];
const TEXT_FILE = /\.(?:js|json|html|css|txt)$/i;

const target = process.argv[2];
if (!target) {
	console.error('Usage: node build/verify_no_wall_bypass.js <dist-folder>');
	process.exit(2);
}

const root = path.resolve(__dirname, '..', target);
if (!fs.existsSync(root)) {
	console.error(`Not found: ${root}`);
	process.exit(2);
}

const hits = [];

function walk(directory) {
	for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
		const file = path.join(directory, entry.name);
		if (entry.isDirectory()) {
			walk(file);
		} else if (TEXT_FILE.test(entry.name)) {
			const text = fs.readFileSync(file, 'utf8');
			for (const needle of FORBIDDEN) {
				if (text.includes(needle)) hits.push(`${path.relative(root, file)}: ${needle}`);
			}
		}
	}
}

walk(root);

if (hits.length) {
	console.error(`Wall-bypass references found in ${target}:`);
	for (const hit of hits) console.error(`  ${hit}`);
	process.exit(1);
}

console.log(`No wall-bypass references in ${target}`);
