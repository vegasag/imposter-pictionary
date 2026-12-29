import { createRoot } from 'react-dom/client'
import '@fontsource/lilita-one/latin.css'
import '@fontsource/luckiest-guy/latin.css'
import './style.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(<App />)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {
    // The game can still run in browsers that block offline storage.
  })
}
