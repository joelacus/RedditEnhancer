// ────────────────────────────────────────────────────────────────────────────
// Content First - Tweak Loader
//
// Version: Old Reddit (V1)
//
// Start observers to wait for elements to load before tweaking, or load the tweak directly if an observer is not needed.
// Use this loader to apply tweaks before the page has finished loading (CSS tweaks).
//
// ────────────────────────────────────────────────────────────────────────────

import { waitForAddedNode } from './main_observer';
import { loadAutoCollapseAutoModeratorComment } from '../../../content/tweaks/productivity/auto_collapse_automod_comment';
import { loadClassicOldUI } from '../../../content/tweaks/style/classic_old_ui';
import { loadCustomBackground } from '../../../content/tweaks/background/custom_background';
import { loadCustomFonts } from '../../../content/tweaks/font/custom_fonts';
import { loadCustomHeaderLogo } from '../../../content/tweaks/style/custom_header_logo';
import { loadCustomTheme } from '../../../content/tweaks/style/override_theme_colours';
import { loadExpandContent } from '../../../content/tweaks/resize_elements/expand_content';
import { loadForceShowVoteButtons } from '../../../content/tweaks/productivity/force_show_vote_buttons';
import { loadHideChatButton, loadHideModerationButton, loadHideNotificationButton } from '../../../content/tweaks/hide_elements/hide_header_buttons';
import { loadHideCommentKarma, loadHidePostKarma } from '../../../content/tweaks/hide_elements/hide_post_comment_karma';
import { loadHideCompactViewBlankThumbnails } from '../../../content/tweaks/hide_elements/hide_compact_view_blank_thumbnails';
import { loadHideCompactViewThumbnails } from '../../../content/tweaks/hide_elements/hide_compact_view_thumbnails';
import { loadHideGetNewReddit } from '../../../content/tweaks/hide_elements/hide_get_new_reddit';
import { loadHideHeaderSubBar } from '../../../content/tweaks/hide_elements/hide_header_sub_bar';
import { loadHideHomeFeed } from '../../../content/tweaks/hide_elements/hide_home_feed';
import { loadHideHomeSidebar } from '../../../content/tweaks/hide_elements/hide_sidebar';
import { loadHideLowKarmaPosts } from '../../../content/tweaks/hide_elements/hide_low_karma_posts';
import { loadHidePromotedPosts } from '../../../content/tweaks/hide_elements/hide_promoted';
import { loadHideRedditPremium } from '../../../content/tweaks/hide_elements/hide_reddit_premium';
import { loadHideSideMenuOld } from '../../../content/tweaks/hide_elements/hide_side_menu';
import { loadHideUsernameAndKarma } from '../../../content/tweaks/hide_elements/hide_username_and_karma';
import { loadHideVoteButtons } from '../../../content/tweaks/hide_elements/hide_vote_buttons';
import { loadLayoutCentre } from '../../../content/tweaks/resize_elements/layout_centre';
import { loadPostFontWeight } from '../../../content/tweaks/font/font_weight';
import { loadResizeFont } from '../../../content/tweaks/font/resize_font';
import { loadRightSidePostThumbnails } from '../../../content/tweaks/style/right_side_post_thumbnails';
import { loadSolidColourBackground } from '../../../content/tweaks/background/bg_solid_colour';
import { loadStickySort } from '../../../content/tweaks/productivity/sticky_sort';
import { loadModerniseOldReddit } from '../../../content/tweaks/style/modernise_old_reddit';
import { loadLargerClassicPost } from '../../../content/tweaks/style/larger_classic_post';

export function tweakLoaderOld() {
	loadSolidColourBackground();
	loadExpandContent();
	loadLayoutCentre();
	loadHideHomeSidebar();
	loadCustomBackground();
	loadCustomTheme();
	loadHideGetNewReddit();
	loadHideHeaderSubBar();
	loadHideUsernameAndKarma();
	loadHideSideMenuOld();
	loadHidePromotedPosts();
	loadModerniseOldReddit();
	loadResizeFont();
	loadHideHomeFeed();
	loadHideLowKarmaPosts();
	loadPostFontWeight();
	loadCustomFonts();
	loadHidePostKarma();
	loadHideCommentKarma();
	loadHideVoteButtons();
	loadHideCompactViewBlankThumbnails();
	loadHideCompactViewThumbnails();
	loadClassicOldUI();
	loadHideChatButton();
	loadHideModerationButton();
	loadHideNotificationButton();
	loadCustomHeaderLogo();
	loadRightSidePostThumbnails();
	loadHideRedditPremium();
	loadForceShowVoteButtons();
	loadLargerClassicPost();

	// Body
	waitForAddedNode({
		query: 'body',
		parent: document.querySelector('body'),
		recursive: true,
		done: function (el) {
			BROWSER_API.storage.sync.get(['largerClassicPost'], function (result) {
				if (result.largerClassicPost === true) {
					document.body.classList.add('re-larger-classic-post');
				}
			});
		},
	});

	// Sticky Sort
	waitForAddedNode({
		query: '.tabmenu',
		parent: document.querySelector('body'),
		recursive: true,
		done: function (el) {
			loadStickySort();
		},
	});

	// Auto Collapse AutoModerator Comment
	waitForAddedNode({
		query: '.comment[data-author="AutoModerator"]',
		parent: document.querySelector('body'),
		recursive: true,
		done: function (el) {
			loadAutoCollapseAutoModeratorComment();
		},
	});
}
