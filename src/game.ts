import groups from './words.json' with { type: 'json' }

export const deck = Object.entries(groups).flatMap(([hint, words]) =>
  words.map((word) => ({ word, hint })),
)
export const minPlayers = 3
export const maxPlayers = 8
const defaultPlayers = 4
export const revealTime = 5000
export const tapDelay = 800
export const historyKey = 'imposter-pictionary.used'
const playersKey = 'imposter-pictionary.players'
const roundKey = 'imposter-pictionary.round'
const roundLifetime = 60 * 60 * 1000

type Card = (typeof deck)[number]
export type Round = Card & { imposter: number; starter: number; players: number }
export type Stage = { until: number } & (
  | { screen: 'deal' | 'show'; player: number }
  | { screen: 'draw' | 'imposter' | 'solution' }
)

export const firstStage = (now: number): Stage => ({ screen: 'deal', player: 1, until: now + tapDelay })

export function advance(stage: Stage, players: number, now: number, force = false): Stage {
  // The next card and button appear under the finger that tapped the previous one.
  if (now < stage.until && !force) return stage
  const until = now + tapDelay
  switch (stage.screen) {
    case 'deal':
      return { screen: 'show', player: stage.player, until: now + revealTime }
    case 'show':
      return stage.player === players
        ? { screen: 'draw', until }
        : { screen: 'deal', player: stage.player + 1, until }
    case 'draw':
      return { screen: 'imposter', until }
    case 'imposter':
      return { screen: 'solution', until }
    default:
      return stage
  }
}

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

const validPlayers = (players: unknown): players is number =>
  Number.isInteger(players) && Number(players) >= minPlayers && Number(players) <= maxPlayers

export function loadPlayers() {
  const players = read(playersKey)
  return validPlayers(players) ? players : defaultPlayers
}

export const savePlayers = (players: number) => write(playersKey, players)

type SavedGame = { round: Round; stage: Stage }

export function saveGame(round: Round | null, stage: Stage) {
  // Never save while cards are being dealt, so a reload cannot reopen a card.
  const drawing = stage.screen === 'draw' || stage.screen === 'imposter'
  write(roundKey, round && drawing ? { round, stage } : null)
}

export function loadGame(now: number): SavedGame | null {
  const saved = read(roundKey) as SavedGame | null
  return saved?.round && now - saved.stage?.until < roundLifetime ? saved : null
}

let unsavedHistory: string[] | undefined

function readHistory(): string[] {
  if (unsavedHistory) return unsavedHistory
  const stored = read(historyKey)
  return Array.isArray(stored) ? stored.filter((word) => typeof word === 'string') : []
}

export function startRound(players: number, random = Math.random): Round {
  if (!validPlayers(players)) {
    throw new RangeError(`Velg mellom ${minPlayers} og ${maxPlayers} spillere`)
  }

  const used = new Set(readHistory())
  let remaining = deck.filter((card) => !used.has(card.word))
  if (!remaining.length) {
    // Avoid an immediate repeat when a fresh deck begins.
    const last = [...used].at(-1)
    remaining = deck.filter((card) => card.word !== last)
    used.clear()
  }
  const card = remaining[Math.floor(random() * remaining.length)]!
  used.add(card.word)
  const history = [...used]
  if (!write(historyKey, history)) unsavedHistory = history
  const pick = () => 1 + Math.floor(random() * players)
  return { ...card, players, imposter: pick(), starter: pick() }
}

export function secret(round: Round, player: number) {
  return player === round.imposter
    ? { title: 'Du er imposter', label: 'Hint', value: round.hint }
    : { title: 'Du skal tegne', label: 'Motiv', value: round.word }
}
