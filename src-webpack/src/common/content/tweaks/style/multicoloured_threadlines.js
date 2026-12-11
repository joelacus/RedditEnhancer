/**
 * Tweaks: Style - Multicoloured Thread Lines
 *
 * @name multicolouredThreadLines
 * @description Set the post page comment thread lines to different colours depending on the comment depth.
 *
 * Compatibility: RV1 (Old UI) (2005-), RV3 (New New UI) (2023-)
 */

import { registerMutationCallback } from '../../observer_manager';

// Module state
let observerCleanups = [];
let currentColours = [];
let oldRedditRescanTimer = null;

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

export function loadMulticolouredThreadLines() {
	BROWSER_API.storage.sync.get(['multicolouredThreadLines'], function (result) {
		if (result.multicolouredThreadLines === true) multicolouredThreadLines(true);
	});
}

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function multicolouredThreadLines(value, colours) {
	if (!value) {
		disableMulticolouredThreadLines();
		return;
	}

	if (redditVersion === 'newnew') {
		const routeName = document.querySelector('shreddit-app')?.getAttribute('routename');
		if (['post_page', 'comments_page'].includes(routeName)) {
			enableMulticolouredThreadLinesRV3(colours);
		} else {
			disableMulticolouredThreadLinesRV3();
		}
	} else if (redditVersion === 'old') {
		enableMulticolouredThreadLinesRV1();
	}
}

function disableMulticolouredThreadLines() {
	if (redditVersion === 'newnew') {
		disableMulticolouredThreadLinesRV3();
	} else if (redditVersion === 'old') {
		disableMulticolouredThreadLinesRV1();
	}
}

// ─── Colours ────────────────────────────────────────────────────────────────

const DEFAULT_COLOURS = ['#3D8AB4', '#813AB4', '#789B36', '#DF8A35', '#C7433C', '#C73D7B', '#51DBA6'];

function getThreadLineColours(result) {
	let colours = [...DEFAULT_COLOURS, ...DEFAULT_COLOURS];
	if (result.multicolouredThreadLinesColours) {
		colours = result.multicolouredThreadLinesColours.replaceAll(' ', '').split(',');
		colours.push(...DEFAULT_COLOURS);
	}
	return colours;
}

// ─── RV3 ────────────────────────────────────────────────────────────────────

// Enable Multicoloured Thread Lines - RV3
function enableMulticolouredThreadLinesRV3() {
	BROWSER_API.storage.sync.get(['multicolouredThreadLinesColours'], function (result) {
		// Get Colours, or set default
		const colours = getThreadLineColours(result);

		// Store current colours for mutation observer
		currentColours = colours;

		// Reset Thread Lines
		document.querySelectorAll('shreddit-comment').forEach((comment) => {
			comment.style.removeProperty('--color-tone-4');
		});

		// Select all root comments
		const elements = document.querySelectorAll('shreddit-comment-tree > section > shreddit-comment');

		// Iterate over all root comments and search for sub comments
		elements.forEach((element) => {
			element.style.setProperty('--color-tone-4', colours[0]);
			searchForSubComments(element, 1);
		});

		// Recursively search for sub comments
		function searchForSubComments(element, depth) {
			const subComments = element.querySelectorAll('shreddit-comment');
			subComments.forEach((sub_comments) => {
				// Don't set the property if it has already been set
				if (!sub_comments.style?.getPropertyValue('--color-tone-4')) {
					sub_comments.style.setProperty('--color-tone-4', colours[depth]);
					// Go deeper
					searchForSubComments(sub_comments, depth + 1);
				}
			});
		}

		// Setup observation of dynamically added comments via the central observer manager
		observerCleanups.forEach((cleanup) => cleanup());
		observerCleanups = [];

		// Observe all comment trees
		document.querySelectorAll('shreddit-comment-tree').forEach((tree) => {
			observerCleanups.push(
				registerMutationCallback(
					tree,
					(mutations) => {
						mutations.forEach((mutation) => {
							mutation.addedNodes.forEach((addedNode) => {
								if (addedNode.nodeType !== Node.ELEMENT_NODE) return;
								if (addedNode.matches('shreddit-comment')) {
									processNewComment(addedNode);
								}
								addedNode.querySelectorAll('shreddit-comment').forEach(processNewComment);
							});
						});
					},
					{ childList: true, subtree: true },
					'multicolouredThreadlines',
				),
			);
		});
	});
}

