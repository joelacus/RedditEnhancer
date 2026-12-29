/**
 * Tweaks: Hide Elements - Hide Repost Button
 *
 * @name hideRepostButton
 * @description Hide the repost button on posts.
 *
 * Compatibility: RV3 (New New UI) (2023-)
 */
import { registerMutationCallback, unregisterMutationCallback } from '../../observer_manager';
import { rescanOnAddedNodes } from '../../../utilities/rescan_on_added_nodes';

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

export function loadHideRepostButton() {
	BROWSER_API.storage.sync.get(['hideRepostButton']).then(function (result) {
		if (result.hideRepostButton) hideRepostButton(true);
	});
}

// Store cleanup function for the observer
let postObserverCleanup = null;

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function hideRepostButton(value) {
	if (value && redditVersion === 'newnew') {
		// Add a CSS class which lets RE_styles.css know to hide award-button in comments
		document.documentElement.classList.add('re-hide-repost-button');

		// Initially remove repost buttons from existing posts
		document.querySelectorAll('shreddit-post').forEach((post) => {
			toggleHideRepostButton(post, true);
		});

		// Observe the feed for new posts and remove their award buttons
		const feed = document.querySelector('shreddit-feed');
		if (feed) {
			postObserverCleanup = registerMutationCallback(
				feed,
				rescanOnAddedNodes(
					() => {
						const feed = document.querySelector('shreddit-feed');
						feed.querySelectorAll('shreddit-post').forEach((post) => {
							toggleHideRepostButton(post, true);
						});
					},
					{ nodeNames: ['TIME', 'ARTICLE', 'DIV', 'SPAN', 'FACEPLATE-PARTIAL', 'FACEPLATE-LOADER', 'SHREDDIT-COMMENT'] },
				),
				{ childList: true },
				'hideRepostButton',
			);
		}
	} else {
		if (postObserverCleanup) {
			postObserverCleanup();
			postObserverCleanup = null;
		}

		document.querySelectorAll('shreddit-post').forEach((post) => {
			toggleHideRepostButton(post, false);
		});
	}
}

function toggleHideRepostButton(post, hidden) {
	const button = post.querySelector('[slot="repost-button"]') || post.shadowRoot.querySelector('[slot="repost-button"]') || post.shadowRoot.querySelector('slot[name="repost-button"]');
	if (button) button.style.display = hidden === true ? 'none' : '';
}
