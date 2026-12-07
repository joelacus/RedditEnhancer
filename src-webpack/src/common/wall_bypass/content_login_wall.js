// ────────────────────────────────────────────────────────────────────────────
// Wall Bypass / Content
//
// Shows a prompt on old.reddit.com/login/?reason=lor2 (the wall Reddit now serves to logged-out
// users) offering to open the original page with the opt-in crawler user-agent bypass enabled.
//
// Also turns the bypass off as soon as a logged-in old Reddit page is seen, so authenticated
// requests are not sent with the crawler user-agent and the account's session cookie.
// ────────────────────────────────────────────────────────────────────────────

import i18next from 'i18next';
import { waitForAddedNode } from '../content_first/functions/tweak_loaders/main_observer';
import { showToast } from '../utilities/toast_notification';

let autoDisablePending = false;

export function guardLoggedInBypass() {
	if (window.location.hostname !== 'old.reddit.com') return;
	if (window.location.pathname === '/login' || window.location.pathname === '/login/') return;
	if (autoDisablePending) return;

	BROWSER_API.storage.sync.get(['bypassOldRedditLoginWall'], function (result) {
		if (result.bypassOldRedditLoginWall !== true) return;

		waitForAddedNode({
			query: '#header-bottom-right',
			parent: document.body,
			done: function (header) {
				if (!isLoggedIn(header)) return;

				autoDisablePending = true;
				BROWSER_API.runtime
					.sendMessage({ bypassOldRedditLoginWall: false })
					.then(function (response) {
						if (!response || response.ok !== true) {
							autoDisablePending = false;
							return;
						}
						BROWSER_API.storage.sync.set({ bypassOldRedditLoginWall: false });
						showToast('info', i18next.t('OldRedditLoginWallAutoDisabled.message'));
					})
					.catch(function () {
						autoDisablePending = false;
					});
			},
		});
	});
}

// The logged-out header also uses a `.user` span ("Want to join? Log in"), so only treat
// the header as logged in when a session link is present and no login/sign-up link is.
function isLoggedIn(header) {
	if (!header) return false;
	if (header.querySelector('.login-link, .login-required, a[href*="/login"], form[action*="/login"]')) return false;
	return Boolean(header.querySelector('.logout, a[href*="/logout"], form[action*="/logout"], .user a[href*="/user/"]'));
}

export function loadOldRedditLoginWall() {
	if (window.location.hostname !== 'old.reddit.com') return;
	if (window.location.pathname !== '/login' && window.location.pathname !== '/login/') return;

	const params = new URLSearchParams(window.location.search);
	if (params.get('reason') !== 'lor2') return;
	if (document.getElementById('re-old-reddit-login-wall')) return;
	if (!document.body) return;

	const dest = parseDest(params.get('dest'));

	injectStyle();
	const card = buildCard();
	document.body.appendChild(card);

	const closeButton = card.querySelector('.re-close');
	const openButton = card.querySelector('.re-open');
	const wwwButton = card.querySelector('.re-www');
	const errorMessage = card.querySelector('.re-error');

	closeButton.addEventListener('click', () => card.remove());

	wwwButton.addEventListener('click', () => {
		const url = new URL(dest);
		url.hostname = 'www.reddit.com';
		url.searchParams.set('re_v3', '1');
		window.location.href = url.toString();
	});

	openButton.addEventListener('click', async () => {
		openButton.disabled = true;
		wwwButton.disabled = true;
		errorMessage.textContent = '';
		errorMessage.classList.remove('visible');

		try {
			BROWSER_API.storage.sync.set({ bypassOldRedditLoginWall: true });
			const response = await BROWSER_API.runtime.sendMessage({ bypassOldRedditLoginWall: true });
			if (!response || response.ok !== true) throw new Error('Bypass ruleset was not enabled');

			// The wall's 302 is cached (private, max-age=3600), so the original URL can keep redirecting here for up to an hour.
			// A fresh query value makes the retry a new cache entry.
			// It is deliberately left in the URL: stripping it would make a reload fall back to the cached 302.
			const url = new URL(dest);
			url.searchParams.set('re_bypass', Date.now().toString(36));
			window.location.replace(url.toString());
		} catch (e) {
			openButton.disabled = false;
			wwwButton.disabled = false;
			errorMessage.textContent = i18next.t('OldRedditLoginWallError.message');
			errorMessage.classList.add('visible');
		}
	});
}

