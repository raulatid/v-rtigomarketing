import { type CSSProperties, useEffect, useState, useSyncExternalStore, type WheelEvent } from 'react'
import { type Act, cue, onCue, readCue, STARS } from '../city/venues/theatreCue'
import './serviceAct.css'

interface Props {
  act: Act
  /** Something else has the visitor's attention: the words go and the clients stop taking turns. */
  busy: boolean
  onAsk(): void
  /** To the act before or after; with 0, back to this one from looking round the hall. */
  onTurn(way: number): void
}

/** Milliseconds for the words of one act to go before those of the next. */
const GO = 180

/** What is said on the stage of the Romea: words of the page over the picture, so they are read, picked and pressed like any other. */
export function ServiceAct({ act, busy, onAsk, onTurn }: Props) {
  const { on, aside, win } = useSyncExternalStore(onCue, readCue)
  const [said, setSaid] = useState(act)
  useEffect(() => {
    if (said === act) return
    const wait = setTimeout(() => setSaid(act), GO)
    return () => clearTimeout(wait)
  }, [act, said])
  const [held, setHeld] = useState(false)
  const { wins } = said, index = win % Math.max(1, wins.length), now = wins[index]
  const hold = { onPointerEnter: () => setHeld(true), onPointerLeave: () => setHeld(false), onFocus: () => setHeld(true), onBlur: () => setHeld(false) }
  // The words lie over the canvas that listens to the hand: what they get of it, they pass on.
  const [turned] = useState({ at: 0, x: 0, y: 0 })
  const onWheel = (event: WheelEvent): void => {
    if (Math.abs(event.deltaY) < 4 || event.timeStamp - turned.at < 420) return
    turned.at = event.timeStamp
    onTurn(Math.sign(event.deltaY))
  }

  return (
    <>
    <button type="button" className="home-act__back" data-away={!on || busy || !aside} onClick={() => onTurn(0)}>Volver al escenario</button>
    <section
      className="home-act"
      data-set={said.set}
      data-away={!on || busy || aside || said !== act}
      aria-label={said.title}
      onWheel={onWheel}
      onTouchStart={({ touches: { 0: finger } }) => { if (finger) { turned.x = finger.clientX; turned.y = finger.clientY } }}
      onTouchEnd={({ changedTouches: { 0: finger } }) => { if (finger && Math.abs(finger.clientX - turned.x) > 56 && Math.abs(finger.clientX - turned.x) > Math.abs(finger.clientY - turned.y) * 1.6) onTurn(Math.sign(turned.x - finger.clientX)) }}
    >
      <div className="home-act__say">
        <div className="home-act__words" aria-live="polite">
          <h2>{said.headline}</h2>
          <p>{said.lead}</p>
        </div>
        <button type="button" className="home-act__ask" onClick={onAsk}>Contacto</button>
      </div>
      {said.proof && <p className="home-act__proof">{said.proof}</p>}
      {now && (
        <div className="home-act__win" {...hold}>
          <div key={`${said.id} ${index}`} className="home-act__client">
            {now.logo && <img src={now.logo.src} width={now.logo.width} height={now.logo.height} alt="" />}
            {now.said ? <blockquote>{now.line}</blockquote> : <p className="home-act__line"><strong>{now.name}</strong> {now.line}</p>}
          </div>
          {wins.length > 1 && (
            <ul className="home-act__names" style={{ '--held': held || busy || !on ? 'paused' : 'running' } as CSSProperties}>
              {wins.map(({ name, short = name }, i) => (
                <li key={name}>
                  <button type="button" aria-pressed={i === index} onClick={() => cue({ win: i })}>
                    {short}
                    {i === index && <i onAnimationEnd={() => cue({ win: (index + 1) % wins.length })} />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {/* The figure stands on the stage in letters of its own; what it counts goes on the step under it. */}
      {now && <p key={`${said.id} ${index} label`} className="home-act__label"><span>{now.figure === STARS ? '5 estrellas de 5' : now.figure} </span>{now.label}</p>}
    </section>
    </>
  )
}
