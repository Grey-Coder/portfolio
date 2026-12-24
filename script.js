// Portfolio of Amit Acharjee. No libraries, no build step.
// The page reads fine without this file; it adds the drums, the demos and the copy button.

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Tabla sound, made from scratch with Web Audio ---------- */
// A tabla rings in near-whole-number overtones, unlike most drums. Each stroke is
// a few of those overtones fading at their own speed, plus a short tap of noise.

let audio, output, noise;

function wakeAudio() {
  if (!audio) {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    output = connectOutput(audio);
  }
  if (audio.state !== 'running') audio.resume();
  return audio;
}

function connectOutput(context) {
  // Overlapping strokes add up, so they pass through a curve that flattens before full volume.
  // It can never clip, and the slight warmth it adds helps small speakers carry the bass.
  const input = context.createGain();
  const curve = context.createWaveShaper();
  input.gain.value = 1 / 4;
  curve.curve = Float32Array.from({ length: 2049 }, (_, i) => 0.92 * Math.tanh(1.1 * 4 * (i / 1024 - 1)));
  input.connect(curve).connect(context.destination);
  noise = context.createBuffer(1, context.sampleRate * 0.2, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return input;
}

function ring(context, out, at, frequency, level, seconds, bendTo) {
  const tone = context.createOscillator();
  const fade = context.createGain();
  tone.frequency.setValueAtTime(frequency, at);
  if (bendTo) tone.frequency.exponentialRampToValueAtTime(bendTo, at + 0.16);
  fade.gain.setValueAtTime(0.0001, at);
  fade.gain.exponentialRampToValueAtTime(level, at + 0.004);
  fade.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  tone.connect(fade).connect(out);
  tone.start(at);
  tone.stop(at + seconds + 0.02);
}

function tap(context, out, at, frequency, level, seconds) {
  const hit = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const fade = context.createGain();
  hit.buffer = noise;
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = 0.8;
  fade.gain.setValueAtTime(level, at);
  fade.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  hit.connect(filter).connect(fade).connect(out);
  hit.start(at);
  hit.stop(at + seconds + 0.02);
}

const D3 = 146.8; // the right drum is tuned to D
const strokes = {
  // Right drum. Na: struck on the rim with the lowest tone held back, so it rings bright.
  Na(context, out, at) {
    ring(context, out, at, D3, 0.05, 0.3);
    ring(context, out, at, D3 * 2, 0.34, 0.95);
    ring(context, out, at, D3 * 3, 0.26, 0.7);
    ring(context, out, at, D3 * 4, 0.1, 0.4);
    ring(context, out, at, D3 * 5, 0.05, 0.25);
    tap(context, out, at, 3200, 0.5, 0.025);
  },
  // Tin: a lighter touch between the rim and the black spot.
  Tin(context, out, at) {
    ring(context, out, at, D3, 0.26, 1.2);
    ring(context, out, at, D3 * 2, 0.24, 0.9);
    ring(context, out, at, D3 * 3, 0.06, 0.4);
    tap(context, out, at, 1800, 0.18, 0.02);
  },
  // Tun: an open stroke on the black spot.
  Tun(context, out, at) {
    ring(context, out, at, D3, 0.46, 1.4);
    ring(context, out, at, D3 * 2, 0.08, 0.6);
    tap(context, out, at, 900, 0.25, 0.03);
  },
  // Left drum. Ge: the heel of the hand slides and bends the note up.
  Ge(context, out, at) {
    ring(context, out, at, 74, 0.62, 1.1, 98);
    ring(context, out, at, 148, 0.26, 0.6, 196);
    ring(context, out, at, 224, 0.09, 0.3, 292);
    tap(context, out, at, 420, 0.4, 0.035);
  },
  // Ke: a flat, closed slap.
  Ke(context, out, at) {
    ring(context, out, at, 130, 0.3, 0.09);
    tap(context, out, at, 700, 1.6, 0.07);
  },
  // Te: a light tap of the fingertips, used between the main strokes.
  Te(context, out, at) {
    ring(context, out, at, D3 * 2, 0.04, 0.05);
    tap(context, out, at, 1500, 0.5, 0.025);
  },
};

/* ---------- Drums you can play ---------- */

const hero = $('.hero');
const heading = $('.name');
const drums = { bayan: $('.bayan'), dayan: $('.dayan') };

// Which part of the drum was struck decides the stroke, as on the real thing.
// Distances are measured from the middle of the drum, where its painted edge is 1.
const parts = {
  dayan: (x, y) => { const r = Math.hypot(x, y); return r < 0.3 ? 'Tun' : r < 0.47 ? 'Tin' : 'Na'; },
  bayan: (x, y) => (Math.hypot(x, y + 0.145) < 0.29 ? 'Ke' : 'Ge'),
};
const usualSpot = { Na: [0.42, -0.36], Tin: [0.26, -0.28], Tun: [0, 0], Ge: [0.12, 0.42], Ke: [0, -0.145] };

function show(drum, stroke, [x, y] = usualSpot[stroke]) {
  const label = $('.bol', drum);
  label.textContent = stroke;
  label.getAnimations().forEach((a) => a.cancel());
  label.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], 900);
  if (lessMotion.matches) return;

  const ripple = document.createElement('span');
  ripple.className = 'ripple';
  ripple.style.setProperty('--x', `${50 + x * 50}%`);
  ripple.style.setProperty('--y', `${50 + y * 50}%`);
  ripple.addEventListener('animationend', () => ripple.remove());
  $('button', drum).append(ripple);

  $('img', drum).animate([{ scale: 1 }, { scale: 0.985 }, { scale: 1 }], { duration: 180, easing: 'ease-out' });
  // The name gives a little under the bass drum, like a skin.
  const give = drum === drums.bayan ? '114%' : '121%';
  heading.getAnimations().forEach((a) => a.cancel());
  heading.animate(
    [{ fontStretch: '125%' }, { fontStretch: give, offset: 0.2 }, { fontStretch: '125%' }],
    { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' },
  );
}

