// ────────────────────────────────────────────────────────────────────────────
// Popup / Inputs
// ────────────────────────────────────────────────────────────────────────────

// Event listeners for the popup and options page.

import './functions/accordion';
import './inputs/extension_theme';
import './inputs/filter_version_select';
import './inputs/colour_pickers';
import './inputs/inputs_accessibility';
import './inputs/inputs_account_switcher';
import './inputs/inputs_background';
import './inputs/inputs_block';
import './inputs/inputs_dark_mode';
import './inputs/inputs_resize_elements';
import './inputs/inputs_font';
import './inputs/inputs_hide_elements';
import './inputs/inputs_media';
import './inputs/inputs_productivity';
import './inputs/inputs_user_tagging';
import './inputs/inputs_style';
import './inputs/language_select';
import './inputs/menu';
import './inputs/reddit_version_redirect';
import './inputs/search_filter';
import { export_backup, setupBackupTypeDropdown } from './backup_config';
import { restorePopupTheme } from './restore/restore_extension_theme';
import { showChangelog } from './functions/show_changelog';
import { initTopCategoryMenu } from './functions/init_top_category_menu';
import { getStorageUsage } from '../utilities/storage_usage';
import { LEGACY_LIST_KEYS, invalidateBlockCache } from '../utilities/block_store';

// ─── Banner Message ─────────────────────────────────────────────────────────

// Close
document.querySelector('#firefox-update-message .close').addEventListener('click', function (e) {
	e.currentTarget.closest('.banner-message').style.display = 'none';
});
document.querySelector('#latest-ui-message .close').addEventListener('click', function (e) {
	e.currentTarget.closest('.banner-message').style.display = 'none';
});
document.querySelector('#old-www-ui-message .close').addEventListener('click', function (e) {
	e.currentTarget.closest('.banner-message').style.display = 'none';
});

// Don't Show Again
document.querySelector('#latest-ui-message .dont-show-again').addEventListener('click', function (e) {
	e.currentTarget.closest('.banner-message').style.display = 'none';
	localStorage.setItem('DontShowAgainLatestUiMessage', true);
});
document.querySelector('#old-www-ui-message .dont-show-again').addEventListener('click', function (e) {
	e.currentTarget.closest('.banner-message').style.display = 'none';
	localStorage.setItem('DontShowAgainOldWwwUiMessage', true);
});

// ─── Header ─────────────────────────────────────────────────────────────────

// Shade
if (document.querySelector('body#popup')) {
	// Button - Shade
	document.querySelector('#btn-shade').addEventListener('click', function (e) {
		document.querySelector('#btn-shade').style.display = 'none';
		document.querySelector('#btn-unshade').style.display = 'block';
		document.querySelector('body').style.height = '25px';
		document.querySelector('.menu-title-container').style.marginTop = '-4px';
		document.querySelector('.top-menu-bar').style.display = 'none';
		document.querySelector('#start-page').style.display = 'none';
		document.querySelector('#main-menu').style.display = 'none';
		document.querySelector('.footer').style.display = 'none';
		document.querySelector('#settings').style.display = 'none';
	});

	// Button - Unshade
	document.querySelector('#btn-unshade').addEventListener('click', function (e) {
		document.querySelector('#btn-shade').style.display = 'block';
		document.querySelector('#btn-unshade').style.display = 'none';
		document.querySelector('body').style.height = '';
		document.querySelector('.menu-title-container').style.marginTop = '';
		document.querySelector('.top-menu-bar').style.display = '';
		document.querySelector('#start-page').style.display = '';
		document.querySelector('#main-menu').style.display = '';
		document.querySelector('.footer').style.display = '';
		document.querySelector('#settings').style.display = 'none';
	});
}

// Top Category Menu
if (document.querySelector('body#popup')) {
	initTopCategoryMenu();
}

// ─── Footer ─────────────────────────────────────────────────────────────────

