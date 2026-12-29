// ────────────────────────────────────────────────────────────────────────────
// Restore Backup Config File
// ────────────────────────────────────────────────────────────────────────────

import i18next from 'i18next';
import HttpBackend from 'i18next-http-backend';
import './restore_config.css';
import { applyPageTheme } from './utilities/theme_list.js';

const searchParams = new URLSearchParams(window.location.search);

// ─── Theme ──────────────────────────────────────────────────────────────────

applyPageTheme(searchParams.get('theme'));

// ─── i18n ───────────────────────────────────────────────────────────────────

const lang = searchParams.get('lang');
init_i18n(lang);

function init_i18n(lang) {
	i18next
		.use(HttpBackend)
		.init({
			lng: lang,
			fallbackLng: 'en',
			backend: {
				loadPath: '/_locales/{{lng}}/messages.json',
			},
			showSupportNotice: false,
		})
		.then(() => {
			translate();
		});
}

function translate() {
	document.querySelectorAll('[data-lang]').forEach(function (item) {
		const text = item.getAttribute('data-lang');
		item.textContent = i18next.t(text + '.message');
	});
}

// ─── Import via button ──────────────────────────────────────────────────────

let form = document.querySelector('#import-backup');
let file = document.querySelector('#backup-file');
form.addEventListener('submit', handleSubmit);
function handleSubmit(event) {
	event.preventDefault();
	if (!file.value.length) return; // If there's no file, do nothing
	let reader = new FileReader(); // Create a new FileReader() object
	reader.onload = checkFile; // Setup the callback event to run when the file is read
	reader.readAsText(file.files[0]); // Read the file
}

// Add an event listener to the file input element
const fileInput = document.getElementById('backup-file');
const fileLabel = document.getElementById('file-label');
fileInput.addEventListener('change', function () {
	// Get the selected file name
	const fileName = this.files[0].name;

	// Update the label text with the selected file name
	fileLabel.textContent = fileName;
});

// Disable drag/drop on body
document.body.addEventListener('dragover', function (event) {
	event.preventDefault();
});
document.body.addEventListener('drop', function (event) {
	event.preventDefault();
});

// ─── Import via drag/drop ───────────────────────────────────────────────────

let dropArea = document.getElementById('drop-area');
dropArea.addEventListener('dragenter', handleDragEnter, false);
dropArea.addEventListener('dragleave', handleDragLeave, false);
dropArea.addEventListener('dragover', handleDragOver, false);
dropArea.addEventListener('drop', handleDrop, false);

function handleDragEnter(e) {
	e.preventDefault();
	e.stopPropagation();
	document.querySelector('#drop-area').classList.remove('highlight');
	document.querySelector('#drop-area').classList.add('highlight');
}

function handleDragLeave(e) {
	e.preventDefault();
	e.stopPropagation();
	document.querySelector('#drop-area').classList.remove('highlight');
}

function handleDragOver(e) {
	e.preventDefault();
	e.stopPropagation();
	document.querySelector('#drop-area').classList.remove('highlight');
	document.querySelector('#drop-area').classList.add('highlight');
}

function handleDrop(e) {
	e.preventDefault();
	e.stopPropagation();
	let dt = e.dataTransfer;
	let files = dt.files;
	handleFiles(files);
}

function handleFiles(files) {
	[...files].forEach(function (file) {
		window.inputFile = file;
		if (file.type === 'application/json') {
			let reader = new FileReader();
			reader.onload = checkDroppedFile;
			reader.readAsText(file);
		} else {
			document.querySelector('#dropped-file-name').textContent = 'Invalid File';
			document.querySelector('#drop-area').classList.remove('highlight');
			document.querySelector('#drop-area').classList.remove('green');
			document.querySelector('#drop-area').classList.add('red');
			document.querySelector('#restore-backup').setAttribute('disabled', 'disabled');
		}
	});
}

// ─── Verify ─────────────────────────────────────────────────────────────────

