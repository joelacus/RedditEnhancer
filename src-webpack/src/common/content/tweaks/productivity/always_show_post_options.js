/**
 * Tweaks: Productivity - Always Show Post Options
 *
 * @name alwaysShowPostOptions
 * @description Move the post options from the overflow menu to the action bar.
 *
 * Compatibility: RV3 (New New UI) (2023-)
 */

import i18next from 'i18next';
import { showToast } from '../../../utilities/toast_notification';
import { parseHtmlString } from '../../../utilities/parse_html_string';
import { registerMutationCallback } from '../../observer_manager';

// Compact view uses unpacking-overflow-menu, which unpacks actions into the
// action row while they fit. These are the actions the popup lets the user hide.
const HIDEABLE_ACTIONS = ['award', 'brandAffiliate', 'delete', 'edit', 'hide', 'nsfwTag', 'pinToProfile', 'report', 'save', 'spoilerTag'];
const compactObservers = new Map();
const movedCompactItems = new Map();
const raisedCompactPosts = new Map();

// Reddit's icon markup for the actions that appear on ordinary posts.
const COMPACT_MENU_ICONS = {
	award: '<svg rpl="" fill="currentColor" height="20" viewBox="0 0 20 20" width="20" xmlns="http://www.w3.org/2000/svg"><path d="m18.75 14.536-2.414-3.581A6.947 6.947 0 0017 8c0-3.86-3.14-7-6.999-7-3.859 0-6.999 3.14-6.999 7 0 1.057.242 2.056.664 2.955l-2.414 3.581c-.289.428-.33.962-.109 1.429.22.467.658.776 1.173.826l1.575.151.758 1.494a1.435 1.435 0 001.297.795c.482 0 .926-.234 1.198-.639l2.437-3.612c.14.008.28.021.423.021.143 0 .282-.013.423-.021l2.437 3.612c.272.405.716.639 1.198.639.031 0 .062 0 .094-.003a1.435 1.435 0 001.203-.791l.758-1.495 1.576-.151c.514-.05.952-.358 1.172-.826a1.434 1.434 0 00-.109-1.429h-.006ZM10 2.8A5.205 5.205 0 0115.2 8c0 2.867-2.333 5.2-5.2 5.2A5.205 5.205 0 014.801 8c0-2.867 2.332-5.2 5.2-5.2ZM5.982 17.09l-.937-1.846-1.974-.189 1.66-2.462a7.02 7.02 0 002.936 1.999L5.982 17.09Zm10.947-2.035-1.974.189-.937 1.846-1.685-2.499a7.013 7.013 0 002.936-1.999l1.66 2.462v.001Z"></path></svg>',
	save: '<svg rpl="" fill="currentColor" height="20" viewBox="0 0 20 20" width="20" xmlns="http://www.w3.org/2000/svg"><path d="M13.6 3.8c.882 0 1.6.718 1.6 1.6v11.166l-5.201-2.911L4.8 16.566V5.4a1.6 1.6 0 011.6-1.6h7.2Zm0-1.8H6.4A3.4 3.4 0 003 5.4v12.24c0 .682.56 1.172 1.172 1.172.19 0 .385-.047.57-.151L10 15.717l5.259 2.944a1.167 1.167 0 001.742-1.021V5.4A3.4 3.4 0 0013.6 2Z"></path></svg>',
	hide: '<svg rpl="" fill="currentColor" height="20" viewBox="0 0 20 20" width="20" xmlns="http://www.w3.org/2000/svg"><path d="M3.497 3.503a.9.9 0 10-1.273 1.273l.909.909A10.141 10.141 0 00.92 8.472a3.225 3.225 0 000 3.058A10.296 10.296 0 0010 16.973a10.13 10.13 0 003.709-.712l1.457 1.457a.897.897 0 001.274 0 .9.9 0 000-1.273L3.497 3.503ZM10 15.172a8.497 8.497 0 01-7.495-4.494 1.448 1.448 0 010-1.354 8.436 8.436 0 011.9-2.365l2.069 2.068c-.062.271-.105.55-.105.84a3.77 3.77 0 003.767 3.767c.29 0 .569-.043.84-.106l1.31 1.31a8.284 8.284 0 01-2.284.335L10 15.172Zm.476-7.237L8.874 6.333a3.722 3.722 0 011.26-.233 3.77 3.77 0 013.767 3.767c0 .444-.091.864-.233 1.26l-1.603-1.603a1.963 1.963 0 00-1.59-1.589Zm8.605 3.595a10.297 10.297 0 01-2.22 2.792L15.59 13.05a8.512 8.512 0 001.905-2.372 1.448 1.448 0 000-1.354A8.496 8.496 0 007.69 5.15L6.282 3.742A10.249 10.249 0 0110 3.028c3.8 0 7.28 2.087 9.08 5.444a3.225 3.225 0 010 3.058Z"></path></svg>',
	report: '<svg rpl="" class="rpl-rtl-icon" fill="currentColor" height="20" viewBox="0 0 20 20" width="20" xmlns="http://www.w3.org/2000/svg"><path d="m15.21 7.5 2.56-3.86c.47-.7-.04-1.64-.88-1.64H5C3.03 2 1.59 3.87 2.1 5.78L4.04 13l1.37 5.08a.906.906 0 001.1.64.9.9 0 00.64-1.1l-1.24-4.61h10.98c.84 0 1.35-.94.88-1.64l-2.56-3.86V7.5Zm-9.79 3.7L3.84 5.31c-.13-.5.07-.87.21-1.04.13-.18.44-.47.95-.47h10.5l-2.45 3.7 2.45 3.7H5.42Z"></path></svg>',
};

