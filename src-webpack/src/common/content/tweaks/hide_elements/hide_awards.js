/**
 * Tweaks: Hide Elements - Hide Awards
 *
 * @name hideAwards
 * @description Hide buttons to give awards on comments.
 *
 * Compatibility: RV3 (New New UI) (2023-)
 */

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

export function loadHideAwards() {
	BROWSER_API.storage.sync.get(['hideAwards']).then(function (result) {
		if (result.hideAwards) hideAwards(true);
	});
}

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function hideAwards(value) {
	if (redditVersion === 'newnew') {
		if (value) {
			enableHideAwardsRV3();
		} else {
			disableHideAwards();
		}
	}
}

// Enable Hide Comment Awards - RV3
function enableHideAwardsRV3() {
	if (!document.head.querySelector('style[id="re-hide-comment-awards"]')) {
		const styleElement = document.createElement('style');
		styleElement.id = 're-hide-comment-awards';
		styleElement.textContent = `shreddit-comment-action-row award-button:not([award-id]) {
										display: none !important;
									}`;
		document.head.insertBefore(styleElement, document.head.firstChild);
	}
}

// Disable Hide Comment Awards - RV3
function disableHideAwards() {
	const dynamicStyleElements = document.head.querySelectorAll('style[id="re-hide-comment-awards"]');
	dynamicStyleElements.forEach((element) => {
		element.remove();
	});
}
