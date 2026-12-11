/**
 * Tweaks: Productivity - Always Show Comment Options
 *
 * @name alwaysShowCommentOptions
 * @description Move the comment options from the overflow menu to the action bar.
 *
 * Compatibility: RV3 (New New UI) (2023-)
 */

import i18next from 'i18next';
import { debounce } from '../../../utilities/debounce';
import { showToast } from '../../../utilities/toast_notification';

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

const defaultOverflowButtons = ['award', 'share', 'save', 'report', 'follow', 'edit', 'delete', 'brand-affiliate', 'reply-notifications'];

let hideCommentBtnIcons = false;
let overflowButtons = [...defaultOverflowButtons];
let otherButtons = [];

// Move the overflow menu buttons to the action row
const menuActions = [
	{
		name: 'save',
		slot: 'comment-save',
		selector: '.save-comment-menu-button > div',
	},
	{
		name: 'follow',
		slot: 'comment-follow',
		selector: '.follow-comment-menu-button > div',
	},
	{
		name: 'report',
		slot: 'comment-report',
		selector: 'faceplate-tracker[noun="report"] li div',
	},
	{
		name: 'edit',
		slot: 'comment-edit',
		selector: 'faceplate-tracker[noun="edit"] li div',
	},
	{
		name: 'delete',
		slot: 'comment-delete',
		selector: 'faceplate-tracker[noun="delete"] li div',
	},
	{
		name: 'brand-affiliate',
		slot: 'comment-brand-affiliate',
		selector: '.brand-affiliate-menu-button > div',
	},
	{
		name: 'reply-notifications',
		slot: 'comment-send-replies',
		selector: 'faceplate-tracker[noun^="overflow_send_replies_"] li div',
	},
];

export function loadAlwaysShowCommentOptions() {
	BROWSER_API.storage.sync.get(['alwaysShowCommentOptions', 'hideCommentAwardOption', 'hideCommentShareOption', 'hideCommentSaveOption', 'hideCommentReportOption', 'hideCommentFollowOption', 'hideCommentEditOption', 'hideCommentDeleteOption', 'hideCommentBrandAffiliateOption', 'hideCommentReplyNotificationsOption', 'removeCommentButtonIcons'], function (result) {
		if (result.alwaysShowCommentOptions === true) {
			hideCommentBtnIcons = result.removeCommentButtonIcons === true;
			overflowButtons = [...defaultOverflowButtons];
			otherButtons = [];
			if (result.hideCommentAwardOption === true && !otherButtons.includes('award')) otherButtons.push('award');
			if (result.hideCommentShareOption === true && !otherButtons.includes('share')) otherButtons.push('share');
			if (result.hideCommentSaveOption === true) overflowButtons = overflowButtons.filter((action) => action !== 'save');
			if (result.hideCommentReportOption === true) overflowButtons = overflowButtons.filter((action) => action !== 'report');
			if (result.hideCommentFollowOption === true) overflowButtons = overflowButtons.filter((action) => action !== 'follow');
			if (result.hideCommentEditOption === true) overflowButtons = overflowButtons.filter((action) => action !== 'edit');
			if (result.hideCommentDeleteOption === true) overflowButtons = overflowButtons.filter((action) => action !== 'delete');
			if (result.hideCommentBrandAffiliateOption === true) overflowButtons = overflowButtons.filter((action) => action !== 'brand-affiliate');
			if (result.hideCommentReplyNotificationsOption === true) overflowButtons = overflowButtons.filter((action) => action !== 'reply-notifications');
			alwaysShowCommentOptions(true);
		}
	});
}

// Store cleanup function for the scroll event
let commentsScrollCleanup = null;

// Invalidates pending retries when the feature is reloaded or disabled.
let attachRetryToken = 0;

// Rows attached in the current batch, re-checked once the menu has had time to
// render late items.
const pendingMenuChecks = new Set();
const recheckCommentMenus = debounce(() => {
	pendingMenuChecks.forEach((commentActionRow) => {
		if (commentActionRow.isConnected) refreshCommentMenu(commentActionRow);
	});
	pendingMenuChecks.clear();
}, 1000);