// Follow the "Border Radius" setting when it is set, otherwise keep Reddit's own pill shape.
const BUTTON_RADIUS = 'var(--re-theme-border-radius, var(--radius-full, 999px))';

// Classes Reddit puts on its own action row buttons, such as Comments and Share. The side padding
// is on the menu item inside instead, as that is the part of the button that handles the click.
const ACTION_BUTTON_CLASSES = 're-post-option button rpl-cab border-sm flex flex-row justify-center items-center h-xl font-semibold relative min-w-fit text-label-2 button-secondary inline-flex p-0';

// Lay out the contents of a moved menu item like Reddit's action row buttons. This is a stylesheet
// rather than inline styles so it still applies when Reddit re-renders an icon or label.
const ACTION_BUTTON_STYLE_ID = 're-post-options';
const ACTION_BUTTON_CSS = `
	li.re-post-option > [role="menuitem"] {
		display: flex;
		align-items: center;
		height: 100%;
		padding: 0 0.75rem !important;
		gap: 0;
		color: inherit;
		background: none;
	}
	.re-post-option > [role="menuitem"] > span {
		gap: 0;
	}
	.re-post-option span:has(> svg) {
		width: 1rem;
		height: 1rem;
		margin-inline-end: 0.25rem;
	}
	.re-post-option svg {
		width: 1rem;
		height: 1rem;
	}
	.re-post-option span:has(> .text-body-2) {
		padding: 0;
	}
	.re-post-option .text-body-2 {
		font: inherit;
		letter-spacing: inherit;
	}`;

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

let hideNotification = false,
	leftSideVoteButtons = false,
	buttons = ['award', 'brandAffiliate', 'delete', 'edit', 'hide', 'nsfwTag', 'pinToProfile', 'report', 'save', 'spoilerTag'];

