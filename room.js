;(() => {
  'use strict';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const random = n => crypto.getRandomValues(new Uint8Array(n));
  const b64 = data => btoa(String.fromCharCode(...new Uint8Array(data)));
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const ec = {name: 'ECDH', namedCurve: 'P-256'};
  const validKey = s => typeof s === 'string' && /^B[A-Za-z0-9+/]{86}=$/.test(s);
  const now = () => Date.now();

  // The shared link gets a visitor into the lobby. Only the first confirmed
  // pair has the ephemeral private keys used for the actual table.
  async function deriveKey(privateKey, remote, secret) {
    const subtle = crypto.subtle;
    const pub = await subtle.importKey('raw', bytes(remote), ec, false, []);
    const shared = await subtle.deriveBits({name: 'ECDH', public: pub}, privateKey, 256);
    const base = await subtle.importKey('raw', shared, 'HKDF', false, ['deriveKey']);
    return subtle.deriveKey({
      name: 'HKDF', hash: 'SHA-256', salt: enc.encode(secret), info: enc.encode('rail/table/1')
    }, base, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
  }

  class RailRoom {
    static secret() {
      return Array.from(random(32), b => b.toString(16).padStart(2, '0')).join('');
    }

    constructor({role, secret, onChange = () => {}, onError = () => {}}) {
      this.host = role === 'host';
      this.secret = secret;
      this.onChange = onChange;
      this.onError = onError;
      this.storageKey = 'rail:1:' + role + ':' + secret;
      try { this.storage = globalThis.sessionStorage; } catch {}
      this.status = 'connecting';
      this.lastSeen = this.lastSend = 0;
      this.online = this.closed = false;
      this.enqueue = Promise.resolve().then(() => {
        if (this.closed) return;
        this.notify();
        return this.open(role);
      }).catch(e => {
        if (this.closed) return;
        this.finish('closed', false);
        this.onError(e.message || '방을 열 수 없습니다.');
      });
    }

    async open(role) {
      if (!['host', 'guest'].includes(role) || !/^[a-f0-9]{64}$/.test(this.secret)) {
        throw new Error('초대 링크를 확인해 주세요.');
      }
      if (!globalThis.crypto?.subtle) throw new Error('보안 연결을 지원하는 브라우저에서 열어 주세요.');
      const subtle = crypto.subtle;
      let saved;
      try { saved = JSON.parse(this.storage?.getItem(this.storageKey) || 'null'); } catch {}
      if (saved) {
        this.data = saved;
        this.privateKey = await subtle.importKey('pkcs8', bytes(saved.key), ec, false, ['deriveBits']);
        if (saved.peer) this.tableKey = await deriveKey(this.privateKey, saved.peer, this.secret);
      } else {
        const keys = await subtle.generateKey(ec, true, ['deriveBits']);
        this.privateKey = keys.privateKey;
        this.data = {
          key: b64(await subtle.exportKey('pkcs8', keys.privateKey)),
          id: b64(await subtle.exportKey('raw', keys.publicKey)),
          peer: '', tx: 0, rx: 0, ack: 0, rev: 0, pending: null, game: null, view: null
        };
      }
      if (this.closed) return;
      this.store();
      this.notify();
      this.wire = new RailWire(this.secret, obj => {
        this.enqueue = this.enqueue.then(() => this.receive(obj)).catch(() => {});
      }, online => {
        if (this.closed) return;
        this.online = online;
        this.lastSeen = 0;
        this.refresh();
        if (online) queueMicrotask(() => this.sync(true));
      });
      this.timer = setInterval(() => {
        this.refresh();
        this.sync();
      }, 500);
    }

    store() {
      if (this.closed) return;
      try { this.storage?.setItem(this.storageKey, JSON.stringify(this.data)); } catch {}
    }

    notify() {
      const d = this.data;
      const view = this.host ? (d?.game ? BJ.view(d.game, 0) : null) : (d?.view ?? null);
      this.onChange({status: this.status, view, busy: !!d?.pending});
    }

    refresh(changed = false) {
      if (this.closed) return;
      const status = !this.online ? 'connecting'
        : !this.data?.peer ? 'waiting'
        : this.lastSeen && now() - this.lastSeen < 14000 ? 'playing' : 'offline';
      if (this.status !== status || changed) {
        this.status = status;
        this.notify();
      }
    }

    // Bind the two public keys, including their direction, to each packet.
    async send(payload, peer = this.data.peer, key = this.tableKey) {
      if (!this.online || this.closed || !peer || !key) return;
      const d = this.data, from = d.id, iv = random(12);
      const message = enc.encode(JSON.stringify({...payload, seq: ++d.tx}));
      this.store();
      const ciphertext = await crypto.subtle.encrypt({
        name: 'AES-GCM', iv, additionalData: enc.encode(from + peer)
      }, key, message);
      if (!this.closed || payload.t === 'end') {
        await this.wire.send({t: 'table', from, to: peer, iv: b64(iv), data: b64(ciphertext)});
      }
    }

    sync(force = false) {
      if (this.closed || !this.online) return;
      const d = this.data;
      const retry = !d.peer || d.pending || this.status === 'offline';
      if (!force && now() - this.lastSend < (retry ? 1000 : 3000)) return;
      this.lastSend = now();
      if (!d.peer) {
        if (!this.host) this.wire.send({t: 'join', from: d.id});
        return;
      }
      const packet = this.host ?
        {t: 'state', ack: d.ack, rev: d.rev, error: d.error, view: BJ.view(d.game, 1)} :
        (d.pending || {t: 'ping', rev: d.rev, request: this.status !== 'playing'});
      this.send(packet).catch(() => {});
    }

    async receive(m) {
      if (this.closed || !m || !validKey(m.from)) return;
      const d = this.data;
      if (m.from === d.id) return;
      if (this.host && m.t === 'join') {
        if (d.peer && d.peer !== m.from) {
          await this.wire.send({t: 'full', from: d.id, to: m.from});
        } else if (d.peer) {
          this.sync(true);
        } else {
          const key = await deriveKey(this.privateKey, m.from, this.secret);
          await this.send({t: 'offer'}, m.from, key);
        }
        return;
      }
      if (m.to !== d.id || (d.peer && d.peer !== m.from)) return;
      if (!this.host && !d.peer && m.t === 'full') return this.finish('full');
      if (m.t !== 'table' || typeof m.iv !== 'string' || m.iv.length !== 16 ||
          typeof m.data !== 'string' || m.data.length > 16000) return;
      const key = this.tableKey || await deriveKey(this.privateKey, m.from, this.secret);
      const raw = await crypto.subtle.decrypt({
        name: 'AES-GCM', iv: bytes(m.iv), additionalData: enc.encode(m.from + d.id)
      }, key, bytes(m.data));
      if (this.closed) return;
      const msg = JSON.parse(dec.decode(raw));
      if (!Number.isSafeInteger(msg?.seq) || msg.seq <= d.rx) return;
      if (!d.peer) {
        if (!this.host && msg.t === 'offer') {
          await this.send({t: 'accept'}, m.from, key);
          return;
        }
        if (this.host ? msg.t !== 'accept' : msg.t !== 'state') return;
        if (this.host) d.game = BJ.start(2);
        d.peer = m.from;
        this.tableKey = key;
      }
      d.rx = msg.seq;
      if (msg.t === 'end') return this.finish('closed');
      this.lastSeen = now();
      let changed = false, reply = false;
      if (this.host) {
        if (msg.t === 'act') {
          if (msg.id === d.ack + 1) {
            try {
              BJ.act(d.game, 1, msg.action, msg.index);
              d.error = '';
              d.rev++;
            } catch (e) { d.error = e.message; }
            d.ack++;
            changed = true;
          }
          reply = true;
        } else reply = msg.t === 'accept' || msg.request || d.rev !== msg.rev;
      } else if (msg.t === 'state') {
        changed = !d.view || d.rev !== msg.rev;
        reply = this.status !== 'playing';
        d.view = msg.view;
        d.rev = msg.rev;
        d.ack = msg.ack;
        if (d.pending && d.ack >= d.pending.id) {
          d.pending = null;
          changed = true;
          if (msg.error) this.onError(msg.error);
        }
      }
      this.store();
      this.refresh(changed);
      if (reply) this.sync(true);
    }

    act(action, index) {
      const d = this.data;
      if (this.closed || this.status !== 'playing' || d.pending) return;
      if (this.host) {
        try { BJ.act(d.game, 0, action, index); }
        catch (e) { this.onError(e.message); return; }
        d.rev++;
      } else {
        d.pending = {t: 'act', id: d.ack + 1, action, index};
      }
      this.store();
      this.notify();
      this.sync(true);
    }

    finish(status, clear = true, flush) {
      if (this.closed) return;
      this.closed = true;
      clearInterval(this.timer);
      if (flush) flush.catch(() => {}).finally(() => this.wire?.close());
      else this.wire?.close();
      if (clear) {
        try { this.storage?.removeItem(this.storageKey); } catch {}
      }
      if (status) {
        this.status = status;
        queueMicrotask(() => this.onChange({status, view: null, busy: false}));
      }
    }

    leave() {
      if (this.closed) return;
      const flush = this.data?.peer ? this.send({t: 'end'}) : null;
      this.finish('closed', true, flush);
    }

    close() {
      this.finish(null, false);
    }
  }
  globalThis.RailRoom = RailRoom;
})();
