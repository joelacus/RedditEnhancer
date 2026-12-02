/**
 * Tweaks: Productivity - Better Comment Box
 *
 * @name betterCommentBox
 * @description Automatically show formatting options when commenting, add the Ctrl/Cmd + Enter shortcut to submit comments,
 *              and expose the Markdown composer textarea to the extension's font and theme settings.
 *
 * ResizeObserver is used to watch for resizes in the comment tree, which expands as new comments are added.
 *
 * Compatibility: RV3 (New New UI) (2023-)
 */

import { showBannerMessage } from '../../banner_message';
import { waitForAddedNode } from '../../../content_first/functions/tweak_loaders/main_observer';

// ─── State ───────────────────────────────────────────────────────────────────

let enabled = false;

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

export function loadBetterCommentBox() {
	BROWSER_API.storage.sync.get(['betterCommentBox'], function (result) {
		if (result.betterCommentBox) betterCommentBox(true);
	});
}

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function betterCommentBox(value) {
	if (redditVersion !== 'newnew') return;

	// Stop processing composers and stop watching the comment tree.
	if (!value) {
		enabled = false;
		observer.disconnect();
		disconnectComposerObservers();
		document.querySelectorAll('shreddit-composer, shreddit-simple-composer').forEach(function (composer) {
			composer.shadowRoot?.querySelector('reddit-rte')?.removeAttribute('re-showFormatting');
		});
		document.querySelectorAll('shreddit-simple-composer').forEach(function (composer) {
			composer.removeAttribute('re-showFormatting');
		});
		return;
	}

	if (!window.location.pathname.includes('/comments/')) {
		enabled = false;
		observer.disconnect();
		disconnectComposerObservers();
		return;
	}

	enabled = true;
	observer.disconnect();

	// Process all shreddit composers
	document.querySelectorAll('shreddit-composer, shreddit-simple-composer').forEach(processComposer);

	// Attach event listeners to reply buttons
	document.querySelectorAll('[slot="comment-reply"]').forEach(attachReplyButtonListener);

	// Observe shreddit-comment-tree for dynamic changes
	const commentTree = document.querySelector('shreddit-comment-tree');
	if (commentTree) observeCommentTree(commentTree);
	else waitForCommentTree();
}

// ─── Observe The Comment Tree ───────────────────────────────────────────────

function waitForCommentTree() {
	waitForAddedNode({
		query: 'shreddit-comment-tree',
		parent: document.body,
		recursive: true,
		done: function (commentTree) {
			if (enabled && commentTree?.isConnected) observeCommentTree(commentTree);
		},
	});
}

function observeCommentTree(commentTree) {
	observer.observe(commentTree);
	commentTree.querySelectorAll('shreddit-composer, shreddit-simple-composer').forEach(processComposer);
	commentTree.querySelectorAll('[slot="comment-reply"]').forEach(attachReplyButtonListener);
}

// ─── Process A Comment Box ──────────────────────────────────────────────────

function processComposer(composer) {
	if (!enabled || !composer.isConnected) return;

	attachSubmitShortcut(composer);
	attachComposerObserver(composer);

	if (composer.tagName === 'SHREDDIT-SIMPLE-COMPOSER' && !composer.getAttribute('re-showFormatting')) {
		const border = composer.shadowRoot?.querySelector('.border');
		const textarea = composer.shadowRoot?.querySelector('div[contenteditable]');

		if (border) {
			border.classList.remove('rounded-5', 'focus-within:border-neutral-border-strong');
			border.classList.replace('border-neutral-border', 'border-neutral-border-weak');
		}
		if (textarea) {
			textarea.classList.replace('text-16', 'text-14');
			textarea.classList.add('py-2xs');
			textarea.classList.remove('rounded-tl-[1.25rem]', 'rounded-tr-[1.25rem]', 'py-sm');
		}
		composer.removeAttribute('placeholder');
		composer.setAttribute('re-showFormatting', '');
	}

	const rteComposer = composer.shadowRoot?.querySelector('reddit-rte');
	if (rteComposer && !rteComposer.getAttribute('re-showFormatting')) {
		rteComposer.shadowRoot?.querySelector('rte-toolbar.toolbar-top-responsive')?.classList.remove('hidden');
		rteComposer.setAttribute('re-showFormatting', '');
	}

	const mdComposer = composer.shadowRoot?.querySelector('shreddit-markdown-composer');
	if (mdComposer) {
		mdComposer.setAttribute('exportparts', addExportPart(mdComposer.getAttribute('exportparts'), 'md-inner'));

		const textarea = mdComposer.shadowRoot?.querySelector('div.textarea-container textarea');
		if (textarea) textarea.setAttribute('part', addPart(textarea.getAttribute('part'), 'md-inner'));
	}
}