// Disable Multicoloured Thread Lines - RV3
function disableMulticolouredThreadLinesRV3() {
	document.querySelectorAll('shreddit-comment').forEach((comment) => {
		comment.style.removeProperty('--color-tone-4');
	});
	if (observerCleanups.length > 0) {
		observerCleanups.forEach((cleanup) => cleanup());
		observerCleanups = [];
	}
}

// ─── RV1 ────────────────────────────────────────────────────────────────────

// On old Reddit each comment's replies live in a `.child` element whose left
// border draws the thread line, so the border colour is set per depth.
function enableMulticolouredThreadLinesRV1() {
	BROWSER_API.storage.sync.get(['multicolouredThreadLinesColours'], function (result) {
		currentColours = getThreadLineColours(result);
		applyMulticolouredThreadLinesRV1();

		observerCleanups.forEach((cleanup) => cleanup());
		observerCleanups = [];

		const commentArea = document.querySelector('.commentarea');
		if (commentArea) {
			observerCleanups.push(
				registerMutationCallback(
					commentArea,
					() => {
						clearTimeout(oldRedditRescanTimer);
						oldRedditRescanTimer = setTimeout(applyMulticolouredThreadLinesRV1, 500);
					},
					{ childList: true, subtree: true },
					'multicolouredThreadlines',
				),
			);
		}
	});
}

function applyMulticolouredThreadLinesRV1() {
	document.querySelectorAll('.commentarea .comment').forEach((comment) => {
		const depth = getOldRedditCommentDepth(comment);
		const colour = currentColours[depth + 1] || currentColours[currentColours.length - 1];
		const child = comment.querySelector(':scope > .child');
		if (child) child.style.setProperty('border-left-color', colour, 'important');
	});
}

function getOldRedditCommentDepth(comment) {
	let depth = 0;
	let parent = comment.parentElement;
	while (parent && !parent.classList.contains('commentarea')) {
		if (parent.classList.contains('comment')) depth++;
		parent = parent.parentElement;
	}
	return depth;
}

function disableMulticolouredThreadLinesRV1() {
	clearTimeout(oldRedditRescanTimer);
	document.querySelectorAll('.commentarea .comment > .child').forEach((child) => {
		child.style.removeProperty('border-left-color');
	});
	if (observerCleanups.length > 0) {
		observerCleanups.forEach((cleanup) => cleanup());
		observerCleanups = [];
	}
}

// ─── Helper Functions ───────────────────────────────────────────────────────

function getCommentDepth(comment) {
	let depth = 0;
	let parent = comment.parentElement;
	while (parent) {
		if (parent.tagName === 'SHREDDIT-COMMENT') {
			depth++;
		} else if (parent.tagName === 'SHREDDIT-COMMENT-TREE') {
			break;
		}
		parent = parent.parentElement;
	}
	return depth;
}

function processNewComment(comment) {
	// Skip if already processed
	if (comment.style.getPropertyValue('--color-tone-4')) return;

	const depth = getCommentDepth(comment);
	comment.style.setProperty('--color-tone-4', currentColours[depth] || currentColours[currentColours.length - 1]);

	// Recursively process any existing sub-comments
	(function recurse(commentElement, currentDepth) {
		const subComments = commentElement.querySelectorAll('shreddit-comment');
		subComments.forEach((sub) => {
			if (!sub.style.getPropertyValue('--color-tone-4')) {
				sub.style.setProperty('--color-tone-4', currentColours[currentDepth] || currentColours[currentColours.length - 1]);
				recurse(sub, currentDepth + 1);
			}
		});
	})(comment, depth + 1);
}
