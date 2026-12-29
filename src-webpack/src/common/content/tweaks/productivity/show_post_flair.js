/**
 * Tweaks: Productivity - Show Post Flair
 *
 * @name showPostFlair
 *
 * Attach post flairs to posts on feeds where Reddit omits them, such as the home, popular and news feeds.
 * RE scans the feed for post IDs, then requests the post JSON for each one and renders the flair using
 * Reddit's native flair markup. Posts whose flair is already shown by Reddit are skipped.
 *
 * Compatibility: RV3 (New New UI) (2023-)
 */

import { registerMutationCallback } from '../../observer_manager';

// Flag to halt fetching for the current page, avoided repeated requests when Reddit blocks or rate-limits them
let halted = false;

// Cache extracted flair data by post ID, and de-duplicate requests for the same post
const flairCache = new Map();
const pendingFetches = new Map();
const CACHE_LIMIT = 500;

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

export function loadShowPostFlair() {
	BROWSER_API.storage.sync.get(['showPostFlair'], function (result) {
		if (result.showPostFlair) showPostFlair(true);
	});
}

// Store cleanup function for the observer
let observerCleanup = null;

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function showPostFlair(value) {
	if (redditVersion === 'newnew' && value) {
		halted = false;

		// Attach flairs to posts that are already on the page
		document.querySelectorAll('shreddit-post').forEach(attachFlair);

		// Register with centralised observer manager
		// Clean up any existing observer first
		if (observerCleanup) {
			observerCleanup();
			observerCleanup = null;
		}
		const feed = document.querySelector('shreddit-feed');
		if (feed) {
			observerCleanup = registerMutationCallback(
				feed,
				(mutations) => {
					mutations.forEach((mutation) => {
						mutation.addedNodes.forEach((addedNode) => {
							if (addedNode.nodeType !== 1) return;
							const posts = [];
							if (addedNode.matches('shreddit-post')) posts.push(addedNode);
							addedNode.querySelectorAll('shreddit-post').forEach((post) => posts.push(post));
							if (posts.length === 0) return;
							setTimeout(() => {
								posts.forEach(attachFlair);
							}, 1000);
						});
					});
				},
				{ childList: true, subtree: true },
				'showPostFlair',
			);
		}
	} else {
		// Cleanup observer
		if (observerCleanup) {
			observerCleanup();
			observerCleanup = null;
		}
		document.querySelectorAll('.re-post-flair').forEach((flair) => flair.remove());
	}
}

// Attach post flair to post header
async function attachFlair(post) {
	if (halted) return;

	const container = post.querySelector('shreddit-post-flair');
	if (!container) return;
	// Skip posts that already show a flair, either Reddit's own or ours.
	if (container.querySelector('.re-post-flair')) return;
	if (container.textContent.trim() || container.querySelector('img')) return;

	const postID = post.getAttribute('id');
	if (!postID) return;

	let flair;
	try {
		if (flairCache.has(postID)) {
			flair = flairCache.get(postID);
		} else {
			if (!pendingFetches.has(postID)) {
				pendingFetches.set(
					postID,
					fetchFlairData(postID).finally(() => pendingFetches.delete(postID)),
				);
			}
			flair = await pendingFetches.get(postID);
			cacheFlair(postID, flair);
		}
	} catch (error) {
		// Skip only this post when Reddit failed to serve it. The other posts can still be fetched.
		if (isSinglePostFailure(error)) {
			console.warn(`[RedditEnhancer] Show Post Flair: skipped ${postID}.`, error);
			return;
		}
		// Stop for this page instead of requesting every post after a block or rate limit.
		if (!halted) {
			halted = true;
			console.warn('[RedditEnhancer] Show Post Flair: could not fetch post flair.', error);
		}
		return;
	}

	if (!flair) return;

	// Reddit may have rendered the native flair while the request was in flight.
	if (container.querySelector('.re-post-flair') || container.textContent.trim() || container.querySelector('img')) return;

	appendFlair(post, container, flair);
}

// A missing post or a server error only concerns that request. Anything else, such as
// 403, 429, a network error or a page that isn't JSON, may be a block or rate limit.
function isSinglePostFailure(error) {
	return error.status === 404 || error.status >= 500;
}

