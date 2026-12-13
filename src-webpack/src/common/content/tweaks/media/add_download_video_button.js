/**
 * Tweaks: Media - Add Download Video Button
 *
 * @name addDownloadVideoButton
 * @description Add a button on video posts to download the video.
 *
 * Notes: Downloads the packaged MP4 when Reddit provides one. HLS-only videos (m3u8) are
 * downloaded as their best video and audio renditions and muxed into a single MP4 in the browser.
 *
 * Compatibility: RV1 (Old UI) (2005-), RV3 (New New UI) (2023-)
 */

import i18next from 'i18next';
import { showToast, removeToast } from '../../../utilities/toast_notification';
import { parseHtmlString } from '../../../utilities/parse_html_string';
import { registerMutationCallback } from '../../observer_manager';
import { resolveHlsVideo } from './helpers/hls_video_source';
import { muxFmp4 } from './helpers/fmp4_muxer';

const DOWNLOAD_ICON = `<svg rpl="" aria-hidden="true" fill="currentColor" height="16" icon-name="download" viewBox="0 0 20 20" width="16" xmlns="http://www.w3.org/2000/svg"><path d="M10 2a.9.9 0 0 1 .9.9v8.2l2.7-2.7a.9.9 0 1 1 1.27 1.27l-4.23 4.24a.9.9 0 0 1-1.28 0L5.13 9.67A.9.9 0 1 1 6.4 8.4l2.7 2.7V2.9A.9.9 0 0 1 10 2Zm-6.1 12a.9.9 0 0 1 .9.9v1.2h10.4v-1.2a.9.9 0 1 1 1.8 0v1.65c0 .8-.65 1.45-1.45 1.45H4.45c-.8 0-1.45-.65-1.45-1.45V14.9a.9.9 0 0 1 .9-.9Z"></path></svg>`;

// ─── Run by Tweak Loader when the Page Loads ────────────────────────────────

export function loadAddDownloadVideoButton() {
	try {
		BROWSER_API.storage.sync.get(['addDownloadVideoButton'], function (result) {
			if (BROWSER_API.runtime.lastError) {
				console.warn('[RedditEnhancer] loadAddDownloadVideoButton: Extension context invalidated, skipping:', BROWSER_API.runtime.lastError.message);
				return;
			}
			if (result.addDownloadVideoButton === true) addDownloadVideoButton(true);
		});
	} catch (error) {
		console.warn('[RedditEnhancer] loadAddDownloadVideoButton: Extension context invalidated, skipping:', error.message);
	}
}

// Store cleanup function for the observer
let observerCleanup = null;
let oldRedditRescanTimer = null;
let downloadInProgress = false;

// ─── Enable/Disable The Feature ─────────────────────────────────────────────

export function addDownloadVideoButton(value) {
	if (!value) {
		if (observerCleanup) {
			observerCleanup();
			observerCleanup = null;
		}
		disableAddVideoDownloadButtonAll();
		return;
	}

	// Clean up any existing observer first
	if (observerCleanup) {
		observerCleanup();
		observerCleanup = null;
	}

	if (redditVersion === 'newnew') {
		document.querySelectorAll('shreddit-post').forEach((post) => addDownloadButtonToPost(post));
		// Register with centralised observer manager
		const feed = document.querySelector('shreddit-feed');
		if (feed) {
			observerCleanup = registerMutationCallback(
				feed,
				(mutations) => {
					mutations.forEach((mutation) => {
						mutation.addedNodes.forEach((addedNode) => {
							if (addedNode.nodeType === Node.ELEMENT_NODE && ['TIME', 'ARTICLE', 'DIV', 'SPAN'].includes(addedNode.nodeName)) {
								setTimeout(() => {
									const post = addedNode.querySelector('shreddit-post');
									if (post) addDownloadButtonToPost(post);
								}, 1000);
							}
						});
					});
				},
				{ childList: true, subtree: true },
				'addDownloadVideoButton',
			);
		}
	} else if (redditVersion === 'old') {
		addDownloadButtonsToOldReddit();
		const siteTable = document.querySelector('#siteTable') || document.querySelector('.sitetable');
		if (siteTable) {
			observerCleanup = registerMutationCallback(
				siteTable,
				() => {
					clearTimeout(oldRedditRescanTimer);
					oldRedditRescanTimer = setTimeout(addDownloadButtonsToOldReddit, 500);
				},
				{ childList: true, subtree: true },
				'addDownloadVideoButton',
			);
		}
	}
}

