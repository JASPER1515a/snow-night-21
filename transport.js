;(() => {
  'use strict';

  // MQTT 3.1.1 over TLS WebSockets. Clean session, no retained messages, QoS 0.
  // These shared prototype relays see only a room digest and opaque packets.
  const endpoints = ['wss://broker.emqx.io:8084/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', {fatal: true});
  const random = n => crypto.getRandomValues(new Uint8Array(n));
  const hex = b => Array.from(b, v => v.toString(16).padStart(2, '0')).join('');
  const join = (...parts) => {
    const data = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let offset = 0;
    for (const p of parts) { data.set(p, offset); offset += p.length; }
    return data;
  };
  const field = b => join([b.length >> 8, b.length & 255], b);
  function mqtt(type, ...parts) {
    const payload = join(...parts), header = [type];
    let n = payload.length;
    do {
      header.push((n & 127) | (n >= 128 ? 128 : 0));
      n >>>= 7;
    } while (n);
    return join(header, payload);
  }

  class Relay {
    constructor(wire, url) {
      this.wire = wire;
      this.url = url;
      this.attempt = 0;
      this.connect();
    }

    connect() {
      if (this.wire.closed || this.socket) return;
      clearTimeout(this.retry);
      this.inbox = new Uint8Array();
      this.phase = 0;
      this.lastRx = this.lastPing = Date.now();
      let ws;
      try { ws = new WebSocket(this.url, 'mqtt'); }
      catch { this.disconnect(); return; }
      this.socket = ws;
      ws.binaryType = 'arraybuffer';
      ws.onopen = () => {
        const id = enc.encode('sn' + hex(random(10)));
        this.write(mqtt(0x10, field(enc.encode('MQTT')), [4, 2, 0, 90], field(id)));
      };
      ws.onmessage = e => {
        if (!(e.data instanceof ArrayBuffer) || e.data.byteLength > 262144) {
          this.disconnect();
          return;
        }
        this.parse(join(this.inbox, new Uint8Array(e.data)));
      };
      ws.onerror = ws.onclose = () => this.disconnect();
      this.deadline = setTimeout(() => this.disconnect(), 15000);
    }

    disconnect() {
      clearTimeout(this.deadline);
      clearTimeout(this.retry);
      const ws = this.socket;
      this.socket = null;
      this.phase = 0;
      if (ws) {
        ws.onclose = ws.onerror = ws.onmessage = ws.onopen = null;
        try { ws.close(); } catch {}
      }
      if (this.wire.closed) return;
      const delay = Math.min(30000, 1000 * 2 ** Math.min(this.attempt++, 5));
      this.retry = setTimeout(() => this.connect(), delay + Math.random() * 500);
      this.wire.sync();
    }

    check(waking) {
      const now = Date.now();
      if (this.phase === 2 && (this.socket.readyState !== 1 || now - this.lastRx > (waking ? 50000 : 105000))) {
        this.disconnect();
      }
      if (this.phase === 2 && (waking || now - this.lastPing >= 20000)) {
        this.lastPing = now;
        this.write(mqtt(0xc0));
      }
      if (!this.socket && waking) this.connect();
    }

    write(bytes) {
      const ws = this.socket;
      if (!ws || ws.readyState !== 1) return false;
      if (ws.bufferedAmount > 131072) { this.disconnect(); return false; }
      try { ws.send(bytes); return true; }
      catch { this.disconnect(); return false; }
    }

    // MQTT frames can be split across WebSocket messages or coalesced.
    parse(bytes) {
      let i = 0;
      frames: while (i < bytes.length && this.socket) {
        const type = bytes[i];
        let pos = i + 1, size = 0, shift = 0, b;
        do {
          if (pos === bytes.length) break frames;
          b = bytes[pos++];
          size += (b & 127) << shift;
          shift += 7;
          if (size > 32768 || (shift >= 21 && b >= 128)) return this.disconnect();
        } while (b >= 128);
        if (pos + size > bytes.length) break;
        i = pos + size;
        this.packet(type, bytes.subarray(pos, i));
      }
      this.inbox = bytes.slice(i);
    }

    packet(type, p) {
      this.lastRx = Date.now();
      if (this.phase === 0) {
        if (type !== 0x20 || p.length !== 2 || p[0] || p[1]) return this.disconnect();
        this.phase = 1;
        this.write(mqtt(0x82, [0, 1], this.wire.topicField, [0]));
      } else if (this.phase === 1) {
        // MQTT allows a matching PUBLISH to arrive before SUBACK.
        if ((type & 240) === 0x30) return;
        if (type !== 0x90 || p.length !== 3 || p[0] || p[1] !== 1 || p[2] !== 0) return this.disconnect();
        this.phase = 2;
        this.attempt = 0;
        clearTimeout(this.deadline);
        this.wire.sync();
      } else if (type === 0x30) {
        const t = this.wire.topicField;
        if (p.length >= t.length + 28 && t.every((b, i) => b === p[i])) {
          this.wire.receive(p.slice(t.length));
        }
      }
    }
  }

  class RailWire {
    constructor(secretHex, onMessage = () => {}, onOnline = () => {}) {
      if (typeof secretHex !== 'string' || !/^[0-9a-f]{64}$/i.test(secretHex)) throw new Error('초대 링크를 확인해 주세요.');
      if (!globalThis.crypto?.subtle) throw new Error('보안 연결이 가능한 브라우저에서 열어 주세요.');
      this.onMessage = onMessage;
      this.onOnline = onOnline;
      this.sender = hex(random(12));
      this.online = this.closed = false;
      this.relays = [];
      this.seen = new Set();
      this.outgoing = this.incoming = Promise.resolve();
      this.pending = this.sending = 0;
      this.init(Uint8Array.from(secretHex.match(/../g), s => parseInt(s, 16)))
        .catch(() => { if (!this.closed) { this.close(); this.onOnline(false); } });
    }

    async init(secret) {
      const digest = await crypto.subtle.digest('SHA-256', join(enc.encode('rail/1/topic:'), secret));
      this.topicField = field(enc.encode('rail/1/' + hex(new Uint8Array(digest))));
      this.key = await crypto.subtle.importKey('raw', secret, 'AES-GCM', false, ['encrypt','decrypt']);
      if (this.closed) return;
      this.relays = endpoints.map(url => new Relay(this, url));
      this.wake = () => {
        if (!globalThis.document?.hidden) this.relays.forEach(r => r.check(true));
      };
      globalThis.addEventListener?.('online', this.wake);
      globalThis.addEventListener?.('pageshow', this.wake);
      globalThis.document?.addEventListener('visibilitychange', this.wake);
      this.timer = setInterval(() => this.relays.forEach(r => r.check(false)), 10000);
    }

    sync() {
      const status = !this.closed && this.relays.some(r => r.phase === 2);
      if (this.online !== status) {
        this.online = status;
        this.onOnline(status);
      }
    }

    params(iv) {
      return {name:'AES-GCM', iv, additionalData:this.topicField};
    }

    async send(obj) {
      if (!this.online || this.sending >= 16 || !obj || typeof obj !== 'object') return false;
      let data;
      try { data = enc.encode(JSON.stringify([this.sender, obj])); }
      catch { return false; }
      if (data.length > 32000) return false;
      ++this.sending;
      this.outgoing = this.outgoing.then(async () => {
        const iv = random(12);
        const ciphertext = await crypto.subtle.encrypt(this.params(iv), this.key, data);
        const frame = mqtt(0x30, this.topicField, iv, new Uint8Array(ciphertext));
        let sent = false;
        for (const relay of this.relays) if (relay.phase === 2 && relay.write(frame)) sent = true;
        return sent;
      }).catch(() => false).finally(() => { --this.sending; });
      return this.outgoing;
    }

    receive(packet) {
      if (this.pending >= 64) return;
      ++this.pending;
      this.incoming = this.incoming.then(async () => {
        const iv = packet.subarray(0, 12), id = hex(iv);
        if (this.closed || this.seen.has(id)) return;
        let envelope;
        try {
          const data = await crypto.subtle.decrypt(this.params(iv), this.key, packet.subarray(12));
          envelope = JSON.parse(dec.decode(data));
        } catch { return; }
        if (this.closed || !Array.isArray(envelope)) return;
        this.seen.add(id);
        if (this.seen.size > 1024) this.seen.delete(this.seen.values().next().value);
        const [sender, obj] = envelope;
        if (sender !== this.sender && typeof sender === 'string' && obj && typeof obj === 'object') {
          this.onMessage(obj);
        }
      }).catch(error => console.error('RailWire receiver', error)).finally(() => { --this.pending; });
    }

    close() {
      if (this.closed) return;
      this.closed = true;
      clearInterval(this.timer);
      if (this.wake) {
        globalThis.removeEventListener?.('online', this.wake);
        globalThis.removeEventListener?.('pageshow', this.wake);
        globalThis.document?.removeEventListener('visibilitychange', this.wake);
      }
      for (const relay of this.relays) {
        if (relay.phase === 2) relay.write(mqtt(0xe0));
        relay.disconnect();
      }
      this.relays = [];
      this.seen.clear();
      this.online = false;
    }
  }

  globalThis.RailWire = RailWire;
})();
