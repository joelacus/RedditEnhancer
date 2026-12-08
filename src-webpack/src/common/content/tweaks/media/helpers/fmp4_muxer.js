/**
 * Media - Fragmented MP4 Muxer
 *
 * Merges the video-only and audio-only fragmented MP4 files that Reddit's HLS
 * streams use into one fragmented MP4 with both tracks. The encoded samples are
 * copied untouched; only the track ids, fragment order and sequence numbers
 * change, so there is no re-encoding.
 */

const VIDEO_TRACK_ID = 1;
const AUDIO_TRACK_ID = 2;

// ─── Public ─────────────────────────────────────────────────────────────────

/**
 * @param {ArrayBuffer|Uint8Array} videoSource - video-only fragmented MP4.
 * @param {ArrayBuffer|Uint8Array} audioSource - audio-only fragmented MP4.
 * @returns {Uint8Array} fragmented MP4 with both tracks.
 */
export function muxFmp4(videoSource, audioSource) {
	const video = toBytes(videoSource);
	const audio = toBytes(audioSource);

	const videoTop = readBoxes(video, 0, video.length);
	const audioTop = readBoxes(audio, 0, audio.length);
	const videoMoov = findBox(videoTop, 'moov');
	const audioMoov = findBox(audioTop, 'moov');
	if (!videoMoov || !audioMoov) throw new Error('muxFmp4: missing moov box');

	const videoTrack = readTrack(video, videoMoov);
	const audioTrack = readTrack(audio, audioMoov);
	if (!videoTrack.trak || !audioTrack.trak) throw new Error('muxFmp4: missing track');

	const ftyp = findBox(videoTop, 'ftyp');
	const moov = buildMoov(video, videoMoov, audio, audioMoov);

	const fragments = [
		...readFragments(video, videoTop, videoTrack.timescale).map((fragment) => ({
			...fragment,
			bytes: video.subarray(fragment.start, fragment.end),
			trackId: VIDEO_TRACK_ID,
		})),
		...readFragments(audio, audioTop, audioTrack.timescale).map((fragment) => ({
			...fragment,
			bytes: audio.subarray(fragment.start, fragment.end),
			trackId: AUDIO_TRACK_ID,
		})),
	].sort((a, b) => a.time - b.time);

	const parts = [ftyp ? video.subarray(ftyp.start, ftyp.end) : makeFtyp(), moov];
	fragments.forEach((fragment, index) => {
		parts.push(patchFragment(fragment.bytes, fragment.trackId, index + 1));
	});
	return concat(parts);
}

// ─── Track Init ─────────────────────────────────────────────────────────────

function readTrack(bytes, moov) {
	const trak = findBox(readBoxes(bytes, moov.dataStart, moov.end), 'trak');
	const mdia = trak && findBox(readBoxes(bytes, trak.dataStart, trak.end), 'mdia');
	const mdhd = mdia && findBox(readBoxes(bytes, mdia.dataStart, mdia.end), 'mdhd');
	return { trak, timescale: mdhd ? readMdhdTimescale(bytes, mdhd) : 1000 };
}

function readMdhdTimescale(bytes, mdhd) {
	const offset = mdhd.dataStart + (bytes[mdhd.dataStart] === 1 ? 20 : 12);
	return readU32(bytes, offset) || 1000;
}

// Keep the video's moov as the base, append the audio trak before mvex and add the audio trex to it.
// Track ids are renumbered so the two files can coexist.
function buildMoov(video, videoMoov, audio, audioMoov) {
	const videoChildren = readBoxes(video, videoMoov.dataStart, videoMoov.end);
	const audioChildren = readBoxes(audio, audioMoov.dataStart, audioMoov.end);
	const audioTrak = findBox(audioChildren, 'trak');
	const videoMvex = findBox(videoChildren, 'mvex');
	const audioMvex = findBox(audioChildren, 'mvex');
	if (!audioTrak) throw new Error('muxFmp4: missing audio track');

	const audioTrakBox = patchBoxTrackId(audio.subarray(audioTrak.start, audioTrak.end), 'tkhd', AUDIO_TRACK_ID);

	let mergedMvex = null;
	if (videoMvex) {
		const mvexParts = readBoxes(video, videoMvex.dataStart, videoMvex.end).map((box) => video.subarray(box.start, box.end));
		const audioTrex = audioMvex && findBox(readBoxes(audio, audioMvex.dataStart, audioMvex.end), 'trex');
		if (audioTrex) mvexParts.push(patchBoxTrackId(audio.subarray(audioTrex.start, audioTrex.end), 'trex', AUDIO_TRACK_ID));
		mergedMvex = makeBox('mvex', concat(mvexParts));
	}

	const parts = [];
	let addedTrak = false;
	for (const box of videoChildren) {
		if (box.type === 'mvex' && mergedMvex) {
			parts.push(audioTrakBox, mergedMvex);
			addedTrak = true;
		} else if (box.type === 'mvhd') {
			parts.push(patchMvhd(video.subarray(box.start, box.end)));
		} else {
			parts.push(video.subarray(box.start, box.end));
		}
	}
	if (!addedTrak) parts.push(audioTrakBox);
	return makeBox('moov', concat(parts));
}

