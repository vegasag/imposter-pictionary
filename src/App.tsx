import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Eye,
  HelpCircle,
  House,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Users,
  Hand,
  PencilLine,
  ScanFace,
  Target,
  ContactRound,
  Fingerprint,
  Download,
} from 'lucide-react'
import { InstallGuide } from './InstallGuide'
import { advance, firstPlayer, maxPlayers, minPlayers, secret, startRound } from './game'
import type { Round, Stage } from './game'

const instructions = [
  [
    Users,
    'Gjør dere klare',
    'Finn frem ett ark og en blyant. Velg antall spillere. Husk spillernummeret ditt når mobilen går rundt.',
  ],
  [
    ContactRound,
    'Se kortet ditt',
    <>
      Send mobilen rundt. Trykk på ditt eget kort. Det vises i fem sekunder.
      <br />
      Alle unntatt én får samme ord. Er ordet <b>«Snømann»</b>, ser imposteren bare hintet <b>«Vinter»</b>.
    </>,
  ],
  [
    PencilLine,
    'Tegn to runder',
    'Spiller 1 begynner. Tegn én strek hver etter tur på samme ark. Prøv å vise at du kjenner ordet uten å røpe det.',
  ],
  [
    Hand,
    'Pek samtidig',
    'Tell til tre og pek på den dere tror er imposter. Trykk «Avslør imposter» når dere har bestemt dere.',
  ],
  [
    Target,
    'Siste gjett',
    'Pekte dere feil, vinner imposteren. Pekte dere riktig, får imposteren ett forsøk på å gjette ordet. Vis løsningen. Riktig gjett gir imposteren seieren, ellers vinner resten!',
  ],
] as const

function Home({ play, rules, install }: { play: () => void; rules: () => void; install: () => void }) {
  return (
    <main className="home">
      <div className="brand">
        <img className="hero" src="/mascot.svg" alt="" />
        <h1 className="logo">
          <span>Imposter</span> <span>Pictionary</span>
        </h1>
      </div>
      <div className="actions">
        <button className="primary play" onClick={play}>
          <Play fill="currentColor" />
          Spill
        </button>
        <button className="secondary" onClick={rules}>
          <BookOpen />
          Slik spiller dere
        </button>
        <button className="install-link" onClick={install}>
          <Download />
          Få spillet som app
        </button>
      </div>
    </main>
  )
}

