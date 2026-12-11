/**
 * Tweaks: Media - Replace Post Link Preview With Text Link
 *
 * @name replacePostLinkPreviewWithTextLink
 * @description Hide the link preview on link posts and show a simple text link instead.
 *
 * Compatibility: RV3 (New New UI) (2023-)
 */

import { debounce } from '../../../utilities/debounce';
import { registerMutationCallback } from '../../observer_manager';

const STYLE_ID = 're-replace-post-link-preview-with-text-link';

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

export function loadReplacePostLinkPreviewWithTextLink() {
	BROWSER_API.storage.sync.get(['replacePostLinkPreviewWithTextLink'], function (result) {
		if (result.replacePostLinkPreviewWithTextLink === true) replacePostLinkPreviewWithTextLink(true);
	});
}

// Store cleanup functions for the observer and scroll event
let observerCleanup = null;
let scrollCleanup = null;

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function replacePostLinkPreviewWithTextLink(value) {
	if (redditVersion !== 'newnew') return;

	if (value) {
		// Initial pass on currently loaded posts
		enableReplacePostLinkPreviewWithTextLink();

		// Run again when new posts are added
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
							if (addedNode.nodeType === Node.ELEMENT_NODE && ['TIME', 'ARTICLE', 'DIV', 'SPAN'].includes(addedNode.nodeName)) {
								setTimeout(() => {
									enableReplacePostLinkPreviewWithTextLink();
								}, 1000);
							}
						});
					});
				},
				{ childList: true, subtree: true },
				'replacePostLinkPreviewWithTextLink',
			);
		}

		// Run again on page scroll
		if (document.querySelector('shreddit-feed')) {
			const debouncedScrollHandler = debounce(() => {
				enableReplacePostLinkPreviewWithTextLink();
			}, 200);

			window.addEventListener('scroll', debouncedScrollHandler);
			scrollCleanup = () => {
				window.removeEventListener('scroll', debouncedScrollHandler);
			};
		}
	} else {
		if (observerCleanup) {
			observerCleanup();
			observerCleanup = null;
		}
		if (scrollCleanup) {
			scrollCleanup();
			scrollCleanup = null;
		}
		disableReplacePostLinkPreviewWithTextLink();
	}
}

// Enable Replace Post Link Preview With Text Link - RV3
function enableReplacePostLinkPreviewWithTextLink() {
	// Append Stylesheet
	if (!document.head.querySelector(`style[id="${STYLE_ID}"]`)) {
		const styleElement = document.createElement('style');
		styleElement.id = STYLE_ID;
		styleElement.textContent = `.re-link-preview-text {
			display: block;
			margin: 8px 0 12px;
			color: inherit;
			text-decoration: underline;
			word-break: break-all;
		}`;
		document.head.insertBefore(styleElement, document.head.firstChild);
	}

	document.querySelectorAll('shreddit-post[post-type="link"]:not([data-re-link-preview-replaced])').forEach((post) => {
		// YouTube and other embeds already have their own "Replace ... with Links" option.
		if (post.querySelector('shreddit-embed')) return;

		// Feeds show the text link already, so only the thumbnail is hidden there.
		const thumbnail = post.querySelector('[data-testid="post-thumbnail"]');

		// Post pages render the full preview card in the media container.
		const mediaContainer = post.querySelector(':scope > [slot="post-media-container"]');
		const hasPreview = !!mediaContainer && !!mediaContainer.querySelector('[data-link-preview-fixed-height-shell], [data-link-preview-cta-row], img, video');

		if (!thumbnail && !hasPreview) return;

		if (thumbnail) {
			thumbnail.setAttribute('data-re-link-preview-hidden', '');
			thumbnail.style.display = 'none';
		}

		if (hasPreview) {
			mediaContainer.setAttribute('data-re-link-preview-hidden', '');
			mediaContainer.style.display = 'none';
			const url = post.getAttribute('content-href');
			if (url) insertTextLink(post, mediaContainer, createTextLink(url));
		}

		post.setAttribute('data-re-link-preview-replaced', '');
	});
}

function insertTextLink(post, mediaContainer, link) {
	const textBodyContent = post.querySelector(':scope > [slot="text-body"] .text-neutral-content');
	const title = post.querySelector(':scope > [slot="title"]');
	if (textBodyContent) {
		textBodyContent.prepend(link);
	} else if (title) {
		title.after(link);
	} else {
		mediaContainer.after(link);
	}
}

function createTextLink(url) {
	const link = document.createElement('a');
	link.classList.add('re-link-preview-text');
	link.href = url;
	link.target = '_blank';
	link.rel = 'noopener nofollow';
	let text = url;
	try {
		const urlObj = new URL(url);
		urlObj.search = '';
		text = urlObj.toString();
	} catch (error) {
		// Keep the raw URL when it cannot be parsed.
	}
	link.textContent = text;
	return link;
}

// Disable Replace Post Link Preview With Text Link - RV3
function disableReplacePostLinkPreviewWithTextLink() {
	document.querySelectorAll('shreddit-post[data-re-link-preview-replaced]').forEach((post) => {
		post.querySelectorAll('[data-re-link-preview-hidden]').forEach((element) => {
			element.style.removeProperty('display');
			element.removeAttribute('data-re-link-preview-hidden');
		});
		post.querySelectorAll('.re-link-preview-text').forEach((link) => link.remove());
		post.removeAttribute('data-re-link-preview-replaced');
	});

	document.head.querySelectorAll(`style[id="${STYLE_ID}"]`).forEach((element) => element.remove());
}
