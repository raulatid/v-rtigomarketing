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
startVercelInsights()
startGoogleAnalytics()

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('[home] #root not found in index.html')

createRoot(rootElement).render(
  <StrictMode>
    <MurciaHome />
  </StrictMode>,
)
