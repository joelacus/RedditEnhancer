// ────────────────────────────────────────────────────────────────────────────
// Popup / Inputs / Style Tweaks
// ────────────────────────────────────────────────────────────────────────────

import { debounce } from '../../utilities/debounce';
import { sendMessage } from '../../utilities/send_message';
import { base64ImageOptimiser } from '../../utilities/image_to_base64';
import { isPresetThemeId } from '../../utilities/theme_list';

// Toggle - Mind The Gap
document.querySelector('#checkbox-hide-gap').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ hideGap: this.checked });
	sendMessage({ hideGap: this.checked });
	document.querySelector('.hide-gap').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Add Drop Shadow
document.querySelector('#checkbox-add-drop-shadow').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ addDropShadow: this.checked });
	sendMessage({ addDropShadow: this.checked });
	const icon = document.querySelector('.icon-add-drop-shadow');
	icon.style.backgroundColor = this.checked ? 'var(--accent)' : '';
	icon.classList.replace(this.checked ? 'icon-light-off' : 'icon-light-on', this.checked ? 'icon-light-on' : 'icon-light-off');
});

// Toggle - Drop Shadow CSS Override
document.querySelector('#checkbox-shadow-override').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ overrideDropShadow: this.checked });
	sendMessage({ overrideDropShadow: this.checked });
	document.querySelector('.icon-drop-shadow-override').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Input - Drop Shadow Override CSS
const saveOverrideDropShadowCSS = debounce(function (css) {
	BROWSER_API.storage.sync.set({ overrideDropShadowCSS: css });
}, 500);
document.querySelector('#input-shadow-override-css').addEventListener('input', function () {
	sendMessage({ overrideDropShadowCSS: this.value });
	saveOverrideDropShadowCSS(this.value);
});

// Toggle - Modernise Old Reddit
document.querySelector('#checkbox-modern-old-reddit').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ moderniseOldReddit: this.checked });
	BROWSER_API.storage.sync.set({ hideHeaderSubBar: this.checked });
	BROWSER_API.storage.sync.set({ hideSideMenuOld: this.checked });
	BROWSER_API.storage.sync.set({ largerClassicPost: this.checked });
	document.querySelector('.icon-modern-old-reddit').style.backgroundColor = this.checked ? 'var(--accent)' : '';
	document.querySelector('.icon-hide-header-sub-bar').style.backgroundColor = this.checked ? 'var(--accent)' : '';
	document.querySelector('.icon-hide-side-menu-old').style.backgroundColor = this.checked ? 'var(--accent)' : '';
	document.querySelector('.icon-larger-classic-post').style.backgroundColor = this.checked ? 'var(--accent)' : '';
	sendMessage({ moderniseOldReddit: this.checked });
	sendMessage({ hideHeaderSubBar: this.checked });
	sendMessage({ hideSideMenuOld: this.checked });
	sendMessage({ largerClassicPost: this.checked });
	document.querySelector('#checkbox-hide-header-sub-bar').checked = this.checked;
	document.querySelector('#checkbox-hide-side-menu-old').checked = this.checked;
	document.querySelector('#checkbox-larger-classic-post').checked = this.checked;
});

// Toggle - Modernise Old Reddit - Light Mode
document.querySelector('#checkbox-modern-old-reddit-light').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ moderniseOldRedditLight: this.checked });
	sendMessage({ moderniseOldRedditLight: this.checked });
	const icon = document.querySelector('.icon-modern-old-reddit-light');
	icon.style.backgroundColor = this.checked ? 'var(--accent)' : '';
	icon.classList.replace(this.checked ? 'icon-sun' : 'icon-sun-fill', this.checked ? 'icon-sun-fill' : 'icon-sun');
});

