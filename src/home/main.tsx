import { prefersReducedMotion } from '../platform/motionPreference'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { startGoogleAnalytics } from '../app/googleAnalytics'
import { startVercelInsights } from '../app/vercelInsights'
import { MurciaHome } from './MurciaHome'
import { followVersions } from './newVersion'
import '../styles.css'

prefersReducedMotion()
followVersions()
/** Milliseconds from the press on the cookie notice: its sweet is on its way to the corner until then, and the city under it does not stop. */
const GRACE = 3000
startVercelInsights(GRACE)
startGoogleAnalytics(GRACE)

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('[home] #root not found in index.html')

createRoot(rootElement).render(
  <StrictMode>
    <MurciaHome />
  </StrictMode>,
)
