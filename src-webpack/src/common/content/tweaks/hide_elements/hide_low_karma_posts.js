/**
 * Tweaks: Hide Elements - Hide Low Karma Posts
 *
 * @name hideLowKarmaPosts
 * @description Hide posts with 0 or negative karma in feeds.
 *
 * Compatibility: RV1 (Old UI) (2005-), RV3 (New New UI) (2023-)
 */

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

export function loadHideLowKarmaPosts() {
	BROWSER_API.storage.sync.get(['hideLowKarmaPosts'], function (result) {
		if (result.hideLowKarmaPosts) hideLowKarmaPosts(true);
	});
}

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function hideLowKarmaPosts(value) {
	if (redditVersion === 'old' && value) {
		enableHideLowKarmaPostsRV1();
	} else if (redditVersion === 'newnew' && value) {
		enableHideLowKarmaPostsRV3();
	} else {
		disableHideLowKarmaPostsAll();
	}
}

// Enable Hide Low Karma Posts - RV1
function enableHideLowKarmaPostsRV1() {
	if (!document.head.querySelector('style[id="re-hide-low-karma-posts"]')) {
		const styleElement = document.createElement('style');
		styleElement.id = 're-hide-low-karma-posts';
		styleElement.textContent = `#siteTable > .thing[data-score="0"],
									#siteTable > .thing[data-score^="-"] {
										display: none !important;
									}`;
		document.head.insertBefore(styleElement, document.head.firstChild);
	}
}

// Enable Hide Low Karma Posts - RV3
function enableHideLowKarmaPostsRV3() {
	if (!document.head.querySelector('style[id="re-hide-low-karma-posts"]')) {
		const styleElement = document.createElement('style');
		styleElement.id = 're-hide-low-karma-posts';
		styleElement.textContent = `shreddit-feed article:has(> shreddit-post[score="0"]),
									shreddit-feed article:has(> shreddit-post[score^="-"]),
									shreddit-feed > shreddit-post[score="0"],
									shreddit-feed > shreddit-post[score^="-"] {
										display: none !important;
									}`;
		document.head.insertBefore(styleElement, document.head.firstChild);
	}
}

// Disable Hide Low Karma Posts - All
function disableHideLowKarmaPostsAll() {
	const dynamicStyleElements = document.head.querySelectorAll('style[id="re-hide-low-karma-posts"]');
	dynamicStyleElements.forEach((element) => {
		element.remove();
	});
}
