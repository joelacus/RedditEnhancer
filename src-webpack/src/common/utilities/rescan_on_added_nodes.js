// ────────────────────────────────────────────────────────────────────────────
// Utility / Rescan On Added Nodes
// ────────────────────────────────────────────────────────────────────────────

const DEFAULT_NODE_NAMES = ['TIME', 'ARTICLE', 'DIV', 'SPAN'];

/**
 * Creates a mutation callback for tweaks that rescan the whole feed when Reddit adds
 * something to it. A batch of posts adds hundreds of nodes, so rather than rescanning
 * once per node, the nodes share a rescan that runs `delay` ms after the first one.
 * If more were added while waiting, another rescan follows `delay` ms after the last,
 * so every node still gets the full delay to render before it is scanned.
 *
 * @param {Function} rescan - Rescans the feed. Called without arguments
 * @param {Object} [options]
 * @param {string[]} [options.nodeNames] - Names of the added nodes that need a rescan
 * @param {number} [options.delay=1000] - Milliseconds to wait for added nodes to render
 * @returns {Function} Callback to pass to registerMutationCallback
 */
export function rescanOnAddedNodes(rescan, { nodeNames = DEFAULT_NODE_NAMES, delay = 1000 } = {}) {
	let pending = false;
	let lastAdded = 0;

	function schedule(wait) {
		pending = true;
		const scheduledFor = lastAdded;
		setTimeout(() => {
			pending = false;
			if (lastAdded > scheduledFor) schedule(Math.max(0, lastAdded + delay - performance.now()));
			rescan();
		}, wait);
	}

	return (mutations) => {
		const added = mutations.some((mutation) => [...mutation.addedNodes].some((node) => nodeNames.includes(node.nodeName)));
		if (!added) return;
		lastAdded = performance.now();
		if (!pending) schedule(delay);
	};
}