function Rules() {
  return (
    <main className="rules">
      <h1>Slik spiller dere</h1>
      <ol>
        {instructions.map(([Icon, title, text]) => (
          <li key={title}>
            <div className="badge">
              <Icon />
            </div>
            <div>
              <h2>{title}</h2>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </main>
  )
}

function Setup({
  count,
  setCount,
  start,
}: {
  count: number
  setCount: (n: number) => void
  start: () => void
}) {
  return (
    <main className="setup">
      <img className="setup-art" src="/mascot.svg" alt="" />
      <h1>Hvor mange spiller?</h1>
      <p>Velg mellom 3 og 15 spillere</p>
      <div className="counter">
        <button
          className="square"
          aria-label="Færre spillere"
          disabled={count === minPlayers}
          onClick={() => setCount(count - 1)}
        >
          <Minus />
        </button>
        <output aria-label="Antall spillere">{count}</output>
        <button
          className="square"
          aria-label="Flere spillere"
          disabled={count === maxPlayers}
          onClick={() => setCount(count + 1)}
        >
          <Plus />
        </button>
      </div>
      <button className="primary" onClick={start}>
        Start
        <ChevronRight />
      </button>
    </main>
  )
}

function Paper({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={'paper ' + className}>
      <span className="corner" aria-hidden="true">
        ✦
      </span>
      {children}
      <span className="corner" aria-hidden="true">
        ✦
      </span>
    </div>
  )
}

function Word({ value }: { value: string }) {
  return (
    <strong className="word" style={{ fontSize: Math.min(15, 139 / value.length) + 'cqi' }}>
      {value === 'tv' ? 'TV' : value}
    </strong>
  )
}

function Secret({
  round,
  player,
  until,
  end,
}: {
  round: Round
  player: number
  until: number
  end: () => void
}) {
  const [seconds, setSeconds] = useState(5)
  const { title, label, value } = secret(round, player)
  useEffect(() => {
    const tick = () => {
      const left = until - Date.now()
      if (left <= 0) return end()
      setSeconds(Math.ceil(left / 1000))
    }
    const hide = () => {
      if (document.hidden) end()
    }
    const interval = window.setInterval(tick, 50)
    const timeout = window.setTimeout(end, Math.max(0, until - Date.now()))
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', end)
    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', end)
    }
  }, [until, end])

  return (
    <Paper className="secret flip">
      <svg className="timer" aria-hidden="true">
        <rect x="0" y="0" width="100%" height="100%" rx="21" pathLength="100" />
      </svg>
      <h2>{title}</h2>
      <div className="answer">
        <span className="label">{label}</span>
        <Word value={value} />
      </div>
      <div className="seconds" role="timer">
        {seconds}
      </div>
    </Paper>
  )
}

function Game({
  round,
  stage,
  next,
  replay,
  home,
}: {
  round: Round
  stage: Stage
  next: (from: Stage, expired?: boolean) => void
  replay: () => void
  home: () => void
}) {
  if (stage.screen === 'deal' || stage.screen === 'show') {
    const open = stage.screen === 'show'
    return (
      <main className="deal">
        <div className="progress" aria-label={'Spiller ' + stage.player + ' av ' + round.players}>
          {Array.from({ length: round.players }, (_, i) => (
            <span className={i + 1 <= stage.player ? 'lit' : ''} key={i} />
          ))}
        </div>
        <h1 aria-live="polite">Spiller {stage.player}</h1>
        <p>
          {open
            ? 'Husk kortet ditt!'
            : stage.player === 1
              ? 'Hold skjermen for deg selv.'
              : 'Gi mobilen til spiller ' + stage.player + '.'}
        </p>
        <div className="card-slot">
          {open ? (
            <Secret
              round={round}
              player={stage.player}
              until={stage.until}
              end={() => next(stage, true)}
            />
          ) : (
            <button key={stage.player} className="back flip" onClick={() => next(stage)}>
              <HelpCircle className="suit" />
              <img src="/mascot.svg" alt="" />
              <span>
                <Fingerprint />
                Trykk for å se
              </span>
              <HelpCircle className="suit" />
            </button>
          )}
        </div>
        <p className="small">
          <Eye /> Kortet vises i 5 sekunder
        </p>
      </main>
    )
  }
  if (stage.screen === 'draw')
    return (
      <main className="result">
        <div className="story flip">
          <div className="badge big">
            <PencilLine />
          </div>
          <h1>Tid for å tegne!</h1>
          <p>
            Spiller 1 begynner. Tegn én strek hver etter tur på samme ark i <b>to runder</b>.
          </p>
          <p>Pek så samtidig på den dere tror er imposter.</p>
        </div>
        <button className="primary" onClick={() => next(stage)}>
          <ScanFace />
          Avslør imposter
        </button>
      </main>
    )
  const solved = stage.screen === 'solution'
  return (
    <main className="result">
      <h1>{solved ? 'Løsningen' : 'Imposteren'}</h1>
      <div className="card-slot final">
        {solved ? (
          <Paper key="solution" className="flip">
            <PencilLine />
            <span className="label">Motivet var</span>
            <Word value={round.word} />
          </Paper>
        ) : (
          <Paper key="imposter" className="flip">
            <img className="little" src="/mascot.svg" alt="" />
            <strong className="number">Spiller {round.imposter}</strong>
            <p>Hintet var «{round.hint}»</p>
          </Paper>
        )}
      </div>
      {solved ? (
        <div className="actions">
          <button className="primary" onClick={replay}>
            <RotateCcw />
            Spill på nytt
          </button>
          <button className="secondary" onClick={home}>
            <House />
            Hjem
          </button>
        </div>
      ) : (
        <>
          <p>Pekte dere riktig? La imposteren gjette ordet før dere ser løsningen.</p>
          <button className="primary" onClick={() => next(stage)}>
            <Eye />
            Avslør løsning
          </button>
        </>
      )}
    </main>
  )
}

function ExitDialog({ onQuit }: { onQuit: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button className="nav" aria-label="Hjem" onClick={() => dialog.current?.showModal()}>
        <House />
      </button>
      <dialog ref={dialog} aria-labelledby="exit">
        <form method="dialog">
          <h2 id="exit">Vil du avslutte spillet?</h2>
          <button className="primary">Fortsett spillet</button>
          <button className="secondary" onClick={onQuit}>
            Avslutt spillet
          </button>
        </form>
      </dialog>
    </>
  )
}

export function App() {
  const [page, setPage] = useState<'home' | 'setup' | 'rules' | 'install'>('home')
  const [count, setCount] = useState(5)
  const [round, setRound] = useState<Round | null>(null)
  const [stage, setStage] = useState<Stage>(firstPlayer)
  const start = () => {
    setStage(firstPlayer)
    setRound(startRound(count))
  }
  const home = () => {
    setRound(null)
    setPage('home')
  }
  function next(from: Stage, expired = false) {
    if (!round) return
    const time = expired && from.screen === 'show' ? from.until : Date.now()
    setStage((current) => (current === from ? advance(current, round.players, time) : current))
  }

  if (round)
    return (
      <>
        {stage.screen !== 'solution' && <ExitDialog onQuit={home} />}
        <Game round={round} stage={stage} next={next} replay={start} home={home} />
      </>
    )
  if (page === 'home')
    return (
      <Home
        play={() => setPage('setup')}
        rules={() => setPage('rules')}
        install={() => setPage('install')}
      />
    )
  return (
    <>
      <button className="nav" aria-label="Tilbake" onClick={home}>
        <ArrowLeft />
      </button>
      {page === 'install' ? (
        <InstallGuide />
      ) : page === 'setup' ? (
        <Setup count={count} setCount={setCount} start={start} />
      ) : (
        <div className="rule-page">
          <Rules />
          <button className="primary" onClick={() => setPage('setup')}>
            <Play fill="currentColor" />
            Spill
          </button>
        </div>
      )}
    </>
  )
}