// Button - Extension Settings
document.querySelector('#btn-settings').addEventListener('click', function () {
	if (document.querySelector('body#popup')) {
		document.querySelector('#changelog').style.display = 'none';
		const settingsPage = document.querySelector('#settings');
		if (settingsPage.style.display === 'none' || settingsPage.style.display === '') {
			settingsPage.style.display = 'flex';
			updateAllStorageProgress();
		} else {
			settingsPage.style.display = 'none';
		}
	} else {
		document.querySelector('#changelog').classList.add('hidden');
		document.querySelector('#settings').classList.remove('hidden');
		document.querySelectorAll('.options-page-menu-container .active').forEach((item) => {
			item.classList.remove('active');
		});
		document.querySelectorAll('#btn-settings').forEach((btn) => {
			btn.classList.add('active');
		});
		document.querySelectorAll('#main-menu .sub-list').forEach((sub) => {
			sub.classList.add('hidden');
		});
		restorePopupTheme();
		updateAllStorageProgress();
	}
});

// Set Settings button as active on options page
if (document.querySelector('body#options-page')) {
	setTimeout(() => {
		document.querySelector('.side-menu #btn-settings').classList.add('active');
	}, 500);
}

// Button - Version Changelog
document.querySelectorAll('.btn-changelog').forEach((btn) => {
	btn.addEventListener('click', function () {
		showChangelog();
	});
});

// Button - Rate
document.querySelector('#btn-rate').addEventListener('click', function () {
	const browserType = getBrowserType();
	if (browserType === 'firefox') {
		window.open('https://addons.mozilla.org/firefox/addon/reddit-enhancer/', '_blank');
	} else if (browserType === 'edge') {
		window.open('https://microsoftedge.microsoft.com/addons/detail/reddit-enhancer/cghbjpnahcbdbjokkcfibagpjdjhpdlk', '_blank');
	} else if (browserType === 'chrome' || browserType === 'opera' || browserType === 'unknown') {
		window.open('https://chromewebstore.google.com/detail/reddit-enhancer/onglbklimdjicpdadjieknodkkmjldoa', '_blank');
	}
});

