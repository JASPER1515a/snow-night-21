;(() => {
  'use strict';
  let ctx, master, noise, railTimer, sleepTimer, enabled = false;
  const rand = (a, b) => a + (b - a) * Math.random();
  const audible = () => enabled && !globalThis.document?.hidden;

  function hiss(type, hz, q) {
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    src.buffer = noise;
    src.loop = true;
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = q;
    src.connect(filter);
    return {src, filter};
  }

  // Shaped noise for friction and impacts, short resonances for solid objects.
  function strike(t, duration, hz, level, endHz = hz, q = 0, attack = .002) {
    const g = ctx.createGain();
    const {src, filter} = q ? hiss('bandpass', hz, q) : {src: ctx.createOscillator()};
    const node = filter || src;
    node.frequency.setValueAtTime(hz, t);
    node.frequency.exponentialRampToValueAtTime(endHz, t + duration);
    node.connect(g);
    g.connect(master);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + duration);
    if (filter) src.start(t, Math.random() * noise.duration);
    else src.start(t);
    src.stop(t + duration + .01);
  }

  function rail() {
    if (!audible()) return;
    const t = ctx.currentTime + .15;
    for (const d of [0, rand(.138, .174)]) {
      strike(t + d, .22, rand(93, 121), .018, 52);
      strike(t + d, .14, 560, .046, 235, .8);
    }
    railTimer = setTimeout(rail, rand(1850, 2600));
  }

  function init() {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = rand(-1, 1);
    for (const [type, hz, q, volume] of [['lowpass', 128, 2, .24], ['bandpass', 660, 2, .052]]) {
      const {src, filter} = hiss(type, hz, q);
      const g = ctx.createGain();
      g.gain.value = volume;
      filter.connect(g);
      g.connect(master);
      src.start(0, Math.random() * noise.duration);
      const drift = ctx.createOscillator(), depth = ctx.createGain();
      drift.frequency.value = rand(.06, .14);
      depth.gain.value = hz * .22;
      drift.connect(depth);
      depth.connect(filter.frequency);
      drift.start();
    }
  }

  function sync() {
    if (!master) return;
    clearTimeout(sleepTimer);
    clearTimeout(railTimer);
    const on = audible();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(on ? .78 : 0, ctx.currentTime, on ? .023 : .006);
    if (on) {
      ctx.resume().catch(() => {});
      railTimer = setTimeout(rail, 1400);
    } else {
      // Let one-shots finish silently before pausing the ambient sources.
      sleepTimer = setTimeout(() => ctx.suspend().catch(() => {}), 1250);
    }
  }

  function enable(value) {
    try {
      enabled = !!value;
      if (enabled && !ctx) init();
      sync();
    } catch { enabled = false; }
  }

  function play(name) {
    if (!master || !audible()) return;
    try {
      const t = ctx.currentTime + .005;
      const knock = (at, level) => {
        strike(at, .093, 208, level, 86);
        strike(at, .075, 1200, level * 1.6, 580, .72);
      };
      switch (name) {
        case 'riffle':
          // Two half-decks release short, staggered groups of paper edges.
          strike(t, .333, 1480, .044, 3220, .7, .145);
          for (let i = 0; i < 18; i++) {
            const u = i / 17;
            const at = t + .307 * (1.28 * u - .28 * u * u) + rand(0, .003);
            const hz = (i % 2 ? 2070 : 1690) * (1 + .68 * u) * rand(.89, 1.1);
            const level = (.044 + .04 * Math.sin(Math.PI * u)) * rand(.8, 1.15);
            strike(at, .026, hz, level, hz * .57, .8, .001);
          }
          break;
        case 'square':
          strike(t, .066, 194, .054, 96);
          strike(t, .052, 1320, .103, 550, .8, .001);
          strike(t + .004, .042, 3240, .04, 1980, .83);
          break;
        // Separate cues so a card can travel for any length of time.
        case 'toss': {
          const pitch = rand(.91, 1.08);
          strike(t, .096, 2150 * pitch, .093, 5100 * pitch, .78, .016);
          strike(t + .023, .068, 3600 * pitch, .072, 1040 * pitch, 1.4);
          strike(t + .026, .031, 495 * pitch, .023, 225 * pitch);
          break;
        }
        case 'land':
          strike(t, .028, rand(1460, 2050), .084, 690, .72, .001);
          strike(t + .003, .034, rand(265, 325), .031, 115);
          strike(t + .018, .019, 3400, .025, 1740, .82);
          break;
        case 'slide':
          // Two edges brushing the felt in opposite directions.
          strike(t, .13, 1120, .132, 3210, .71, .028);
          strike(t + .075, .152, 3150, .091, 740, 1.05, .032);
          strike(t + .096, .049, 4620, .039, 1850, .85);
          break;
        case 'lift':
          strike(t, .043, 1390, .068, 850, .88);
          strike(t + .014, .246, 2358, .032, 2351);
          strike(t + .014, .125, 3783, .014);
          strike(t + .076, .114, 3103, .018, 3086);
          strike(t + .078, .058, 4630, .026, 2660, 1.1);
          break;
        case 'sip':
          // A quiet rush of liquid, tiny rising bubbles, then a low swallow.
          strike(t, .31, 890, .11, 1740, 1.1, .079);
          for (const delay of [.05, .088, .153, .205, .231]) {
            const hz = rand(330, 588);
            strike(t + delay, .046, hz, rand(.011, .023), hz * 1.65, 0, .005);
          }
          strike(t + .232, .13, 206, .035, 321, 0, .024);
          strike(t + .287, .188, 293, .047, 109, 0, .019);
          strike(t + .325, .164, 690, .081, 245, .95, .007);
          break;
        case 'returnGlass':
          knock(t, .061);
          strike(t, .053, 2400, .073, 920, 1.3);
          strike(t + .003, .19, 2362, .024, 2358);
          strike(t + .041, .084, 3070, .012, 3063);
          break;
        case 'deal':
          strike(t, .15, rand(2800, 3500), .16, 950, .85, .031);
          strike(t + .035, .12, 5000, .066, 1850, 1.2);
          knock(t + .094, .097);
          break;
        case 'stand': knock(t, .16); knock(t + .114, .108); break;
        case 'drink':
          strike(t, .49, 2321, .056);
          strike(t, .23, 3842, .027);
          strike(t + .13, .73, 1350, .126, 2780, .74, .24);
          for (let i = 0; i < 14; i++) {
            const f = rand(390, 910) + 13 * i;
            strike(t + .15 + i * .036, .062, f, rand(.016, .041), f * 1.8);
          }
          knock(t + .78, .078);
          break;
        case 'win':
          for (let i = 0; i < 7; i++) {
            const x = t + i * .049 + rand(0, .025);
            strike(x, .094, rand(1490, 1980), .043);
            strike(x, .05, 3340, .115, 1770, 1);
            strike(x, .058, 435, .032, 250);
          }
          break;
        case 'loss':
          strike(t, .34, 740, .17, 140, .85, .065);
          knock(t + .17, .098);
          break;
        case 'join':
          strike(t, .61, 1228, .055);
          strike(t, .31, 3131, .023);
          knock(t, .078);
          break;
        case 'click': strike(t, .047, 1980, .12, 1140, 1.3); break;
      }
    } catch { /* Gameplay remains available without audio. */ }
  }

  globalThis.document?.addEventListener('visibilitychange', sync);
  globalThis.Foley = Object.freeze({enable, play});
})();
