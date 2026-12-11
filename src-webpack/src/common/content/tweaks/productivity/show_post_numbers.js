/**
 * Tweaks: Productivity - Show Post Numbers
 *
 * @name showPostNumbers
 * @description Display the number count of posts in feeds.
 *
 * RE scans the feed for posts and prefixes each post's credit bar with its position, resetting the count when the
 * page or view changes. Any page that renders a shreddit-feed is numbered (home, popular, news, subreddit, profile,
 * topic and custom feeds), so there is no route list to keep up to date.
 *
 * NOTE: on v3 UI, posts are dynamically loaded and replaced with a placeholder (i.e. not shreddit-post). The post
 * number track therefore may be lost if something goes wrong while the user scrolls mid-page.
 *
 * Compatibility: RV3 (New New UI) (2023-)
 */

import { registerMutationCallback } from '../../observer_manager';

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

export function loadShowPostNumbers() {
	BROWSER_API.storage.sync.get(['showPostNumbers'], function (result) {
		if (result.showPostNumbers) showPostNumbers(true);
	});
}

// Flag to prevent showPostNumbers from occasionally running when attachPostCount is still running => resetting counter
let isAttaching = false;

// Global variables to keep track of current view
let postNumber, view;

// Route + URL of the feed the counter belongs to, so SPA navigation starts a new count
let feedKey = null;

// Store cleanup function for the observer
let observerCleanup = null;

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function showPostNumbers(value) {
	if (!value) {
		teardownPostNumbers();
		return;
	}

	// Drop the previous page's observer before attaching to the current feed.
	teardownObserver();

	if (redditVersion !== 'newnew') return;

	// Post, comment, search and settings pages have no feed to number.
	const feed = document.querySelector('shreddit-feed');
	if (!feed) return;

	// Restart at 1 when the SPA loads another feed (including another subreddit, sort or view), or when
	// Reddit replaced the feed while keeping this one attached.
	const currentFeedKey = getFeedKey();
	if (currentFeedKey !== feedKey || !document.querySelector('.re-post-number')) {
		resetCounter();
	}
	feedKey = currentFeedKey;

	getCurrentView();

	// Initial pass
	attachPostCountRV3();

	// Register with centralised observer manager
	observerCleanup = registerMutationCallback(
		feed,
		() => {
			let previousView = view;
			getCurrentView();
			if (view !== previousView) {
				// A new view renders new posts, so number them from the start.
				resetCounter();
			}
			attachPostCountRV3();
		},
		{ childList: true, subtree: true },
		'showPostNumbers',
		100, // Debounce; Reddit inserts the post and then fills in its credit bar
	);
}

// Identify the feed currently shown. Reddit reuses the same components between routes, so the URL is the
// only reliable signal that the numbering should start over.
function getFeedKey() {
	const routeName = document.querySelector('shreddit-app')?.getAttribute('routename') || '';
	return `${routeName}|${location.pathname}${location.search}`;
}

function resetCounter() {
	document.querySelectorAll('.re-post-number').forEach((el) => {
		el.remove();
	});
	postNumber = 1;
}

function teardownObserver() {
	if (observerCleanup) {
		observerCleanup();
		observerCleanup = null;
	}
}

function teardownPostNumbers() {
	teardownObserver();
	resetCounter();
	feedKey = null;
}

function getCurrentView() {
	if (redditVersion === 'newnew') {
		view = document.querySelector('shreddit-post')?.getAttribute('view-type');
	}
}

function attachPostCountRV3() {
	if (isAttaching) return;
	isAttaching = true;

	try {
		document.querySelectorAll('shreddit-post').forEach((post) => {
			if (post.querySelector('.re-post-number')) return;

			// The credit bar exists in both card and compact view (span and div).
			// Posts without one yet are skipped; a later mutation retries them.
			const el = post.querySelector('[id*="feed-post-credit-bar-t3_"]');
			if (!el) return;

			const span = document.createElement('span');
			span.className = 're-post-number';
			span.textContent = `${postNumber++} •`;
			el.insertBefore(span, el.firstChild);
		});
	} finally {
		// Always reset, otherwise one missing credit bar would silently stop the numbering.
		isAttaching = false;
	}
}
