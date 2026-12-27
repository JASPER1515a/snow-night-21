// Keep the hand's layout stable. Each occupied slot has one animated card
// until the last deal, swap or reveal scheduled for that position lands.
(() => {
  'use strict';
  const slots = new Map();
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
  const mix = (a, b, t) => a + (b - a) * t;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let back, frameId = 0, lastHand;

  function makeBack() {
    const holder = document.createElement('div');
    paintCards(holder, [null], null, true);
    return holder.firstElementChild;
  }

  function sprite(slot, source, box, tilt, yaw, light) {
    if (!slot.sprite) {
      const card = slot.sprite = document.createElement('canvas');
      card.width = 32;
      card.height = 44;
      card.setAttribute('aria-hidden', 'true');
      card.style.cssText = 'position:fixed;left:0;top:0;z-index:20;pointer-events:none;image-rendering:pixelated;will-change:transform';
      document.body.appendChild(card);
    }
    const card = slot.sprite;
    if (slot.source !== source) {
      const ctx = card.getContext('2d');
      ctx.clearRect(0, 0, 32, 44);
      ctx.drawImage(source, 0, 0);
      slot.source = source;
    }
    const {cx, cy, w, h, angle} = box;
    const style = card.style;
    style.width = w + 'px';
    style.height = h + 'px';
    style.transform = 'translate3d(' + (cx - w / 2) + 'px,' + (cy - h / 2) + 'px,0) ' +
      'perspective(490px) rotateZ(' + angle + 'rad) rotateX(' + tilt + 'rad) rotateY(' + yaw + 'rad)';
    style.filter = 'brightness(' + light + ') drop-shadow(0 .45vh 0 #041a1d9c)';
  }

  function restore(slot) {
    if (slot.node) slot.node.style.visibility = slot.visibility;
    slot.sprite?.remove();
    slot.node = slot.sprite = slot.source = null;
  }

  function pose(item, p, rect, covered) {
    const {event} = item;
    const {target, kind} = event;
    const endX = rect.left + rect.width / 2, endY = rect.top + rect.height / 2;
    const right = endX >= innerWidth / 2 ? 1 : -1;
    const caught = target === 'me' && kind === 'deal';
    const catchX = endX + (caught ? 12 : 0);
    const catchY = endY - (caught ? Math.min(16, Math.max(8, rect.height * .13)) : 0);
    let cx = catchX, cy = catchY, angle = 0, tilt = 0, scale = 1, flip = 0;
    if (kind === 'deal' && p >= 0) {
      // Sample the dealer at release, not when the rest of the hand is scheduled.
      if (!item.origin) {
        const hand = globalThis.dealerOrigin?.();
        item.origin = hand || {x:innerWidth / 2, y:endY * .5};
      }
      const {x, y} = item.origin;
      const t = clamp(p / (caught ? .66 : 1));
      const arch = 4 * t * (1 - t);
      const settle = caught ? smooth((p - .66) / .34) : 0;
      const travel = 1 - (1 - t) ** 1.48;
      cx = mix(x, catchX, travel) + right * rect.width * .43 * arch;
      cy = mix(y, catchY, travel) - Math.min(rect.height * .55, Math.abs(catchY - y) * .2) * arch;
      cx = mix(cx, endX, settle);
      cy = mix(cy, endY, settle);
      scale = mix(target === 'friendHand' ? 1 : .55, 1, travel) + .08 * arch;
      angle = right * (.35 * (1 - travel) - .27 * arch + (caught ? .075 * (1 - settle) : 0));
      tilt = -.53 * (1 - travel);
      if (!covered) flip = smooth((p - .6) / .35);
    } else if (kind === 'reveal') {
      flip = smooth(p);
      const lift = Math.sin(flip * Math.PI);
      cy -= lift * rect.height * .12;
      scale += lift * .085;
      angle = -.06 * lift;
    } else if (kind === 'swap') {
      // The replaced card disappears below the table before its successor
      // comes up in the same grip. The other player's cards stay face-down.
      const depth = p < .45 ? smooth(p / .45) : 1 - smooth((p - .45) / .55);
      const local = target === 'me';
      cx += right * rect.width * (local ? .65 : .9) * depth;
      cy = mix(endY, local ? innerHeight + rect.height * .7 : endY + rect.height * .5, depth);
      angle = right * depth * .18;
      if (!covered && p >= .45) flip = smooth((p - .48) / .4);
    }
    const box = {cx, cy, w:rect.width * scale, h:rect.height * scale, angle, catchX, catchY, endX, endY};
    const yaw = (flip < .5 ? flip : flip - 1) * Math.PI;
    return {box, tilt, yaw, front:flip >= .5};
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
      if (p >= 1) {
        restore(slot);
        if (!held || p >= 1.45) {
          slots.delete(key);
          continue;
        }
      } else if (slot.node !== node) {
        restore(slot);
        slot.node = node;
        slot.visibility = node.style.visibility;
        node.style.visibility = 'hidden';
      }
      if (p < 0 && e.kind === 'deal' && (!held || p < -.35)) continue;
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const covered = node.dataset.key === back.dataset.key || queue[1]?.event.kind === 'reveal';
      const {box, tilt, yaw, front} = pose(item, p, rect, covered);
      if (held && p >= -.35) {
        // A single hand can receive only one card at a time.
        const rank = p < 0 ? 0 : p >= 1 ? 1 : 2;
        if (!hand || rank > hand.rank) hand = {event:e, p, box, rank};
      }
      if (p >= 1 || (e.kind === 'deal' && p < 0)) continue;
      let source = front && !covered ? node.firstElementChild : back.firstElementChild;
      if (e.kind === 'swap' && p < .45) source = e.old?.firstElementChild || back.firstElementChild;
      sprite(slot, source, box, tilt, yaw, 1 - .28 * Math.abs(Math.sin(yaw)));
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
