// ────────────────────────────────────────────────────────────────────────────
// Wall Bypass / Settings UI
//
// Injects the Advanced section into the shared Settings partial. The markup
// lives here rather than in settings.hbs so the default build, where
// INCLUDE_WALL_BYPASS is false, contains no trace of the option.
// ────────────────────────────────────────────────────────────────────────────

export function injectWallBypassSettings() {
	if (document.getElementById('checkbox-bypass-old-reddit-login-wall')) return;

	const anchor = document.querySelector('#settings-advanced');
	if (!anchor) return;

	const header = document.createElement('li');
	header.className = 'sub-header';
	header.style.marginTop = '24px';
	header.innerHTML = "<span data-lang='Advanced'></span>";

	const row = document.createElement('li');
	row.className = 'container';
	row.style.alignItems = 'start';
	row.innerHTML = `
		<div class='settings-advanced'>
			<div class='container-3'>
				<span class='menu-item-icon icon-redirect'></span>
				<span data-lang='BypassOldRedditLoginWall'></span>
				<label class='switch'>
					<input id='checkbox-bypass-old-reddit-login-wall' type='checkbox' />
					<span class='indicator'></span>
				</label>
			</div>
			<p class='info' data-lang='BypassOldRedditLoginWallInfo'></p>
		</div>`;

	anchor.before(header, row);

	const checkbox = document.getElementById('checkbox-bypass-old-reddit-login-wall');
	const icon = document.querySelector('.settings-advanced .icon-redirect');

	checkbox.addEventListener('change', function () {
		BROWSER_API.storage.sync.set({ bypassOldRedditLoginWall: this.checked });
		BROWSER_API.runtime.sendMessage({ bypassOldRedditLoginWall: this.checked });
		icon.style.backgroundColor = this.checked === true ? 'var(--accent)' : '';
	});

	BROWSER_API.storage.sync.get(['bypassOldRedditLoginWall'], function (result) {
		const value = result.bypassOldRedditLoginWall === true;
		checkbox.checked = value;
		icon.style.backgroundColor = value === true ? 'var(--accent)' : '';
	});
}
