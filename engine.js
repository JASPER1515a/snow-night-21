;(() => {
  'use strict';

  const rounds = 5;
  const ante = 50;
  const initial = 1000;
  const bottlePrice = 500;
  const bottleLimit = 2;
  const returns = {win: 1, loss: -1, push: 0, blackjack: 1.5};

  function total(cards) {
    let points = 0, ace = false;
    for (const card of cards) {
      if (!card) continue;
      if (card.r === 'A') { points++; ace = true; }
      else points += Number(card.r) || 10;
    }
    return ace && points <= 11 ? points + 10 : points;
  }

  function shuffledDeck() {
    const cards = [];
    for (const s of 'SHDC') {
      for (const r of 'A 2 3 4 5 6 7 8 9 10 J Q K'.split(' ')) cards.push({r, s});
    }
    const pool = new Uint32Array(160);
    let pos = pool.length;
    function below(n) {
      // Reject the incomplete block to keep each outcome equally likely.
      const limit = Math.floor(4294967296 / n) * n;
      let draw;
      do {
        if (pos === pool.length) {
          globalThis.crypto.getRandomValues(pool);
          pos = 0;
        }
        draw = pool[pos++];
      } while (draw >= limit);
      return draw % n;
    }

    // Uniform starting order. The riffle and final cut are independent
    // of card faces, so every complete ordering remains equally likely.
    for (let n = cards.length; n > 1; n--) {
      const j = below(n);
      [cards[n - 1], cards[j]] = [cards[j], cards[n - 1]];
    }

    // Gilbert–Shannon–Reeds riffle: binomial split, then drop cards
    // from each packet in proportion to its remaining size.
    const size = cards.length;
    let split = 0;
    for (let i = 0; i < size; i++) split += below(2);
    let left = 0, right = split;
    const riffled = [];
    for (let n = size; n > 0; n--) {
      riffled.push(cards[below(n) < split - left ? left++ : right++]);
    }
    // Lift a packet of roughly a quarter to three quarters of the deck.
    const cut = 13 + below(27);
    return riffled.slice(cut).concat(riffled.slice(0, cut));
  }

  function start(count = 1) {
    if (count !== 1 && count !== 2) throw new Error('인원은 한 명 또는 두 명으로 설정해 주세요.');
    const players = Array.from({length: count}, () => ({chips: initial, swapRound: 0}));
    const game = {players, round: 0, bottles: [], bottleBy: null};
    deal(game);
    return game;
  }

  function deal(game) {
    game.round++;
    game.phase = 'play';
    const deck = game.deck = shuffledDeck();
    game.dealer = [];
    for (const p of game.players) {
      // A player below the ante can finish all five rounds without borrowing.
      const bet = p.chips >= ante ? ante : 0;
      p.chips -= bet;
      Object.assign(p, {cards: [], bet, done: false, ready: false, result: '', delta: 0});
    }
    for (let i = 0; i < 2; i++) {
      for (const p of game.players) p.cards.push(deck.pop());
      game.dealer.push(deck.pop());
    }
    const dealerNatural = total(game.dealer) === 21;
    for (const p of game.players) p.done = dealerNatural || total(p.cards) === 21;
    settleIfDone(game);
  }

  function natural(game, p) {
    return p.cards.length === 2 && p.swapRound !== game.round && total(p.cards) === 21;
  }

  function settleIfDone(game) {
    if (game.players.some(p => !p.done)) return;
    const {dealer, deck, players} = game;
    const dealerNatural = total(dealer) === 21;
    if (players.some(p => total(p.cards) <= 21 && !natural(game, p))) {
      while (total(dealer) < 17) dealer.push(deck.pop());
    }
    const house = total(dealer);
    for (const p of players) {
      const points = total(p.cards);
      if (natural(game, p)) p.result = dealerNatural ? 'push' : 'blackjack';
      else if (points > 21 || dealerNatural) p.result = 'loss';
      else if (house > 21 || points > house) p.result = 'win';
      else p.result = points === house ? 'push' : 'loss';
      p.delta = p.bet ? p.bet * returns[p.result] : 0;
      p.chips += p.bet + p.delta;
    }
    game.phase = game.round === rounds ? 'final' : 'result';
  }

  function player(game, seat) {
    if (!Number.isInteger(seat) || seat < 0 || seat >= game.players.length) {
      throw new Error('참가자만 이용할 수 있습니다.');
    }
    return game.players[seat];
  }

  function canDouble(game, p) {
    return !p.done && p.bet > 0 && p.cards.length === 2 && p.swapRound !== game.round && p.chips >= p.bet;
  }

  function canSwap(p) {
    return !p.done && p.swapRound === 0;
  }

  // Older saves tracked only the buyer of a single bottle.
  function bottleHistory(game) {
    return game.bottles ?? (game.bottleBy == null ? [] : [game.bottleBy]);
  }

  function canBuyBottle(game, p) {
    return game.phase === 'play' && !p.done && bottleHistory(game).length < bottleLimit && p.chips >= bottlePrice;
  }

  function act(game, seat, action, index) {
    const p = player(game, seat);
    if (action === 'ready') {
      if (game.phase === 'play' || p.ready) throw new Error('지금은 준비할 수 없습니다.');
      p.ready = true;
      if (game.players.every(x => x.ready)) {
        if (game.phase === 'final') Object.assign(game, start(game.players.length));
        else deal(game);
      }
      return;
    }
    if (game.phase !== 'play' || p.done) throw new Error('이번 라운드의 선택이 끝났습니다.');
    switch (action) {
      case 'bottle': {
        const bottles = bottleHistory(game);
        if (bottles.length >= bottleLimit) throw new Error('이번 판에는 이미 두 병을 선물했습니다.');
        // Two clients can confirm a gift while seeing the same bottle count.
        if (index !== undefined && index !== bottles.length) throw new Error('선물한 병 수가 바뀌었습니다. 다시 확인해 주세요.');
        if (p.chips < bottlePrice) throw new Error('술 한 병을 사려면 500칩이 필요합니다.');
        p.chips -= bottlePrice;
        game.bottles = [...bottles, seat];
        game.bottleBy = seat;
        return;
      }
      case 'hit':
        p.cards.push(game.deck.pop());
        break;
      case 'stand':
        p.done = true;
        break;
      case 'double':
        if (!canDouble(game, p)) throw new Error('지금은 더블을 할 수 없습니다.');
        p.chips -= p.bet;
        p.bet *= 2;
        p.cards.push(game.deck.pop());
        p.done = true;
        break;
      case 'swap':
        if (!canSwap(p)) throw new Error('이번 판에는 이미 술을 사용했습니다.');
        if (!Number.isInteger(index) || index < 0 || index >= p.cards.length) {
          throw new Error('교체할 카드를 선택해 주세요.');
        }
        p.swapRound = game.round;
        p.cards[index] = game.deck.pop();
        break;
      default:
        throw new Error('알 수 없는 동작입니다.');
    }
    if (total(p.cards) >= 21) p.done = true;
    settleIfDone(game);
  }

  function view(game, seat) {
    player(game, seat);
    const bottles = [...bottleHistory(game)];
    const revealed = game.phase !== 'play';
    const dealer = game.dealer.map((c, i) => revealed || i === 0 ? {...c} : null);
    const players = game.players.map((p, i) => {
      const visible = revealed || seat === i;
      return {
        cards: p.cards.map(c => visible ? {...c} : null),
        total: visible ? total(p.cards) : null,
        chips: p.chips, bet: p.bet, swapRound: p.swapRound, done: p.done,
        ready: p.ready, result: p.result, delta: p.delta,
        canDouble: canDouble(game, p), canSwap: canSwap(p), canBuyBottle: canBuyBottle(game, p)
      };
    });
    return {round: game.round, phase: game.phase, bottles, bottleBy: bottles[bottles.length - 1] ?? null,
      dealer, dealerTotal: total(dealer), players, seat};
  }

  globalThis.BJ = Object.freeze({start, act, view, total});
})();
