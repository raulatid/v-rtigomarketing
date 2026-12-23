/** The only signs over the city: drawn with one line, so nothing has to be read. */
import type { ReactNode } from 'react'

const Icon = ({ children }: { children: ReactNode }) => (
  <svg className="home-icon" viewBox="0 0 48 48" aria-hidden="true">{children}</svg>
)

export const ScooterIcon = () => (
  <Icon><path d="M27 8h7l5.2 25.2M15.4 37h14.2c.8-5 4.4-8.3 9.3-8.3" /><circle cx="11" cy="37" r="4.4" /><circle cx="39" cy="37" r="4.4" /></Icon>
)
export const MarineraIcon = () => (
  <Icon><path d="M9 33C4 26 14 10 25 8c9-1.6 15 3 14 10-1 8-14 20-23 20-3 0-5.5-2-7-5Z" /><path d="M14 31c4-9 11-15 20-18" /><path d="M17 24.5l3 3M23 18.5l3 3M29 14.5l2.5 3" /></Icon>
)
export const BottleIcon = () => (
  <Icon><path d="M21 6h6v9c0 4 5 6 5 12v13a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 16 40V27c0-6 5-8 5-12Z" /><path d="M16 29h16M16 37h16M21 11h6" /></Icon>
)
export const LeaveIcon = () => <Icon><path d="M13 13l22 22M35 13L13 35" /></Icon>
export const ArrowIcon = () => <Icon><path d="M9 24h30M27 12l12 12-12 12" /></Icon>
export const CloseIcon = LeaveIcon
export const PinIcon = () => <Icon><path d="M24 43S10 29 10 19a14 14 0 0 1 28 0c0 10-14 24-14 24Z" /><circle cx="24" cy="19" r="5" /></Icon>
