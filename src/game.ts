import groups from './words.json' with { type: 'json' }

export const deck = Object.entries(groups).flatMap(([hint, words]) =>
  words.map((word) => ({ word, hint })),
)
export const minPlayers = 3
export const maxPlayers = 15
export const revealTime = 5000
export const historyKey = 'imposter-pictionary.used'

type Card = (typeof deck)[number]
export type Round = Card & { imposter: number; players: number }
export type Stage =
  | { screen: 'deal'; player: number }
  | { screen: 'show'; player: number; until: number }
  | { screen: 'draw' | 'imposter' | 'solution' }

export const firstPlayer: Stage = { screen: 'deal', player: 1 }

export function advance(stage: Stage, players: number, now: number): Stage {
  switch (stage.screen) {
    case 'deal':
      return { screen: 'show', player: stage.player, until: now + revealTime }
    case 'show':
      if (now < stage.until) return stage
      return stage.player === players ? { screen: 'draw' } : { screen: 'deal', player: stage.player + 1 }
    case 'draw':
      return { screen: 'imposter' }
    case 'imposter':
      return { screen: 'solution' }
    default:
      return stage
  }
}

let unsavedHistory: string[] | undefined

function readHistory(): string[] {
  if (unsavedHistory) return unsavedHistory
  try {
    const stored = JSON.parse(localStorage.getItem(historyKey) ?? '[]')
    if (Array.isArray(stored)) return stored.filter((word) => typeof word === 'string')
  } catch {
    return []
  }
  return []
}

export function startRound(players: number, random = Math.random): Round {
  if (!Number.isInteger(players) || players < minPlayers || players > maxPlayers) {
    throw new RangeError('Velg mellom 3 og 15 spillere')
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
  try {
    localStorage.setItem(historyKey, JSON.stringify(history))
  } catch {
    unsavedHistory = history
  }
  return { ...card, players, imposter: 1 + Math.floor(random() * players) }
}

export function secret(round: Round, player: number) {
  return player === round.imposter
    ? { title: 'Du er imposter', label: 'Hint', value: round.hint }
    : { title: 'Du skal tegne', label: 'Motiv', value: round.word }
}
