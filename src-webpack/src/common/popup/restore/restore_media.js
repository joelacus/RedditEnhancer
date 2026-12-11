// ────────────────────────────────────────────────────────────────────────────
// Popup / Restore / Media
// ────────────────────────────────────────────────────────────────────────────

import { highlightMenuIcon } from '../popup_restore';
import { validateInt, validatePercentage } from './validation';

// Restore UI settings for "Media" options.

export function restorePopupMediaOptions() {
	/* = Images = */

	// Add Scrollbar To Tall Images
	BROWSER_API.storage.sync.get(['imageScroll'], function (result) {
		const value = result.imageScroll === true;
		document.querySelector('#checkbox-image-scroll').checked = value;
		document.querySelector('.icon-image-scroll').style.backgroundColor = value ? 'var(--accent)' : '';
		if (value) highlightMenuIcon('media-tweaks');
		console.log('Scroll Tall Images: ' + value);
	});

	// Scale Post To Fit Image
	BROWSER_API.storage.sync.get(['scalePostToFitImage'], function (result) {
		const value = result.scalePostToFitImage === true;
		document.querySelector('#checkbox-scale-post-to-fit-image').checked = value;
		document.querySelector('.icon-scale-post-to-fit-image').style.backgroundColor = value ? 'var(--accent)' : '';
		if (value) highlightMenuIcon('media-tweaks');
		console.log('Scale Post To Fit Image: ' + value);
	});

	// Max Image Width
	BROWSER_API.storage.sync.get(['maxImageWidth', 'imageScroll', 'scalePostToFitImage'], function (result) {
		const value = validatePercentage(parseInt(result.maxImageWidth), 9);
		const displayValue = value === 9 ? '100%' : `${value}%`;
		const hasAccent = value > 9 && (result.imageScroll === true || result.scalePostToFitImage === true);
		document.querySelector('#input-max-image-width').value = value;
		document.querySelector('#max-image-width-value').innerText = displayValue;
		document.querySelector('.icon-max-image-width').style.backgroundColor = hasAccent ? 'var(--accent)' : '';
		console.log('Max Image Width: ' + (value === 9 ? 'default (100%)' : `${value}%`));
	});

	// Max Image Post Height
	BROWSER_API.storage.sync.get(['maxImagePostHeight', 'imageScroll', 'scalePostToFitImage'], function (result) {
		const value = validateInt(parseInt(result.maxImagePostHeight), 98, 1000, 98);
		const displayValue = value === 98 ? '∞' : `${value}px`;
		const hasAccent = value > 98 && (result.imageScroll === true || result.scalePostToFitImage === true);
		document.querySelector('#input-max-image-post-height').value = value;
		document.querySelector('#max-image-post-height-value').innerText = displayValue;
		document.querySelector('.icon-max-image-post-height').style.backgroundColor = hasAccent ? 'var(--accent)' : '';
		console.log('Max Image Post Height: ' + (value === 98 ? 'default (∞)' : `${value}px`));
	});

	// Hide Blurred Media Background
	BROWSER_API.storage.sync.get(['hideBlurredMediaBackground'], function (result) {
		const checked = result.hideBlurredMediaBackground === true;
		if (checked) highlightMenuIcon('media-tweaks');
		document.querySelector('#checkbox-hide-blurred-media-background').checked = checked;
		document.querySelector('.icon-hide-blurred-media-background').style.backgroundColor = checked ? 'var(--accent)' : '';
		document.querySelector('.icon-hide-blurred-media-background').classList.toggle('icon-show', !checked);
		document.querySelector('.icon-hide-blurred-media-background').classList.toggle('icon-hide', checked);
		console.log('Hide Blurred Media Background: ' + checked);
	});

	// Replace Post Images With Links
	BROWSER_API.storage.sync.get(['replacePostImagesWithLinks'], function (result) {
		const checked = result.replacePostImagesWithLinks === true;
		const icon = document.querySelector('.icon-replace-post-images-with-links');
		icon.classList.replace(checked ? 'icon-images' : 'icon-link', checked ? 'icon-link' : 'icon-images');
		if (checked) highlightMenuIcon('media-tweaks');
		document.querySelector('#checkbox-replace-post-images-with-links').checked = checked;
		icon.style.backgroundColor = checked ? 'var(--accent)' : '';
		console.log('Replace Post Images With Links: ' + checked);
	});

	// Replace Post Images With Links (Home)
	BROWSER_API.storage.sync.get(['replacePostImagesWithLinks', 'replacePostImagesWithLinksHome'], function (result) {
		const enabled = result.replacePostImagesWithLinks === true;
		const checked = result.replacePostImagesWithLinksHome !== false;
		const icon = document.querySelector('.icon-replace-post-images-with-links-home');
		icon.classList.replace(checked ? 'icon-images' : 'icon-link', checked ? 'icon-link' : 'icon-images');
		document.querySelector('#checkbox-replace-post-images-with-links-home').checked = checked;
		icon.style.backgroundColor = enabled && checked ? 'var(--accent)' : '';
		console.log('Replace Post Images With Links on the Home Feed: ' + checked);
	});

	// Replace Post Images With Links (Subreddits)
	BROWSER_API.storage.sync.get(['replacePostImagesWithLinks', 'replacePostImagesWithLinksSubreddits'], function (result) {
		const enabled = result.replacePostImagesWithLinks === true;
		const checked = result.replacePostImagesWithLinksSubreddits !== false;
		const icon = document.querySelector('.icon-replace-post-images-with-links-subs');
		icon.classList.replace(checked ? 'icon-images' : 'icon-link', checked ? 'icon-link' : 'icon-images');
		document.querySelector('#checkbox-replace-post-images-with-links-subs').checked = checked;
		icon.style.backgroundColor = enabled && checked ? 'var(--accent)' : '';
		console.log('Replace Post Images With Links on Subreddit Feed: ' + checked);
	});

	// Just Open The Image
	BROWSER_API.storage.sync.get(['justOpenTheImage'], function (result) {
		const warning = document.querySelector('#perm-warning-just-open-the-image');
		let value = false;
		if (result.justOpenTheImage === true) {
			// Reflect the effective state: the DNR image ruleset needs host
			// access to reddit.com and redd.it, so only show the feature as
			// enabled when both are granted.
			BROWSER_API.permissions.contains({ origins: ['*://*.reddit.com/*', '*://*.redd.it/*'] }, (granted) => {
				if (granted) {
					console.debug('[RedditEnhancer] justOpenTheImage: reddit.com/redd.it host permissions granted');
					document.querySelector('.icon-just-open-the-image').style.backgroundColor = 'var(--accent)';
					highlightMenuIcon('media-tweaks');
					value = true;
				} else {
					// Explain why the stored feature cannot be used.
					console.debug('[RedditEnhancer] justOpenTheImage: reddit.com/redd.it host permissions not granted');
					warning.hidden = false;
				}
				document.querySelector('#checkbox-just-open-the-image').checked = value;
				console.log('Just Open The Image: ' + value);
			});
		} else {
			warning.hidden = true;
			document.querySelector('#checkbox-just-open-the-image').checked = false;
			console.log('Just Open The Image: false');
		}
	});

	// Drag Image to Resize
	/*BROWSER_API.storage.sync.get(['dragImageToResize'], function (result) {
		if (result.dragImageToResize == true) {
			document.querySelector('.icon-drag-image-to-resize').style.backgroundColor = 'var(--accent)';
			document.querySelector('#checkbox-drag-image-to-resize').checked = true;
			highlightMenuIcon('media-tweaks');
			var value = true;
		} else if (typeof result.dragImageToResize == 'undefined' || result.dragImageToResize == false) {
			document.querySelector('#checkbox-drag-image-to-resize').checked = false;
			var value = false;
		}
		console.log('Drag Image to Resize: ' + value);
	});

	// Drag Image to Resize Initial Size
	BROWSER_API.storage.sync.get(['dragImageToResizeInitialSize'], function (result) {
		if (typeof result.dragImageToResizeInitialSize != 'undefined') {
			if (result.dragImageToResizeInitialSize > 99 && result.dragImageToResizeInitialSize <= 1000) {
				highlightMenuIcon('media-tweaks');
				const dragImageToResize = document.querySelector('#checkbox-drag-image-to-resize').checked;
				if (dragImageToResize === true) {
					document.querySelector('.icon-drag-image-to-resize-initial-size').style.backgroundColor = 'var(--accent)';
				}
				document.querySelector('#input-drag-image-to-resize-initial-size').value = result.dragImageToResizeInitialSize;
				document.querySelector('#drag-image-to-resize-initial-size-value').innerText = result.dragImageToResizeInitialSize + 'px';
				var value = result.dragImageToResizeInitialSize + 'px';
			} else {
				document.querySelector('#input-drag-image-to-resize-initial-size').value = 99;
				document.querySelector('#drag-image-to-resize-initial-size-value').innerText = '350px';
				var value = 'default (350px)';
			}
		} else if (typeof result.dragImageToResizeInitialSize == 'undefined') {
			document.querySelector('#input-drag-image-to-resize-initial-size').value = 99;
			document.querySelector('#drag-image-to-resize-initial-size-value').innerText = '350px';
			var value = 'default (350px)';
		}
		console.log('Drag Image to Resize Initial Size: ' + value);
	});*/

	/* = Video = */

	// Scale Post To Fit Video
	BROWSER_API.storage.sync.get(['scalePostToFitVideo'], function (result) {
		const checked = result.scalePostToFitVideo === true;
		document.querySelector('#checkbox-scale-post-to-fit-video').checked = checked;
		document.querySelector('.icon-scale-post-to-fit-video').style.backgroundColor = checked ? 'var(--accent)' : '';
		if (checked) highlightMenuIcon('media-tweaks');
		console.log('Scale Post To Fit Video: ' + checked);
	});

	// Max Video Width
	BROWSER_API.storage.sync.get(['maxVideoWidth', 'scalePostToFitVideo'], function (result) {
		const value = validatePercentage(parseInt(result.maxVideoWidth), 9);
		const displayValue = value === 9 ? '100%' : `${value}%`;
		const hasAccent = value > 9 && result.scalePostToFitVideo === true;
		document.querySelector('#input-max-video-width').value = value;
		document.querySelector('#limit-video-width-value').innerText = displayValue;
		document.querySelector('.icon-max-video-width').style.backgroundColor = hasAccent ? 'var(--accent)' : '';
		console.log('Max Video Width: ' + (value === 9 ? 'default (100%)' : `${value}%`));
	});

	// Max Video Post Height
	BROWSER_API.storage.sync.get(['maxVideoPostHeight', 'scalePostToFitVideo'], function (result) {
		const value = validateInt(parseInt(result.maxVideoPostHeight), 98, 1000, 98);
		const displayValue = value === 98 ? '∞' : `${value}px`;
		const hasAccent = value > 98 && result.scalePostToFitVideo === true;
		document.querySelector('#input-max-video-post-height').value = value;
		document.querySelector('#max-video-post-height-value').innerText = displayValue;
		document.querySelector('.icon-max-video-post-height').style.backgroundColor = hasAccent ? 'var(--accent)' : '';
		console.log('Max Video Post Height: ' + (value === 98 ? 'default (∞)' : `${value}px`));
	});

	// Add Download Video Button
	BROWSER_API.storage.sync.get(['addDownloadVideoButton'], function (result) {
		let value = false;
		if (result.addDownloadVideoButton) {
			BROWSER_API.permissions.contains({ permissions: ['downloads'] }, (granted) => {
				if (granted) {
					console.debug('[RedditEnhancer] addDownloadVideoButton: "downloads" permission granted');
					document.querySelector('.icon-add-download-video-button').style.backgroundColor = 'var(--accent)';
					highlightMenuIcon('media-tweaks');
					value = true;
				} else {
					console.debug('[RedditEnhancer] addDownloadVideoButton: "downloads" permission not granted');
				}
				document.querySelector('#checkbox-add-download-video-button').checked = value;
				console.log('Add Download Video Button: ' + value);
			});
		} else {
			document.querySelector('#checkbox-add-download-video-button').checked = false;
			console.log('Add Download Video Button: false');
		}
	});

	// Replace Post Videos With Links
	BROWSER_API.storage.sync.get(['replacePostVideosWithLinks'], function (result) {
		const checked = result.replacePostVideosWithLinks === true;
		const icon = document.querySelector('.icon-replace-post-videos-with-links');
		icon.classList.replace(checked ? 'icon-film' : 'icon-link', checked ? 'icon-link' : 'icon-film');
		if (checked) highlightMenuIcon('media-tweaks');
		document.querySelector('#checkbox-replace-post-videos-with-links').checked = checked;
		icon.style.backgroundColor = checked ? 'var(--accent)' : '';
		console.log('Replace Post Videos With Links: ' + checked);
	});

	// Replace YouTube Embeds With Links
	BROWSER_API.storage.sync.get(['replaceYouTubeEmbedsWithLinks'], function (result) {
		const checked = result.replaceYouTubeEmbedsWithLinks === true;
		const icon = document.querySelector('.icon-replace-youtube-embeds-with-links');
		icon.classList.replace(checked ? 'icon-film' : 'icon-link', checked ? 'icon-link' : 'icon-film');
		if (checked) highlightMenuIcon('media-tweaks');
		document.querySelector('#checkbox-replace-youtube-embeds-with-links').checked = checked;
		icon.style.backgroundColor = checked ? 'var(--accent)' : '';
		console.log('Replace YouTube Embeds With Links: ' + checked);
	});

	/* = Text = */

	// Text Post Preview Max Height
	BROWSER_API.storage.sync.get(['textPostPreviewMaxHeight'], function (result) {
		const value = validateInt(parseInt(result.textPostPreviewMaxHeight), -1, 500, -1);
		document.querySelector('#input-text-post-preview-max-height').value = value;
		document.querySelector('#text-post-preview-max-height').innerText = value >= 0 ? `${value}px` : '';
		if (value > -1) {
			document.querySelector('.icon-text-post-preview-height').style.backgroundColor = 'var(--accent)';
		}
		console.log(`Text Post Preview Max Height: ${value >= 0 ? value + 'px' : 'default'}`);
	});

	// Text Post Preview Fade
	BROWSER_API.storage.sync.get(['textPostPreviewFade'], function (result) {
		const checked = result.textPostPreviewFade === true;
		document.querySelector('#checkbox-text-post-preview-fade').checked = checked;
		if (checked) {
			highlightMenuIcon('media-tweaks');
			document.querySelectorAll('.icon-text-post-preview-fade').forEach((icon) => {
				icon.classList.add('active');
			});
		}
		console.log('Text Post Preview Fade: ' + checked);
	});

	// Text Post Preview Fade Height
	BROWSER_API.storage.sync.get(['textPostPreviewFade', 'textPostPreviewFadeHeight'], function (result) {
		const value = validateInt(parseInt(result.textPostPreviewFadeHeight), -1, 500, -1);
		document.querySelector('#input-text-post-preview-fade-height').value = value;
		document.querySelector('#text-post-preview-fade-height').innerText = value >= 0 ? `${value}px` : '';
		if (result.textPostPreviewFade === true && value > -1) {
			document.querySelector('.icon-text-post-preview-fade-height').style.backgroundColor = 'var(--accent)';
		}
		console.log(`Text Post Preview Fade Height: ${value >= 0 ? value + 'px' : 'default'}`);
	});

	// Compact Post Link Preview
	BROWSER_API.storage.sync.get(['compactPostLinkPreview'], function (result) {
		const checked = result.compactPostLinkPreview === true;
		document.querySelector('#checkbox-compact-post-link-preview').checked = checked;
		document.querySelector('.icon-compact-post-link-preview').style.backgroundColor = checked ? 'var(--accent)' : '';
		if (checked) highlightMenuIcon('media-tweaks');
		console.log('Compact Post Link Preview: ' + checked);
	});

	// Replace Post Link Preview With Text Link
	BROWSER_API.storage.sync.get(['replacePostLinkPreviewWithTextLink'], function (result) {
		const checked = result.replacePostLinkPreviewWithTextLink === true;
		document.querySelector('#checkbox-replace-post-link-preview-with-text-link').checked = checked;
		const icon = document.querySelector('.icon-replace-post-link-preview-with-text-link');
		icon.classList.replace(checked ? 'icon-background' : 'icon-link', checked ? 'icon-link' : 'icon-background');
		icon.style.backgroundColor = checked ? 'var(--accent)' : '';
		if (checked) highlightMenuIcon('media-tweaks');
		console.log('Replace Post Link Preview With Text Link: ' + checked);
	});

	// Full Width Expandos
	BROWSER_API.storage.sync.get(['fullWidthExpandos'], function (result) {
		const checked = result.fullWidthExpandos === true;
		document.querySelector('#checkbox-full-width-expandos').checked = checked;
		document.querySelector('.icon-full-width-expandos').style.backgroundColor = checked ? 'var(--accent)' : '';
		if (checked) highlightMenuIcon('media-tweaks');
		console.log('Full Width Expandos: ' + checked);
	});

	// Append Numbers To Post Images
	BROWSER_API.storage.sync.get(['numberedPostImages'], function (result) {
		const checked = result.numberedPostImages === true;
		document.querySelector('#checkbox-numbered-post-images').checked = checked;
		document.querySelector('.icon-numbered-post-images').style.backgroundColor = checked ? 'var(--accent)' : '';
		if (checked) highlightMenuIcon('media-tweaks');
		console.log('Numbered Post Images: ' + checked);
	});

	// Gallery Keyboard Navigation
	BROWSER_API.storage.sync.get(['galleryKeyboardNavigation'], function (result) {
		const checked = result.galleryKeyboardNavigation === true;
		document.querySelector('#checkbox-gallery-keyboard-navigation').checked = checked;
		document.querySelector('.icon-gallery-keyboard-navigation').style.backgroundColor = checked ? 'var(--accent)' : '';
		if (checked) highlightMenuIcon('media-tweaks');
		console.log('Gallery Keyboard Navigation: ' + checked);
	});

	// Click Lightbox Background To Close
	BROWSER_API.storage.sync.get(['clickLightboxBackgroundToClose'], function (result) {
		const checked = result.clickLightboxBackgroundToClose === true;
		document.querySelector('#checkbox-click-lightbox-background-to-close').checked = checked;
		document.querySelector('.icon-click-lightbox-background-to-close').style.backgroundColor = checked ? 'var(--accent)' : '';
		if (checked) highlightMenuIcon('media-tweaks');
		console.log('Click Lightbox Background To Close: ' + checked);
	});

	// Comment Image Hyperlink Thumbnails
	BROWSER_API.storage.sync.get(['commentImageThumbnails'], function (result) {
		const checked = result.commentImageThumbnails === true;
		document.querySelector('#checkbox-comment-image-thumbnails').checked = checked;
		document.querySelector('.icon-comment-image-thumbnails').style.backgroundColor = checked ? 'var(--accent)' : '';
		BROWSER_API.permissions.contains({ origins: ['*://*.imgur.com/*', '*://*.postimg.cc/*', '*://*.ibb.co/*'] }, (granted) => {
			document.querySelector('#perm-warning-comment-image-thumbnails').hidden = !checked || granted;
		});
		if (checked) highlightMenuIcon('media-tweaks');
		console.log('Comment Image Hyperlink Thumbnails: ' + checked);
	});

	// Hide Original Comment Image Links
	BROWSER_API.storage.sync.get(['hideCommentImageLinks'], function (result) {
		const checked = result.hideCommentImageLinks === true;
		document.querySelector('#checkbox-hide-comment-image-links').checked = checked;
		const icon = document.querySelector('.icon-hide-comment-image-links');
		icon.style.backgroundColor = checked ? 'var(--accent)' : '';
		icon.classList.replace(checked ? 'icon-link' : 'icon-link-slash', checked ? 'icon-link-slash' : 'icon-link');
		console.log('Hide Comment Image Links: ' + checked);
	});

	// Comment Image Thumbnail Width
	BROWSER_API.storage.sync.get(['commentImageThumbnailWidth'], function (result) {
		const value = validateInt(parseInt(result.commentImageThumbnailWidth), 40, 600, 200);
		const isDefault = value === 40;
		document.querySelector('#input-comment-image-thumbnail-width').value = value;
		document.querySelector('#comment-image-thumbnail-width-value').innerText = value === 40 ? '200px' : `${value}px`;
		document.querySelector('.icon-comment-image-thumbnail-width').style.backgroundColor = isDefault ? '' : 'var(--accent)';
		console.log(`Comment Image Thumbnail Width: ${value === 40 ? 'Off (200px)' : value + 'px'}`);
	});

	// Autoplay Videos
	BROWSER_API.storage.sync.get(['autoplayVideos'], function (result) {
		let checked = false;
		if (result.autoplayVideos === true) {
			BROWSER_API.permissions.contains({ permissions: ['scripting'] }, (granted) => {
				if (granted) {
					console.debug('[RedditEnhancer] autoplayVideos: "scripting" permission granted');
					checked = true;
				} else {
					console.debug('[RedditEnhancer] autoplayVideos: "scripting" permission not granted');
				}
				document.querySelector('#checkbox-autoplay-videos').checked = checked;
				document.querySelector('.icon-autoplay-videos').style.backgroundColor = checked ? 'var(--accent)' : '';
				if (checked) highlightMenuIcon('media-tweaks');
				console.log('Autoplay Videos: ' + checked);
			});
		} else {
			document.querySelector('#checkbox-autoplay-videos').checked = false;
			console.log('Autoplay Videos: false');
		}
	});

	// Autoplay GIFs
	BROWSER_API.storage.sync.get(['autoplayGifs'], function (result) {
		let checked = false;
		if (result.autoplayGifs === true) {
			BROWSER_API.permissions.contains({ permissions: ['scripting'] }, (granted) => {
				if (granted) {
					console.debug('[RedditEnhancer] autoplayGifs: "scripting" permission granted');
					checked = true;
				} else {
					console.debug('[RedditEnhancer] autoplayGifs: "scripting" permission not granted');
				}
				document.querySelector('#checkbox-autoplay-gifs').checked = checked;
				document.querySelector('.icon-autoplay-gifs').style.backgroundColor = checked ? 'var(--accent)' : '';
				if (checked) highlightMenuIcon('media-tweaks');
				console.log('Autoplay Gifs: ' + checked);
			});
		} else {
			document.querySelector('#checkbox-autoplay-gifs').checked = false;
			console.log('Autoplay Gifs: false');
		}
	});

	// Autoplay Comment GIFs
	BROWSER_API.storage.sync.get(['autoplayCommentGifs'], function (result) {
		let checked = false;
		if (result.autoplayCommentGifs === true) {
			BROWSER_API.permissions.contains({ permissions: ['scripting'] }, (granted) => {
				if (granted) {
					console.debug('[RedditEnhancer] autoplayCommentGifs: "scripting" permission granted');
					checked = true;
				} else {
					console.debug('[RedditEnhancer] autoplayCommentGifs: "scripting" permission not granted');
				}
				document.querySelector('#checkbox-autoplay-comment-gifs').checked = checked;
				document.querySelector('.icon-autoplay-comment-gifs').style.backgroundColor = checked ? 'var(--accent)' : '';
				if (checked) highlightMenuIcon('media-tweaks');
				console.log('Autoplay Comment GIFs: ' + checked);
			});
		} else {
			document.querySelector('#checkbox-autoplay-comment-gifs').checked = false;
			console.log('Autoplay Comment GIFs: false');
		}
	});
}