function addDownloadButtonToPost(post) {
	if (!post || post.querySelector('.re-video-download-btn') || post.shadowRoot?.querySelector('.re-video-download-btn')) return;
	const sources = getVideoSources(post);
	if (!sources.mp4Url && !sources.hlsUrl) return;

	const btn = document.createElement('button');
	btn.type = 'button';
	btn.classList.add('re-video-download-btn', 'button', 'rpl-cab', 'border-sm', 'flex', 'flex-row', 'justify-center', 'items-center', 'font-semibold', 'relative', 'text-label-2', 'button-secondary', 'inline-flex', 'items-center', 'px-sm', 'py-xs');
	btn.append(parseHtmlString(`<span class="rpl-cab--leading-icon flex items-center"><span class="flex text-body-1 me-2xs">${DOWNLOAD_ICON}</span></span><span class="rpl-cab--content">${i18next.t('DownloadVideo.message')}</span>`));

	const routeName = document.querySelector('shreddit-app')?.getAttribute('routename');
	const shareButton = post.querySelector('rpl-dropdown[slot="ssr-share-button"]');
	if (routeName === 'post_page' && shareButton) {
		// The share dropdown is slotted into the post action bar; using the same slot puts the button right next to it.
		btn.classList.add('h-xl');
		btn.setAttribute('slot', 'ssr-share-button');
		btn.style.height = 'var(--size-button-sm-h)';
		shareButton.after(btn);
	} else if (post.getAttribute('view-type') === 'compactView') {
		const ctaRow = getCompactCtaRow(post);
		btn.style.cssText = 'margin: 4px 0;height:var(--size-button-sm-h);';
		if (ctaRow) {
			ctaRow.appendChild(btn);
		} else {
			post.appendChild(btn);
		}
	} else if (post.shadowRoot?.querySelector('[data-testid="action-row"]')) {
		const actionRow = post.shadowRoot.querySelector('[data-testid="action-row"]');
		const actionShare = actionRow.querySelector('shreddit-post-share-button');
		const anchor = actionShare?.parentElement?.tagName === 'SLOT' ? actionShare.parentElement : actionShare;
		btn.classList.add('h-xl');
		btn.style.height = 'var(--size-button-sm-h)';
		if (anchor && actionRow.contains(anchor)) {
			anchor.after(btn);
		} else {
			actionRow.append(btn);
		}
	} else {
		btn.style.cssText = 'position:absolute;bottom:0.5rem;right:1rem;z-index:99;height:var(--size-button-sm-h);';
		post.appendChild(btn);
	}

	btn.addEventListener('click', (event) => {
		event.preventDefault();
		event.stopPropagation();
		handleDownloadClick(post, btn, sources);
	});
}

// ─── Old Reddit (RV1) ───────────────────────────────────────────────────────

function addDownloadButtonsToOldReddit() {
	document.querySelectorAll('.thing.link').forEach((thing) => {
		if (thing.querySelector('.flat-list.buttons .re-video-download-btn')) return;
		const hlsUrl = getOldRedditHlsUrl(thing);
		if (!hlsUrl) return;
		const buttons = thing.querySelector('.flat-list.buttons');
		if (!buttons) return;

		const item = document.createElement('li');
		item.classList.add('re-video-download-btn');
		const link = document.createElement('a');
		link.href = 'javascript:void(0)';
		link.textContent = i18next.t('DownloadVideo.message').toLowerCase();
		link.addEventListener('click', (event) => {
			event.preventDefault();
			event.stopPropagation();
			downloadHlsVideo(hlsUrl, getVideoFilename(thing), link);
		});
		item.appendChild(link);
		buttons.appendChild(item);
	});
}

// The player root carries data-hls-url once the expando is initialised.
// On listings it is often still collapsed, but the cached expando HTML has it.
function getOldRedditHlsUrl(thing) {
	const player = thing.querySelector('.reddit-video-player-root[data-hls-url]');
	if (player) return player.getAttribute('data-hls-url');
	const cachedHtml = thing.querySelector('.expando[data-cachedhtml]')?.getAttribute('data-cachedhtml');
	if (!cachedHtml) return null;
	try {
		const doc = new DOMParser().parseFromString(cachedHtml, 'text/html');
		return doc.querySelector('[data-hls-url]')?.getAttribute('data-hls-url') || null;
	} catch (error) {
		console.warn('[RedditEnhancer] downloadVideo: could not parse cached expando:', error);
		return null;
	}
}

// The desktop and mobile CTA rows are shown at different viewport widths.
function getCompactCtaRow(post) {
	const desktopRow = post.querySelector('[slot="desktop-cta-row"]');
	if (desktopRow && getComputedStyle(desktopRow).display !== 'none') return desktopRow;
	return post.querySelector('[slot="mobile-cta-row"]') || desktopRow;
}

// Disable Add Download Video Button - All
function disableAddVideoDownloadButtonAll() {
	document.querySelectorAll('.re-video-download-btn').forEach((btn) => btn.remove());
	document.querySelectorAll('shreddit-post').forEach((post) => {
		post.shadowRoot?.querySelectorAll('.re-video-download-btn').forEach((btn) => btn.remove());
	});
}

// ─── Video Sources ──────────────────────────────────────────────────────────

// Prefer Reddit's packaged MP4 (it already has audio), otherwise fall back to the HLS playlist used by the player.
function getVideoSources(post) {
	const packagedMediaJson = post.querySelector('[packaged-media-json]')?.getAttribute('packaged-media-json');
	const packagedMp4 = getBestQualityMp4Url(packagedMediaJson);
	let hlsUrl = null;
	let playerMp4 = null;
	post.querySelectorAll('shreddit-player[src], shreddit-player-2[src]').forEach((player) => {
		const src = player.getAttribute('src') || '';
		if (!hlsUrl && src.includes('.m3u8')) hlsUrl = src;
		if (!playerMp4 && /\.mp4(\?|$)/.test(src)) playerMp4 = src;
	});
	return { mp4Url: packagedMp4 || playerMp4, hlsUrl };
}

