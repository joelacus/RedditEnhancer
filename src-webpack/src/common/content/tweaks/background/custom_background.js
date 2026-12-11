/**
 * Tweaks: Background - Use Custom Background
 *
 * @name useCustomBackground
 * @description Change the web page background to a custom image. Also changes the background image blur.
 *
 * Compatibility: RV1 (Old UI) (2005-), RV3 (New New UI) (2023-)
 */

import { validateBackgroundUrl, validateInt } from '../../../popup/restore/validation';

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

export function loadCustomBackground() {
	BROWSER_API.storage.sync.get(['useCustomBackground'], function (result) {
		if (result.useCustomBackground === true) useCustomBackground(true);
	});
}

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function useCustomBackground(value) {
	if (value) {
		setBackgroundAndBlur();
		if (redditVersion === 'old') {
			BROWSER_API.storage.sync.get(['forceCustomBgOldUI', 'moderniseOldReddit'], (result) => {
				if (result.forceCustomBgOldUI === true || result.moderniseOldReddit === true) enableUseCustomBackgroundRV1();
			});
		} else if (redditVersion === 'newnew') {
			enableUseCustomBackgroundRV3();
		}
	} else {
		disableUseCustomBackgroundAll();
	}
}

// Load Background and Blur Properties
function setBackgroundAndBlur() {
	BROWSER_API.storage.local.get('customBackground', function (localResult) {
		const localBg = localResult.customBackground;
		if (localBg) {
			setCustomBackground(localBg);
			BROWSER_API.storage.sync.get('bgBlur', function (syncResult) {
				bgBlur(syncResult.bgBlur);
			});
		} else {
			BROWSER_API.storage.sync.get(['customBackground', 'bgBlur'], function (syncResult) {
				setCustomBackground(syncResult.customBackground);
				bgBlur(syncResult.bgBlur);
			});
		}
	});
}

// Set Custom Background Property
export function setCustomBackground(value) {
	const url = validateBackgroundUrl(value, '');
	if (url !== '') {
		document.documentElement.style.setProperty('--re-background-image', `url("${url}") no-repeat center center / cover`);
	}
}

// Set Background Blur Property
export function bgBlur(value) {
	document.documentElement.style.setProperty('--re-background-blur', `${validateInt(parseInt(value), 0, 30, 0)}px`);
}

// Enable Use Custom Background - RV1
function enableUseCustomBackgroundRV1() {
	const styleElement = document.createElement('style');
	styleElement.id = 're-custom-background';
	styleElement.textContent = `body {
									background: none !important;
								}
								body:before {
									content: "";
									position: fixed;
									inset: calc(-1 * var(--re-background-blur, 0px));
									background: var(--re-background-image);
									z-index: -1;
									filter: blur(var(--re-background-blur, 0px));
									pointer-events: none;
								}`;
	document.head.insertBefore(styleElement, document.head.firstChild);
}

// Enable Use Custom Background - RV3
function enableUseCustomBackgroundRV3() {
	const styleElement = document.createElement('style');
	styleElement.id = 're-custom-background';
	styleElement.textContent = `body {
									background-color: transparent !important;
								}
								body:before {
									content: "";
									position: fixed;
									background: var(--re-background-image);
									width: 100%;
									height: 100vh; 
									transform: scale(1);
									transform-origin: top left;
									z-index: -1;
									filter: blur(var(--re-background-blur));
								}
								shreddit-app .grid-container,
								shreddit-app .sidebar-grid {
									background: none !important;
								}
								community-highlight-carousel {
									background-color: var(--re-theme-post-bg, transparent);
									border-radius: var(--re-theme-border-radius, 1rem);
									border: 1px solid var(--re-theme-post-border, transparent);
								}
								community-highlight-carousel.community-highlight-carousel > h3 {
									padding-left: .75rem;
									padding-block: .125rem;
								}
								::part(recent-posts),
								shreddit-app[routename^='profile_'] a[href="/settings/profile/#visibility"],
								shreddit-profile-comment {
									border: 1px solid var(--re-theme-post-border, transparent);
								}
								[routename='post_page'] main.main,
								[routename='comments_page'] main.main,
								[routename='profile_post_page'] main.main,
								[routename='profile_post_page_comments'] main.main,
								[routename='post_stats'] main.main,
								[routename='CommentStats'] main.main,
								[routename='earn-dashboard'] main.main {
									background-color: var(--re-theme-post-bg, var(--color-neutral-background, transparent));
									border: 1px solid var(--re-theme-post-border, var(--color-neutral-border, transparent));
									border-radius: var(--re-theme-border-radius, 1rem);
								}
								@media (max-width: 768px) {
									shreddit-app[routename="post_page"] main.main,
									shreddit-app[routename="comments_page"] main.main,
									shreddit-app[routename="profile_post_page"] main.main,
									shreddit-app[routename="profile_post_page_comments"] main.main,
									shreddit-app[routename="post_stats"] main.main, 
									shreddit-app[routename="CommentStats"] main.main {
										margin: 0;
										padding: 0;
									}
								}
								shreddit-app[routename="post_stats"] main.main > div,
								shreddit-app[routename="CommentStats"] main.main > div,
								shreddit-app[routename="earn-dashboard"] main.main > div {
									margin-top: 0;
									
									& > div.gap-md {
										margin-top: 1rem;
									}
								}
								shreddit-app[routename="post_page"] div[slot="post-insights-panel"] .p-md,
								shreddit-app[routename="comments_page"] div[slot="post-insights-panel"] .p-md,
								shreddit-app[routename="profile_post_page"] div[slot="post-insights-panel"] .p-md
								shreddit-app[routename="profile_post_page_comments"] div[slot="post-insights-panel"] .p-md {
									padding: 0;
								}
								shreddit-app div.sidebar-grid {
									background-color: var(--color-neutral-background) !important;
									max-width: unset;
								}
								[pagetype^="settings_"],
								[routename="inbox"],
								[pagetype="explore"],
								[routename="community_page"],
								[pagetype="post_submit"] {
									background-color: color-mix(in srgb, var(--re-theme-post-bg), transparent 20%);
								}`;
	document.head.insertBefore(styleElement, document.head.firstChild);
}

// Disable Use Custom Background - All
function disableUseCustomBackgroundAll() {
	document.documentElement.style.setProperty('--re-background-image', '');
	document.documentElement.style.setProperty('--re-background-blur', '');

	const dynamicStyleElements = document.querySelectorAll('style[id="re-custom-background"]');
	dynamicStyleElements.forEach((element) => {
		element.remove();
	});
}