// Some menus only render (some of) their items once the comment is in view, so
// retry a few times even when the page is not scrolled.
function scheduleAttachRetries(token) {
	[1000, 3000, 6000, 10000].forEach((delay) => {
		setTimeout(() => {
			if (token !== attachRetryToken) return;
			document.querySelectorAll('shreddit-comment-action-row').forEach(attachOrRefreshCommentRow);
		}, delay);
	});
}

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function alwaysShowCommentOptions(value) {
	const routeName = document.querySelector('shreddit-app')?.getAttribute('routename');
	const feedRoutes = ['post_page', 'comments_page'];
	if (redditVersion === 'newnew' && value && feedRoutes.includes(routeName)) {
		// Attach menu options to comment action rows already present on the page
		document.querySelectorAll('shreddit-comment-action-row').forEach(attachCommentMenu);

		// Retry rows whose menu rendered after the first pass
		const token = ++attachRetryToken;
		scheduleAttachRetries(token);

		// Clean up any existing scroll events first
		if (commentsScrollCleanup) {
			commentsScrollCleanup();
		}

		// Comments are added as the page scrolls on both post and single comment pages.
		const debouncedScrollHandler = debounce(() => {
			document.querySelectorAll('shreddit-comment-action-row:not(.re-comment-options-attached)').forEach(attachCommentMenu);
		}, 100);

		window.addEventListener('scroll', debouncedScrollHandler);
		commentsScrollCleanup = () => {
			window.removeEventListener('scroll', debouncedScrollHandler);
		};
	} else {
		// Cancel pending retries and clean up the scroll event listener
		attachRetryToken++;
		if (commentsScrollCleanup) {
			commentsScrollCleanup();
			commentsScrollCleanup = null;
		}
		showToast('warn', `${i18next.t('PleaseRefreshThePage.message')}`, { noTimeout: true });
	}
}

function attachOrRefreshCommentRow(commentActionRow) {
	if (commentActionRow.classList.contains('re-comment-options-attached')) {
		refreshCommentMenu(commentActionRow);
	} else {
		attachCommentMenu(commentActionRow);
	}
}

