// The module owns all simulation, controls, UI, drawing and save validation.
const canvas = document.querySelector('canvas');
const status = document.querySelector('#status');
const screen = canvas.getContext('2d', { alpha: false });
const picker = document.querySelector('input[type=file]');
const asset = path => new URL(path, import.meta.url);
const slot = 'sunwake.flight';
const tick = 1000 / 60;
let game, staging, pixels, audio, previous, elapsed = 0;

async function decode(path, address) {
  const image = new Image();
  image.src = asset(path);
  await image.decode();
  const scratch = document.createElement('canvas');
  scratch.width = 640;
  scratch.height = 360;
  const context = scratch.getContext('2d');
  context.drawImage(image, 0, 0);
  new Uint8Array(game.memory.buffer, address, 640 * 360 * 4)
    .set(context.getImageData(0, 0, 640, 360).data);
}

function restore(bytes) {
  if (!bytes.length || bytes.length > staging.length) return 0;
  staging.set(bytes);
  return game.restore(bytes.length);
}

function persist() {
  const data = staging.subarray(0, game.save());
  try {
    localStorage.setItem(slot, btoa(String.fromCharCode(...data)));
  } catch {
    game.storage(0);
    return;
  }
  game.storage(1);
}

function download() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([staging.subarray(0, game.save())]));
  link.download = 'sunwake.sav';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

picker.onchange = async () => {
  const file = picker.files[0];
  let valid = 0;
  try {
    if (file && file.size <= staging.length) valid = restore(new Uint8Array(await file.arrayBuffer()));
  } catch { /* A read error leaves the active flight untouched. */ }
  game.imported(valid);
  if (valid) persist();
};

function unlock() {
  if (!window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch { /* Audio is optional. */ }
}

// Synthesize short instrument cues. No audio channel can observe world state.
function play(cue, volume) {
  if (!audio || !volume || !cue) return;
  const [frequencies, length, pan] = [
    null, [[880], 0.075, 0], [[392, 494, 587, 784], 0.85, 0],
    [[988, 784, 988], 0.42, 0.5], [[82, 123, 164], 1.4, -0.3],
    [[55, 82.4, 110, 164.8, 220, 329.6], 4, 0]
  ][cue];
  frequencies.forEach((hz, index) => {
    const start = audio.currentTime + index * 0.12;
    const source = audio.createOscillator();
    const gain = audio.createGain();
    const panner = audio.createStereoPanner();
    panner.pan.value = pan || (index % 2 ? 0.25 : -0.25);
    source.frequency.value = hz;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.037 * volume, start + length * 0.1);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(gain).connect(panner).connect(audio.destination);
    source.start(start);
    source.stop(start + length);
  });
}

function outputs() {
  switch (game.request()) {
    case 1: persist(); break;
    case 2: download(); break;
    case 3: picker.value = ''; picker.click(); break;
  }
  play(game.sound(), game.volume());
}

const bindings = {
  Enter: 1, Space: 1, Escape: 2, KeyP: 2, ArrowUp: 3, KeyW: 3, ArrowDown: 4, KeyS: 4,
  ArrowLeft: 5, KeyA: 5, ArrowRight: 6, KeyD: 6, KeyF: 7, KeyM: 8, KeyC: 9,
  KeyT: 10, KeyE: 11, Tab: 12, KeyH: 13
};
const held = new Set();
const axes = [0, 0, 0, 4, 8, 1, 2];

function bind() {
  window.onkeydown = event => {
    const id = bindings[event.code];
    if (!id || event.ctrlKey || event.metaKey || event.altKey || (event.shiftKey && id === 12)) return;
    event.preventDefault();
    if (event.repeat) return;
    unlock();
    held.add(event.code);
    game.key(id);
    outputs();
  };
  window.onkeyup = event => held.delete(event.code);
  window.onblur = () => held.clear();
  canvas.oncontextmenu = event => event.preventDefault();
  canvas.onpointerdown = canvas.onpointermove = canvas.onpointerup = canvas.onpointercancel = event => {
    if (!event.isPrimary) return;
    const state = event.type === 'pointerdown' ? 1 : event.type === 'pointermove' ? 0 : 2;
    if (state === 1) {
      if (event.button !== 0) return;
      unlock();
      canvas.setPointerCapture(event.pointerId);
    }
    const rect = canvas.getBoundingClientRect();
    game.pointer(Math.floor(640 * (event.clientX - rect.left) / rect.width),
                 Math.floor(360 * (event.clientY - rect.top) / rect.height), state);
    outputs();
  };
  document.onvisibilitychange = () => {
    previous = undefined;
    elapsed = 0;
    held.clear();
    if (document.hidden) {
      game.suspend();
      outputs();
    }
  };
}

function draw(now) {
  if (!document.hidden) {
    // Drop stale host time on resume and bound catch-up after a stall.
    elapsed += Math.min(now - (previous ?? now), 100);
    previous = now;
    let keys = 0;
    for (const code of held) keys |= axes[bindings[code]];
    while (elapsed >= tick) {
      game.update(keys);
      outputs();
      elapsed -= tick;
    }
    game.frame(now);
    screen.putImageData(pixels, 0, 0);
  }
  requestAnimationFrame(draw);
}

async function start() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register(asset('sw.js')).catch(error => console.warn('Offline cache unavailable', error));
  }
  const response = await fetch(asset('game.wasm'));
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer());
  game = instance.exports;
  await Promise.all([decode('title.png', 1048576), decode('orbit.png', 2097152)]);
  staging = new Uint8Array(game.memory.buffer, 1024, 1024);
  pixels = new ImageData(new Uint8ClampedArray(game.memory.buffer, 65536, 640 * 360 * 4), 640, 360);
  let valid = 0;
  try {
    const raw = localStorage.getItem(slot);
    if (raw && raw.length <= 1368) valid = restore(Uint8Array.from(atob(raw), c => c.charCodeAt(0)));
  } catch { /* New flights still work if storage is unavailable. */ }
  game.boot(valid);
  bind();
  status.hidden = true;
  requestAnimationFrame(draw);
}

start().catch(error => {
  status.textContent = 'Could not load Sunwake. Reconnect and reload in a WebAssembly browser.';
  console.error(error);
});