for (const [kind, drum] of Object.entries(drums)) {
  const skin = $('button', drum);
  let lastHit = -1000;

  const hit = (event) => {
    const box = skin.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 2 - 1;
    const y = ((event.clientY - box.top) / box.height) * 2 - 1;
    const stroke = parts[kind](x, y);
    lastHit = performance.now();
    const context = wakeAudio();
    strokes[stroke](context, output, context.currentTime + 0.005);
    show(drum, stroke, [x, y]);
  };

  // A mouse plays on the way down. A finger plays on release, so scrolling past stays silent.
  skin.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' && e.button === 0) hit(e); });
  skin.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') hit(e); });
  // Keyboards and screen readers arrive as a plain click.
  skin.addEventListener('click', () => {
    if (performance.now() - lastHit < 700) return;
    playBol(kind === 'dayan' ? ['Na'] : ['Ge']);
  });
}

/* ---------- Teental, the sixteen-beat cycle ---------- */

const bols = { Dha: ['Na', 'Ge'], Dhin: ['Tin', 'Ge'], Tin: ['Tin'], Ta: ['Na'] };
const beats = $$('.theka li button');
const play = $('.play');
const secondsPerBeat = 60 / 138;
let timer, nextBeat, nextTime;

const drumFor = (stroke) => (stroke === 'Ge' || stroke === 'Ke' ? drums.bayan : drums.dayan);

function playBol(names, at) {
  const context = wakeAudio();
  const when = at ?? context.currentTime + 0.005;
  names.forEach((stroke) => strokes[stroke](context, output, when));
  if (at === undefined) names.forEach((stroke) => show(drumFor(stroke), stroke));
}

function markBeat(index) {
  beats.forEach((button, i) => button.classList.toggle('on', i === index));
  if (index >= 0) hero.style.setProperty('--beat', index);
}