function attachCommentMenu(commentActionRow) {
	if (commentActionRow.classList.contains('re-comment-options-attached')) return;

	// Check for all necessary elements
	const overflowMenuContainer = commentActionRow.querySelector('shreddit-overflow-menu');
	if (!overflowMenuContainer) return;
	const overflowSlot = commentActionRow.shadowRoot?.querySelector('slot[name="overflow"]');
	const overflowMenu = overflowMenuContainer.shadowRoot?.querySelector('faceplate-dropdown-menu, faceplate-bottom-sheet, faceplate-menu');
	if (!overflowSlot || !overflowMenu) return;

	// Don't attach before Reddit has rendered the menu: the row would be marked
	// as attached with nothing moved and would never be retried. An existing but
	// empty menu is still ready, so its orphaned trigger can be hidden.
	const menuReady = overflowMenu.children.length > 0 || !!overflowMenuContainer.querySelector('[slot="devvit-context-actions"]');
	if (!menuReady) return;

	commentActionRow.classList.add('overflow-y-hidden');
	overflowMenuContainer.removeAttribute('should-use-bottom-sheet');
	overflowMenuContainer.setAttribute('slot', 'comment-overflow-menu');
	overflowMenuContainer.style.flexShrink = '0';

	// Initialise the shadow DOM slots for the buttons, appending after the overflow slot
	if (!commentActionRow.shadowRoot.querySelector('slot[name="comment-save"]')) {
		['overflow-menu', 'send-replies', 'brand-affiliate', 'delete', 'edit', 'follow', 'report', 'save', 'share-as-post', 'share'].forEach(function (action) {
			const slot = document.createElement('slot');
			slot.name = `comment-${action}`;
			overflowSlot.insertAdjacentElement('afterend', slot);
		});
	}

	// Move the buttons that have rendered, then set the trigger visibility.
	moveMenuButtons(commentActionRow, overflowMenuContainer, overflowMenu);
	updateOverflowTrigger(commentActionRow);

	// Let the action bar wrap instead of scrolling horizontally when it overflows.
	const actionsBar = commentActionRow.shadowRoot.querySelector('.comment-actions');
	const actionsInner = actionsBar?.querySelector(':scope > div');
	if (actionsBar) {
		actionsBar.style.maxHeight = 'none';
		actionsBar.style.height = 'auto';
	}
	if (actionsInner) {
		actionsInner.style.flexWrap = 'wrap';
		actionsInner.style.maxHeight = 'none';
		actionsInner.style.rowGap = '4px';
	}

	// Hide other buttons in the action bar
	otherButtons.forEach((name) => {
		if (name === 'award') {
			document.querySelectorAll('award-button').forEach((el) => {
				el.style.display = 'none';
			});
		} else if (name === 'share') {
			document.querySelectorAll('shreddit-comment-share-button').forEach((el) => {
				el.style.display = 'none';
			});
		}
	});

	// Stylise the current options on screen: reply, share, award, insight
	const commentBtn = commentActionRow.querySelector('faceplate-tracker[noun="reply_comment"] button, faceplate-tracker[noun="reply"] a');
	if (commentBtn) {
		commentBtn.setAttribute('style', 'height:initial;font-weight:600;');
		commentBtn.classList.replace('px-sm', 'p-2xs');
	}

	const shareBtnContainer = commentActionRow.querySelector('shreddit-comment-share-button');
	shareBtnContainer?.classList.remove('hidden');

	const shareBtn = shareBtnContainer && commentActionRow.getAttribute('telemetry-source') === 'profile' ? shareBtnContainer.shadowRoot.querySelector('button') : shareBtnContainer.querySelector('button');
	if (shareBtn) {
		shareBtn.setAttribute('style', 'height:initial;border-radius:var(--re-theme-border-radius,4px);');
		shareBtn.classList.replace('px-sm', 'p-2xs');

		const icon = shareBtn.querySelector('span > span');
		const text = shareBtn.querySelector('span > span + span');
		if (icon && !text) {
			const textSpan = document.createElement('span');
			textSpan.textContent = 'Share';
			icon.insertAdjacentElement('afterend', textSpan);
		}
		if (icon && hideCommentBtnIcons) icon.classList.add('hidden');
	}

	const awardBtnContainer = commentActionRow.querySelector('award-button');
	awardBtnContainer?.classList.remove('hidden');

	const awardBtn = awardBtnContainer?.shadowRoot?.querySelector('button');
	if (awardBtn) {
		awardBtn.setAttribute('style', 'height: initial;');
		awardBtn.classList.replace('px-sm', 'p-2xs');
		awardBtn.classList.add('font-semibold', 'rounded-sm');

		const icon = awardBtn.querySelector('span > span:has(svg)');
		if (icon && hideCommentBtnIcons) icon.classList.add('hidden');
	}

	const insightBtn = commentActionRow.querySelector('a[slot="comment-insight"] button');
	if (insightBtn) {
		insightBtn.setAttribute('style', 'height: initial;');
		insightBtn.classList.replace('px-sm', 'p-2xs');
		insightBtn.classList.add('font-semibold', 'rounded-sm');
	}

	commentActionRow.classList.add('re-comment-options-attached');
	pendingMenuChecks.add(commentActionRow);
	recheckCommentMenus();
}

// Re-run the moves and the trigger visibility for an attached row, picking up
// menu items that rendered after the first pass.
function refreshCommentMenu(commentActionRow) {
	const overflowMenuContainer = commentActionRow.querySelector('shreddit-overflow-menu');
	const overflowMenu = overflowMenuContainer?.shadowRoot?.querySelector('faceplate-dropdown-menu, faceplate-bottom-sheet, faceplate-menu');
	if (!overflowMenuContainer || !overflowMenu) return;

	moveMenuButtons(commentActionRow, overflowMenuContainer, overflowMenu);
	updateOverflowTrigger(commentActionRow);
}

// ─── Helpers ────────────────────────────────────────────────────────────────

// Move whatever menu items are currently rendered. Safe to call again: moved
// buttons are no longer descendants of the menu, so they are skipped.
function moveMenuButtons(commentActionRow, overflowMenuContainer, overflowMenu) {
	menuActions
		.filter((action) => overflowButtons.includes(action.name))
		.forEach((action) => {
			const button = overflowMenu.querySelector(action.selector);
			if (!button) return;

			if (action.slot === 'comment-edit') {
				// Keep the edit button inside the dropdown so its click handler keeps working,
				// but lay it out inline before the overflow trigger.
				const dropdown = overflowMenuContainer.shadowRoot.querySelector('rpl-dropdown');
				const triggerTracker = dropdown?.querySelector('faceplate-tracker[noun="overflow_menu"]');
				if (!dropdown || !triggerTracker) return;
				const editTracker = button.closest('faceplate-tracker');
				dropdown.insertBefore(button, triggerTracker);
				if (editTracker) editTracker.style.display = 'none';
				styleCommentButton(button);
				button.dataset.reInlineEdit = '';
				dropdown.style.display = 'inline-flex';
				dropdown.style.alignItems = 'center';
				dropdown.style.gap = '4px';
			} else {
				styleCommentButton(button);
				button.slot = action.slot;
				commentActionRow.appendChild(button);
			}
		});
}

