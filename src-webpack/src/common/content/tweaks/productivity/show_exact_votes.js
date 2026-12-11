/**
 * Tweaks: Productivity - Show Exact Votes
 *
 * @name showExactVotes
 * @description Show the estimated upvote and downvote counts around the post score.
 *
 * Compatibility: RV3 (New New UI) (2023-)
 */

import i18next from 'i18next';
import { registerMutationCallback } from '../../observer_manager';
import { parseHtmlString } from '../../../utilities/parse_html_string';

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

export function loadShowExactVotes() {
	BROWSER_API.storage.sync.get(['showExactVotes'], function (result) {
		if (result.showExactVotes === true) showExactVotes(true);
	});
}

let feedObserverCleanup = null;
let postObserverCleanup = null;
let rescanTimer = null;

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function showExactVotes(value) {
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
				'showExactVotes',
			);
		}

		// On post pages the score changes while the page is open, so keep the counts in sync with the live score and ratio.
		const routeName = document.querySelector('shreddit-app')?.getAttribute('routename');
		if (['post_page', 'comments_page', 'profile_post_page'].includes(routeName) && !postObserverCleanup) {
			const post = document.querySelector('shreddit-post');
			if (post) {
				postObserverCleanup = registerMutationCallback(post, () => processPost(post), { attributes: true, attributeFilter: ['score', 'upvote-ratio'] }, 'showExactVotes');
			}
		}
	} else {
		disableShowExactVotes();
	}
}

// ─── Posts ──────────────────────────────────────────────────────────────────

function processAllPosts() {
	document.querySelectorAll('shreddit-post').forEach((post) => processPost(post));
}

const UP_ARROW = '<svg aria-hidden="true" fill="currentColor" height="11" viewBox="0 0 20 20" width="11" xmlns="http://www.w3.org/2000/svg"><path d="M10 3.5 17 14H3z"></path></svg>';
const DOWN_ARROW = '<svg aria-hidden="true" fill="currentColor" height="11" viewBox="0 0 20 20" width="11" xmlns="http://www.w3.org/2000/svg"><path d="M10 16.5 3 6h14z"></path></svg>';

function processPost(post) {
	const voteGroup = post.shadowRoot?.querySelector('span[data-post-click-location="vote"]');
	const numberEl = voteGroup?.querySelector('faceplate-number[number]');
	if (!voteGroup || !numberEl) return;

	const score = Number(post.getAttribute('score') ?? numberEl.getAttribute('number'));
	const ratio = Number(post.getAttribute('upvote-ratio'));
	const counts = estimateVotes(score, ratio);

	if (!counts) {
		removeCounts(voteGroup, numberEl);
		post.removeAttribute('data-re-exact-votes');
		return;
	}

	const numberWrap = numberEl.parentElement;
	let upCount = voteGroup.querySelector('.re-upvote-count');
	let downCount = voteGroup.querySelector('.re-downvote-count');
	if (!upCount) {
		upCount = createCountElement('re-upvote-count', UP_ARROW);
		numberWrap.before(upCount);
	}
	if (!downCount) {
		downCount = createCountElement('re-downvote-count', DOWN_ARROW);
		numberWrap.after(downCount);
	}

	const tooltip = i18next.t('ShowExactVotesTooltip.message');
	upCount.querySelector('.re-vote-value').textContent = formatCount(counts.up);
	downCount.querySelector('.re-vote-value').textContent = formatCount(counts.down);
	upCount.title = tooltip;
	downCount.title = tooltip;
	// Show the exact score instead of the abbreviated "7.4K".
	numberEl.removeAttribute('pretty');
	post.setAttribute('data-re-exact-votes', '');

	if (!post.classList.contains('re-has-exact-votes')) {
		post.classList.add('re-has-exact-votes');
	}
}

function createCountElement(className, arrow) {
	const element = document.createElement('span');
	element.className = className;
	element.style.cssText = 'display:inline-flex;align-items:center;gap:1px;font-size:11px;font-weight:normal;opacity:0.75;margin:4px 2px;white-space:nowrap;';
	const value = document.createElement('span');
	value.className = 're-vote-value';
	element.append(value, parseHtmlString(arrow));
	return element;
}

// X = upvotes, Y = downvotes, S = score, and R = upvote ratio.
// X - Y = S and X / (X + Y) = R give X = S*R / (2R - 1) and Y = X - S.
// The ratio is assumed to be rounded to 2 d.p., so a ±0.005 range is also returned.

// Below this ratio the estimate explodes (the formula divides by 2R - 1), so the counts are not shown at all.
const MIN_UPVOTE_RATIO = 0.55;

function estimateVotes(score, ratio) {
	if (!Number.isFinite(score) || !Number.isFinite(ratio)) return null;
	if (score <= 0 || ratio < MIN_UPVOTE_RATIO || ratio > 1) return null;

	const upFor = (r) => (score * r) / (2 * r - 1);

	// Round up only, so that up - down always equals score.
	const up = Math.round(upFor(ratio));

	// upFor falls as r rises, so the higher ratio gives the lower bound.
	const upMin = Math.round(upFor(Math.min(ratio + 0.005, 1)));
	const upMax = Math.round(upFor(ratio - 0.005));

	return {
		up,
		down: up - score,
		upRange: [upMin, upMax],
		downRange: [upMin - score, upMax - score],
	};
}

function formatCount(value) {
	const count = Math.round(value);
	if (count < 10000) return String(count);
	if (count < 1000000) return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}K`;
	return `${(count / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
}

function removeCounts(voteGroup, numberEl) {
	voteGroup?.querySelectorAll('.re-upvote-count, .re-downvote-count').forEach((element) => element.remove());
	if (numberEl && !numberEl.hasAttribute('pretty')) numberEl.setAttribute('pretty', '');
}

// ─── Disable ────────────────────────────────────────────────────────────────

function disableShowExactVotes() {
	if (feedObserverCleanup) {
		feedObserverCleanup();
		feedObserverCleanup = null;
	}
	if (postObserverCleanup) {
		postObserverCleanup();
		postObserverCleanup = null;
	}
	clearTimeout(rescanTimer);

	document.querySelectorAll('shreddit-post[data-re-exact-votes]').forEach((post) => {
		const voteGroup = post.shadowRoot?.querySelector('span[data-post-click-location="vote"]');
		removeCounts(voteGroup, voteGroup?.querySelector('faceplate-number[number]'));
		post.removeAttribute('data-re-exact-votes');
	});

	document.querySelectorAll('.re-has-exact-votes').forEach((post) => {
		post.classList.remove('re-has-exact-votes');
	});
}