export function loadAlwaysShowPostOptions() {
	BROWSER_API.storage.sync.get(['alwaysShowPostOptions', 'hidePostAwardOption', 'hidePostBrandAwarenessOption', 'hidePostDeleteOption', 'hidePostEditOption', 'hidePostHideOption', 'hidePostNotificationOption', 'hidePostNsfwOption', 'hidePostReportOption', 'hidePostSaveOption', 'hidePostSpoilerOption', 'leftSideVoteButtons'], function (result) {
		if (result.alwaysShowPostOptions === true) {
			hideNotification = result.hidePostNotificationOption;
			leftSideVoteButtons = result.leftSideVoteButtons;
			if (result.hidePostSaveOption === true) buttons = buttons.filter((action) => action !== 'save');
			if (result.hidePostHideOption === true) buttons = buttons.filter((action) => action !== 'hide');
			if (result.hidePostReportOption === true) buttons = buttons.filter((action) => action !== 'report');
			if (result.hidePostEditOption === true) buttons = buttons.filter((action) => action !== 'edit');
			if (result.hidePostDeleteOption === true) buttons = buttons.filter((action) => action !== 'delete');
			if (result.hidePostSpoilerOption === true) buttons = buttons.filter((action) => action !== 'spoilerTag');
			if (result.hidePostNsfwOption === true) buttons = buttons.filter((action) => action !== 'nsfwTag');
			if (result.hidePostBrandAwarenessOption === true) buttons = buttons.filter((action) => action !== 'brandAffiliate');
			if (result.hidePostAwardOption === true) buttons = buttons.filter((action) => action !== 'award');
			alwaysShowPostOptions(true);
		}
	});
}

// Store cleanup function for the observer
let observerPostCleanup = null;

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function alwaysShowPostOptions(value) {
	if (value && redditVersion === 'newnew') {
		// Attach menu options to posts and comment action rows already present on the page
		document.querySelectorAll('shreddit-post').forEach(attachPostMenu);
		document.querySelectorAll('unpacking-overflow-menu').forEach(setupCompactOverflowMenu);

		// Register with centralised observer manager
		// Clean up any existing observer first
		if (observerPostCleanup) {
			observerPostCleanup();
		}
		const feed = document.querySelector('shreddit-feed');
		if (feed) {
			observerPostCleanup = registerMutationCallback(
				feed,
				(mutations) => {
					mutations.forEach((mutation) => {
						mutation.addedNodes.forEach((addedNode) => {
							if (['TIME', 'ARTICLE', 'DIV', 'SPAN'].includes(addedNode.nodeName)) {
								setTimeout(() => {
									document.querySelectorAll('shreddit-post:not(.re-post-options-attached)').forEach(attachPostMenu);
									document.querySelectorAll('unpacking-overflow-menu').forEach(setupCompactOverflowMenu);
								}, 1000);
							}
						});
					});
				},
				{ childList: true, subtree: true },
				'alwaysShowPostOptions',
			);
		}
	} else {
		// Cleanup observer
		if (observerPostCleanup) {
			observerPostCleanup();
			observerPostCleanup = null;
		}
		cleanupCompactOverflowMenu();
		showToast('warn', `${i18next.t('PleaseRefreshThePage.message')}`, { noTimeout: true });
	}
}

// ─── Compact View (unpacking-overflow-menu) ─────────────────────────────────