// Apply the compact inline button style shared by the moved menu actions.
function styleCommentButton(button) {
	button.className = 'button border-md relative text-caption-1 button-plain-weak inline-flex items-center p-2xs font-semibold rounded-sm';
	button.setAttribute('style', '');

	const leading = button.querySelector(':scope > span') || button.querySelector('span');
	if (leading) leading.className = 'flex items-center';

	const icon = button.querySelector('span > span');
	if (icon) {
		icon.className = 'flex text-body-1';
		if (hideCommentBtnIcons) icon.classList.add('hidden');
	}

	button.querySelector('svg')?.setAttribute('height', '16');

	button.querySelector('.text-body-2')?.classList.remove('text-body-2');
	button.querySelector('span > span + span')?.classList.remove('py-[var(--rem6)]');
	button.querySelector('span > span + span > span')?.classList.replace('text-14', 'text-12');
	button.querySelector('span + span > .h-lg')?.classList.remove('h-lg');
}

// Whether the overflow menu still has anything to show once the moved buttons are gone.
function menuHasVisibleItems(overflowMenuContainer, overflowMenu) {
	if (overflowMenuContainer.querySelector('[slot="devvit-context-actions"]')) return true;

	return [...overflowMenu.children].some((item) => {
		if (item.tagName === 'SLOT') return false;
		if (getComputedStyle(item).display === 'none') return false;

		const listItem = item.matches('li') ? item : item.querySelector('li');
		if (listItem && getComputedStyle(listItem).display === 'none') return false;

		return item.textContent.trim() !== '';
	});
}

// Show the "..." button only when the menu has items, and keep the inline edit button reachable.
function updateOverflowTrigger(commentActionRow) {
	const overflowMenuContainer = commentActionRow.querySelector('shreddit-overflow-menu');
	const shadowRoot = overflowMenuContainer?.shadowRoot;
	const overflowMenu = shadowRoot?.querySelector('faceplate-dropdown-menu, faceplate-bottom-sheet, faceplate-menu');
	const triggerTracker = shadowRoot?.querySelector('faceplate-tracker[noun="overflow_menu"]');
	const dropdown = shadowRoot?.querySelector('rpl-dropdown');
	if (!overflowMenuContainer || !overflowMenu || !triggerTracker || !dropdown) return;

	const hasMenuItems = menuHasVisibleItems(overflowMenuContainer, overflowMenu);
	const hasInlineEdit = !!dropdown.querySelector('[data-re-inline-edit]');
	triggerTracker.style.display = hasMenuItems ? '' : 'none';
	overflowMenuContainer.style.display = hasMenuItems || hasInlineEdit ? '' : 'none';
}

// ─── Popup Change Handlers ──────────────────────────────────────────────────

export function hideCommentAwardOption() {
	refreshRequiredToast();
}
export function hideCommentBrandAffiliateOption() {
	refreshRequiredToast();
}
export function hideCommentDeleteOption() {
	refreshRequiredToast();
}
export function hideCommentEditOption() {
	refreshRequiredToast();
}
export function hideCommentFollowOption() {
	refreshRequiredToast();
}
export function hideCommentReplyNotificationsOption() {
	refreshRequiredToast();
}
export function hideCommentReportOption() {
	refreshRequiredToast();
}
export function hideCommentSaveOption() {
	refreshRequiredToast();
}
export function hideCommentShareOption() {
	refreshRequiredToast();
}
export function removeCommentButtonIcons() {
	refreshRequiredToast();
}

function refreshRequiredToast() {
	BROWSER_API.storage.sync.get(['alwaysShowCommentOptions'], function (result) {
		if (result.alwaysShowCommentOptions === true) showToast('warn', `${i18next.t('PleaseRefreshThePage.message')}`, { noTimeout: true });
	});
}
