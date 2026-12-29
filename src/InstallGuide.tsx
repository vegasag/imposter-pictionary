import { useState, type ReactNode } from 'react'
import { ChevronDown, EllipsisVertical, RotateCw, Share, SquarePlus } from 'lucide-react'

const devices = ['iPhone', 'Android'] as const

const currentDevice = () => (/Android/i.test(navigator.userAgent) ? 'Android' : 'iPhone')

function Target({ children, blue }: { children: ReactNode; blue?: boolean }) {
  return <span className={blue ? 'target blue' : 'target'}>{children}</span>
}

function SafariMenu() {
  return (
    <svg viewBox="0 0 24 24" stroke="currentColor" strokeLinecap="round">
      <path d="M3 6h18M3 12h18M3 18h11" />
    </svg>
  )
}

function stepsFor(device: string) {
  const english = navigator.language.startsWith('en')
  if (device === 'iPhone')
    return [
      <>
        Åpne siden i <b>Safari</b>, og trykk på menyen til venstre i adressefeltet.
        <span className="address-bar" aria-hidden="true">
          <i>
            <SafariMenu />
          </i>
          <span>{location.host}</span>
          <RotateCw />
        </span>
        <small>
          Ser du <Share aria-label="Del-knappen" /> på skjermen? Trykk på den og gå til steg 3.
        </small>
      </>,
      <>
        Trykk på{' '}
        <Target>
          <Share aria-hidden="true" /> {english ? 'Share' : 'Del'}
        </Target>
      </>,
      <>
        Rull ned og trykk på{' '}
        <Target>
          <SquarePlus aria-hidden="true" /> {english ? 'Add to Home Screen' : 'Legg til på Hjem-skjerm'}
        </Target>
        <small>
          Finner du det ikke? Trykk på <ChevronDown aria-hidden="true" />{' '}
          <b>{english ? 'View More' : 'Vis mer'}</b>.
        </small>
      </>,
      <>
        La <b>{english ? 'Open as Web App' : 'Åpne som nettapp'}</b> stå på, og trykk på{' '}
        <Target blue>{english ? 'Add' : 'Legg til'}</Target>
      </>,
    ]
  return [
    <>
      Åpne siden i <b>Chrome</b>, og trykk på de tre prikkene til høyre for adressefeltet.
      <span className="address-bar" aria-hidden="true">
        <span>{location.host}</span>
        <i>
          <EllipsisVertical />
        </i>
      </span>
    </>,
    <>
      Trykk på <Target>{english ? 'Install and create shortcut' : 'Installer og opprett snarvei'}</Target>
      <small>
        Det kan også hete <b>{english ? 'Add to Home screen' : 'Legg til på startskjermen'}</b>.
      </small>
    </>,
    <>
      Trykk på <Target blue>{english ? 'Install' : 'Installer'}</Target> og bekreft.
    </>,
  ]
}

export function InstallGuide() {
  const [device, setDevice] = useState<string>(currentDevice)
  return (
    <main className="install">
      <img src="/icon-180.png" alt="" />
      <h1>Gjør spillet om til en app</h1>
      <p>
        Da kan dere spille <b>offline</b>, for eksempel på hytta eller på flyet. Spillet får også sitt eget
        ikon.
      </p>
      <div className="devices" role="group" aria-label="Velg mobil">
        {devices.map((item) => (
          <button key={item} aria-pressed={device === item} onClick={() => setDevice(item)}>
            {item}
          </button>
        ))}
      </div>
      <ol aria-live="polite">
        {stepsFor(device).map((step, index) => (
          <li key={device + index}>{step}</li>
        ))}
      </ol>
      <p className="tip">
        <b>Før dere spiller offline:</b> Åpne spillet fra ikonet én gang mens du er på nett. Da lagres det på
        mobilen.
      </p>
    </main>
  )
}