// Sound is queued slightly ahead of time so the rhythm holds steady; the picture follows it.
function queueBeats() {
  while (nextTime < audio.currentTime + 0.15) {
    const index = nextBeat;
    const strokesNow = bols[beats[index].textContent];
    playBol(strokesNow, nextTime);
    setTimeout(() => {
      if (!timer) return;
      markBeat(index);
      strokesNow.forEach((stroke) => show(drumFor(stroke), stroke));
    }, Math.max(0, (nextTime - audio.currentTime) * 1000));
    nextBeat = (nextBeat + 1) % beats.length;
    nextTime += secondsPerBeat;
  }
}

function startRhythm() {
  stopReading();
  wakeAudio();
  nextBeat = 0;
  nextTime = audio.currentTime + 0.08;
  timer = setInterval(queueBeats, 40);
  hero.classList.add('playing');
  $('span', play).textContent = 'Stop';
}

function stopRhythm() {
  clearInterval(timer);
  timer = undefined;
  markBeat(-1);
  hero.classList.remove('playing');
  $('span', play).textContent = 'Play teental';
}

play.addEventListener('click', () => (timer ? stopRhythm() : startRhythm()));
document.addEventListener('visibilitychange', () => { if (document.hidden && timer) stopRhythm(); });

beats.forEach((button, index) => button.addEventListener('click', () => {
  if (timer) stopRhythm();
  playBol(bols[button.textContent]);
  markBeat(index);
  setTimeout(() => { if (!timer) markBeat(-1); }, 350);
}));

/* ---------- Switches ---------- */

function choose(group, chosen) {
  $$('button', group).forEach((b) => b.setAttribute('aria-pressed', String(b === chosen)));
}

/* ---------- Light curtain: a hand in the beams stops the press, and the phone shows it ---------- */

const slc = $('.slc');
const curtain = $('.curtain', slc);
const field = $('.field', slc);
const beams = $$('.beams i', slc);
const leds = $$('.leds li', slc);
const log = $('.log', slc);
const beamAt = (i) => 0.04 + (0.905 * (i + 0.5)) / 16; // how far down the curtain beam i runs, from 0 to 1
const clock = () => new Date().toLocaleTimeString('en-GB');
let reported = beams.map((beam) => beam.classList.contains('cut')); // what the phone showed last
let settle;

function moveHand(x, y) {
  field.style.setProperty('--x', x);
  field.style.setProperty('--y', y);
  setBeams('in', (i) => Math.abs(beamAt(i) - y) < 0.135);
}

function setBeams(hand, isCut) {
  slc.dataset.hand = hand;
  choose($('.choices', slc), $(`button[data-hand="${hand}"]`, slc));
  beams.forEach((beam, i) => {
    beam.classList.toggle('cut', isCut(i));
    leds[i].classList.toggle('cut', isCut(i));
  });
  // Like the real app, write an event only once the beams have settled.
  clearTimeout(settle);
  settle = setTimeout(reportBeams, 120);
}

function reportBeams() {
  const now = beams.map((beam) => beam.classList.contains('cut'));
  const changed = now.flatMap((cut, i) => (cut === reported[i] ? [] : [i]));
  const blocked = now.filter(Boolean).length;
  if (!changed.length) return;
  reported = now;
  const at = clock();
  for (const i of changed) {
    const row = document.createElement('li');
    const time = document.createElement('time');
    row.className = now[i] ? 'cut' : '';
    time.textContent = at;
    row.append(time, ` CH-${i + 1} ${now[i] ? 'blocked' : 'unblocked'}`);
    log.prepend(row);
  }
  while (log.children.length > 4) log.lastChild.remove();
  const channels = (n) => `${n} channel${n === 1 ? '' : 's'}`;
  $('.alert b', slc).textContent = blocked ? 'Safety curtain breached' : 'Area clear';
  $('.alert span', slc).textContent = blocked ? `${channels(blocked)} blocked` : `${channels(changed.length)} unblocked`;
  $('.state', slc).textContent = blocked
    ? `${blocked} beam${blocked === 1 ? '' : 's'} blocked. The machine has stopped.`
    : 'All 16 beams are clear. The machine is running.';
}