// Function - Get Browser Type
function getBrowserType() {
	const test = (regexp) => {
		return regexp.test(navigator.userAgent);
	};
	if (test(/opr\//i) || !!window.opr) {
		return 'opera';
	} else if (test(/edg/i)) {
		return 'edge';
	} else if (test(/chrome|chromium|crios/i)) {
		return 'chrome';
	} else if (test(/firefox|fxios/i)) {
		return 'firefox';
	} /* else if (test(/safari/i)) {
	  return 'safari';
	}*/ else {
		return 'unknown';
	}
}

// ─── Extension Settings ─────────────────────────────────────────────────────

// Dropdown - Background Upload Resolution
const resolutionDropdown = document.querySelector('#select-background-resolution');
if (resolutionDropdown) {
	const chosenResolution = document.querySelector('#chosen-background-resolution');
	const resolutionMenu = document.querySelector('#select-background-resolution-menu');
	const resolutionItems = resolutionMenu.querySelectorAll('li');

	resolutionDropdown.querySelector('.select').addEventListener('click', function () {
		if (resolutionDropdown.classList.contains('active')) {
			resolutionDropdown.classList.remove('active');
			resolutionMenu.style.maxHeight = '0';
		} else {
			resolutionDropdown.classList.add('active');
			resolutionMenu.style.maxHeight = resolutionMenu.scrollHeight + 'px';
		}
	});

	resolutionItems.forEach(function (item) {
		item.addEventListener('click', function () {
			const resolution = item.id.replace('resolution-', '');
			chosenResolution.textContent = item.querySelector('span').textContent;
			BROWSER_API.storage.sync.set({ backgroundUploadResolution: resolution });
			resolutionDropdown.classList.remove('active');
			resolutionMenu.style.maxHeight = '0';
		});
	});

	BROWSER_API.storage.sync.get('backgroundUploadResolution', function (result) {
		const saved = result.backgroundUploadResolution || '1080p';
		const savedItem = document.querySelector('#resolution-' + saved);
		if (savedItem) {
			chosenResolution.textContent = savedItem.querySelector('span').textContent;
		}
	});
}

// Storage Usage Progress Bars
async function updateStorageProgress(type) {
	const usage = await getStorageUsage(type);
	const progressBar = document.querySelector('#' + type + '-storage-progress');
	const progressText = document.querySelector('#' + type + '-storage-text');

	if (progressBar && progressText) {
		progressBar.style.width = usage.pct + '%';
		progressBar.style.backgroundColor = usage.pct > 90 ? 'var(--red)' : usage.pct > 70 ? '#ff9800' : 'var(--accent)';
		progressText.textContent = usage.usedValue + ' / ' + usage.totalValue + ' ' + usage.unit + ' (' + usage.pct.toFixed(1) + '%)';
	}
}

async function updateAllStorageProgress() {
	await updateStorageProgress('local');
	await updateStorageProgress('sync');
}

updateAllStorageProgress();

// Close dropdowns when clicking outside
document.addEventListener('click', function (e) {
	if (!e.target.closest('.dropdown')) {
		document.querySelectorAll('.dropdown.active').forEach(function (dropdown) {
			dropdown.classList.remove('active');
			dropdown.querySelector('.dropdown-menu').style.maxHeight = '';
		});
	}
});

// Button - Delete Storage Data (two-step confirm shared by both buttons)
function setupDeleteStorageButton(buttonId, confirmId, clearedId, errorId, clearStorage) {
	document.querySelector('#' + buttonId).addEventListener('click', function () {
		document.querySelector('#' + buttonId).classList.add('hidden');
		document.querySelector('#' + confirmId).classList.remove('hidden');
		setTimeout(() => {
			document.querySelector('#' + buttonId).classList.remove('hidden');
			document.querySelector('#' + confirmId).classList.add('hidden');
		}, 10000);
	});

	document.querySelector('#' + confirmId).addEventListener('click', function () {
		clearStorage(function () {
			var error = BROWSER_API.runtime.lastError;
			if (error) {
				document.querySelector('#' + errorId).classList.remove('hidden');
			} else {
				document.querySelector('#' + clearedId).classList.remove('hidden');
			}
			updateAllStorageProgress();
		});
		document.querySelector('#' + confirmId).classList.add('hidden');
		setTimeout(() => {
			document.querySelector('#' + clearedId).classList.add('hidden');
			document.querySelector('#' + errorId).classList.add('hidden');
			document.querySelector('#' + buttonId).classList.remove('hidden');
		}, 5000);
	});
}

// Button - Delete Sync Data
setupDeleteStorageButton('btn-delete-sync-data', 'btn-delete-sync-data-confirm', 'delete-sync-data-cleared-message', 'delete-sync-data-error-message', (done) => BROWSER_API.storage.sync.clear(done));

// Button - Delete Local Data (block lists, user tags, uploaded backgrounds, custom images)
setupDeleteStorageButton('btn-delete-local-data', 'btn-delete-local-data-confirm', 'delete-local-data-cleared-message', 'delete-local-data-error-message', async (done) => {
	// The legacy block-list keys live in storage.sync until the one-shot
	// migration removes them; leaving them behind would re-import the blocks
	// on the next read. Remove them before clearing local, and drop
	// this context's cached migration so nothing re-imports afterwards.
	await new Promise((resolve) => BROWSER_API.storage.sync.remove(LEGACY_LIST_KEYS, () => resolve()));
	invalidateBlockCache();
	BROWSER_API.storage.local.clear(done);
});

// Button - Export Backup
document.querySelector('#btn-export-backup').addEventListener('click', function () {
	export_backup();
});

// Dropdown - Backup Type (what the Backup button exports)
setupBackupTypeDropdown();

// Button - Import Backup
document.querySelector('#btn-import-backup').addEventListener('click', function () {
	BROWSER_API.runtime.sendMessage({ importBackupFile: true });
});

// Button - Open Options Page
if (document.querySelector('body#popup')) {
	document.querySelector('#btn-open-options-page').addEventListener('click', function () {
		BROWSER_API.runtime.sendMessage({ openOptionsPage: true });
	});
}

// Optional wall-bypass build: inject its Settings > Advanced section.
if (INCLUDE_WALL_BYPASS) {
	require('../wall_bypass/settings_ui').injectWallBypassSettings();
}