function patchBoxTrackId(boxBytes, childType, trackId) {
	const copy = boxBytes.slice();
	let child;
	if (childType === 'tkhd') {
		// boxBytes is a trak, so tkhd is one level down.
		const trak = findBox(readBoxes(copy, 0, copy.length), 'trak');
		child = trak && findBox(readBoxes(copy, trak.dataStart, trak.end), 'tkhd');
	} else {
		child = findBox(readBoxes(copy, 0, copy.length), childType);
	}
	if (!child) return copy;
	let offset;
	if (childType === 'tkhd') {
		offset = child.dataStart + (copy[child.dataStart] === 1 ? 20 : 12);
	} else if (childType === 'trex') {
		offset = child.dataStart + 4;
	} else {
		return copy;
	}
	writeU32(copy, offset, trackId);
	return copy;
}

function patchMvhd(mvhdBytes) {
	const copy = mvhdBytes.slice();
	const offset = 8 + (copy[8] === 1 ? 108 : 96);
	if (offset + 4 <= copy.length) writeU32(copy, offset, AUDIO_TRACK_ID + 1);
	return copy;
}

// ─── Fragments ──────────────────────────────────────────────────────────────

function readFragments(bytes, topBoxes, timescale) {
	const fragments = [];
	for (let i = 0; i < topBoxes.length; i++) {
		const box = topBoxes[i];
		if (box.type !== 'moof') continue;
		let end = box.end;
		for (let j = i + 1; j < topBoxes.length; j++) {
			if (topBoxes[j].type === 'mdat') {
				end = topBoxes[j].end;
				break;
			}
			if (topBoxes[j].type === 'moof') break;
		}
		fragments.push({ start: box.start, end, time: readFragmentTime(bytes, box) / timescale });
	}
	return fragments;
}

function readFragmentTime(bytes, moof) {
	const traf = findBox(readBoxes(bytes, moof.dataStart, moof.end), 'traf');
	if (!traf) return 0;
	const tfdt = findBox(readBoxes(bytes, traf.dataStart, traf.end), 'tfdt');
	if (!tfdt) return 0;
	return bytes[tfdt.dataStart] === 1 ? readU64(bytes, tfdt.dataStart + 4) : readU32(bytes, tfdt.dataStart + 4);
}

function patchFragment(fragmentBytes, trackId, sequenceNumber) {
	const copy = fragmentBytes.slice();
	const moof = findBox(readBoxes(copy, 0, copy.length), 'moof');
	if (!moof) return copy;
	const children = readBoxes(copy, moof.dataStart, moof.end);
	const mfhd = findBox(children, 'mfhd');
	if (mfhd) writeU32(copy, mfhd.dataStart + 4, sequenceNumber);
	const traf = findBox(children, 'traf');
	if (traf) {
		const tfhd = findBox(readBoxes(copy, traf.dataStart, traf.end), 'tfhd');
		if (tfhd) writeU32(copy, tfhd.dataStart + 4, trackId);
	}
	return copy;
}

// ─── Box Helpers ────────────────────────────────────────────────────────────

function readBoxes(bytes, start, end) {
	const boxes = [];
	let offset = start;
	while (offset + 8 <= end) {
		let size = readU32(bytes, offset);
		const type = readType(bytes, offset + 4);
		let headerSize = 8;
		if (size === 1) {
			size = readU64(bytes, offset + 8);
			headerSize = 16;
		} else if (size === 0) {
			size = end - offset;
		}
		if (size < headerSize || offset + size > end) break;
		boxes.push({ type, start: offset, end: offset + size, dataStart: offset + headerSize });
		offset += size;
	}
	return boxes;
}

function findBox(boxes, type) {
	return boxes.find((box) => box.type === type) || null;
}

function makeFtyp() {
	const payload = new Uint8Array(16);
	payload.set([0x69, 0x73, 0x6f, 0x6d], 0);
	writeU32(payload, 4, 1);
	payload.set([0x69, 0x73, 0x6f, 0x6d, 0x6d, 0x70, 0x34, 0x32], 8);
	return makeBox('ftyp', payload);
}

function makeBox(type, payload) {
	const box = new Uint8Array(payload.length + 8);
	writeU32(box, 0, box.length);
	box[4] = type.charCodeAt(0);
	box[5] = type.charCodeAt(1);
	box[6] = type.charCodeAt(2);
	box[7] = type.charCodeAt(3);
	box.set(payload, 8);
	return box;
}

function concat(parts) {
	let length = 0;
	for (const part of parts) length += part.length;
	const bytes = new Uint8Array(length);
	let offset = 0;
	for (const part of parts) {
		bytes.set(part, offset);
		offset += part.length;
	}
	return bytes;
}

// ─── Byte Helpers ───────────────────────────────────────────────────────────

function toBytes(source) {
	if (source instanceof Uint8Array) return source;
	if (source instanceof ArrayBuffer) return new Uint8Array(source);
	throw new TypeError('muxFmp4: expected an ArrayBuffer or Uint8Array');
}

function readU32(bytes, offset) {
	return ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0;
}

function readU64(bytes, offset) {
	return readU32(bytes, offset) * 0x100000000 + readU32(bytes, offset + 4);
}

function writeU32(bytes, offset, value) {
	bytes[offset] = (value >>> 24) & 0xff;
	bytes[offset + 1] = (value >>> 16) & 0xff;
	bytes[offset + 2] = (value >>> 8) & 0xff;
	bytes[offset + 3] = value & 0xff;
}

function readType(bytes, offset) {
	return String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
}
