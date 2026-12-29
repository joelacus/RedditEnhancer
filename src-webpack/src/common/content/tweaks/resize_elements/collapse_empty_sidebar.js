/**
 * Tweaks: Resize Feed/Post - Collapse the Right Sidebar When Empty
 *
 * @name collapseEmptySidebar
 * @description Give the space of the right sidebar to the feed while nothing is visible in it, and bring the sidebar back when something is. Applies to the home, popular and all feeds.
 *
 * Compatibility: RV3 (New New UI) (2023-)
 */

import { registerMutationCallback, unregisterMutationCallback, unregisterAllForTweak } from '../../observer_manager';

const TWEAK_NAME = 'collapseEmptySidebar';
const STYLE_ID = 're-collapse-empty-sidebar';
const COLLAPSED_ATTRIBUTE = 'data-re-sidebar-empty';
const ROUTES = ['frontpage', 'popular', 'all'];
const REPLACED_ELEMENTS = new Set(['img', 'svg', 'video', 'canvas', 'iframe', 'embed', 'object', 'input', 'textarea', 'select']);
const IGNORED_ELEMENTS = new Set(['script', 'style', 'template', 'noscript', 'faceplate-progress']);

let enabled = false;
let sidebar = null;
let resizeObserver = null;

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

export function loadCollapseEmptySidebar() {
	BROWSER_API.storage.sync.get(['collapseEmptySidebar'], function (result) {
		if (result.collapseEmptySidebar) collapseEmptySidebar(true);
	});
}

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function collapseEmptySidebar(value) {
	if (redditVersion === 'newnew' && value) {
		enableCollapseEmptySidebarRV3();
	} else {
		disableCollapseEmptySidebarAll();
	}
}

// Enable Collapse Empty Sidebar - RV3
function enableCollapseEmptySidebarRV3() {
	if (!enabled) {
		enabled = true;
		insertStyle();
		// Reddit replaces the sidebar when navigating between feeds, so watch the page rather than the sidebar itself.
		registerMutationCallback(document.body, updateSidebar, { childList: true, subtree: true }, TWEAK_NAME, 100);
	}
	updateSidebar();
}

// Disable Collapse Empty Sidebar - All
function disableCollapseEmptySidebarAll() {
	enabled = false;
	unregisterAllForTweak(TWEAK_NAME);
	resizeObserver?.disconnect();
	resizeObserver = null;
	sidebar = null;
	document.querySelectorAll(`[${COLLAPSED_ATTRIBUTE}]`).forEach((element) => element.removeAttribute(COLLAPSED_ATTRIBUTE));
	document.querySelectorAll(`style[id="${STYLE_ID}"]`).forEach((element) => element.remove());
}

function insertStyle() {
	const collapsed = `#right-sidebar-container[${COLLAPSED_ATTRIBUTE}]`;
	const onRoutes = (selector) => ROUTES.map((route) => `shreddit-app[routename="${route}"] ${selector}`).join(',\n');

	const styleElement = document.createElement('style');
	styleElement.id = STYLE_ID;
	// The collapsed sidebar is taken out of the layout but stays rendered and on screen, so that its
	// contents can still be measured and Reddit still lazy-loads whatever should appear in it.
	styleElement.textContent = `${onRoutes(`div.main-container:has(> ${collapsed})`)} {
									grid-template-columns: minmax(0, 1fr);
								}
								${onRoutes(collapsed)} {
									position: absolute !important;
									top: 0;
									inset-inline-end: 0;
									max-height: 100vh;
									margin: 0 !important;
									overflow: hidden !important;
									opacity: 0;
									pointer-events: none;
								}
								${onRoutes(`${collapsed} > :not(#right-sidebar-contents)`)} {
									visibility: hidden;
								}`;
	document.head.appendChild(styleElement);
}

// ─── Detect Whether The Sidebar Is Empty ────────────────────────────────────

function updateSidebar() {
	if (!enabled) return;

	const container = document.querySelector('#right-sidebar-container');
	const contents = container?.querySelector('#right-sidebar-contents');
	if (container !== sidebar) {
		if (sidebar) unregisterMutationCallback(updateSidebar, sidebar);
		if (container) {
			registerMutationCallback(container, updateSidebar, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] }, TWEAK_NAME, 100);
		}
		sidebar = container;
		resizeObserver?.disconnect();
		resizeObserver = new ResizeObserver(updateSidebar);
	}
	if (!contents) {
		container?.removeAttribute(COLLAPSED_ATTRIBUTE);
		return;
	}

	// Sections shown or hidden by CSS alone don't mutate the DOM, but do change size.
	// Observing an element that is already observed does nothing.
	contents.querySelectorAll(':scope > *, aside > *, aside > * > *').forEach((element) => resizeObserver.observe(element));

	const isEmpty = !hasVisibleContent(contents);
	if (isEmpty !== container.hasAttribute(COLLAPSED_ATTRIBUTE)) {
		container.toggleAttribute(COLLAPSED_ATTRIBUTE, isEmpty);
	}
}

// Look for something the user can see. The size of the sections isn't enough, as they keep their padding when everything inside is hidden.
function hasVisibleContent(root) {
	return [...root.childNodes].some((node) => {
		if (node.nodeType === Node.TEXT_NODE) return isTextVisible(node);
		if (node.nodeType !== Node.ELEMENT_NODE) return false;

		const name = node.localName;
		if (IGNORED_ELEMENTS.has(name)) return false;

		const style = getComputedStyle(node);
		if (style.display === 'none' || style.opacity === '0') return false;
		if (style.display !== 'contents' && style.overflow !== 'visible' && !hasSize(node.getBoundingClientRect())) return false;

		if (REPLACED_ELEMENTS.has(name)) {
			return style.visibility === 'visible' && hasSize(node.getBoundingClientRect());
		}
		return (node.shadowRoot && hasVisibleContent(node.shadowRoot)) || hasVisibleContent(node);
	});
}

function isTextVisible(node) {
	if (!node.data.trim()) return false;
	const parent = node.parentElement ?? node.getRootNode().host;
	if (getComputedStyle(parent).visibility !== 'visible') return false;
	const range = document.createRange();
	range.selectNodeContents(node);
	return hasSize(range.getBoundingClientRect());
}

// Screen reader only elements are 1px in size.
function hasSize(rect) {
	return rect.width > 1 && rect.height > 1;
}
