/** A line answered and right. Decorative: aria-invalid and the error text already say it. */
export function Tick() {
  return <svg className="letter-tick" viewBox="0 0 14 14" aria-hidden="true" focusable="false"><path d="M2 7.8c1.2.7 2.2 1.7 3 3.2C6.6 7.3 8.8 4.4 12.2 2" /></svg>
}

/** The letter signs itself with the name written in it, flourish and all. */
export function Flourish({ name }: { name: string }) {
  return (
    <span className="letter-sign" key={name}>
      <span>{name}</span>
      <svg viewBox="0 0 200 22" preserveAspectRatio="none"><path vectorEffect="non-scaling-stroke" d="M6 13C52 5 128 2 194 6c-44 1-104 4-138 12 30-5 66-7 92-5" /></svg>
    </span>
  )
}
