import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  deck,
  firstStage,
  historyKey,
  loadGame,
  loadPlayers,
  saveGame,
  savePlayers,
  secret,
  startRound,
  tapDelay,
} from '../src/game.ts'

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

test('unique Norwegian prompts, without answers in their hints', () => {
  assert.ok(deck.length >= 600)
  assert.equal(new Set(deck.map(({ word }) => word.toLowerCase())).size, deck.length)
  const counts = new Map()
  for (const { word, hint } of deck) {
    const category = hint.toLowerCase()
    assert.match(word, /^[a-zæøåé]+(?:[- ][a-zæøåé]+)*$/u)
    assert.ok(word.length <= 18, word)
    assert.ok(!category.includes(word) && !word.includes(category), word)
    counts.set(hint, (counts.get(hint) ?? 0) + 1)
  }
  assert.ok(Math.min(...counts.values()) >= 6)
  const examples = { snømann: 'Vinter', neshorn: 'Afrika', barnevogn: 'Baby', motorsag: 'Verksted' }
  for (const [word, hint] of Object.entries(examples)) {
    assert.equal(deck.find((card) => card.word === word)?.hint, hint)
  }
})

test('keep the reviewed prompts and exclude their easily confused alternatives', () => {
  const words = new Set(deck.map(({ word }) => word))
  const excluded = [
    'siv', 'grind', 'klovnefisk', 'skipsratt', 'knipetang', 'bavian', 'trestamme', 'trestabbe', 'fjøs',
    'lundefugl', 'papirdrage', 'kolibri', 'falk', 'humle', 'firfisle', 'prestekrage', 'krokus', 'kattekurv',
    'asparges', 'lønneblad', 'stjernekaster', 'narhval',
    'potet', 'snøballkrig', 'badevakt', 'stavkirke', 'pølsegrilling', 'ridderhjelm', 'ridderturnering',
    'sverdet i steinen', 'drage mot ridder', 'flygeøgle', 'sabeltanntiger',
  ]
  const rejected = {
    'too simple to share between several players': ['hus', 'sol', 'eple', 'terning', 'lyspære', 'gave', 'sokk'],
    'needs color': ['rødløk', 'rødbete', 'sennep', 'nordlys', 'høstblad', 'brunbjørn', 'appelsin'],
    'more than one meaning': ['tre', 'slange', 'fløyte', 'stjerneskudd', 'solhatt', 'bonde', 'appelsinbåt'],
    'only part of a subject': ['flyvinge', 'krabbeklo', 'hvalhale', 'kuhorn', 'grisetryne', 'låvedør', 'trekrone'],
    'no clear shape': ['dal', 'åker', 'innsjø', 'tursti', 'gågate', 'dyne', 'papirark', 'monster', 'brettspill'],
    'looks like another prompt': ['veps', 'hare', 'halvmåne', 'jetfly', 'badebasseng', 'skolesekk', 'marsipangris', 'grill'],
  }
  for (const removed of [...excluded, ...Object.values(rejected).flat()]) {
    assert.ok(!words.has(removed), removed)
  }
  for (const kept of ['ape', 'stubbe', 'låve', 'kongekrone', 'husmus', 'eventyrdrage', 'pil og bue']) {
    assert.ok(words.has(kept), kept)
  }
})

test('no repeats until the whole deck is used, then a fresh deck', (t) => {
  const data = storage(t)
  const drawn = Array.from({ length: deck.length }, () => startRound(5).word)
  assert.equal(new Set(drawn).size, deck.length)
  assert.equal(JSON.parse(data.get(historyKey)).length, deck.length)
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
  for (let players = 3; players <= 8; players++) {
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
  for (const players of [2, 9, 4.5, NaN]) assert.throws(() => startRound(players), RangeError)
  assert.equal(startRound(5, () => 0.55).imposter, startRound(5, () => 0.55).imposter)
})

test('each player gets five seconds, followed by a new tap and two distinct reveals', () => {
  let now = 200
  let stage = firstStage(now)
  for (let player = 1; player <= 8; player++) {
    assert.deepEqual(stage, { screen: 'deal', player, until: now + tapDelay })
    now += tapDelay
    stage = advance(stage, 8, now)
    assert.deepEqual(stage, { screen: 'show', player, until: now + 5000 })
    assert.equal(advance(stage, 8, now + 4999), stage)
    now += 5000
    stage = advance(stage, 8, now)
  }
  for (const screen of ['draw', 'imposter', 'solution', 'solution']) {
    assert.equal(stage.screen, screen)
    now += tapDelay
    stage = advance(stage, 8, now)
  }
})

test('an impatient tap never opens the next card or skips a reveal', () => {
  const shown = { screen: 'show', player: 1, until: 5000 }
  const nextCard = advance(shown, 3, 5000)
  assert.equal(nextCard.player, 2)
  assert.equal(advance(nextCard, 3, 5050), nextCard)
  for (const screen of ['draw', 'imposter']) {
    const stage = { screen, until: 5000 + tapDelay }
    assert.equal(advance(stage, 3, 5050), stage)
    assert.notEqual(advance(stage, 3, 5000 + tapDelay), stage)
  }
})

test('leaving the app hides the open card at once', () => {
  const shown = { screen: 'show', player: 1, until: 5000 }
  assert.deepEqual(advance(shown, 3, 1000, true), { screen: 'deal', player: 2, until: 1000 + tapDelay })
})

test('a round in progress survives a reload, but never while cards are being dealt', (t) => {
  storage(t)
  const round = startRound(4)
  for (const screen of ['draw', 'imposter']) {
    const stage = { screen, until: 5000 }
    saveGame(round, stage)
    assert.deepEqual(loadGame(6000), { round, stage })
    assert.equal(loadGame(5000 + 60 * 60 * 1000), null)
  }
  for (const stage of [firstStage(0), { screen: 'show', player: 2, until: 5000 }, { screen: 'solution', until: 0 }]) {
    saveGame(round, { screen: 'draw', until: 5000 })
    saveGame(round, stage)
    assert.equal(loadGame(6000), null)
  }
  saveGame(round, { screen: 'draw', until: 5000 })
  saveGame(null, { screen: 'draw', until: 5000 })
  assert.equal(loadGame(6000), null)
})

test('remembers the group size and ignores invalid values', (t) => {
  storage(t)
  assert.equal(loadPlayers(), 4)
  savePlayers(8)
  assert.equal(loadPlayers(), 8)
  for (const invalid of [2, 9, 4.5, 'x', null]) {
    savePlayers(invalid)
    assert.equal(loadPlayers(), 4)
  }
})

test('anyone can start, including the imposter', (t) => {
  storage(t)
  const values = [0, 0, 0.99]
  const round = startRound(5, () => values.shift())
  assert.equal(round.imposter, 1)
  assert.equal(round.starter, 5)
  assert.equal(startRound(5, () => 0.5).starter, startRound(5, () => 0.5).imposter)
})

test('continues in memory if local writes are blocked', (t) => {
  storage(t)
  localStorage.setItem = () => {
    throw Error('Blocked')
  }
  assert.notEqual(startRound(3, () => 0).word, startRound(3, () => 0).word)
})
