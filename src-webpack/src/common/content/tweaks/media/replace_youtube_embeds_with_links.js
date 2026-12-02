/**
 * Tweaks: Media - Replace YouTube Embeds With Links
 *
 * @name replaceYouTubeEmbedsWithLinks
 * @description Hide YouTube embeds in posts and show a link to the video instead.
 *
 * Compatibility: RV3 (New New UI) (2023-)
 */

import { debounce } from '../../../utilities/debounce';
import { registerMutationCallback } from '../../observer_manager';

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

export function loadReplaceYouTubeEmbedsWithLinks() {
	BROWSER_API.storage.sync.get(['replaceYouTubeEmbedsWithLinks'], function (result) {
		if (result.replaceYouTubeEmbedsWithLinks === true) replaceYouTubeEmbedsWithLinks(true);
	});
}

// Store cleanup functions for the observer, scroll event and retries
let observerCleanup = null;
let scrollCleanup = null;
let retryTimers = [];

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function replaceYouTubeEmbedsWithLinks(value) {
	if (redditVersion === 'newnew') {
		if (value) {
			// Clear any pending retries from a previous page
			retryTimers.forEach((timer) => clearTimeout(timer));
			retryTimers = [];

			// Clean up the previous page's scroll listener before adding another
			if (scrollCleanup) {
				scrollCleanup();
				scrollCleanup = null;
			}

			enableReplaceYouTubeEmbedsWithLinks();

			// Register with centralised observer manager
			// Clean up any existing observer first
			if (observerCleanup) {
				observerCleanup();
			}
			const feed = document.querySelector('shreddit-feed');
			if (feed) {
				observerCleanup = registerMutationCallback(
					feed,
					(mutations) => {
						mutations.forEach((mutation) => {
							mutation.addedNodes.forEach((addedNode) => {
								if (['TIME', 'ARTICLE', 'DIV', 'SPAN'].includes(addedNode.nodeName)) {
									setTimeout(() => {
										enableReplaceYouTubeEmbedsWithLinks();
									}, 1000);
								}
							});
						});
					},
					{ childList: true, subtree: true },
					'replaceYouTubeEmbedsWithLinks',
				);
			}

			// === Run again on page scroll ===
			// Add scroll event listener with debounce to make sure no posts have been missed
			if (feed) {
				const debouncedScrollHandler = debounce(() => {
					enableReplaceYouTubeEmbedsWithLinks();
				}, 200);

				window.addEventListener('scroll', debouncedScrollHandler);
				scrollCleanup = () => {
					window.removeEventListener('scroll', debouncedScrollHandler);
				};
			} else {
				// Post pages render the embed once, but retry briefly in case it loads late.
				retryTimers = [500, 1500, 3000].map((ms) => setTimeout(() => enableReplaceYouTubeEmbedsWithLinks(), ms));
			}
		} else {
			// Cleanup observer
			if (observerCleanup) {
				observerCleanup();
				observerCleanup = null;
			}

			// Cleanup scroll event listener
			if (scrollCleanup) {
				scrollCleanup();
				scrollCleanup = null;
			}

			// Cleanup pending retries
			retryTimers.forEach((timer) => clearTimeout(timer));
			retryTimers = [];

			disableReplaceYouTubeEmbedsWithLinks();
		}
	}
}

// Enable Replace YouTube Embeds With Links - RV3
function enableReplaceYouTubeEmbedsWithLinks() {
	// Append Stylesheet
	if (!document.head.querySelector('style[id="re-replace-youtube-embeds-with-links"]')) {
		const styleElement = document.createElement('style');
		styleElement.id = 're-replace-youtube-embeds-with-links';
		styleElement.textContent = `
			shreddit-post[data-re-youtube-link] [slot="post-media-container"] {
				display: none !important;
			}
			.re-youtube-link {
				position: relative;
				display: block;
				margin-bottom: 12px;
				z-index: 9;
			}
		`;
		document.head.insertBefore(styleElement, document.head.firstChild);
	}

	document.querySelectorAll('shreddit-embed').forEach((embed) => {
		const post = embed.closest('shreddit-post');
		if (!post || post.hasAttribute('data-re-youtube-link')) return;
		if (post.querySelector('shreddit-blurred-container')) return;
		if (!embed.closest('[slot="post-media-container"]')) return;

		const provider = embed.getAttribute('providername') || '';
		const html = embed.getAttribute('html') || '';
		if (!/youtube/i.test(provider) && !/youtube(?:-nocookie)?\.com\/embed\//.test(html)) return;

		const videoId = html.match(/youtube(?:-nocookie)?\.com\/embed\/([A-Za-z0-9_-]{11})/)?.[1];
		if (!videoId) return;

		appendYouTubeLink(post, videoId);
		post.setAttribute('data-re-youtube-link', 'true');
	});
}

// Create and Append Link
function appendYouTubeLink(post, videoId) {
	// Keep the timestamp and playlist from the original post link when present.
	const source = post.getAttribute('content-href') || post.querySelector('a[title]')?.getAttribute('href') || '';
	const timestamp = source.match(/[?&]t=([^&#]+)/)?.[1];
	const playlist = source.match(/[?&]list=([^&#]+)/)?.[1];

	let url = `https://www.youtube.com/watch?v=${videoId}`;
	if (timestamp) url += `&t=${timestamp}`;
	if (playlist) url += `&list=${playlist}`;

	// Create and Append Text Link
	const a = document.createElement('a');
	a.classList.add('re-youtube-link');
	a.href = url;
	a.target = '_blank';
	a.textContent = url;
	post.append(a);
}

// Disable Replace YouTube Embeds With Links - RV3
function disableReplaceYouTubeEmbedsWithLinks() {
	document.querySelectorAll('shreddit-post[data-re-youtube-link]').forEach((post) => {
		// Remove Text Links
		post.querySelectorAll('.re-youtube-link').forEach((link) => {
			link.remove();
		});

		// Remove "Done" Attribute
		post.removeAttribute('data-re-youtube-link');
	});

	// Remove Stylesheet
	const styleElement = document.head.querySelector('style[id="re-replace-youtube-embeds-with-links"]');
	if (styleElement) styleElement.remove();
}
