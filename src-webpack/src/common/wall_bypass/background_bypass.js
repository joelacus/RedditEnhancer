// ────────────────────────────────────────────────────────────────────────────
// Wall Bypass / Background
//
// Enables/disables rv1_ua_ruleset for the optional old Reddit login-wall bypass build.
// Kept in its own module so the default build, where INCLUDE_WALL_BYPASS is false, compiles the whole feature out.
// ────────────────────────────────────────────────────────────────────────────

export function initWallBypass({ queueRulesetUpdate, getStoredRulesetState, timestamp }) {
	// Load Saved Value
	BROWSER_API.storage.sync.get(['bypassOldRedditLoginWall'], function (result) {
		if (result.bypassOldRedditLoginWall === true) {
			enableOldRedditLoginBypass();
		}
	});

	BROWSER_API.runtime.onMessage.addListener(function (request, sender, sendResponse) {
		if (typeof request.bypassOldRedditLoginWall !== 'boolean') return;
		(request.bypassOldRedditLoginWall ? enableOldRedditLoginBypass() : disableOldRedditLoginBypass()).then((enabled) => sendResponse({ ok: enabled === true })).catch(() => sendResponse({ ok: false }));
		return true;
	});

	/**
	 * Disables the rv1_ua_ruleset.
	 * Uses the queue to ensure atomic read-modify-write and prevent race conditions.
	 * @returns {Promise<boolean>} true if the ruleset is disabled.
	 */
	function disableOldRedditLoginBypass() {
		return queueRulesetUpdate(async () => {
			// Read current state from storage (source of truth)
			const { enable, disable } = await getStoredRulesetState();

			// Compute new state: remove from enable, add to disable (avoiding duplicates)
			const newEnable = enable.filter((id) => id !== 'rv1_ua_ruleset');
			const newDisable = [...new Set([...disable, 'rv1_ua_ruleset'])];

			// Persist new state and update DNR
			await BROWSER_API.storage.sync.set({ enableRulesetIds: newEnable, disableRulesetIds: newDisable });
			await BROWSER_API.declarativeNetRequest.updateEnabledRulesets({
				enableRulesetIds: newEnable,
				disableRulesetIds: newDisable,
			});
			const enabledRulesets = await BROWSER_API.declarativeNetRequest.getEnabledRulesets();
			console.log(`${timestamp()} - Remove old Reddit UA ruleset`);
			return !enabledRulesets.includes('rv1_ua_ruleset');
		});
	}

	/**
	 * Enables the rv1_ua_ruleset, which sends old.reddit.com requests with a crawler
	 * user-agent so logged-out users can still load the old UI.
	 * Uses the queue to ensure atomic read-modify-write and prevent race conditions.
	 * @returns {Promise<boolean>} true if the ruleset is enabled.
	 */
	function enableOldRedditLoginBypass() {
		return queueRulesetUpdate(async () => {
			// Read current state from storage (source of truth)
			const { enable, disable } = await getStoredRulesetState();

			// Compute new state: add to enable, remove from disable (avoiding duplicates)
			const newDisable = disable.filter((id) => id !== 'rv1_ua_ruleset');
			const newEnable = [...new Set([...enable, 'rv1_ua_ruleset'])];

			// Persist new state and update DNR
			await BROWSER_API.storage.sync.set({ enableRulesetIds: newEnable, disableRulesetIds: newDisable });
			await BROWSER_API.declarativeNetRequest.updateEnabledRulesets({
				enableRulesetIds: newEnable,
				disableRulesetIds: newDisable,
			});
			const enabledRulesets = await BROWSER_API.declarativeNetRequest.getEnabledRulesets();
			console.log(`${timestamp()} - Add old Reddit UA ruleset`);
			return enabledRulesets.includes('rv1_ua_ruleset');
		});
	}
}