// Toggle - Header Background Colour
document.querySelector('#checkbox-header-bg-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeHeaderBackgroundColour: this.checked });
	sendMessage({ themeHeaderBackgroundColour: this.checked });
	document.querySelector('.icon-header-bg-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Header Text Colour
document.querySelector('#checkbox-header-text-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeHeaderTextColour: this.checked });
	sendMessage({ themeHeaderTextColour: this.checked });
	document.querySelector('.icon-header-text-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Post Background Colour
document.querySelector('#checkbox-post-bg-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themePostBackgroundColour: this.checked });
	sendMessage({ themePostBackgroundColour: this.checked });
	document.querySelector('.icon-post-bg-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Post Text Colour
document.querySelector('#checkbox-post-text-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themePostTextColour1: this.checked });
	sendMessage({ themePostTextColour1: this.checked });
	document.querySelector('.icon-post-text-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Post Comments Text Colour
document.querySelector('#checkbox-post-comments-text-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themePostCommentsTextColour1: this.checked });
	sendMessage({ themePostCommentsTextColour1: this.checked });
	document.querySelector('.icon-post-comments-text-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Post Comments Secondary Text Colour
document.querySelector('#checkbox-post-comments-secondary-text-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themePostCommentsTextColour2: this.checked });
	sendMessage({ themePostCommentsTextColour2: this.checked });
	document.querySelector('.icon-post-comments-secondary-text-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Comment Hyperlink Colour
document.querySelector('#checkbox-comment-hyperlink-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeCommentHyperlinkColour: this.checked });
	sendMessage({ themeCommentHyperlinkColour: this.checked });
	document.querySelector('.icon-comment-hyperlink-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Comment Hyperlink Visited Colour
document.querySelector('#checkbox-comment-hyperlink-visited-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeCommentHyperlinkVisitedColour: this.checked });
	sendMessage({ themeCommentHyperlinkVisitedColour: this.checked });
	document.querySelector('.icon-comment-hyperlink-visited-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Post Followed Text Colour
document.querySelector('#checkbox-post-followed-text-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themePostFollowedTextColour: this.checked });
	sendMessage({ themePostFollowedTextColour: this.checked });
	document.querySelector('.icon-post-followed-text-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Post Visited Text Colour
document.querySelector('#checkbox-post-visited-text-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themePostVisitedTextColour: this.checked });
	sendMessage({ themePostVisitedTextColour: this.checked });
	document.querySelector('.icon-post-visited-text-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Post Text Secondary Colour
document.querySelector('#checkbox-post-text-colour-2').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themePostTextColour2: this.checked });
	sendMessage({ themePostTextColour2: this.checked });
	document.querySelector('.icon-post-text-colour-2').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Post Border Colour
document.querySelector('#checkbox-post-border-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themePostBorderColour: this.checked });
	sendMessage({ themePostBorderColour: this.checked });
	document.querySelector('.icon-post-border-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Dropdown - Base Theme
const presetDropdown = document.querySelector('#select-theme-preset');
const presetMenu = document.querySelector('#select-theme-preset-menu');
const presetOpacitySlider = document.querySelector('#input-theme-opacity');
const presetOpacityRow = document.querySelector('.theme-opacity-row');

function themeBaseLabel(value) {
	const item = document.querySelector(`#select-theme-preset-menu li[data-value="${value}"]`);
	return item ? item.querySelector('span').textContent : 'None';
}

function updateThemeBaseUi(preset) {
	const isNone = !isPresetThemeId(preset);
	presetOpacitySlider.disabled = isNone;
	presetOpacityRow.classList.toggle('disabled', isNone);
	document.querySelector('#chosen-theme-preset').textContent = themeBaseLabel(preset);
	document.querySelector('.icon-theme-preset').style.backgroundColor = isNone ? '' : 'var(--accent)';
	document.querySelector('.icon-theme-opacity').style.setProperty('--text-grey', !isNone && parseInt(presetOpacitySlider.value, 10) !== 100 ? 'var(--accent)' : '');
}

presetDropdown.querySelector('.select').addEventListener('click', function () {
	if (presetDropdown.classList.contains('active')) {
		presetDropdown.classList.remove('active');
		presetMenu.style.maxHeight = '0';
	} else {
		presetDropdown.classList.add('active');
		presetMenu.style.maxHeight = Math.min(presetMenu.scrollHeight, 280) + 'px';
	}
});

presetMenu.querySelectorAll('li').forEach(function (item) {
	item.addEventListener('click', function () {
		const value = item.dataset.value;
		const preset = isPresetThemeId(value) ? value : 'none';
		BROWSER_API.storage.sync.set({ themeBase: preset });
		sendMessage({ themeBase: preset });
		updateThemeBaseUi(preset);
		presetDropdown.classList.remove('active');
		presetMenu.style.maxHeight = '0';
	});
});

// Slider - Base Theme Opacity
const saveThemeBaseOpacity = debounce(function (value) {
	BROWSER_API.storage.sync.set({ themeBaseOpacity: value });
}, 250);
presetOpacitySlider.addEventListener('input', function () {
	const value = parseInt(this.value, 10);
	document.querySelector('#theme-opacity-value').textContent = `${value}%`;
	document.querySelector('.icon-theme-opacity').style.setProperty('--text-grey', !this.disabled && value !== 100 ? 'var(--accent)' : '');
	sendMessage({ themeBaseOpacity: value });
	saveThemeBaseOpacity(value);
});

// Slider - Theme Blur
const saveThemeBlur = debounce(function (value) {
	BROWSER_API.storage.sync.set({ themeBlur: value });
}, 500);
document.querySelector('#input-theme-blur').addEventListener('input', function () {
	document.querySelector('.icon-theme-blur').style.backgroundColor = this.value != 0 ? 'var(--accent)' : '';
	document.querySelector('#theme-blur-value').innerText = `${this.value}px`;
	sendMessage({ themeBlur: this.value });
	saveThemeBlur(this.value);
});

// Toggle - Theme Exceptions
document.querySelector('#checkbox-theme-exceptions-enable').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeExceptionsEnable: this.checked });
	document.querySelector('.icon-theme-exceptions').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Button - Theme Whitelist
document.querySelector('#btn-theme-whitelist').addEventListener('click', function () {
	this.classList.add('tab-active');
	document.querySelector('#btn-theme-whitelist').nextElementSibling.classList.remove('tab-active');
	document.querySelector('[data-lang="ThemeWhitelistInfo"]').classList.remove('hidden');
	document.querySelector('[data-lang="ThemeBlacklistInfo"]').classList.add('hidden');
	BROWSER_API.storage.sync.set({ themeExceptionMode: 'whitelist' });
});

// Button - Theme Blacklist
document.querySelector('#btn-theme-blacklist').addEventListener('click', function () {
	this.classList.add('tab-active');
	document.querySelector('#btn-theme-blacklist').previousElementSibling.classList.remove('tab-active');
	document.querySelector('[data-lang="ThemeBlacklistInfo"]').classList.remove('hidden');
	document.querySelector('[data-lang="ThemeWhitelistInfo"]').classList.add('hidden');
	BROWSER_API.storage.sync.set({ themeExceptionMode: 'blacklist' });
});

// Textarea - Theme Exceptions
document.querySelector('#input-theme-exceptions').addEventListener(
	'input',
	debounce(function () {
		BROWSER_API.storage.sync.set({ themeExceptionSubList: this.value });
	}, 500),
);

// Toggle - Larger Classic Post
document.querySelector('#checkbox-larger-classic-post').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ largerClassicPost: this.checked });
	sendMessage({ largerClassicPost: this.checked });
	document.querySelector('.icon-larger-classic-post').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Sidebar Text Colour
document.querySelector('#checkbox-sidebar-text-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeSidebarTextColour: this.checked });
	sendMessage({ themeSidebarTextColour: this.checked });
	document.querySelector('.icon-sidebar-text-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Sidebar Background Colour
document.querySelector('#checkbox-sidebar-bg-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeSidebarBgColour: this.checked });
	sendMessage({ themeSidebarBgColour: this.checked });
	document.querySelector('.icon-sidebar-bg-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Side Menu Text Colour
document.querySelector('#checkbox-sidemenu-text-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeSidemenuTextColour: this.checked });
	sendMessage({ themeSidemenuTextColour: this.checked });
	document.querySelector('.icon-sidemenu-text-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Side Menu Background Colour
document.querySelector('#checkbox-sidemenu-bg-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeSidemenuBgColour: this.checked });
	sendMessage({ themeSidemenuBgColour: this.checked });
	document.querySelector('.icon-sidemenu-bg-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Side Menu Button Hover Colour
document.querySelector('#checkbox-sidemenu-button-hover-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeSidemenuButtonHoverColour: this.checked });
	sendMessage({ themeSidemenuButtonHoverColour: this.checked });
	document.querySelector('.icon-sidemenu-button-hover-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Post Content And Comments Link Colour
document.querySelector('#checkbox-post-content-and-comments-link-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themePostContentAndCommentsLinkColour: this.checked });
	sendMessage({ themePostContentAndCommentsLinkColour: this.checked });
	document.querySelector('.icon-post-content-and-comments-link-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Searchbar Background Colour
document.querySelector('#checkbox-searchbar-bg-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeSearchbarBgColour: this.checked });
	sendMessage({ themeSearchbarBgColour: this.checked });
	document.querySelector('.icon-searchbar-bg-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Searchbar Border Colour
/*document.querySelector('#checkbox-searchbar-border-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeSearchbarBorderColour: this.checked });
	sendMessage({ themeSearchbarBorderColour: this.checked });
	document.querySelector('.icon-searchbar-border-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});*/

// Toggle - Searchbar Focused/Dropdown Background Colour
document.querySelector('#checkbox-searchbar-dropdown-bg-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeSearchbarDropdownBgColour: this.checked });
	sendMessage({ themeSearchbarDropdownBgColour: this.checked });
	document.querySelector('.icon-searchbar-dropdown-bg-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Slider - Theme Border Radius Amount
const saveBorderRadiusAmount = debounce(function (value) {
	BROWSER_API.storage.sync.set({ borderRadiusAmount: value });
}, 500);
document.querySelector('#input-border-radius-amount').addEventListener('input', function () {
	document.querySelector('#border-radius-amount-value').textContent = this.value != -1 ? this.value + 'px' : '';
	document.querySelector('.icon-border-radius-amount').style.backgroundColor = this.value != -1 ? 'var(--accent)' : '';
	sendMessage({ borderRadiusAmount: this.value });
	saveBorderRadiusAmount(this.value);
});

// Toggle - Post Upvote Colour
document.querySelector('#checkbox-post-upvote-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themePostUpvoteColour: this.checked });
	sendMessage({ themePostUpvoteColour: this.checked });
	document.querySelector('.icon-post-upvote-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Post Downvote Colour
document.querySelector('#checkbox-post-downvote-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themePostDownvoteColour: this.checked });
	sendMessage({ themePostDownvoteColour: this.checked });
	document.querySelector('.icon-post-downvote-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - OP Comment Highlight Colour
document.querySelector('#checkbox-op-comment-highlight-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeOpCommentHighlightColour: this.checked });
	sendMessage({ themeOpCommentHighlightColour: this.checked });
	document.querySelector('.icon-op-comment-highlight-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Button - Reset OP Comment Highlight Colour
document.querySelector('#btn-reset-op-comment-highlight-colour').addEventListener('click', function () {
	const default_colour = 'rgba(217,57,0,.07)';
	BROWSER_API.storage.sync.set({ themeOpCommentHighlightColourCSS: default_colour });
	sendMessage({ themeOpCommentHighlightColourCSS: default_colour });
	const get_picker = colour_pickers.find((item) => item.id === 'op-comment-highlight')?.picker;
	if (get_picker) get_picker.setColor(default_colour);
});

// Toggle - Post Comment Action Row Colour
document.querySelector('#checkbox-post-comment-action-row-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themePostCommentActionRowColour: this.checked });
	sendMessage({ themePostCommentActionRowColour: this.checked });
	document.querySelector('.icon-post-comment-action-row-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Full Width Banner
document.querySelector('#checkbox-full-width-banner').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ fullWidthBanner: this.checked });
	sendMessage({ fullWidthBanner: this.checked });
	document.querySelector('.icon-full-width-banner').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Compact Header Bar & Side Menu
document.querySelector('#checkbox-compact-header-side-menu').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ compactHeaderSideMenu: this.checked });
	sendMessage({ compactHeaderSideMenu: this.checked });
	document.querySelector('.icon-compact-header-side-menu').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Classic Old Header
document.querySelector('#checkbox-classic-old-ui').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ classicOldUI: this.checked });
	sendMessage({ classicOldUI: this.checked });
	document.querySelector('.icon-classic-old-ui').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Multicoloured Post Page Comment Thread Lines
document.querySelector('#checkbox-multicoloured-comment-thread-lines').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ multicolouredThreadLines: this.checked });
	sendMessage({ multicolouredThreadLines: this.checked });
	document.querySelector('.icon-multicoloured-comment-thread-lines').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Input - Multicoloured Post Page Comment Thread Lines Colour List
const saveMulticolouredThreadLinesColours = debounce(function (list_value) {
	const isEnabled = document.querySelector('#checkbox-multicoloured-comment-thread-lines').checked;
	sendMessage({ multicolouredThreadLines: { isEnabled, list_value } });
	BROWSER_API.storage.sync.set({ multicolouredThreadLinesColours: list_value });
}, 500);
document.querySelector('#input-multicoloured-comment-thread-lines-colour-list').addEventListener('input', function () {
	saveMulticolouredThreadLinesColours(this.value);
});

// Toggle - Post Table Border Colour
document.querySelector('#checkbox-post-table-border-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themePostTableBorderColour: this.checked });
	sendMessage({ themePostTableBorderColour: this.checked });
	document.querySelector('.icon-post-table-border-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Custom Header Logo
document.querySelector('#checkbox-custom-header-logo').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ customHeaderLogo: this.checked });
	sendMessage({ customHeaderLogo: this.checked });
	document.querySelector('.icon-custom-header-logo').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Input - Custom Header Logo URL
const saveCustomHeaderLogoUrl = debounce(function (value) {
	sendMessage({ setCustomHeaderLogoUrl: value });
	BROWSER_API.storage.sync.set({ customHeaderLogoUrl: value });
}, 500);
document.querySelector('#input-custom-header-logo-url').addEventListener('input', function () {
	saveCustomHeaderLogoUrl(this.value);
});

// Button - Upload Header Logo Image
const fileInput = document.createElement('input');
fileInput.type = 'file';
fileInput.accept = 'image/*';
fileInput.style.display = 'none';
document.body.appendChild(fileInput);

document.querySelector('#btn-upload-header-logo-image').addEventListener('click', function () {
	if (document.querySelector('body#popup')) {
		this.classList.add('disabled');
		document.querySelector('#upload-header-logo-image-info').style.display = '';
		return;
	}
	fileInput.click();
});

fileInput.addEventListener('change', function () {
	const file = this.files[0];
	if (!file) return;

	if (!file.type.startsWith('image/')) {
		console.log('Not an image file');
		this.value = '';
		return;
	}

	base64ImageOptimiser(file, 230, 48)
		.then(function (result) {
			const base64 = result.base64;
			const bytes = parseInt(result.base64SizeBytes);
			const maxBytes = 8192;
			if (bytes < maxBytes) {
				BROWSER_API.storage.sync.set({ customHeaderLogoUrl: base64 });
				BROWSER_API.storage.local.set({ customHeaderLogoUrl: '' });
			} else {
				console.log(`Base64 too big for sync. ${bytes} < ${maxBytes} bytes. Saving to local storage instead.`);
				BROWSER_API.storage.local.set({ customHeaderLogoUrl: base64 });
				BROWSER_API.storage.sync.set({ customHeaderLogoUrl: '' });
			}
			fileInput.value = '';
			document.querySelector('#input-custom-header-logo-url').value = base64;
			sendMessage({ setCustomHeaderLogoUrl: base64 });
		})
		.catch(function (error) {
			console.log('Image upload failed:', error);
			fileInput.value = '';
			document.querySelector('#input-custom-header-logo-url').value = '';
		});
});

// Toggle - Attach Side Menu Header
document.querySelector('#checkbox-attach-side-menu-header').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ attachSideMenuHeader: this.checked });
	sendMessage({ attachSideMenuHeader: this.checked });
	document.querySelector('.icon-attach-side-menu-header').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Opt Out Attach Side Menu
document.querySelector('#checkbox-opt-out-attach-side-menu').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ optOutAttachSideMenu: this.checked });
	sendMessage({ optOutAttachSideMenu: this.checked });
	const icon = document.querySelector('.icon-opt-out-attach-side-menu');
	icon.style.backgroundColor = this.checked ? 'var(--accent)' : '';
	icon.classList.replace(this.checked ? 'icon-dropdown' : 'icon-dropdown-slash', this.checked ? 'icon-dropdown-slash' : 'icon-dropdown');
});

// Toggle - Left Side Vote Buttons
document.querySelector('#checkbox-left-side-vote-buttons').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ leftSideVoteButtons: this.checked });
	sendMessage({ leftSideVoteButtons: this.checked });
	document.querySelector('.icon-left-side-vote-buttons').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Subreddit Display Name Banner
document.querySelector('#checkbox-subreddit-display-name-banner').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ subredditDisplayNameBanner: this.checked });
	sendMessage({ subredditDisplayNameBanner: this.checked });
	document.querySelector('.icon-subreddit-display-name-banner').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Right Side Post Thumbnails
document.querySelector('#checkbox-right-side-post-thumbnails').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ rightSidePostThumbnails: this.checked });
	sendMessage({ rightSidePostThumbnails: this.checked });
	document.querySelector('.icon-right-side-post-thumbnails').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Force Dark Mode
document.querySelector('#checkbox-force-dark-mode').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ forceDarkMode: this.checked });
	sendMessage({ forceDarkMode: this.checked });
	document.querySelector('.icon-force-dark-mode').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Sub Header Background Colour
document.querySelector('#checkbox-sub-header-bg-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeSubHeaderBackgroundColour: this.checked });
	sendMessage({ themeSubHeaderBackgroundColour: this.checked });
	document.querySelector('.icon-sub-header-bg-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Profile Header Background Colour
document.querySelector('#checkbox-profile-header-bg-colour').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ themeProfileHeaderBgColour: this.checked });
	sendMessage({ themeProfileHeaderBgColour: this.checked });
	document.querySelector('.icon-profile-header-bg-colour').style.backgroundColor = this.checked ? 'var(--accent)' : '';
});

// Toggle - Hide Profile Avatar Border
document.querySelector('#checkbox-hide-profile-avatar-border').addEventListener('change', function () {
	BROWSER_API.storage.sync.set({ hideProfileAvatarBorder: this.checked });
	sendMessage({ hideProfileAvatarBorder: this.checked });
	const icon = document.querySelector('.icon-hide-profile-avatar-border');
	icon.style.backgroundColor = this.checked ? 'var(--accent)' : '';
	icon.classList.replace(this.checked ? 'icon-show' : 'icon-hide', this.checked ? 'icon-hide' : 'icon-show');
});

// Slider - Profile Avatar Scale
const saveScaleProfileAvatar = debounce(function (value) {
	BROWSER_API.storage.sync.set({ scaleProfileAvatar: value });
}, 500);
document.querySelector('#input-scale-profile-avatar').addEventListener('input', function () {
	document.querySelector('.icon-scale-profile-avatar').style.backgroundColor = this.value != 1 ? 'var(--accent)' : '';
	document.querySelector('#scale-profile-avatar-value').innerText = `${this.value}x`;
	sendMessage({ scaleProfileAvatar: this.value });
	saveScaleProfileAvatar(this.value);
});