function checkFile(event) {
	let str = event.target.result;
	let json = JSON.parse(str);
	const file = json.file;
	// Full config backups and the Block Manager / Tag Manager single-store
	// backups are all restorable here.
	const validFiles = ['RedditEnhancer_backup', 'RedditEnhancer_blocks', 'RedditEnhancer_user_tags'];
	if (validFiles.includes(file)) {
		console.log('[RedditEnhancer] Backup file loaded');
		document.querySelector('.form-container').classList.remove('red');
		document.querySelector('.form-container').classList.add('green');
		document.querySelector('#restore-backup').removeAttribute('disabled');
		window.jsonData = json;
	} else {
		console.log('[RedditEnhancer] Invalid backup file');
		document.querySelector('.form-container').classList.remove('green');
		document.querySelector('.form-container').classList.add('red');
		document.querySelector('#restore-backup').setAttribute('disabled', 'disabled');
	}
}

function checkDroppedFile(event) {
	let str = event.target.result;
	let json = JSON.parse(str);
	const file = json.file;
	// Full config backups and the Block Manager / Tag Manager single-store
	// backups are all restorable here.
	const validFiles = ['RedditEnhancer_backup', 'RedditEnhancer_blocks', 'RedditEnhancer_user_tags'];
	if (validFiles.includes(file)) {
		console.log('[RedditEnhancer] Backup file loaded');
		if (typeof inputFile != 'undefined') {
			const name = inputFile.name;
			document.querySelector('#dropped-file-name').textContent = name;
			document.querySelector('#drop-area').classList.remove('highlight');
			document.querySelector('#drop-area').classList.remove('red');
			document.querySelector('#drop-area').classList.add('green');
			window.jsonData = json;
		}
		document.querySelector('#restore-backup').removeAttribute('disabled');
	} else {
		console.log('[RedditEnhancer] Invalid backup file');
		document.querySelector('#dropped-file-name').textContent = 'Invalid File';
		document.querySelector('#drop-area').classList.remove('highlight');
		document.querySelector('#drop-area').classList.remove('green');
		document.querySelector('#drop-area').classList.add('red');
		document.querySelector('#restore-backup').setAttribute('disabled', 'disabled');
	}
}

// ─── Restore ────────────────────────────────────────────────────────────────

// Restore button
document.querySelector('#restore-backup').addEventListener('click', function () {
	restoreBackup(jsonData);
});

// Local image data: uploaded header logo and backgrounds, routed to storage.local by the background handler.

