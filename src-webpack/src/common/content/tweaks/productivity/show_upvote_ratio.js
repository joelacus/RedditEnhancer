/**
 * Tweaks: Productivity - Show Upvote Ratio
 *
 * @name showUpvoteRatio
 * @description Show the upvote ratio of post.
 *
 * Compatibility: RV3 (New New UI) (2023-)
 */

import { registerMutationCallback } from '../../observer_manager';

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

export function loadShowUpvoteRatio() {
	BROWSER_API.storage.sync.get(['showUpvoteRatio'], function (result) {
		if (result.showUpvoteRatio) showUpvoteRatio(true);
	});
}

let feedObserverCleanup = null;
let postObserverCleanup = null;
let rescanTimer = null;

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function showUpvoteRatio(value) {
	if (redditVersion !== 'newnew') return;

	if (value) {
		processAllPosts();

		// Feeds add posts as they load; their score is not watched there.
		if (feedObserverCleanup) feedObserverCleanup();
		const feed = document.querySelector('shreddit-feed');
		if (feed) {
			feedObserverCleanup = registerMutationCallback(
				feed,
				() => {
					clearTimeout(rescanTimer);
					rescanTimer = setTimeout(processAllPosts, 500);
				},
				{ childList: true, subtree: true },
				'showUpvoteRatio',
			);
		}

		// On post pages the score changes while the page is open, so keep the counts in sync with the live score and ratio.
		const routeName = document.querySelector('shreddit-app')?.getAttribute('routename');
		if (['post_page', 'comments_page', 'profile_post_page'].includes(routeName) && !postObserverCleanup) {
			const post = document.querySelector('shreddit-post');
			if (post) {
				postObserverCleanup = registerMutationCallback(post, () => processPost(post), { attributes: true, attributeFilter: ['score', 'upvote-ratio'] }, 'showUpvoteRatio');
			}
		}
	} else {
		disableShowUpvoteRatioRV3();
	}
}

function processAllPosts() {
	document.querySelectorAll('shreddit-post').forEach((post) => processPost(post));
}

function processPost(post) {
	const ratioAttribute = post.getAttribute('upvote-ratio');
	const ratio = ratioAttribute == null ? NaN : Number(ratioAttribute);
	if (Number.isFinite(ratio) && ratio >= 0 && ratio <= 1) {
		attachRatio(post, ratio);
	}
}

// Enable Show Upvote Ratio
function attachRatio(post, upvoteRatio) {
	const upvoteRatioPercentage = Math.round(upvoteRatio * 100);
	let ratio = post.shadowRoot?.querySelector('.re-upvote-ratio');

	if (!ratio) {
		ratio = Object.assign(document.createElement('span'), {
			className: 're-upvote-ratio',
			part: 're-upvote-ratio',
		});
		post.shadowRoot?.querySelector('span[data-post-click-location="vote"] faceplate-number')?.append(ratio);
		post.classList.add('re-has-upvote-ratio');
	}

	ratio.textContent = `${upvoteRatioPercentage}%`;
	ratio.title = `${upvoteRatioPercentage}% upvoted`;
}

// Disable Show Upvote Ratio - RV3
function disableShowUpvoteRatioRV3() {
	if (feedObserverCleanup) {
		feedObserverCleanup();
		feedObserverCleanup = null;
	}
	if (postObserverCleanup) {
		postObserverCleanup();
		postObserverCleanup = null;
	}
	clearTimeout(rescanTimer);

	document.querySelectorAll('shreddit-post').forEach((post) => {
		const ratio = post.shadowRoot?.querySelector('.re-upvote-ratio');
		if (ratio) {
			post.classList.remove('re-has-upvote-ratio');
			ratio.remove();
		}
	});
}