function createFetchError(message, status) {
	return Object.assign(new Error(message), { status });
}

// Cache only the small set of flair fields, not the whole post payload
function cacheFlair(postID, flair) {
	if (flairCache.size >= CACHE_LIMIT) {
		flairCache.delete(flairCache.keys().next().value);
	}
	flairCache.set(postID, flair ?? null);
}

// Fetch the post JSON and extract its flair fields
async function fetchFlairData(postID) {
	const id = postID.replace(/^t3_/, '');
	const path = `/comments/${id}.json?limit=1&raw_json=1`;

	// On www.reddit.com, fetch from the page itself so the request carries the user's Reddit cookies.
	if (location.hostname === 'www.reddit.com') {
		const response = await fetch(path, { credentials: 'include' });
		if (!response.ok) throw createFetchError(`HTTP ${response.status}`, response.status);
		const json = await response.json();
		return extractFlair(json?.[0]?.data?.children?.[0]?.data);
	}

	// Other Reddit hosts (e.g. sh.reddit.com) proxy through the background script.
	const response = await BROWSER_API.runtime.sendMessage({
		actions: [
			{
				action: 'fetchData',
				url: `https://www.reddit.com${path}`,
			},
		],
	});
	// The background script returns the HTTP status as the error text, except for 403.
	if (!response || response.error) throw createFetchError(response?.error || 'No data returned', Number(response?.error));
	return extractFlair(response?.[0]?.data?.children?.[0]?.data);
}

function extractFlair(data) {
	if (!data) return null;
	const rich = data.link_flair_richtext || [];
	const text = data.link_flair_text || '';
	if (!text && rich.length === 0) return null;
	return {
		text,
		rich,
		bg: data.link_flair_background_color || '',
		textColour: data.link_flair_text_color || '',
		subreddit: data.subreddit_name_prefixed || '',
	};
}

// Build and append the flair using Reddit's native markup
function appendFlair(post, container, flair) {
	const subreddit = flair.subreddit || post.getAttribute('subreddit-prefixed-name') || '';
	const name = flair.text;

	const a = document.createElement('a');
	a.classList.add('re-post-flair', 'no-decoration');
	if (subreddit && name) {
		a.href = `/${subreddit}/?f=flair_name%3A%22${encodeURIComponent(name)}%22`;
	}

	const span = document.createElement('span');
	span.className = 'bg-tone-4 inline-block truncate max-w-full text-12 font-normal align-text-bottom box-border px-[6px] rounded-5 leading-4 text-secondary relative top-[-0.25rem] xs:top-[-2px] my-2xs xs:mb-sm py-0';
	if (flair.bg && flair.bg !== 'transparent') {
		span.style.backgroundColor = flair.bg;
		if (flair.textColour === 'light') {
			span.classList.replace('text-secondary', 'text-global-white');
		} else if (flair.textColour === 'dark') {
			span.classList.replace('text-secondary', 'text-global-black');
		}
	} else {
		span.classList.add('border-solid', 'border', 'border-neutral-border-weak');
	}

	const content = document.createElement('div');
	content.className = 'flair-content [&_.flair-image]:align-bottom max-w-full overflow-hidden whitespace-nowrap text-ellipsis';
	content.dir = 'auto';
	content.setAttribute('aria-label', `Flair: ${name}`);

	const inner = document.createElement('div');
	inner.className = 'max-w-full overflow-hidden whitespace-nowrap text-ellipsis [--emote-size:20px]';
	inner.dir = 'auto';

	const parts = flair.rich.length > 0 ? flair.rich : [{ e: 'text', t: name }];
	for (const part of parts) {
		if (part.e === 'text') {
			const text = new DOMParser().parseFromString(part.t, 'text/html').body.textContent || part.t;
			inner.append(text);
		} else if (part.e === 'emoji') {
			const img = document.createElement('img');
			img.className = 'flair-image inline-block mb-0 object-contain';
			img.loading = 'lazy';
			img.width = 16;
			img.height = 16;
			img.src = part.u;
			img.alt = 'emoji' + part.a;
			inner.append(img);
		}
	}

	content.append(inner);
	span.append(content);
	a.append(span);
	container.append(a);
}