// Restore Backup
async function restoreBackup(json) {
	var validKeys = [];
	const conditionalValidKeys = [];
	if (INCLUDE_WALL_BYPASS) {
		conditionalValidKeys.push('bypassOldRedditLoginWall');
	}
	for (var key in json) {
		if (
			[
				'addDownloadVideoButton',
				'addDropShadow',
				'addonTheme',
				'addonThemeDark',
				'addonThemeLight',
				'addProfilePicturesToComments',
				'alwaysShowCommentOptions',
				'alwaysShowPostOptions',
				'attachSideMenuHeader',
				'autoCollapseAutoModeratorComment',
				'autoExpandCompactPosts',
				'autoExpandValue',
				'autoLoadMoreComments',
				'autoLoadMoreCommentsDownvotedOnly',
				'autoplayCommentGifs',
				'autoplayGifs',
				'autoplayVideos',
				'autoRedirectVersion',
				'betterCommentBox',
				'blockStore',
				'bgBlur',
				'bionicReaderBgColour',
				'bionicReaderBgColourCSS',
				'bionicReaderComments',
				'bionicReaderFontColour',
				'bionicReaderFontColourCSS',
				'bionicReaderPosts',
				'borderRadiusAmount',
				'cannedMessages',
				'cannedMessagesList',
				'classicOldUI',
				'cleanLink',
				'clickLightboxBackgroundToClose',
				'collapseEmptySidebar',
				'commentAbsoluteTimestampFormat',
				'commentImageThumbnails',
				'commentImageThumbnailWidth',
				'commentsLimit',
				'compactHeaderSideMenu',
				'compactPostLinkPreview',
				'createPostBodyFontSize',
				'createPostTitleFontSize',
				'customBackground',
				'customBackgrounds',
				'customFonts',
				'customHeaderLogo',
				'customHeaderLogoUrl',
				'defaultCommentsSortOption',
				'defaultFeedSortOption',
				'defaultFeedTab',
				'defaultHomeFeedSortOption',
				'enableDefaultCommentsSortOption',
				'enableDefaultFeedSortOption',
				'enableDefaultHomeFeedSortOption',
				'expandCustomFeedWidth',
				'expandLayout',
				'expandLayoutWidth',
				'expandPostWidth',
				'expandSubWidth',
				'expandTopicFeedWidth',
				'expandUserProfileWidth',
				'feedPostContentFontSize',
				'feedPostContentFontWeight',
				'feedPostTitleFontSize',
				'feedPostTitleFontWeight',
				'forceCustomBgOldUI',
				'forceDarkMode',
				'forceShowVoteButtons',
				'fullWidthBanner',
				'fullWidthExpandos',
				'galleryKeyboardNavigation',
				'hideAdvertiseButton',
				'hideAiInSearch',
				'hideAnnouncementNotifications',
				'hideAwards',
				'hideBlockedKeywordComments',
				'hideBlockedKeywordCommentsList',
				'hideBlockedKeywordPosts',
				'hideBlockedKeywordPostsList',
				'hideBlockedLinkPosts',
				'hideBlockedLinkPostsList',
				'hideBlockedSearchEntries',
				'hideBlockedSubredditPosts',
				'hideBlockedSubredditPostsList',
				'hideBlockedUserComments',
				'hideBlockedUserCommentsList',
				'hideBlockedUserPosts',
				'hideBlockedUserPostsList',
				'hideBlurredMediaBackground',
				'hideChatButton',
				'hideCommentAwardOption',
				'hideCommentBrandAffiliateOption',
				'hideCommentDeleteOption',
				'hideCommentEditOption',
				'hideCommentFollowOption',
				'hideCommentImageLinks',
				'hideCommentKarma',
				'hideCommentReplyNotificationsOption',
				'hideCommentReportOption',
				'hideCommentSaveOption',
				'hideCommentShareOption',
				'hideCommunityHighlights',
				'hideCommunityStatus',
				'hideCompactViewBlankThumbnails',
				'hideCompactViewThumbnails',
				'hideCreatePostButton',
				'hideCustomFeedSidebar',
				'hideGamificationNotifications',
				'hideGap',
				'hideGetAppButton',
				'hideGetNewReddit',
				'hideHeaderBar',
				'hideHeaderSubBar',
				'hideHomeFeed',
				'hideHomeSidebar',
				'hideJoinButtonOnPosts',
				'hideJoinConversation',
				'hideJoinConversationPageBottom',
				'hideKarma',
				'hideLogoInSearch',
				'hideLowKarmaPosts',
				'hideModerationButton',
				'hideNotificationButton',
				'hideNSFW',
				'hideNsfwInSearchResults',
				'hidePageFooter',
				'hidePostAwardOption',
				'hidePostBackButton',
				'hidePostBrandAwarenessOption',
				'hidePostComments',
				'hidePostDeleteOption',
				'hidePostDivider',
				'hidePostEditOption',
				'hidePostHiddenMessage',
				'hidePostHideOption',
				'hidePostKarma',
				'hidePostNotificationOption',
				'hidePostNsfwOption',
				'hidePostReportOption',
				'hidePostSaveOption',
				'hidePostSidebar',
				'hidePostSpoilerOption',
				'hideProfileAvatarBorder',
				'hidePromoted',
				'hideRecentPosts',
				'hideRecommended',
				'hideRedditPremium',
				'hideRelatedCommunities',
				'hideRelatedPostsSection',
				'hideRepostButton',
				'hideSearchSidebar',
				'hideSearchSidebarNsfwUsers',
				'hideSideMenu',
				'hideSideMenuCommunitiesSection',
				'hideSideMenuCustomFeedsSection',
				'hideSideMenuFavouriteButton',
				'hideSideMenuGamesSection',
				'hideSideMenuModerationSection',
				'hideSideMenuOld',
				'hideSideMenuRecentSection',
				'hideSideMenuResourcesSection',
				'hideSideMenuTopicsSection',
				'hideSideMenuTopSection',
				'hideSubSidebar',
				'hideSubSidebarExceptionMode',
				'hideSubSidebarExceptionsEnable',
				'hideSubSidebarExceptionSubList',
				'hideTrendingTodayInSearchResults',
				'hideUsername',
				'hideUsernameInSubSidebar',
				'hideUserProfilePics',
				'hideUserSidebar',
				'hideVideoRecommendations',
				'hideVoteButtons',
				'imageScroll',
				'justOpenTheImage',
				'language',
				'largerClassicPost',
				'layoutCentre',
				'layoutOffset',
				'layoutPostOffset',
				'localData',
				'layoutSearchPageOffset',
				'layoutSubOffset',
				'layoutUserProfileOffset',
				'leftSideVoteButtons',
				'markPostAsReadButton',
				'markReadOnOpenExpandos',
				'maxImagePostHeight',
				'maxImageWidth',
				'maxVideoPostHeight',
				'maxVideoWidth',
				'menuOrder',
				'moderniseOldReddit',
				'moderniseOldRedditLight',
				'multicolouredThreadLines',
				'multicolouredThreadLinesColours',
				'nonStickyHeaderBar',
				'numberedPostImages',
				'openPostInNewTab',
				'openSubInNewTab',
				'optOutAttachSideMenu',
				'overrideDropShadow',
				'overrideDropShadowCSS',
				'postAbsoluteTimestampFormat',
				'postClassicHeight',
				'postCommentsFontSize',
				'postCommentsFontWeight',
				'postContentFontSize',
				'postContentFontWeight',
				'postSeparatorHeight',
				'themePostTableBorderColour',
				'postTitleFontSize',
				'postTitleFontWeight',
				'redditVersion',
				'redditUserTags',
				'rememberSideMenuSectionHiddenState',
				'rememberSideMenuSectionHiddenStateValues',
				'removeCommentButtonIcons',
				'replacePostImagesWithLinks',
				'replacePostImagesWithLinksHome',
				'replacePostImagesWithLinksSubreddits',
				'replacePostLinkPreviewWithTextLink',
				'replacePostVideosWithLinks',
				'replaceSearchPlaceholderText',
				'replaceYouTubeEmbedsWithLinks',
				'resizeMainContainerWidth',
				'rightSidePostThumbnails',
				'scalePostToFitImage',
				'scalePostToFitVideo',
				'scaleProfileAvatar',
				'scrollToNextRootComment',
				'scrollToNextRootCommentPosition',
				'scrollToPost',
				'shortenCleanLink',
				'showCommentAbsoluteTimestamp',
				'showCommunitiesFilter',
				'showExactVotes',
				'showMemberCount',
				'showPostAbsoluteTimestamp',
				'showPostAuthor',
				'showPostFlair',
				'showPostNumbers',
				'showToTopButton',
				'showToTopButtonFloat',
				'showUpvoteRatio',
				'sidebarToggleButton',
				'sideMenuIconsOnly',
				'sideMenuToggleButton',
				'sideMenuToggleButtonHiddenState',
				'sideMenuWidth',
				'snapSidebar',
				'solidColourBackground',
				'solidColourBackgroundCSS',
				'stickySort',
				'subredditDisplayNameBanner',
				'textPostPreviewFade',
				'textPostPreviewFadeHeight',
				'textPostPreviewMaxHeight',
				'themeBlur',
				'themeCodeBlockColourCSS',
				'themeCommentHyperlinkColour',
				'themeCommentHyperlinkColourCSS',
				'themeCommentHyperlinkVisitedColour',
				'themeCommentHyperlinkVisitedColourCSS',
				'themeExceptionMode',
				'themeExceptionsEnable',
				'themeExceptionSubList',
				'themeHeaderBackgroundColour',
				'themeHeaderBackgroundColourCSS',
				'themeHeaderTextColour',
				'themeHeaderTextColourCSS',
				'themeOpCommentHighlightColour',
				'themeOpCommentHighlightColourCSS',
				'themePostBackgroundColour',
				'themePostBackgroundColourCSS',
				'themePostBorderColour',
				'themePostBorderColourCSS',
				'themePostCommentActionRowColour',
				'themePostCommentsTextColour1',
				'themePostCommentsTextColour1CSS',
				'themePostCommentsTextColour2',
				'themePostCommentsTextColour2CSS',
				'themePostContentAndCommentsLinkColour',
				'themePostContentAndCommentsLinkColourCSS',
				'themePostDownvoteColour',
				'themePostDownvoteColourCSS',
				'themePostFollowedTextColour',
				'themePostFollowedTextColourCSS',
				'themePostTextColour1',
				'themePostTextColour1CSS',
				'themePostTextColour2',
				'themePostTextColour2CSS',
				'themePostUpvoteColour',
				'themePostUpvoteColourCSS',
				'themePostVisitedTextColour',
				'themePostVisitedTextColourCSS',
				'themeBase',
				'themeBaseOpacity',
				'themeProfileHeaderBgColour',
				'themeProfileHeaderBgColourCSS',
				'themeSearchbarBgColour',
				'themeSearchbarBgColourCSS',
				'themeSearchbarDropdownBgColour',
				'themeSearchbarDropdownBgColourCSS',
				'themeSidebarBgColour',
				'themeSidebarBgColourCSS',
				'themeSidebarTextColour',
				'themeSidebarTextColourCSS',
				'themeSidemenuBgColour',
				'themeSidemenuBgColourCSS',
				'themeSidemenuButtonHoverColour',
				'themeSidemenuButtonHoverColourCSS',
				'themeSidemenuTextColour',
				'themeSidemenuTextColourCSS',
				'themeSubHeaderBackgroundColour',
				'themeSubHeaderBackgroundColourCSS',
				'underlineLinks',
				'useCustomBackground',
				'usernameHoverPopupDelay',
				'userTaggingEnabled',
				'userTaggingPresets',
				'viewCrossposts',
				//'themeSearchbarBorderColour',
				//'themeSearchbarBorderColourCSS',
				//'breakReminder',
				//'breakReminderFrequency',
				//'darkMode',
				//'darkModeAuto',
				//'darkModeTimeEnd',
				//'darkModeTimeStart',
				//'dragImageToResize',
				//'dragImageToResizeInitialSize',
				//'limitInfinityScroll',
			].includes(key) ||
			conditionalValidKeys.includes(key)
		) {
			validKeys.push(key);
		}
	}
	// Keep only valid keys
	Object.keys(json).forEach((key) => validKeys.includes(key) || delete json[key]);

	// Send json data to background.js to save to storage.sync
	BROWSER_API.runtime.sendMessage({ restore: json }).then((response) => {
		if (response.success) {
			restoreComplete();
		} else {
			restoreFailed();
			console.error('Error:', response);
		}
	});

	function restoreComplete() {
		document.querySelector('.main').style.display = 'none';
		document.querySelector('.complete').style.display = 'flex';
		console.log('[RedditEnhancer] Restore complete!');
	}

	function restoreFailed() {
		document.querySelector('.main').style.display = 'none';
		document.querySelector('.failed').style.display = 'flex';
		console.error('[RedditEnhancer] Restore failed!');
	}
}