// ─── Ctrl/Cmd + Enter To Submit ─────────────────────────────────────────────

function attachSubmitShortcut(composer) {
	if (composer.getAttribute('re-submit-shortcut')) return;
	composer.setAttribute('re-submit-shortcut', '');
	composer.addEventListener('keydown', handleSubmitShortcut, true);
}

function handleSubmitShortcut(e) {
	if (!enabled || e.key !== 'Enter' || (!e.ctrlKey && !e.metaKey)) return;

	const submitButton = e.currentTarget.querySelector('button[type="submit"]') ?? e.currentTarget.shadowRoot?.querySelector('button[type="submit"]');
	if (!submitButton || submitButton.disabled || submitButton.getAttribute('aria-disabled') === 'true') return;

	e.preventDefault();
	submitButton.click();
	showBannerMessage('info', 'Submitting comment...');
}

// ─── Reprocess The Composer When The Editor Changes ─────────────────────────
// The Markdown composer is created after the "Switch to Markdown" click, so a
// fixed delay can run before it exists. Watching the composer's shadow tree
// catches the editor swap whenever it happens.

const composerObservers = new Set();

function attachComposerObserver(composer) {
	if (composer.getAttribute('re-observe')) return;

	const root = composer.shadowRoot;
	if (!root) return;
	composer.setAttribute('re-observe', '');

	let timer;
	const observer = new MutationObserver(function () {
		if (!enabled) return;

		clearTimeout(timer);
		timer = setTimeout(function () {
			if (!composer.isConnected) {
				observer.disconnect();
				composerObservers.delete(observer);
				return;
			}
			processComposer(composer);
		}, 100);
	});

	observer.observe(root, { childList: true, subtree: true });
	composerObservers.add(observer);
}

function disconnectComposerObservers() {
	composerObservers.forEach(function (observer) {
		observer.disconnect();
	});
	composerObservers.clear();
	document.querySelectorAll('shreddit-composer').forEach(function (composer) {
		composer.removeAttribute('re-observe');
	});
}

// ─── Markdown Composer Parts ────────────────────────────────────────────────

function addExportPart(value, part) {
	const parts = (value || '')
		.split(',')
		.map((item) => item.trim())
		.filter(Boolean);
	if (!parts.includes(part)) parts.push(part);
	return parts.join(',');
}

function addPart(value, part) {
	const parts = (value || '').split(/\s+/).filter(Boolean);
	if (!parts.includes(part)) parts.push(part);
	return parts.join(' ');
}

// ─── Reply Buttons ──────────────────────────────────────────────────────────

function attachReplyButtonListener(btn) {
	if (!btn || btn.getAttribute('re-showFormatting')) return;
	btn.setAttribute('re-showFormatting', '');
	btn.addEventListener('click', handleReplyClick);
}

const handleReplyClick = (e) => {
	if (!enabled) return;

	setTimeout(() => {
		if (!enabled) return;

		const composer = e.target.closest('shreddit-comment-action-row')?.querySelector('[bundlename="comment_composer"] shreddit-composer');
		if (composer) processComposer(composer);

		setTimeout(() => composer?.querySelector('div')?.focus(), 100);
	}, 100);
};

// ─── Observer ───────────────────────────────────────────────────────────────

const observer = new ResizeObserver(function (entries) {
	if (!enabled) return;

	entries.forEach(function (entry) {
		if (entry.target.nodeName === 'SHREDDIT-COMMENT-TREE') {
			entry.target.querySelectorAll('shreddit-composer, shreddit-simple-composer').forEach(processComposer);
			entry.target.querySelectorAll('[slot="comment-reply"]').forEach(attachReplyButtonListener);
		}
	});
});
