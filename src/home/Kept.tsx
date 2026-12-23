import { Component, type ReactNode } from 'react'
import { startAgain } from './newVersion'

interface Props {
  children: ReactNode
  /** It is not coming: whoever asked for it puts the page back as it was. Mounted again with another `key`, it is asked for again. */
  onMissing(): void
}

/** Around what is fetched when it is needed: if it does not come, it is what is missing, and not the whole page with it, black. */
export class Kept extends Component<Props, { missing: boolean }> {
  override state = { missing: false }
  static getDerivedStateFromError(): { missing: boolean } { return { missing: true } }
  override componentDidCatch(error: Error): void {
    console.error('[home] a piece of the page did not come', error)
    if (!startAgain()) this.props.onMissing()
  }
  override render(): ReactNode { return this.state.missing ? null : this.props.children }
}