const followPointer = (event) => {
  const box = field.getBoundingClientRect();
  const within = (n) => Math.min(1, Math.max(0, n));
  moveHand(within((event.clientX - box.left) / box.width), within((event.clientY - box.top) / box.height));
};
// A mouse is the hand. On a touch screen, a tap puts the hand there.
curtain.classList.add('live');
curtain.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') followPointer(e); });
curtain.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') setBeams('out', () => false); });
curtain.addEventListener('click', followPointer);
$$('.slc .choices button').forEach((button) => button.addEventListener('click', () => {
  if (button.dataset.hand === 'in') moveHand(0.5, beamAt(9));
  else setBeams('out', () => false);
}));
const opened = clock();
$$('time', log).forEach((time) => { time.textContent = opened; });
new IntersectionObserver(([entry]) => slc.classList.toggle('awake', entry.isIntersecting)).observe(curtain);

/* ---------- Thesis: two answers played on the tabla ---------- */
// Every word is a light tap. The first word of each sentence is a full Dha.

const secondsPerWord = 0.09;
let reading; // the answer being played, and the timer that queues its strokes

function stopReading() {
  if (!reading) return;
  clearInterval(reading.timer);
  $('li.on', reading.voice)?.classList.remove('on');
  reading.voice.classList.remove('reading');
  reading = undefined;
}

function startReading(voice) {
  stopReading();
  if (timer) stopRhythm();
  const context = wakeAudio();
  const words = $$('li', voice).flatMap((line) => {
    const count = line.textContent.trim().split(/\s+/).length;
    return Array.from({ length: count }, (_, i) => ({ line, done: (i + 1) / count, first: i === 0, last: i === count - 1 }));
  });
  let next = 0;
  let at = context.currentTime + 0.1;
  const current = { voice };
  const later = (action, time) => setTimeout(() => { if (reading === current) action(); }, Math.max(0, (time - context.currentTime) * 1000));

  current.timer = setInterval(() => {
    while (next < words.length && at < context.currentTime + 0.15) {
      const word = words[next];
      if (word.first) playBol(['Na', 'Ge'], at);
      else strokes.Te(context, output, at);
      later(() => showWord(voice, word), at);
      at += word.last ? secondsPerWord * 4 : secondsPerWord;
      next += 1;
      if (next === words.length) later(stopReading, at + 0.4);
    }
  }, 40);
  reading = current;
  voice.classList.add('reading');
}

function showWord(voice, word) {
  if (word.first) {
    $$('.on', voice).forEach((shown) => shown.classList.remove('on'));
    word.line.classList.add('on');
    $$('.now span', voice)[$$('li', voice).indexOf(word.line)].classList.add('on');
  }
  word.line.style.setProperty('--p', word.done);
}

$$('.voice').forEach((voice) => {
  $('.now', voice).append(...$$('li + li span', voice).map((sentence) => sentence.cloneNode(true)));
  $('.hear', voice).addEventListener('click', () => (reading?.voice === voice ? stopReading() : startReading(voice)));
});
document.addEventListener('visibilitychange', () => { if (document.hidden) stopReading(); });

/* ---------- Face detector: switch between the two light and dark patterns ---------- */

$$('.demo .choices button').forEach((button) => button.addEventListener('click', () => {
  choose(button.parentElement, button);
  button.closest('.demo').dataset.feature = button.dataset.feature;
}));

/* ---------- CineBot: phrases from its nlu.yml, replies from its actions.py ---------- */

