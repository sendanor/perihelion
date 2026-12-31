import { touchDeck, offerInput, headsetClock, gameControllers } from './touch.js';
let deck, offers, headset, controllers;
// The module owns all simulation, controls, UI, drawing and save validation.
const canvas = document.querySelector('canvas');
const status = document.querySelector('#status');
const saveAlert = document.querySelector('#save-alert');
const screen = canvas.getContext('2d', { alpha: false });
const picker = document.querySelector('input[type=file]');
const asset = path => new URL(path, import.meta.url);
// Keep save identity stable across title changes.
const credits = document.querySelector('#credits');
const share = document.querySelector('#share');
const copy = document.querySelector('#copy');
const fullscreen = document.querySelector('#fullscreen');
const canExpand = !!(document.fullscreenEnabled && document.documentElement.requestFullscreen && document.exitFullscreen);
function syncDisplay() {
  fullscreen.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
  fullscreen.title = fullscreen.textContent;
  fullscreen.classList.toggle('expanded', !!document.fullscreenElement);
  fullscreen.classList.remove('retry');
}
document.addEventListener('fullscreenchange', () => {
  release();
  syncDisplay();
});
fullscreen.onclick = async () => {
  if (!canExpand || fullscreen.disabled || deck?.steeringHeld()) return;
  release();
  fullscreen.disabled = true;
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
    syncDisplay();
  } catch {
    // Embedded sites can decline the request. The game stays in the same scene.
    fullscreen.textContent = document.fullscreenElement ? 'Retry exit' : 'Retry fullscreen';
    fullscreen.title = fullscreen.textContent;
    fullscreen.classList.add('retry');
  } finally {
    fullscreen.disabled = false;
  }
};
syncDisplay();
let resetShare;
share.onclick = async event => {
  if (event.detail) share.blur();
  const url = document.querySelector('link[rel=canonical]').href;
  copy.hidden = true;
  if (navigator.share) {
    try {
      await navigator.share({title:'Sunwake Quest',url});
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    share.textContent = 'Link copied';
    clearTimeout(resetShare);
    resetShare = setTimeout(() => { share.textContent = 'Share game'; }, 2200);
  } catch {
    copy.hidden = false;
  }
};
function showCredits() {
  const visible = [0,2,4].includes(game.scene.value);
  // One browser control moves between the footer and live touch toolbar.
  // Keep the same element even when rotation rebuilds the touch deck.
  const tools = deck?.flightTools();
  const allowDisplay = canExpand && (visible || !!tools);
  if (tools) {
    if (fullscreen.parentNode !== tools) tools.append(fullscreen);
  } else if (fullscreen.parentNode !== credits) credits.insertBefore(fullscreen, share);
  if (fullscreen.hidden === allowDisplay) fullscreen.hidden = !allowDisplay;
  const target = document.body.classList.contains('phone') ? document.querySelector('#deck') : document.body;
  if (visible && credits.parentNode !== target) target.append(credits);
  if (credits.hidden === visible) credits.hidden = !visible;
}
const slot = 'sunwake.flight';
// Exact bytes observed by this tab. The tick alone cannot distinguish
// two different purchases made while the simulation is stopped.
let checkpoint = null;
let unreadableLocal = null;
// Only a completed switch in this tab can witness an original. Never
// reconstruct that association by looking up an imported timeline ID.
let originalFlight;

function forgetOriginal() {
  if (!originalFlight) return;
  originalFlight = undefined;
  game.original_available?.(0n);
}
// Accessibility settings belong to this browser, not to an exported career.
const preferencesSlot = 'sunwake.preferences.v1';
let lastPreferences;
const tick = 1000 / 60;
let game, staging, pixels, audio, previous, elapsed = 0;

// Keep 3D rendering at the original resolution on modest devices. Composite
// the WATT display list with the browser's native font rasterizer at 2x.
const hd = new URLSearchParams(location.search).get('display') !== 'classic';
const scene = document.createElement('canvas');
scene.width = 640;
scene.height = 360;
const layer = scene.getContext('2d', { alpha: false });
const decoder = new TextDecoder();
// WATT packs the four geometry samples in display order. Cache the two
// image views because the Wasm allocation is fixed for the entire game.
const foreground = new Map();
function compositeGeometry(width) {
  if (!width) return;
  if (!foreground.has(width)) {
    const sheet = document.createElement('canvas');
    sheet.width = width;
    sheet.height = 472;
    const rgba = new Uint8ClampedArray(game.memory.buffer, 112 * 65536, width * 472 * 4);
    foreground.set(width, { sheet, draw: sheet.getContext('2d'), data: new ImageData(rgba, width, 472) });
  }
  const { sheet, draw, data } = foreground.get(width);
  draw.putImageData(data, 0, 0);
  screen.drawImage(sheet, 0, 80);
}

// The desktop title, cockpit and Pause menu paint their own warnings.
// Also expose the WATT text when the phone replaces the entire canvas.
let lastNotice = 0;
function showSaveNotice() {
  const failed = game.storageError.value;
  const scene = game.scene.value;
  if (!failed && !lastNotice && scene !== 0) return;
  const address = game.save_notice(failed, scene);
  if (address !== lastNotice) {
    const bytes = new Uint8Array(game.memory.buffer);
    saveAlert.textContent = address ? decoder.decode(bytes.subarray(address, bytes.indexOf(0, address))) : '';
    lastNotice = address;
  }
  const painted = !game.touchUI.value && (scene === 1 || scene === 2 || (scene === 0 && !failed));
  saveAlert.classList.toggle('banner', !!address && !painted);
}

function present() {
  if (!hd) return screen.putImageData(pixels, 0, 0);
  layer.putImageData(pixels, 0, 0);
  screen.drawImage(scene, 0, 0, canvas.width, canvas.height);
  compositeGeometry(game.film_width.value);
  if (!headset?.busy && deck?.berth()) return;
  const labels = new Uint8Array(game.memory.buffer, 81 * 65536, 65536);
  const words = new Int32Array(labels.buffer, labels.byteOffset, 16384);
  const end = game.runsDrawn.value * 128;
  for (let i = 0; i < end; i += 128) {
    const scale = labels[i+12], pitch = labels[i+13], count = labels[i+14];
    if (!count || (game.touchUI.value && labels[i+15])) continue;
    const x = words[i/4]*2, y = words[i/4+1]*2;
    // On touch these cues have dedicated, uncropped text.
    if (game.touchUI.value && (
      (y === 570 && (game.scene.value === 49 || game.scene.value === 56)) ||
      (y === 112 && game.scene.value === 49)
    )) continue;
    screen.fillStyle = 'rgb(' + labels[i+8] + ',' + labels[i+9] + ',' + labels[i+10] + ')';
    screen.font = scale === 4 ? 'italic 900 68px system-ui, sans-serif'
      : scale === 2 ? '700 38px system-ui, sans-serif' : '600 19px system-ui, sans-serif';
    screen.letterSpacing = (scale === 4 ? 4 : scale === 2 ? 1 : Math.max(0, 2*pitch-11)) + 'px';
    const text = decoder.decode(labels.subarray(i+16, i+16+count));
    if (lastNotice && game.touchUI.value && text === saveAlert.textContent) continue;
    screen.fillText(text, x, y + (scale === 4 ? 51 : 14 * scale), pitch * count * 2);
  }
}

async function decode(path, address, w = 640, h = 360) {
  const image = new Image();
  image.src = asset(path);
  await image.decode();
  const scratch = document.createElement('canvas');
  scratch.width = w;
  scratch.height = h;
  const context = scratch.getContext('2d');
  context.drawImage(image, 0, 0);
  new Uint8Array(game.memory.buffer, address, w * h * 4)
    .set(context.getImageData(0, 0, w, h).data);
}

function restore(bytes) {
  if (!bytes.length || bytes.length > staging.length) return 0;
  staging.set(bytes);
  const ok = game.unpack(bytes.length);
  if (ok) forgetOriginal();
  return ok;
}

function restoreLocal(raw) {
  if (!raw || raw.length > Math.ceil(staging.length / 3) * 4) return 0;
  try { return restore(Uint8Array.from(atob(raw), c => c.charCodeAt(0))); }
  catch { return 0; }
}

// Only an idle title may take a newer checkpoint automatically. A paused
// game or a failed local write may hold the player's only current copy.
function adoptAtTitle(raw) {
  if (game.scene.value || game.storageError.value || raw === checkpoint || !restoreLocal(raw)) return false;
  checkpoint = raw;
  unreadableLocal = null;
  game.boot(1);
  return true;
}

function refreshTitle() {
  if (game.scene.value || game.storageError.value) return;
  try { adoptAtTitle(localStorage.getItem(slot)); }
  catch { /* Storage access can be disabled. Keep the loaded flight. */ }
}

function restorePreferences() {
  try {
    const stored = localStorage.getItem(preferencesSlot);
    if (stored !== null && stored.length === 1 && /^[0-7]$/.test(stored)) game.restore_preferences(Number(stored));
  } catch { /* The settings still work for this session without storage. */ }
  lastPreferences = game.display_preferences();
}

function rememberPreferences() {
  const current = game.display_preferences();
  if (current === lastPreferences) return;
  lastPreferences = current;
  try { localStorage.setItem(preferencesSlot, String(current)); }
  catch { /* No retry on every tick; another explicit setting can try again. */ }
}

// A subarray silently clamps an oversized length. Never replace a slot
// or download a partial flight if the writer outgrows the staging area.
function stagedFlight(length) {
  return length > 0 && length <= staging.length ? staging.subarray(0, length) : null;
}

function packedFlight() {
  const data = stagedFlight(game.pack());
  if (!data) game.storage(0);
  return data;
}

function persist() {
  const data = packedFlight();
  if (!data) return;
  try {
    const next = btoa(String.fromCharCode(...data));
    const current = localStorage.getItem(slot);
    // Read again at the write, even if a background tab never received
    // the storage event. Never silently replace a divergent flight.
    if (current !== checkpoint && current !== next) {
      // Back from the Observatory can request an unchanged title save.
      if (next === checkpoint && adoptAtTitle(current)) return;
      game.storage(2);
      return;
    }
    // Archive an unreadable initial checkpoint before replacing it. The
    // divergent-write guard above still owns the live slot. If the archive
    // fails, leave the original slot untouched and show the save warning.
    if (unreadableLocal !== null) {
      localStorage.setItem(slot + '.unreadable.' + Date.now(), unreadableLocal);
      unreadableLocal = null;
    }
    localStorage.setItem(slot, next);
    checkpoint = next;
  } catch {
    game.storage(0);
    return;
  }
  game.storage(1);
}

// Zero means untracked in WATT. Never substitute a clock or a fixed ID
// if the browser cannot supply randomness. Older builds need no seed.
function timelineId() {
  const value = new BigUint64Array(1);
  try {
    crypto.getRandomValues(value);
    if (!value[0]) crypto.getRandomValues(value);
    return value[0];
  } catch {
    return 0n;
  }
}

function seedTimeline() {
  if (!game.timeline_seed) return;
  const id = timelineId();
  if (id) game.timeline_seed(id);
}

// Pause already saved the current flight. WATT decides eligibility and
// prepares the whole replacement without promoting it. Keep a verified
// copy even if the final write fails or another tab wins the slot.
function storeTimeline(id) {
  if (!id || !checkpoint || unreadableLocal !== null) return 0;
  if (localStorage.getItem(slot) !== checkpoint) return 2;
  if (game.storageError.value) return 0;
  // The opt-in copy at berth cannot include an active tow. Keep the
  // pre-tow v10 limit even though staging also serves larger saves.
  const length = game.timeline_prepare(id);
  if (length > 10884) return 0;
  const data = stagedFlight(length);
  if (!data) return 0;
  const next = btoa(String.fromCharCode(...data));
  const original = slot + '.original.' + id;
  if (localStorage.getItem(original) !== null) return 0;
  localStorage.setItem(original, checkpoint);
  if (localStorage.getItem(original) !== checkpoint) return 0;
  if (localStorage.getItem(slot) !== checkpoint) return 2;
  localStorage.setItem(slot, next);
  originalFlight = {key:original, raw:checkpoint};
  checkpoint = next;
  return 1;
}

function switchTimeline() {
  pendingImport = undefined;
  const id = timelineId();
  let status;
  try { status = storeTimeline(id); }
  catch { status = 0; }
  // There is no await, new pack or input between preparation and commit.
  if (status === 1) {
    game.timeline_commit(id);
    game.original_available?.(id);
  } else game.timeline_cancel();
  game.storage(status);
}

function photo() {
  const shot = document.createElement('canvas');
  shot.width = canvas.width;
  shot.height = hd ? 472 : 236;
  shot.getContext('2d').drawImage(canvas, 0, hd ? -80 : -40);
  shot.toBlob(blob => {
    if (!blob) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'sunwake.png';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
}

// Never pack or restore a flight to download its earlier checkpoint.
// A changed or unavailable record retires only this tab's offer.
function downloadOriginal() {
  const copy = originalFlight;
  if (!copy) return;
  let bytes;
  try {
    if (localStorage.getItem(slot) === checkpoint && localStorage.getItem(copy.key) === copy.raw)
      bytes = Uint8Array.from(atob(copy.raw), c => c.charCodeAt(0));
  } catch { /* Browser storage is no longer readable. */ }
  if (!bytes?.length || bytes.length > staging.length) return forgetOriginal();
  download(bytes, 'sunwake-original.sav');
}

function download(data = packedFlight(), name = 'sunwake.sav') {
  if (!data) return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data]));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

// A read belongs to one opening of the picker in one uninterrupted menu.
// Check ownership before unpacking. Even a failed import changes WATT UI.
let pendingImport, settingsConflict = false;
function currentPicker(request) {
  return request && request === pendingImport && game.scene.value === request.scene &&
    game.site_epoch?.value === request.epoch;
}
picker.onchange = async () => {
  const request = pendingImport;
  const file = picker.files[0];
  if (!currentPicker(request) || !file) return;
  let bytes;
  try {
    if (file.size <= staging.length) bytes = new Uint8Array(await file.arrayBuffer());
  } catch { /* A read error leaves the active flight untouched. */ }
  if (!currentPicker(request)) return;
  pendingImport = undefined;
  // An older read must not replace the exportable copy on a storage conflict.
  try {
    if (localStorage.getItem(slot) !== checkpoint) {
      // Settings may have no flight to export. Wait until WATT returns
      // to the title or Pause before choosing how to handle the conflict.
      if (request.scene === 4) settingsConflict = true;
      else game.storage(2);
      return;
    }
  } catch { /* Imports still work in memory without browser storage. */ }
  settingsConflict = false;
  const valid = bytes ? restore(bytes) : 0;
  game.imported(valid);
  if (valid) persist();
};

// Blocks are generated by WATT. Copy before the next call reuses the buffer.
let nextBlock = 0, musicBus;
function streamScore() {
  if (audio?.state !== 'running') return;
  const level = game.volume() / 3;
  try {
    if (!musicBus) {
      const bus = audio.createGain();
      bus.connect(audio.destination);
      musicBus = bus;
    }
    if (musicBus.gain.value !== level) musicBus.gain.setTargetAtTime(level, audio.currentTime, 0.02);
  } catch { return; }
  if (!level) return;
  const scene = game.scene.value;
  const progress = scene === 5 ? game.transit.value : game.progress();
  const burn = new DataView(game.memory.buffer).getUint32(136, true);
  while (nextBlock < audio.currentTime + 0.10) {
    const ptr = game.music(scene, progress, burn);
    const samples = new Float32Array(game.memory.buffer, ptr, 4096);
    // WATT already consumed this block. Skip its slot on Web Audio failure
    // and schedule fresh samples on the next pass without stalling flight.
    const rate = 24000, start = Math.max(nextBlock, audio.currentTime + 0.01);
    nextBlock = start + samples.length / rate;
    let source;
    try {
      source = audio.createBufferSource();
      const block = source.buffer = audio.createBuffer(1, samples.length, rate);
      block.copyToChannel(samples, 0);
      source.connect(musicBus);
      source.start(start);
    } catch {
      try { source?.disconnect(); } catch { /* Already detached. */ }
      return;
    }
  }
}

// An explicit gesture may arrive before the previous XR audio suspension
// resolves. Honour that gesture only while it still belongs to this page.
let xrSilence, xrPaused=false;
function resumeAudio() {
  if (document.hidden) return;
  if (xrSilence) xrSilence.resume = audio.state !== 'suspended';
  if (audio.state === 'suspended') audio.resume().catch(() => {});
}

function unlock() {
  xrPaused = false;
  if (!window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    prepareInstruments();
    resumeAudio();
  } catch { /* Audio is optional. */ }
}

// Keep future starts as well as sounding notes until they end or the pilot mutes.
const cueSources = new Set();
function cutCue(source, started) {
  // Disconnect even if Web Audio rejects the immediate stop.
  try { source?.disconnect(); } catch { /* Already detached. */ }
  if (started) {
    try { source.stop(); } catch { /* Context closed. */ }
  }
}

// Synthesize short instrument cues. No audio channel can observe world state.
function play(cue, volume) {
  if (!audio || !volume || !cue) return;
  const [frequencies, length, pan] = [
    null, [[880], 0.075, 0], [[392, 494, 587, 784], 0.85, 0],
    [[988, 784, 988], 0.42, 0.5], [[82, 123, 164], 1.4, -0.3],
    [[55, 82.4, 110, 164.8, 220, 329.6], 4, 0],
    [[196, 123, 61], 0.34, -0.5], [[659, 494, 659], 0.18, 0.4],
    [[932, 622, 932], 0.15, 0], [[1140], 0.055, 0],
    // The clamp uses just the final component of the release, as one short tap.
    [[164], 0.15, -0.3]
  ][cue];
  // A cue is consumed once. Drop its remaining notes on playback failure
  // so the current tick can still paint its caption and schedule the next frame.
  for (const [index, hz] of frequencies.entries()) {
    let source, started = false;
    try {
      const start = audio.currentTime + index * 0.12;
      source = audio.createOscillator();
      const gain = audio.createGain();
      const panner = audio.createStereoPanner();
      panner.pan.value = pan || (index % 2 ? 0.25 : -0.25);
      source.frequency.value = hz;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.037 * volume, start + length * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      source.connect(gain).connect(panner).connect(audio.destination);
      source.start(start);
      started = true;
      source.stop(start + length);
      source.onended = () => { cueSources.delete(source); };
      cueSources.add(source);
      // Protect only notes actually scheduled, even if a later note fails.
      if (cue === 8) warningFallbackUntil = Math.max(warningFallbackUntil, start + length);
    } catch {
      cutCue(source, started);
      return;
    }
  }
}

// Only a live WATT tick may announce a new grant. No speech on Continue,
// redrawing a panel, resuming audio or completing an asynchronous decode.
const clearance = document.getElementById('clearance');
const tower = {bytes:'__BERTH_AUDIO__'};
const warning = {bytes:'__COLLISION_AUDIO__'};
let warningFallbackUntil = 0;
function prepareInstruments() {
  if (!audio) return;
  for (const clip of [tower, warning]) {
    if (!clip.bytes) continue;
    const encoded = clip.bytes;
    clip.bytes = '';
    try {
      const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
      audio.decodeAudioData(bytes.buffer).then(buffer => { clip.buffer = buffer; }).catch(() => {});
    } catch { /* The caption and original instruments still work. */ }
  }
}
function silence(clip) {
  if (!clip.source) return;
  try { clip.source.stop(); } catch { /* Context closed. */ }
  clip.source = undefined;
}
function transmit(clip, volume) {
  if (!volume || document.hidden || audio?.state !== 'running' || !clip.buffer?.duration) return false;
  silence(clip);
  try {
    const gain = audio.createGain();
    gain.gain.value = volume / 4;
    const source = audio.createBufferSource();
    source.buffer = clip.buffer;
    source.connect(gain).connect(audio.destination);
    source.onended = () => { if (clip.source === source) clip.source = undefined; };
    source.start();
    clip.source = source;
    return true;
  } catch { return false; }
}

let wasTitle = true, helmDomain = 0;
function outputs(berthPending = false) {
  if (!headset?.busy) controllers?.sync();
  // A station picker or a change of physical frame retires earlier holds,
  // even when WATT stays in the same scene throughout the transition.
  const domain = game.helm_domain?.() ?? 0;
  if (domain !== helmDomain) {
    helmDomain = domain;
    release();
  }
  const scene = game.scene.value;
  if (pendingImport && !currentPicker(pendingImport)) pendingImport = undefined;
  if (settingsConflict && scene !== 4) {
    settingsConflict = false;
    if (scene || game.storageError.value) game.storage(2);
  }
  // Only settings controls change these bits; leave the flight hot path alone.
  if (scene === 4) rememberPreferences();
  const volume = game.volume();
  const inactive = scene !== 1 || document.hidden;
  if (inactive || !volume) silence(warning);
  if (clearance.textContent && (inactive || game.berth_status() !== 2)) {
    silence(tower);
    clearance.textContent = '';
  }
  if (!volume) {
    silence(tower);
    if (cueSources.size) {
      for (const source of cueSources) cutCue(source, true);
      cueSources.clear();
      // The cancelled warning tones no longer occupy the radio channel.
      warningFallbackUntil = 0;
    }
  }
  switch (game.request()) {
    case 1: persist(); break;
    case 6: switchTimeline(); break;
    case 8: downloadOriginal(); break;
    case 7:
      pendingImport = undefined;
      forgetOriginal();
      persist();
      seedTimeline();
      break;
    case 2: download(); break;
    case 4: photo(); break;
    case 3:
      pendingImport = {scene, epoch:game.site_epoch?.value};
      picker.value = '';
      picker.click();
      break;
  }
  // Storage events received inside a menu cannot replace a live flight.
  // Read once on return, after any save request has reported conflicts.
  if (!scene && !wasTitle) refreshTitle();
  wasTitle = scene === 0;
  const cue = game.sound();
  // A collision can take the sound slot on the grant tick. Announce the
  // live permit transition once, but never queue speech behind a warning.
  if (!inactive && berthPending && game.berth_status() === 2) {
    clearance.textContent = 'Docking clearance granted.';
    if (cue === 9 && !warning.source && audio?.currentTime >= warningFallbackUntil) transmit(tower, volume);
  }
  if (cue === 8) {
    silence(tower);
    if (!inactive && transmit(warning, volume)) return;
  }
  play(cue, volume);
}

const bindings = {
  Enter: 1, Space: 1, Escape: 2, KeyP: 2, ArrowUp: 14, KeyW: 3, ArrowDown: 15, KeyS: 4,
  ArrowLeft: 5, KeyA: 5, ArrowRight: 6, KeyD: 6, KeyF: 7, KeyM: 8, KeyC: 9,
  KeyT: 10, KeyE: 11, Tab: 12, KeyH: 13, KeyQ: 16, KeyR: 17, KeyJ: 18, KeyB: 19, KeyV: 20
};
const held = new Set();
let tapped = 0;
function release() {
  headset?.disarm();
  controllers?.disarm();
  game?.land_realtime();
  held.clear();
  tapped = 0;
  deck?.release();
  offers?.reset();
  game?.pointer(0, 0, 3);
}
const axes = [0, 0, 0, 4, 8, 1, 2, 0, 0, 0, 0, 0, 0, 0, 16, 32, 64, 128];

const steerable = () => game.scene.value === 1 || game.scene.value === 49 || game.scene.value === 51 || game.scene.value === 54 || game.scene.value === 56;

const chartOpen = () => [17,23,48].includes(game.scene.value);
const chartArrows = {ArrowLeft:26, ArrowRight:27, ArrowUp:28, ArrowDown:29};

// Read exactly the continuous axes used by the next simulation step.
// Menu shortcuts and one-shot taps must not latch the view controls.
function keyboardAxes() {
  let keys = 0;
  for (const code of held) keys |= code==='Space' && game.scene.value===56 ? 256 : axes[bindings[code]];
  return keys;
}

function bindControllers(){
  if(!('getGamepads' in navigator))return;
  controllers=gameControllers(game,credits,unlock,outputs,refreshTitle,()=>{
    release();
    game.suspend();
    outputs();
    previous=undefined;
    elapsed=0;
  });
  window.addEventListener('gamepaddisconnected',event=>{
    if(!headset?.busy)controllers.disconnected(event.gamepad);
  });
  // A fresh drag takes over the stick before WATT sees the pointer.
  const drag=event=>{
    if(event.buttons && event.target.closest?.('#view canvas,.pad'))controllers.relinquish();
  };
  document.addEventListener('pointerdown',drag,true);
  document.addEventListener('pointermove',drag,true);
}

function bind() {
  window.addEventListener('storage', e => {
    if (originalFlight && (e.key === null || (e.key === slot && e.newValue !== checkpoint) ||
        (e.key === originalFlight.key && e.newValue !== originalFlight.raw))) forgetOriginal();
    if (e.key === slot || e.key === null) refreshTitle();
  });
  // A suspended document may resume before a queued storage event.
  window.addEventListener('pageshow', refreshTitle);
  window.addEventListener('focus', refreshTitle);
  document.addEventListener('pointerdown', refreshTitle, true);
  document.addEventListener('keydown', refreshTitle, true);
  document.addEventListener('click', refreshTitle, true);
  // Native chart controls may be replaced during rotation or mode changes.
  // Remember only actual native focus, not the canvas's logical selection.
  let chartFocus;
  const chartControl = target => target.closest?.('#deck button,#deck summary');
  document.addEventListener('focusin',event => {
    const control=game.touchUI.value && chartOpen() && chartControl(event.target);
    chartFocus=control ? {control,scene:game.scene.value} : undefined;
  });
  document.addEventListener('pointerdown',event => {
    if(!chartControl(event.target))chartFocus=undefined;
  },true);
  window.addEventListener('orientationchange', release);
  window.onkeydown = event => {
    if (deck?.paused() || controllers?.configuring()) return;
    if (event.code === 'Escape' && document.fullscreenElement) {
      // Let the browser use Escape without also firing a game command.
      if (!event.repeat) document.exitFullscreen().catch(syncDisplay);
      return;
    }
    // Keep browser focus traversal and native activation on HTML controls.
    // In the canvas, WATT still owns tool and menu navigation with Tab.
    if (event.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (event.target.closest?.('button, a, summary') && ['Tab','Enter','Space'].includes(event.code)) return;
    if(chartFocus && !chartOpen())chartFocus=undefined;
    // Recover a retired native chart control before accepting a new
    // activation. An explicit canvas interaction clears this recovery.
    if(game.touchUI.value && chartOpen() && event.target===document.body && chartFocus &&
      !chartFocus.control.isConnected && !event.ctrlKey && !event.altKey && !event.metaKey &&
      ['Tab','Enter','Space'].includes(event.code)){
      event.preventDefault();
      if(event.repeat)return;
      const controls=[...document.querySelectorAll('#deck button:enabled,#deck summary')]
        .filter(control=>control.getClientRects().length);
      const prior=chartFocus.control;
      const same=chartFocus.scene===game.scene.value && controls.find(control=>control.tagName===prior.tagName &&
        control.dataset.action===prior.dataset.action && control.textContent===prior.textContent);
      (same || controls[event.shiftKey?controls.length-1:0])?.focus();
      return;
    }
    // On touch displays the first key after a panel change selects a
    // visible button. The canvas cursor cannot authorize sharing,
    // undocking or a service while the native controls have no focus.
    if (game.touchUI.value && ([63,66].includes(game.scene.value) || deck?.decision()) &&
        !event.ctrlKey && !event.altKey && !event.metaKey) {
      const step = {ArrowUp:-1, ArrowLeft:-1, KeyW:-1, KeyA:-1,
        ArrowDown:1, ArrowRight:1, KeyS:1, KeyD:1}[event.code];
      if (step || ['Tab','Space','Enter'].includes(event.code)) {
        event.preventDefault();
        if (event.repeat) return;
        const buttons = [...document.querySelectorAll(`#shell[data-page="${game.scene.value}"] #deck button[data-action]:enabled`)]
          .filter(b => b.getClientRects().length);
        // Pinned Back is first in the layout but last in the WATT menu.
        // Keep the first key aligned with the highlighted quote.
        if (buttons[0]?.closest('.panel-return')) buttons.push(buttons.shift());
        const index = buttons.indexOf(document.activeElement);
        const delta = step || (event.shiftKey && event.code === 'Tab' ? -1 : 1);
        const n = buttons.length;
        if (n) buttons[index < 0 ? (delta < 0 ? n-1 : 0) : (index+delta+n)%n].focus();
        return;
      }
    }
    // Touchdown removes the focused pilot controls. Let the next Tab
    // enter the visible site controls instead of moving a hidden canvas cursor.
    if (event.code === 'Tab' && event.target === document.body && game.touchUI.value &&
        game.scene.value === 49 && document.querySelector('#deck [data-action="938"]')) return;
    let id = (chartOpen() && chartArrows[event.code]) || bindings[event.code];
    if (event.code === 'KeyK' && [1,8].includes(game.scene.value)) id = 26;
    if (event.code === 'KeyY' && game.scene.value === 1) id = 25;
    if (event.code === 'KeyL' && [1,49].includes(game.scene.value)) id = 24;
    if (event.code === 'KeyU' && game.scene.value === 1) id = 23;
    if (event.code === 'KeyN' && [1,8].includes(game.scene.value)) id = 12;
    if (!id || event.ctrlKey || event.metaKey || event.altKey || (event.shiftKey && id === 12)) return;
    event.preventDefault();
    if (event.repeat) return;
    if (event.code === 'Tab' && game.scene.value === 1 && game.course_switchable()) id = 22;
    unlock();
    controllers?.relinquish();
    held.add(event.code);
    if (event.code === 'Space' && game.scene.value === 56) {
      tapped |= 256;
      return;
    }
    if (steerable()) tapped |= axes[id];
    game.key(id === 14 ? 3 : id === 15 ? 4 : id);
    if (!steerable()) release();
    outputs();
  };
  // Returning false here cancels the native Space click on a button
  // whose keydown correctly bypassed the flight controls.
  window.onkeyup = event => { held.delete(event.code); };
  window.onblur = () => {
    if (xrSilence) xrSilence.resume = false;
    if (!headset?.leave('Focus lost') && !controllers?.interrupt()) release();
  };
  canvas.oncontextmenu = event => event.preventDefault();
  const logical = event => {
    const r=canvas.getBoundingClientRect();
    return [Math.floor(640*(event.clientX-r.left)/r.width),Math.floor(360*(event.clientY-r.top)/r.height)];
  };
  canvas.onclick = event => {
    if(event.detail && offers.click(canvas,game.action_at(...logical(event)),event))outputs();
  };
  canvas.onpointerdown = canvas.onpointermove = canvas.onpointerup = canvas.onpointercancel = event => {
    if (deck?.steer(event)) return;
    if (!event.isPrimary) return;
    const state = event.type === 'pointerdown' ? 1 : event.type === 'pointermove' ? 0 :
      event.type === 'pointerup' ? 2 : 3;
    if (state === 1) {
      if (event.button !== 0) return;
      unlock();
      canvas.setPointerCapture(event.pointerId);
    }
    const [x,y]=logical(event);
    // Only a published offer waits for its physical release. Continuous
    // steering, drag and ordinary menu input keep their existing timing.
    if(state===1 && offers.down(canvas,game.action_at(x,y),event))return;
    if(state>=2)offers.up(canvas,game.action_at(x,y),event);
    game.pointer(x,y,state);
    outputs();
  };
  canvas.addEventListener('lostpointercapture', event => {
    if (event.isPrimary && (chartOpen() || game.scene.value === 1)) game.pointer(0, 0, 3);
  });
  document.onvisibilitychange = () => {
    previous = undefined;
    elapsed = 0;
    release();
    if (document.hidden && xrSilence) xrSilence.resume = false;
    if (document.hidden && !headset?.leave('Page hidden') && !xrPaused) {
      game.suspend();
      outputs();
    }
  };
}

// The window and headset borrow this same fixed-step pump. The stereo
// presenter receives a finished frame and never advances either eye.
function advance(now, headsetMask) {
  // Drop stale host time on resume and bound catch-up after a stall.
  elapsed += Math.min(now - (previous ?? now), 100);
  previous = now;
  while (elapsed >= tick) {
    // Preserve a quick tap between frames for exactly one simulation tick.
    const keys = headsetMask ? headsetMask() :
      keyboardAxes() | tapped | (deck?.axes() || 0) | (controllers?.axes() || 0);
    const berthPending = game.scene.value === 1 && game.berth_status() === 1;
    game.update(keys);
    tapped = 0;
    outputs(berthPending);
    elapsed -= tick;
  }
  streamScore();
}

function paint(now, immersive = false) {
  game.frame(now);
  if (immersive) return present();
  offers.publish();
  deck?.render();
  controllers?.publish();
  showSaveNotice();
  showCredits();
  if (!deck?.hidden()) present();
  // The first frame supplies the title actions and the touch buttons.
  if (!status.hidden) status.hidden = true;
}

function draw(now) {
  if (deck?.paused()) {
    controllers?.disarm();
    // Drop wall time while inspecting a still, including during rotation.
    previous = undefined;
    elapsed = tapped = 0;
    held.clear();
  } else if (!document.hidden) {
    if (controllers) {
      if (document.hasFocus()) controllers.poll();
      else controllers.interrupt();
    }
    advance(now);
    if (!deck || deck.due(now)) paint(now);
  }
  if (!headset) requestAnimationFrame(draw);
}

function suspendHeadset() {
  xrPaused = true;
  game.suspend();
  outputs();
  silence(warning);
  silence(tower);
  if (!audio) return;
  const token = xrSilence = {};
  audio.suspend().then(() => {
    if (xrSilence !== token) return;
    xrSilence = undefined;
    if (token.resume) resumeAudio();
  }, () => { if (xrSilence === token) xrSilence = undefined; });
}

function connectHeadset() {
  let xr;
  try { xr = navigator.xr; } catch { return; }
  if (!xr?.requestSession || !xr.isSessionSupported) return;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.id = 'headset';
  toggle.textContent = 'Enter VR';
  toggle.setAttribute('aria-live', 'polite');
  const shell = document.querySelector('#shell');
  let active = false;
  headset = headsetClock({
    xr,game,canvas,outputs,ordinary:draw,advance,paint,suspend:suspendHeadset,
    reset() {
      previous = undefined;
      elapsed = 0;
      release();
      game.touch_stick(0,0);
    },
    change(mode,reason) {
      const idle = mode === 'ordinary';
      shell.inert = !idle;
      toggle.title = reason;
      toggle.textContent = idle ? 'Enter VR' : mode === 'pending' ? 'Cancel VR' : 'Exit VR';
      // Credits can be inside the touch deck when the permission prompt
      // opens. Keep Cancel reachable outside the inert subtree.
      if (!idle) document.body.append(toggle);
      if (mode === 'active') {
        active = true;
        deck?.immersive(true);
      }
      if (idle) {
        if (active) deck?.immersive(false);
        active = false;
        credits.insertBefore(toggle, share);
        if (!document.hidden) paint(performance.now());
      }
    }
  });
  toggle.onclick = () => {
    toggle.blur();
    if (headset.leave() || document.hidden || deck?.paused() || deck?.steeringHeld() ||
        controllers?.configuring() || controllers?.steeringHeld() || keyboardAxes()) return;
    pendingImport = undefined;
    unlock();
    void headset.enter();
  };
  // No hidden native input, browser key repeat, or captured pointer may
  // steer in XR. Releasing a stale key after exit remains harmless.
  function isolate(event) {
    if (!headset.busy || event.target === toggle && (!event.code || ['Enter','Space'].includes(event.code))) return;
    if (event.code === 'Escape' && event.type === 'keydown' && !event.repeat) headset.leave();
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  for (const name of ['keydown','keyup','click','pointerdown','pointermove','pointerup','pointercancel','wheel'])
    window.addEventListener(name,isolate,{capture:true,passive:false});
  window.addEventListener('pagehide', () => headset.leave('Page hidden'));
  async function check() {
    try {
      const supported = await xr.isSessionSupported('immersive-vr');
      if (headset.busy) return;
      if (supported) credits.insertBefore(toggle, share);
      else toggle.remove();
    } catch { /* Denied or unsupported. The ordinary controls stay available. */ }
  }
  xr.addEventListener?.('devicechange',check);
  void check();
}

async function start() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register(asset('sw.js')).catch(error => console.warn('Offline cache unavailable', error));
  }
  const response = await fetch(asset('game.wasm'));
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer());
  game = instance.exports;
  if (hd) {
    game.hd.value = 1;
    canvas.width = 1280;
    canvas.height = 720;
  } else canvas.style.imageRendering = 'pixelated';
  await decode('title.png', 1048576);
  await decode("portraits.png", 4194304, 432, 432);
  // 180 bytes plus up to ten events of 36 bytes, plus 876 for v4, 4100 for v5 and 4096 for v6.
  // Optional trailers add 72 for v7, 12 for v8 and 1032 for the v9 survey workshops.
  // v10 adds 56 attitude bytes, up to 64 for pilot burns and a 36-byte footer.
  // An active v11 tow replaces pilot burns with up to 304 bytes of tug state.
  staging = new Uint8Array(game.memory.buffer, 5440000, 11124);
  pixels = new ImageData(new Uint8ClampedArray(game.memory.buffer, 65536, 640 * 360 * 4), 640, 360);
  let valid = 0;
  try {
    checkpoint = localStorage.getItem(slot);
    valid = restoreLocal(checkpoint);
    if (checkpoint !== null && !valid) {
      unreadableLocal = checkpoint;
      valid = -1;
    }
  } catch { /* New flights still work if storage is unavailable. */ }
  game.boot(valid);
  seedTimeline();
  restorePreferences();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready.then(() => game.offline(1)).catch(() => game.offline(0));
  }
  offers = offerInput(game);
  bindControllers();
  if (hd) deck = touchDeck(game,canvas,unlock,outputs,pixels,
    ()=>keyboardAxes() | (controllers?.steeringHeld() ? 1 : 0),offers);
  bind();
  connectHeadset();
  if (headset) headset.queue();
  else requestAnimationFrame(draw);
}

start().catch(error => {
  status.textContent = 'Could not load Sunwake Quest. Reconnect and reload in a WebAssembly browser.';
  console.error(error);
});
