import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, deck, firstPlayer, historyKey, secret, startRound } from '../src/game.ts'

function storage(t, initial = '[]') {
  const data = new Map([[historyKey, initial]])
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => data.get(key),
      setItem: (key, value) => data.set(key, value),
    },
  })
  t.after(() => {
    delete globalThis.localStorage
  })
  return data
}

test('1000 unique Norwegian prompts, without answers in their hints', () => {
  assert.equal(deck.length, 1000)
  assert.equal(new Set(deck.map(({ word }) => word.toLowerCase())).size, 1000)
  const counts = new Map()
  for (const { word, hint } of deck) {
    const category = hint.toLowerCase()
    assert.match(word, /^[a-zæøåé]+(?:[- ][a-zæøåé]+)*$/u)
    assert.ok(word.length <= 16)
    assert.ok(!category.includes(word) && !word.includes(category), word)
    counts.set(hint, (counts.get(hint) ?? 0) + 1)
  }
  assert.ok(Math.min(...counts.values()) >= 6)
  const examples = { snømann: 'Vinter', neshorn: 'Afrika', barnevogn: 'Baby', motorsag: 'Verktøy' }
  for (const [word, hint] of Object.entries(examples)) {
    assert.equal(deck.find((card) => card.word === word)?.hint, hint)
  }
})

test('keep the reviewed prompts and exclude their easily confused alternatives', () => {
  const words = new Set(deck.map(({ word }) => word))
  const excluded = [
    'siv', 'grind', 'klovnefisk', 'skipsratt', 'knipetang', 'bavian', 'trestamme', 'trestabbe', 'fjøs',
    'lundefugl', 'papirdrage', 'kolibri', 'falk', 'humle', 'firfisle', 'prestekrage', 'krokus', 'kattekurv',
  ]
  for (const removed of excluded) {
    assert.ok(!words.has(removed), removed)
  }
  for (const kept of ['ape', 'stubbe', 'låve', 'kongekrone', 'husmus', 'eventyrdrage', 'pil og bue']) {
    assert.ok(words.has(kept), kept)
  }
})

test('no repeats across 1000 rounds, then a fresh deck', (t) => {
  const data = storage(t)
  const drawn = Array.from({ length: 1000 }, () => startRound(5).word)
  assert.equal(new Set(drawn).size, 1000)
  assert.equal(JSON.parse(data.get(historyKey)).length, 1000)
  assert.notEqual(startRound(5).word, drawn.at(-1))
  assert.equal(JSON.parse(data.get(historyKey)).length, 1)
})

test('persistent history survives a new app load, invalid data is replaced', (t) => {
  const data = storage(t, JSON.stringify([deck[0].word]))
  assert.equal(startRound(3, () => 0).word, deck[1].word)
  data.set(historyKey, 'broken')
  assert.equal(startRound(3, () => 0).word, deck[0].word)
})

test('for each group size, only the chosen player receives a hint', (t) => {
  storage(t)
  for (let players = 3; players <= 15; players++) {
    for (let i = 0; i < players; i++) {
      const round = startRound(players, () => (i + 0.5) / players)
      assert.equal(round.imposter, i + 1)
      for (let player = 1; player <= players; player++) {
        const card = secret(round, player)
        const isImposter = player === i + 1
        assert.equal(card.value, isImposter ? round.hint : round.word)
        assert.equal(card.title, isImposter ? 'Du er imposter' : 'Du skal tegne')
      }
    }
  }
  for (const players of [2, 16, 4.5, NaN]) assert.throws(() => startRound(players), RangeError)
  assert.equal(startRound(5, () => 0.55).imposter, startRound(5, () => 0.55).imposter)
})

test('each player gets five seconds, followed by a new tap and two distinct reveals', () => {
  let stage = firstPlayer
  for (let player = 1; player <= 15; player++) {
    assert.deepEqual(stage, { screen: 'deal', player })
    stage = advance(stage, 15, 200)
    assert.deepEqual(stage, { screen: 'show', player, until: 5200 })
    assert.equal(advance(stage, 15, 5199), stage)
    stage = advance(stage, 15, 5200)
  }
  for (const screen of ['draw', 'imposter', 'solution', 'solution']) {
    assert.deepEqual(stage, { screen })
    stage = advance(stage, 15, 5300)
  }
})

test('continues in memory if local writes are blocked', (t) => {
  storage(t)
  localStorage.setItem = () => {
    throw Error('Blocked')
  }
  assert.notEqual(startRound(3, () => 0).word, startRound(3, () => 0).word)
})