// Each entry: what the person says, the genre the bot picks out, the film it suggests.
const films = {
  action: {
    en: ['I feel like watching an action movie.', 'action', 'Avengers Infinity War or Avengers End Game'],
    bn: ['আমি অ্যাকশন সিনেমা দেখতে চাই', 'অ্যাকশন', 'ম্যাড ম্যাক্স: ফিউরি রোড'],
  },
  comedy: {
    en: ['How about a comedy?', 'comedy', 'Hera Pheri'],
    bn: ['কমেডি সিনেমা কেমন হবে?', 'কমেডি', 'দ্য গ্র্যান্ড বুদাপেস্ট হোটেল'],
  },
  drama: {
    en: ['I’d like to watch a drama.', 'drama', 'Joker'],
    bn: ['একটা ড্রামা মুভি ভালো হবে', 'ড্রামা', 'দ্য শশাঙ্ক রিডেম্পশন'],
  },
  scifi: {
    en: ['Sci-fi sounds interesting.', 'Sci-fi', 'Interstellar'],
    bn: ['সাই-ফাই সিনেমা দেখতে ইচ্ছা করছে', 'সাই-ফাই', 'ইন্টারস্টেলার'],
  },
  horror: {
    en: ['Suggest me a good horror movie.', 'horror', 'The Conjuring'],
    bn: ['আমি একটা হরর সিনেমা দেখতে চাই', 'হরর', 'গেট আউট'],
  },
};
const replies = {
  en: (genre, film) => `If you’re in the mood for ${genre} movies, I recommend ${film}!`,
  bn: (genre, film) => `আপনি ${genre} ধরণের সিনেমা দেখতে চাইছেন? আমি পরামর্শ দিচ্ছি ${film}!`,
};

$$('.cine .choices button').forEach((button) => button.addEventListener('click', () => {
  choose(button.parentElement, button);
  for (const [language, [ask, genre, film]] of Object.entries(films[button.dataset.genre])) {
    const thread = $(`[data-lang="${language}"]`);
    $('.you', thread).textContent = ask;
    $('.bot', thread).textContent = replies[language](genre, film);
  }
}));

/* ---------- Code Craft: two people typing at once ---------- */

const editor = $('.editor');
const typists = ['a', 'b'].map((who) => ({
  caret: $(`.caret.${who}`),
  lines: $$(`[data-typist="${who}"]`, editor).map((line) => ({ line, text: line.firstElementChild, length: line.firstElementChild.textContent.length })),
}));
let typing;

function type() {
  const total = (t) => t.lines.reduce((sum, l) => sum + l.length, 0);
  const longest = Math.max(...typists.map(total));
  let step = 0;
  typing = setInterval(() => {
    step += 1;
    typists.forEach((typist, i) => {
      // The second person starts a little later and types at their own pace.
      let left = Math.max(0, Math.floor(i ? (step - 14) * 0.62 : step));
      let current = typist.lines[0];
      for (const l of typist.lines) {
        const shown = Math.min(l.length, left);
        l.text.style.width = `${shown}ch`;
        if (shown > 0) current = l;
        left -= shown;
      }
      if (typist.caret.parentElement !== current.line) current.line.append(typist.caret);
    });
    if (step > longest + 60) step = 0;
  }, 85);
}

function finishTyping() {
  clearInterval(typing);
  typing = undefined;
}

if (!lessMotion.matches && 'IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !typing) type();
    if (!entry.isIntersecting && typing) finishTyping();
  }, { threshold: 0.2 }).observe(editor);
}

/* ---------- Copy email address ---------- */

const copy = $('#copy');
const copyLabel = copy.textContent;
let copyTimer;
copy.addEventListener('click', async () => {
  copy.style.minWidth = `${copy.offsetWidth}px`; // keeps its size while the words change
  try {
    await navigator.clipboard.writeText(copy.dataset.email);
    copy.textContent = 'Copied';
  } catch {
    getSelection().selectAllChildren($('.email'));
    copy.textContent = 'Address selected, press Ctrl+C';
  }
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => { copy.textContent = copyLabel; }, 2200);
});