function parseDest(rawDest) {
	if (!rawDest) return 'https://old.reddit.com/';
	try {
		const url = new URL(rawDest);
		if (url.protocol !== 'https:' || url.hostname !== 'old.reddit.com') return 'https://old.reddit.com/';
		return url.toString();
	} catch (e) {
		return 'https://old.reddit.com/';
	}
}

function buildCard() {
	const card = document.createElement('div');
	card.id = 're-old-reddit-login-wall';
	card.setAttribute('role', 'region');
	card.setAttribute('aria-label', i18next.t('OldRedditLoginWallTitle.message'));
	card.innerHTML = `
		<button type="button" class="re-close" aria-label="${i18next.t('Close.message')}">\u00d7</button>
		<p class="re">Reddit Enhancer</p>
		<h2>${i18next.t('OldRedditLoginWallTitle.message')}</h2>
		<p class="re-info">${i18next.t('OldRedditLoginWallInfo.message')}</p>
		<div class="re-actions">
			<button type="button" class="re-open primary">${i18next.t('OldRedditLoginWallOpen.message')}</button>
			<button type="button" class="re-www">${i18next.t('OldRedditLoginWallWww.message')}</button>
		</div>
		<p class="re-error" role="alert"></p>
	`;

	return card;
}

function injectStyle() {
	if (document.getElementById('re-old-reddit-login-wall-style')) return;

	const style = document.createElement('style');
	style.id = 're-old-reddit-login-wall-style';
	style.textContent = `
		#re-old-reddit-login-wall {
			position: fixed;
			right: 16px;
			top: 16px;
			z-index: 2147483647;
			box-sizing: border-box;
			width: min(420px, calc(100vw - 32px));
			padding: 16px;
			border: 1px solid #343536;
			border-radius: 8px;
			background: #1a1a1b;
			color: #d7dadc;
			box-shadow: 0 6px 28px rgba(0, 0, 0, 0.55);
			font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
			font-size: 13px;
			line-height: 1.45;
			text-align: left;
		}
		#re-old-reddit-login-wall h2 {
			margin: 0 28px 6px 0;
			font-size: 15px;
			font-weight: 700;
			line-height: 1.3;
			color: #ffffff;
		}
		#re-old-reddit-login-wall .re {
			margin-top: 0;
		}
		#re-old-reddit-login-wall .re-info {
			margin: 0 0 12px;
		}
		#re-old-reddit-login-wall .re-actions {
			display: flex;
			flex-wrap: wrap;
			gap: 8px;
		}
		#re-old-reddit-login-wall button {
			margin: 0;
			height: fit-content;
			padding: 7px 14px;
			border: 1px solid #343536;
			border-radius: 999px;
			background: transparent;
			color: #d7dadc;
			font: inherit;
			cursor: pointer;
		}
		#re-old-reddit-login-wall button:hover {
			filter: brightness(1.15);
		}
		#re-old-reddit-login-wall button.primary {
			border-color: #d93a00;
			background: #d93a00;
			color: #ffffff;
			font-weight: 600;
		}
		#re-old-reddit-login-wall button:disabled {
			opacity: 0.6;
			cursor: default;
			filter: none;
		}
		#re-old-reddit-login-wall .re-close {
			position: absolute;
			top: 8px;
			right: 8px;
			width: 26px;
			height: 26px;
			padding: 0;
			border: 0;
			background: transparent;
			color: #a8aaab;
			font-size: 18px;
			line-height: 1;
		}
		#re-old-reddit-login-wall .re-error {
			display: none;
			margin: 10px 0 0;
			color: #ff8a80;
		}
		#re-old-reddit-login-wall .re-error.visible {
			display: block;
		}
	`;

	document.head.appendChild(style);
}
