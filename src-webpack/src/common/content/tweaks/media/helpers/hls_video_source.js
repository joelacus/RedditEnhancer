/**
 * Media - HLS Video Source
 *
 * Reddit serves videos as HLS: a master playlist with video variants and
 * separate audio renditions. Each rendition is a single fragmented MP4 file
 * (for example CMAF_720.mp4 and CMAF_AUDIO_128.mp4) fetched by byte range.
 * This module picks the best renditions and downloads the files.
 */

// ─── Public ─────────────────────────────────────────────────────────────────

/**
 * Resolve an HLS master playlist and download its best video and audio files.
 * @param {string} hlsUrl - the master playlist URL from shreddit-player.
 * @param {{ onProgress?: (track: 'video'|'audio', received: number, total: number) => void }} [options]
 * @returns {Promise<{ video: Uint8Array, audio: Uint8Array|null, width: number, height: number }>}
 */
export async function resolveHlsVideo(hlsUrl, options = {}) {
	const onProgress = options.onProgress;
	const masterText = await fetchText(hlsUrl);
	const master = parseMasterPlaylist(masterText, hlsUrl);
	const variant = pickBestVariant(master.variants);
	if (!variant) throw new Error('HLS: no video streams found');
	const audio = pickBestAudio(master.audio, variant);

	const videoUrl = await resolveMediaFile(variant.url);
	const audioUrl = audio ? await resolveMediaFile(audio.url) : null;

	const video = await fetchBytes(videoUrl, (received, total) => onProgress?.('video', received, total));
	const audioBytes = audioUrl ? await fetchBytes(audioUrl, (received, total) => onProgress?.('audio', received, total)) : null;

	return { video, audio: audioBytes, width: variant.width, height: variant.height };
}

/**
 * Parse an HLS master playlist.
 * @param {string} text
 * @param {string} baseUrl
 * @returns {{ variants: Array<object>, audio: Array<object> }}
 */
export function parseMasterPlaylist(text, baseUrl) {
	const lines = text.split(/\r?\n/).map((line) => line.trim());
	const variants = [];
	const audio = [];

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		if (line.startsWith('#EXT-X-MEDIA:')) {
			const attrs = parseAttributes(line.slice('#EXT-X-MEDIA:'.length));
			if (attrs.TYPE === 'AUDIO' && attrs.URI) {
				audio.push({
					url: resolveUrl(attrs.URI, baseUrl),
					groupId: attrs['GROUP-ID'] || '',
					name: attrs.NAME || '',
					channels: attrs.CHANNELS || '',
				});
			}
		} else if (line.startsWith('#EXT-X-STREAM-INF:')) {
			const attrs = parseAttributes(line.slice('#EXT-X-STREAM-INF:'.length));
			let uri = '';
			for (let j = i + 1; j < lines.length; j++) {
				if (lines[j] && !lines[j].startsWith('#')) {
					uri = lines[j];
					i = j;
					break;
				}
			}
			if (!uri) continue;
			const [width, height] = (attrs.RESOLUTION || '').split('x').map((value) => Number(value) || 0);
			variants.push({
				url: resolveUrl(uri, baseUrl),
				bandwidth: Number(attrs.BANDWIDTH) || 0,
				averageBandwidth: Number(attrs['AVERAGE-BANDWIDTH']) || 0,
				width,
				height,
				audioGroup: attrs.AUDIO || '',
				codecs: attrs.CODECS || '',
			});
		}
	}

	return { variants, audio };
}

// ─── Playlist Selection ─────────────────────────────────────────────────────

function pickBestVariant(variants) {
	return variants.slice().sort((a, b) => b.width * b.height - a.width * a.height || b.bandwidth - a.bandwidth)[0] || null;
}

function pickBestAudio(audioRenditions, variant) {
	if (!audioRenditions.length) return null;
	const inGroup = audioRenditions.filter((audio) => !variant.audioGroup || audio.groupId === variant.audioGroup);
	const candidates = inGroup.length ? inGroup : audioRenditions;
	return candidates.slice().sort((a, b) => audioBitrate(b.url) - audioBitrate(a.url))[0];
}

function audioBitrate(url) {
	const match = /AUDIO[_-](\d+)/i.exec(url);
	return match ? Number(match[1]) : 0;
}

// ─── Media Files ────────────────────────────────────────────────────────────

// A Reddit rendition playlist is a list of byte ranges of one MP4 file, named
// by EXT-X-MAP. Return that file's URL; anything more complex is unsupported.
async function resolveMediaFile(playlistUrl) {
	const text = await fetchText(playlistUrl);
	const lines = text.split(/\r?\n/).map((line) => line.trim());
	const mapLine = lines.find((line) => line.startsWith('#EXT-X-MAP:'));
	if (!mapLine) throw new Error('HLS: no init segment');
	const mapUri = parseAttributes(mapLine.slice('#EXT-X-MAP:'.length)).URI;
	if (!mapUri) throw new Error('HLS: no init segment URI');
	const files = new Set(lines.filter((line) => line && !line.startsWith('#')));
	files.add(mapUri);
	if (files.size > 1) throw new Error('HLS: multiple media files are not supported');
	return resolveUrl(mapUri, playlistUrl);
}

// Resolve a relative URI against a playlist URL. Relative URIs drop the
// playlist's query string, but v.redd.it rejects the .m3u8 files without it,
// so the query is carried over when the URI has none of its own.
function resolveUrl(uri, baseUrl) {
	const base = new URL(baseUrl);
	const url = new URL(uri, base);
	if (!url.search) url.search = base.search;
	return url.href;
}

// ─── Fetch Helpers ──────────────────────────────────────────────────────────

async function fetchText(url) {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`HLS: request failed (${response.status})`);
	return response.text();
}

async function fetchBytes(url, onProgress) {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`HLS: download failed (${response.status})`);
	const total = Number(response.headers.get('content-length')) || 0;
	if (!response.body) {
		const buffer = new Uint8Array(await response.arrayBuffer());
		onProgress?.(buffer.length, buffer.length);
		return buffer;
	}
	const reader = response.body.getReader();
	const chunks = [];
	let received = 0;
	while (true) {
		const { done, value } = await reader.read();
		if (done) break;
		chunks.push(value);
		received += value.length;
		onProgress?.(received, total);
	}
	let length = 0;
	for (const chunk of chunks) length += chunk.length;
	const bytes = new Uint8Array(length);
	let offset = 0;
	for (const chunk of chunks) {
		bytes.set(chunk, offset);
		offset += chunk.length;
	}
	return bytes;
}

// ─── Attribute Parsing ──────────────────────────────────────────────────────

function parseAttributes(value) {
	const attributes = {};
	const pattern = /([A-Z0-9-]+)=("[^"]*"|[^,]*)/g;
	let match;
	while ((match = pattern.exec(value))) {
		attributes[match[1]] = match[2].replace(/^"|"$/g, '');
	}
	return attributes;
}
