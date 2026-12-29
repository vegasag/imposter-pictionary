import { useState } from 'react'
import { EllipsisVertical, Share } from 'lucide-react'

const devices = ['iPhone', 'Android', 'Mac / PC'] as const

function currentDevice() {
  if (/Android/i.test(navigator.userAgent)) return 'Android'
  if (
    /iPhone|iPod|iPad/i.test(navigator.userAgent) ||
    (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  )
    return 'iPhone'
  return 'Mac / PC'
}

function stepsFor(device: string) {
  const english = navigator.language.startsWith('en')
  if (device === 'iPhone')
    return [
      <>
        Åpne denne siden i <b>Safari</b>.
      </>,
      <>
        Trykk på <Share aria-hidden="true" /> <b>{english ? 'Share' : 'Del'}</b>. Du finner også knappen
        i sidemenyen.
      </>,
      <>
        Rull ned og velg <b>{english ? 'Add to Home Screen' : 'Legg til på Hjem-skjermen'}</b>.
      </>,
      <>
        Slå på <b>{english ? 'Open as Web App' : 'Åpne som nettapp'}</b> hvis valget vises. Trykk på{' '}
        <b>{english ? 'Add' : 'Legg til'}</b>.
      </>,
    ]
  if (device === 'Android')
    return [
      <>
        Åpne denne siden i <b>Chrome</b>.
      </>,
      <>
        Trykk på menyen <EllipsisVertical aria-label="med tre prikker" /> ved adressefeltet.
      </>,
      <>
        Velg <b>{english ? 'Install and create shortcut' : 'Installer og opprett snarvei'}</b> eller{' '}
        <b>{english ? 'Add to Home screen' : 'Legg til på startskjermen'}</b>.
      </>,
      <>
        Velg <b>{english ? 'Install' : 'Installer'}</b> og bekreft.
      </>,
    ]
  return [
    <>
      <b>Safari på Mac</b>
      <br />
      Trykk på <Share aria-hidden="true" /> Share, velg <b>Add to Dock</b> og bekreft med <b>Add</b>.
    </>,
    <>
      <b>Chrome på Mac eller PC</b>
      <br />
      Åpne menyen <EllipsisVertical aria-label="med tre prikker" /> og velg <b>Cast, save, and share</b>.
      Trykk på <b>Install page as app</b> og bekreft.
    </>,
  ]
}

export function InstallGuide() {
  const [device, setDevice] = useState<string>(currentDevice)
  const desktop = device === 'Mac / PC'
  return (
    <main className="install">
      <img src="/icon-180.png" alt="" />
      <h1>Gjør spillet om til en app</h1>
      <p>
        Da kan dere spille <b>offline</b>, for eksempel på hytta eller på flyet. Spillet får også sitt eget
        ikon.
      </p>
      <div className="devices" role="group" aria-label="Velg enhet">
        {devices.map((item) => (
          <button key={item} aria-pressed={device === item} onClick={() => setDevice(item)}>
            {item}
          </button>
        ))}
      </div>
      <ol className={desktop ? 'desktop' : ''} aria-live="polite">
        {stepsFor(device).map((step, index) => (
          <li key={index}>{step}</li>
        ))}
      </ol>
      <p className="tip">
        <b>Før dere spiller offline:</b> Åpne spillet fra ikonet én gang mens du er på nett. Da lagres det på
        enheten.
      </p>
    </main>
  )
}