// Best single URL for the video, used by "Replace Videos with Links".
export function getBestVideoSourceUrl(post) {
	const sources = getVideoSources(post);
	return sources.mp4Url || sources.hlsUrl || null;
}

// Extract the highest quality MP4 URL from packaged-media-json attribute
export function getBestQualityMp4Url(packagedMediaJson) {
	if (!packagedMediaJson) return null;
	try {
		// Unescape HTML entities and parse JSON
		const jsonString = packagedMediaJson.replace(/&quot;/g, '"');
		const data = JSON.parse(jsonString);

		// Get permutations array with MP4 URLs
		const permutations = data?.playbackMp4s?.permutations;
		if (!Array.isArray(permutations) || permutations.length === 0) return null;

		// Sort by resolution (width × height) descending to get highest quality
		const sorted = permutations.sort((a, b) => {
			const areaA = (a.source.dimensions?.width || 0) * (a.source.dimensions?.height || 0);
			const areaB = (b.source.dimensions?.width || 0) * (b.source.dimensions?.height || 0);
			return areaB - areaA;
		});

		// Return the URL of the highest quality MP4
		return sorted[0]?.source?.url || null;
	} catch (error) {
		console.error('Failed to parse packaged-media-json:', error);
		return null;
	}
}

// ─── Downloading ────────────────────────────────────────────────────────────

function getVideoFilename(post) {
	const title = post.getAttribute('post-title') || post.querySelector('a.title')?.textContent || document.title || 'reddit_video';
	const clean = title
		.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '')
		.replace(/\s+/g, ' ')
		.trim()
		.slice(0, 120);
	return `${clean || 'reddit_video'}.mp4`;
}

function handleDownloadClick(post, btn, sources) {
	if (btn.dataset.busy === 'true') return;
	const filename = getVideoFilename(post);
	if (sources.mp4Url) {
		downloadDirectVideo(sources.mp4Url, filename);
	} else if (sources.hlsUrl) {
		downloadHlsVideo(sources.hlsUrl, filename, btn);
	}
}

// Direct MP4: the background script downloads it with the downloads API.
function downloadDirectVideo(videoUrl, filename) {
	BROWSER_API.runtime
		.sendMessage({
			actions: [
				{
					action: 'downloadVideo',
					filename,
					url: videoUrl,
				},
			],
		})
		.then(function (response) {
			if (response && response.success) {
				console.debug(`[RedditEnhancer] downloadVideo: Downloading video: ${filename} - ${videoUrl}`);
			} else if (response && response.missingPermission === 'downloads') {
				console.warn('[RedditEnhancer] downloadVideo: "downloads" permission required');
				const toast = showToast('warn', `${i18next.t('AddDownloadVideoButtonPermission.message')}`, {
					buttonText: 'Close',
					onButtonClick: function () {
						removeToast(toast);
					},
				});
			}
		})
		.catch(function (error) {
			console.error(`[RedditEnhancer] downloadVideo: Error: ${error}`);
		});
}

// HLS: download the best video and audio renditions, mux them, then save the
// resulting MP4 from the page (blob URLs cannot be created in an MV3 worker).
async function downloadHlsVideo(hlsUrl, filename, btn) {
	if (downloadInProgress) return;
	downloadInProgress = true;
	btn.dataset.busy = 'true';
	const progressToast = showToast('info', i18next.t('DownloadVideoPreparing.message'), { spinner: true, noTimeout: true });
	const setProgress = (message) => {
		const textNode = [...progressToast.childNodes].find((node) => node.nodeType === Node.TEXT_NODE);
		if (textNode) textNode.textContent = message;
	};
	try {
		const { video, audio } = await resolveHlsVideo(hlsUrl, {
			onProgress: (track, received, total) => {
				const label = track === 'audio' ? i18next.t('DownloadingAudio.message') : i18next.t('DownloadingVideo.message');
				setProgress(`${label} ${formatBytes(received)}${total ? ` / ${formatBytes(total)}` : ''}`);
			},
		});
		let bytes = video;
		if (audio) {
			setProgress(i18next.t('DownloadVideoMerging.message'));
			bytes = muxFmp4(video, audio);
		}
		saveBlob(new Blob([bytes], { type: 'video/mp4' }), filename);
		showToast('success', i18next.t('DownloadVideoStarted.message'));
	} catch (error) {
		console.error('[RedditEnhancer] downloadVideo: HLS download failed:', error);
		showToast('error', i18next.t('DownloadVideoFailed.message'));
	} finally {
		removeToast(progressToast);
		btn.dataset.busy = 'false';
		downloadInProgress = false;
	}
}

function saveBlob(blob, filename) {
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function formatBytes(bytes) {
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