function setupCompactOverflowMenu(host) {
	const shadowRoot = host.shadowRoot;
	if (!shadowRoot) return;

	syncCompactOverflowMenu(shadowRoot);
	updateCompactPostZIndex(shadowRoot);

	if (compactObservers.has(shadowRoot)) return;
	const observer = new MutationObserver(() => {
		syncCompactOverflowMenu(shadowRoot);
		updateCompactPostZIndex(shadowRoot);
	});
	observer.observe(shadowRoot, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
	compactObservers.set(shadowRoot, observer);
}

// The menu popup is a fixed element inside the post, so the post itself has to
// be lifted above the next post while the menu is open.
function updateCompactPostZIndex(shadowRoot) {
	const post = shadowRoot.host?.closest('shreddit-post');
	if (!post) return;
	const menu = shadowRoot.querySelector('#re-defaultActions faceplate-menu');
	const isOpen = !!menu && !menu.hasAttribute('hidden');
	if (isOpen) {
		if (!raisedCompactPosts.has(post)) raisedCompactPosts.set(post, post.style.zIndex);
		post.style.setProperty('z-index', '2', 'important');
	} else if (raisedCompactPosts.has(post)) {
		const previous = raisedCompactPosts.get(post);
		raisedCompactPosts.delete(post);
		if (previous) {
			post.style.zIndex = previous;
		} else {
			post.style.removeProperty('z-index');
		}
	}
}

// Prefer Reddit's own overflow menu when the post is narrow enough to render
// one; otherwise keep using the custom menu so hidden options stay
// reachable. Exactly one menu is ever present.
function syncCompactOverflowMenu(shadowRoot) {
	// Drop records Reddit has re-rendered away, returning their items first.
	movedCompactItems.forEach((record, item) => {
		if (record.wrapper.isConnected) return;
		if (record.parent?.isConnected) record.parent.append(item);
		movedCompactItems.delete(item);
	});

	const hiddenActions = new Set(HIDEABLE_ACTIONS.filter((action) => !buttons.includes(action)));
	const unpackedItems = [...shadowRoot.querySelectorAll('#unpacked-actions > [data-item-id]')].filter((item) => hiddenActions.has(item.getAttribute('data-item-id')));
	const nativeMenu = shadowRoot.querySelector('#defaultActions faceplate-menu');
	let customMenu = shadowRoot.querySelector('#re-defaultActions');

	let menu = nativeMenu;
	if (menu) {
		if (customMenu) {
			customMenu
				.querySelector('faceplate-menu')
				?.querySelectorAll(':scope > li')
				.forEach((item) => menu.append(item));
			customMenu.remove();
			customMenu = null;
		}
	} else if (!unpackedItems.length) {
		// Keep our menu while it still holds items.
		const hasMoved = [...movedCompactItems.values()].some((record) => record.wrapper.isConnected);
		if (customMenu && !hasMoved) customMenu.remove();
		return;
	} else {
		customMenu = customMenu || createCustomOverflowMenu(shadowRoot);
		menu = customMenu.querySelector('faceplate-menu');
	}

	unpackedItems.forEach((item) => moveCompactItemTo(item, menu));
	removeDuplicateCompactItems(shadowRoot);
}

function moveCompactItemTo(item, menu) {
	// Replace an older copy of the same action, if Reddit re-rendered it.
	const itemId = item.getAttribute('data-item-id');
	[...menu.querySelectorAll(`[data-item-id="${itemId}"]`)].forEach((existing) => {
		if (existing === item) return;
		const existingWrapper = existing.closest('li.re-compact-moved');
		if (!existingWrapper) return;
		movedCompactItems.delete(existing);
		existingWrapper.remove();
	});

	let record = movedCompactItems.get(item);
	if (!record) {
		styleCompactMenuItem(item);
		const wrapper = document.createElement('li');
		wrapper.className = 'relative list-none mt-0 re-compact-moved';
		wrapper.setAttribute('role', 'presentation');
		wrapper.style.cssText = 'display:block;width:100%;';
		record = { wrapper, parent: item.parentElement, nextSibling: item.nextSibling };
		movedCompactItems.set(item, record);
		wrapper.append(item);
	}
	if (record.wrapper.parentElement !== menu) menu.append(record.wrapper);
}

// Match the overflow rows used by card view instead of the action-bar button.
function styleCompactMenuItem(item) {
	const itemId = item.getAttribute('data-item-id');
	const labelText = item.querySelector('.rpl-cab--content')?.textContent?.trim() || item.textContent.trim();

	item.className = 'flex relative px-md gap-xs text-secondary-plain hover:text-secondary-plain-hover active:bg-interactive-pressed hover:bg-neutral-background-hover hover:no-underline cursor-pointer py-2xs -outline-offset-1 bg-transparent';
	item.style.cssText = 'width:100%;box-sizing:border-box;padding-inline-end:16px;border:0;text-align:left;';

	const icon = document.createElement('span');
	icon.className = 'flex shrink-0 items-center justify-center h-xl w-xl text-20 leading-4';
	const iconMarkup = COMPACT_MENU_ICONS[itemId];
	if (iconMarkup) icon.append(parseHtmlString(iconMarkup));

	const label = document.createElement('span');
	label.className = 'flex flex-col justify-center text-body-2';
	label.textContent = labelText;

	item.replaceChildren(icon, label);
}

// Reddit can re-render an action after it was moved, leaving an old copy in the
// menu next to the new one. Native menu entries win; our stale wrappers go.
function removeDuplicateCompactItems(shadowRoot) {
	const seen = new Set();
	[shadowRoot.querySelector('#defaultActions faceplate-menu'), shadowRoot.querySelector('#re-defaultActions faceplate-menu')].forEach((menu) => {
		if (!menu) return;
		[...menu.querySelectorAll('[data-item-id]')].forEach((item) => {
			const itemId = item.getAttribute('data-item-id');
			if (!seen.has(itemId)) {
				seen.add(itemId);
				return;
			}
			const wrapper = item.closest('li.re-compact-moved');
			if (!wrapper) return;
			movedCompactItems.delete(item);
			wrapper.remove();
		});
	});
}

function createCustomOverflowMenu(shadowRoot) {
	const dropdown = document.createElement('faceplate-dropdown-menu');
	dropdown.id = 're-defaultActions';
	dropdown.setAttribute('position', 'bottom-end');
	dropdown.className = 'connected';
	dropdown.style.zIndex = '9';
	dropdown.append(parseHtmlString(`<span class="inline-flex shrink-0" data-overflow-menu-trigger="re-defaultActions"><button rpl="" aria-label="Open user actions" class="button-small px-[calc(var(--rem10)-var(--button-border-width,0px))] button-plain icon items-center justify-center button inline-flex" aria-haspopup="menu" aria-expanded="false"><span class="flex items-center justify-center"><span class="flex"><svg rpl="" fill="currentColor" height="16" icon-name="overflow-horizontal" viewBox="0 0 20 20" width="16" xmlns="http://www.w3.org/2000/svg"><path d="M16 11.75a1.75 1.75 0 11.001-3.501A1.75 1.75 0 0116 11.75ZM11.75 10a1.75 1.75 0 10-3.501.001A1.75 1.75 0 0011.75 10Zm-6 0a1.75 1.75 0 10-3.501.001A1.75 1.75 0 005.75 10Z"></path></svg></span></span></button></span>`));
	const menu = document.createElement('faceplate-menu');
	menu.setAttribute('slot', 'menu');
	menu.className = 'whitespace-nowrap max-h-[25.5rem] overflow-y-auto rounded-1 min-w-[170px]';
	menu.hidden = true;
	dropdown.append(menu);
	// Place the trigger after the unpacked action buttons.
	const actions = shadowRoot.querySelector('#unpacked-actions');
	if (actions) {
		actions.after(dropdown);
	} else {
		shadowRoot.append(dropdown);
	}
	return dropdown;
}

function cleanupCompactOverflowMenu() {
	compactObservers.forEach((observer) => observer.disconnect());
	compactObservers.clear();

	document.querySelectorAll('#re-defaultActions').forEach((dropdown) => dropdown.remove());

	raisedCompactPosts.forEach((previous, post) => {
		if (previous) {
			post.style.zIndex = previous;
		} else {
			post.style.removeProperty('z-index');
		}
	});
	raisedCompactPosts.clear();

	movedCompactItems.forEach((record, item) => {
		if (record.parent?.isConnected) {
			if (record.nextSibling && record.nextSibling.parentElement === record.parent) {
				record.parent.insertBefore(item, record.nextSibling);
			} else {
				record.parent.append(item);
			}
		}
		record.wrapper.remove();
	});
	movedCompactItems.clear();
}

function attachPostMenu(post) {
	// Prevent duplicate modifications if already attached
	if (post.classList.contains('re-post-options-attached')) return;

	// Get overflow menu element
	const overflowMenuButton = post.querySelector('shreddit-post-overflow-menu');
	if (!overflowMenuButton) return;
	const overflowMenuContainer = overflowMenuButton.closest('span');
	const overflowMenu = overflowMenuButton.shadowRoot?.querySelector('faceplate-dropdown-menu, faceplate-bottom-sheet, faceplate-menu');
	if (!overflowMenu) return;

	// Point of reference
	const shareButton = post.shadowRoot?.querySelector('slot[name="share-button"]');
	if (!shareButton) return;
	const shareButton2 = shareButton.querySelector('shreddit-post-share-button')?.shadowRoot?.querySelector('button');
	if (shareButton2) shareButton2.style.borderRadius = BUTTON_RADIUS;

	// Init action bar
	const actionBar = shareButton.parentElement;
	actionBar.style.flexWrap = 'wrap';
	actionBar.style.height = 'fit-content';

	// Move Follow button
	const followButton = overflowMenu.querySelector('#post-overflow-follow') || overflowMenu.querySelector('#post-overflow-replyNotifs');
	if (followButton) {
		const followButtonContent = followButton.querySelector(':scope > div');
		if (followButtonContent) {
			followButtonContent.removeAttribute('style');
			followButtonContent.classList.remove('gap-xs');
			followButtonContent.style.padding = 0;
			followButtonContent.style.borderRadius = BUTTON_RADIUS;
		}
		const followButtonLabel = followButton.querySelector('span:has(>.text-body-2)');
		if (followButtonLabel) followButtonLabel.style.display = 'none';
		if (overflowMenuContainer) overflowMenuContainer.append(followButton);
		if (followButton.previousElementSibling?.getAttribute('bundleName') === 'shreddit_post_overflow_menu') followButton.style.marginRight = '0.5rem';
	}

	// Move remaining buttons
	addActionButtonStylesheet(post.shadowRoot);
	buttons.forEach((action) => {
		const buttonEl = overflowMenu.querySelector(`#post-overflow-${action}`);
		if (buttonEl) {
			buttonEl.className = ACTION_BUTTON_CLASSES;
			buttonEl.style.height = 'var(--size-button-sm-h)';
			buttonEl.style.borderRadius = BUTTON_RADIUS;
			if (action === 'award') shortenAwardLabel(buttonEl);
			actionBar.insertBefore(buttonEl, shareButton);
		}
	});

	post.classList.add('re-post-options-attached');

	if (!overflowMenu.querySelector('li')) {
		overflowMenuButton.style.display = 'none';
	}
}

function addActionButtonStylesheet(shadowRoot) {
	if (shadowRoot.querySelector(`style[id="${ACTION_BUTTON_STYLE_ID}"]`)) return;
	const styleElement = document.createElement('style');
	styleElement.id = ACTION_BUTTON_STYLE_ID;
	styleElement.textContent = ACTION_BUTTON_CSS;
	shadowRoot.append(styleElement);
}

// Shorten "Award this post" to "+Award" in the page's language, and keep Reddit's full label for
// screen readers.
function shortenAwardLabel(buttonEl) {
	const label = buttonEl.querySelector('.text-body-2');
	const textNode = [...(label?.childNodes || [])].find((node) => node.nodeType === Node.TEXT_NODE && node.data.trim());
	if (!textNode) return;
	const award = i18next.getFixedT(document.documentElement.lang || 'en')('Award.message');
	if (!award) return;
	buttonEl.querySelector('[role="menuitem"]')?.setAttribute('aria-label', textNode.data.trim());
	// Edit the text node in place, as Reddit's renderer keeps a reference to it.
	textNode.data = `+${award.charAt(0).toUpperCase()}${award.slice(1)}`;
}

export function hidePostNotificationOption() {
	refreshRequiredToast();
}

export function hidePostSaveOption() {
	refreshRequiredToast();
}

export function hidePostHideOption() {
	refreshRequiredToast();
}

export function hidePostReportOption() {
	refreshRequiredToast();
}

export function hidePostEditOption() {
	refreshRequiredToast();
}

export function hidePostDeleteOption() {
	refreshRequiredToast();
}

export function hidePostSpoilerOption() {
	refreshRequiredToast();
}

export function hidePostNsfwOption() {
	refreshRequiredToast();
}

export function hidePostBrandAwarenessOption() {
	refreshRequiredToast();
}

export function hidePostAwardOption() {
	refreshRequiredToast();
}

function refreshRequiredToast() {
	BROWSER_API.storage.sync.get(['alwaysShowCommentOptions'], function (result) {
		if (result.alwaysShowCommentOptions === true) showToast('warn', `${i18next.t('PleaseRefreshThePage.message')}`, { noTimeout: true });
	});
}
