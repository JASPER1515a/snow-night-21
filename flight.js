// Keep the hand's layout stable. Each occupied slot has one animated card
// until the last deal, swap or reveal scheduled for that position lands.
(() => {
  'use strict';
  const slots = new Map();
  const round = Math.round;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let back, frameId = 0, lastHand;

  function makeBack() {
    const holder = document.createElement('div');
    paintCards(holder, [null], null, true);
    return holder.firstElementChild;
  }

  // Individually drawn cards. Each picture occupies a 32 × 44 cell, including
  // the narrow edge and the small card just released from the dealer's hand.
  function cel(draw) {
    const el = PX.canvas(32,44);
    draw(PX.pen(el.getContext('2d')));
    return el;
  }
  const ink='#242036', paper='#fff1d2', red='#742038', gold='#e4aa65', shade='#debd92';
  const art = {
    packet:cel(({poly,line,dot}) => {
      poly(ink,[5,13,21,8,28,31,11,36]);
      poly(paper,[6,14,20,9,27,30,12,34]);
      poly(red,[7,15,20,11,25,29,12,33]);
      line(gold,[9,15,19,12,24,28,13,31,9,15]);
      poly(gold,[13,22,15,16,20,21,18,27]);dot(paper,16,21,2,2);
    }),
    cast:cel(({poly,line,dot}) => {
      poly(ink,[3,8,24,4,30,36,9,40]);
      poly(paper,[4,9,23,5,29,35,10,38]);
      poly(red,[5,10,22,6,28,34,11,37]);
      line(gold,[7,11,21,8,26,33,12,35,7,11]);
      poly(gold,[12,22,15,14,21,21,18,29]);
      poly(red,[13,22,15,16,20,21,18,27]);dot(paper,15,20,3,3);
    }),
    sail:cel(({poly,line,dot}) => {
      poly(ink,[1,4,27,1,31,40,5,43]);
      poly(paper,[2,5,26,2,30,39,6,41]);
      poly(red,[3,6,25,3,29,38,7,40]);
      line(gold,[4,7,24,5,27,36,8,38,4,7]);
      poly(gold,[11,22,15,12,21,21,17,31]);
      poly(red,[12,22,15,15,20,21,17,28]);dot(paper,15,20,3,3);
      line('#b63e4c',[7,10,12,9,8,15]);line('#b63e4c',[24,28,24,34,20,34]);
    }),
    turn:cel(({poly,line,dot}) => {
      poly(ink,[5,3,26,0,27,43,5,41]);
      poly(paper,[6,4,25,1,26,41,6,39]);
      poly(red,[7,5,24,2,25,40,7,38]);
      line(gold,[8,6,23,4,23,38,8,36,8,6]);
      poly(gold,[12,21,16,11,20,21,16,31]);
      poly(red,[13,21,16,14,19,21,16,28]);dot(paper,15,19,2,4);
    }),
    edge:cel(({dot}) => {
      dot(ink,14,0,4,44);dot(shade,15,1,2,42);dot(paper,15,3,1,34);
    }),
    peek:cel(({poly,line}) => {
      poly(ink,[7,0,24,3,24,41,7,44]);
      poly(shade,[8,1,23,4,23,40,8,43]);
      poly(paper,[8,1,22,4,22,38,8,41]);
      line('#fffbee',[9,5,9,12,13,5]);line('#fffbee',[18,34,21,29]);
    })
  };

  // Exposure sheets. Each row specifies horizontal and vertical progress
  // across the table, pixel offsets at card resolution and one drawing.
  const receive = [
    [0,0,0,0,'packet'],[17,10,4,-4,'cast'],[34,22,7,-7,'sail'],
    [49,35,8,-9,'back'],[63,49,8,-9,'back'],[75,63,7,-8,'back'],
    [85,76,5,-6,'turn'],[93,87,3,-4,'edge'],[98,96,1,-1,'peek'],
    [100,100,0,0,'face'],[100,100,0,0,'face'],[100,100,-1,1,'face'],
    [100,100,-3,3,'face'],[100,100,-4,4,'face'],[100,100,-5,5,'face']
  ];
  const table = [
    [0,0,0,0,'packet'],[16,11,3,-3,'cast'],[32,22,5,-5,'sail'],
    [48,35,6,-6,'back'],[62,49,6,-7,'back'],[74,62,5,-7,'back'],
    [84,74,4,-6,'turn'],[92,85,2,-4,'edge'],[97,94,1,-2,'peek'],
    [100,99,0,-1,'face'],[100,100,0,0,'face']
  ];
  const reveal = [
    [0,'back'],[-1,'back'],[-3,'turn'],[-4,'turn'],[-5,'edge'],
    [-5,'peek'],[-4,'face'],[-2,'face'],[-1,'face'],[0,'face']
  ];
  const exchange = [
    [0,0],[1,1],[3,5],[5,13],[8,25],[11,41],[14,59],[16,76],
    [17,89],[18,97],[18,100],[18,100],[18,100],[18,97],[17,89],[15,76],
    [13,60],[11,44],[8,29],[5,17],[3,8],[1,3],[0,1],[0,0]
  ];

  function sprite(slot, source, box) {
    if (!slot.sprite) {
      const card = slot.sprite = document.createElement('canvas');
      card.width = 32;
      card.height = 44;
      card.setAttribute('aria-hidden', 'true');
      card.style.cssText = 'position:fixed;z-index:20;pointer-events:none;image-rendering:pixelated';
      document.body.appendChild(card);
    }
    const card = slot.sprite;
    if (slot.source !== source) {
      const ctx = card.getContext('2d');
      ctx.clearRect(0, 0, 32, 44);
      ctx.drawImage(source, 0, 0);
      slot.source = source;
    }
    const {cx, cy, w, h} = box;
    const style = card.style;
    style.width = w + 'px';
    style.height = h + 'px';
    style.left = (cx - round(w / 2)) + 'px';
    style.top = (cy - round(h / 2)) + 'px';
  }

  function restore(slot) {
    if (slot.node) slot.node.style.visibility = slot.visibility;
    slot.sprite?.remove();
    slot.node = slot.sprite = slot.source = null;
  }

  function pose(item, p, rect, covered) {
    const {target, kind} = item.event;
    const w = round(rect.width), h = round(rect.height), unit = w / 32;
    const x = round(rect.left) + round(w / 2), y = round(rect.top) + round(h / 2);
    const local = target === 'me';
    const caught = local && kind === 'deal';
    const catchX = x + (caught ? round(5 * unit) : 0);
    const catchY = y - (caught ? round(5 * unit) : 0);
    const sheet = kind === 'swap' ? exchange : kind === 'reveal' ? reveal : caught ? receive : table;
    const cel = Math.floor(p * sheet.length);
    const step = sheet[Math.max(0, Math.min(sheet.length - 1, cel))];
    let cx = x, cy = y, picture = 'back';
    if (kind === 'deal') {
      // Resolve the release point only when the dealer actually lets go.
      item.origin ||= globalThis.dealerOrigin?.() || {x:innerWidth / 2, y:y / 2};
      const [tx, ty, dx, dy, face] = step;
      const dir = caught || x >= innerWidth / 2 ? 1 : -1;
      cx = round(catchX + (item.origin.x - catchX) * (100 - tx) / 100) + dir * round(dx * unit);
      cy = round(catchY + (item.origin.y - catchY) * (100 - ty) / 100) + round(dy * unit);
      picture = face;
    } else if (kind === 'reveal') {
      cy += round(step[0] * unit);
      picture = step[1];
    } else if (kind === 'swap') {
      const [dx, depth] = step;
      cx += round(dx * unit);
      cy += round((local ? innerHeight + h * .7 - y : h * .45) * depth / 100);
      // The replacement enters the hand below the bottom of the viewport.
      picture = cel < 11 ? 'old' : 'face';
    }
    if (covered && !['packet','cast','sail'].includes(picture)) picture = 'back';
    return {box:{cx,cy,w,h,cel,catchX,catchY}, picture};
  }

  function update(time) {
    let hand;
    for (const [key, slot] of slots) {
      const node = slot.holder.children[slot.index];
      if (!node || !node.isConnected) {
        restore(slot);
        slots.delete(key);
        continue;
      }
      const queue = slot.queue;
      while (queue.length > 1 && time >= queue[0].end) queue.shift();
      const item = queue[0], e = item.event;
      const p = (time - e.start) / e.duration;
      const held = e.target === 'me' && e.kind !== 'reveal';
      if (p >= (held ? 1.34 : 1)) {
        restore(slot);
        slots.delete(key);
        continue;
      } else if (slot.node !== node) {
        restore(slot);
        slot.node = node;
        slot.visibility = node.style.visibility;
        node.style.visibility = 'hidden';
      }
      if (p < 0 && e.kind === 'deal') continue;
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const covered = node.dataset.key === back.dataset.key || queue[1]?.event.kind === 'reveal';
      const {box, picture} = pose(item, p, rect, covered);
      if (held && p >= -.35) {
        // A single hand can receive only one card at a time.
        const rank = p < 0 ? 0 : p >= 1 ? 1 : 2;
        if (!hand || rank > hand.rank) hand = {event:e, p, box, rank};
      }
      const source = picture === 'face' ? node.firstElementChild :
        picture === 'old' ? e.old?.firstElementChild : art[picture];
      sprite(slot, source || back.firstElementChild, box);
    }
    if (lastHand && lastHand.event !== hand?.event) {
      globalThis.PlayerHand?.frame(lastHand.event, 1.45, lastHand.box);
    }
    if (hand) globalThis.PlayerHand?.frame(hand.event, hand.p, hand.box);
    lastHand = hand;
    frameId = slots.size ? requestAnimationFrame(update) : 0;
  }

  function cancel() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    for (const slot of slots.values()) restore(slot);
    slots.clear();
    if (lastHand) globalThis.PlayerHand?.frame(lastHand.event, 1.45, lastHand.box);
    lastHand = null;
  }

  function run(events, reduced = false) {
    if (reduced || motion.matches || document.hidden) return cancel();
    if (!events.length && !slots.size) return;
    back ||= makeBack();
    for (const e of events) {
      const holder = document.getElementById(e.target);
      if (!holder?.children[e.index] || !(e.duration > 0) || !Number.isFinite(e.start)) continue;
      const key = e.target + ':' + e.index;
      if (!slots.has(key)) slots.set(key, {holder, index:e.index, queue:[]});
      const queue = slots.get(key).queue;
      if (queue.some(item => item.event === e)) continue;
      queue.push({event:e, end:e.start + e.duration});
      queue.sort((a, b) => a.event.start - b.event.start);
    }
    cancelAnimationFrame(frameId);
    update(performance.now());
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
  addEventListener('pagehide', cancel);
  motion.addEventListener?.('change', () => { if (motion.matches) cancel(); });
  globalThis.Flights = Object.freeze({run, cancel});
})();
