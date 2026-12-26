import { type CSSProperties, lazy, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { City } from '../city/createCity'
import { type DoorId, DOORS, isDoor } from '../city/venues/doors'
import type { Items, PlaceId, VenueId } from '../city/venues/venue'
import type { VisitState } from '../city/venues/visits'
import { isPlainClick } from '../app/plainClick'
import { usePhone } from '../platform/usePhone'
import { useRoute } from '../app/useRoute'
import { ConsentBanner } from '../components/ConsentBanner'
import { ContactSection } from '../components/ContactSection'
import { CopyrightMark } from '../components/CopyrightMark'
import { LazyBlog, prefetchBlog } from '../components/LazyBlog'
import { LegalPanel } from '../components/LazyLegalPanel'
import { SiteHeader } from '../components/SiteHeader'
import { SiteMenuLayer, SiteMenuStage } from '../components/SiteMenu'
import { MAP, MapIcon, SiteNav } from '../components/SiteNav'
import { HOME_HEADLINE, type LegalDocId } from '../content/site'
import type { CaseStudy } from '../content/types'
import type { HeaderMenuState } from '../corner-logo/headerMenuTiming'
import { prefersReducedMotion } from '../platform/motionPreference'
import type { Act } from '../city/venues/theatreCue'
import { staged } from './acts'
import { createAgain } from './again'
import { watchRest } from './rest'
import { inOrder, withFigures } from './clientFigures'
import { CREDITS } from './credits'
import { SCOOTER } from './homeScene'
import { offered } from './offered'
import { ServiceAct } from './ServiceAct'
import { Kept } from './Kept'
import { ArrowIcon, BottleIcon, CloseIcon, LeaveIcon, MarineraIcon, PinIcon, ScooterIcon } from './icons'
import { openCurtain } from './loading/curtain'
import { saidSoFar } from './loading/plates'
import { drawCityMap, paintMinimap } from './minimap'
import { Sheet } from './Sheet'
import { useAirControls } from './useAirControls'
import { type Asked, useAsked } from './useAsked'
import { useRideControls } from './useRideControls'
import './home.css'

/** Only the belfry sounds (`venues/belfryVoice.ts`), and its button comes with it. */
const SoundToggle = lazy(() => import('../components/SoundToggle').then((module) => ({ default: module.SoundToggle })))

type Open = 'services' | 'cases' | 'credits' | 'places' | null
interface Loaded { city: City; map: HTMLCanvasElement | null; places: typeof import('../city/places').PLACES; /** There is a wheel. */ festive: boolean }
interface Content { services: Act[]; cases: CaseStudy[]; blog: Items['blog'] }

/** How much of the city has loaded: it goes on from what the document says by itself (`loading/plates.ts`), and is written from outside React, many times a second (`loading/curtain.ts`). */
const SAID = saidSoFar()
const Wait = memo(function Wait() {
  return <div className="home-wait" aria-hidden="true"><p><b>{SAID}</b> %</p><span>Cargando Murcia</span></div>
})

/**
 * The home page: Murcia as it is, at dusk and under the snow, seen from above
 * (and from an electric scooter, while `SCOOTER` says so). The site's own furniture (header, contact,
 * blog, legal) is the same the rest of the site has.
 */
export function MurciaHome() {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [content, setContent] = useState<Content>({ services: [], cases: [], blog: [] })
  const [share, setShare] = useState(0)
  const [failed, setFailed] = useState(false)
  /** Which canvas this is: each one gets a go when the graphics card lets go of the one before. */
  const [attempt, setAttempt] = useState(0)
  /** Nobody has looked for a good while: there is no canvas, and nothing on the card. */
  const [asleep, setAsleep] = useState(false)
  const [again] = useState(() => createAgain(document))
  const [riding, setRiding] = useState(false)
  const [boarding, setBoarding] = useState(false)
  const [visit, setVisit] = useState<VisitState | null>(null)
  /** Up at one of the windows of the city. */
  const [near, setNear] = useState(false)
  /** The city is a map, or on its way to be one. */
  const [mapped, setMapped] = useState(false)
  const [open, setOpen] = useState<Open>(null)
  const [contactOpen, setContactOpen] = useState(false)
  const [contactRequest, setContactRequest] = useState(0)
  const [covered, setCovered] = useState(false)
  /** Goes up when the letter does not come, so that the next press asks for it again. */
  const [letter, setLetter] = useState(0)
  const [legalDoc, setLegalDoc] = useState<LegalDocId | null>(null)
  const [actions, setActions] = useState<HTMLElement | null>(null)
  const [door, setDoor] = useState<HTMLElement | null>(null)
  const phone = usePhone()
  const [menuHost, setMenuHost] = useState<HTMLDivElement | null>(null)
  const [menu, setMenu] = useState<HeaderMenuState>('closed')
  const [stick, setStick] = useState<HTMLDivElement | null>(null)
  const nav = useRoute()
  const blogOpen = nav.route.name !== 'site'
  // The towers leave the picture white, as the article will be: it stays until the article is painted, or it would blink black.
  const [blogThere, setBlogThere] = useState(false)
  if (!blogOpen && blogThere) setBlogThere(false)
  const poster = useRef<HTMLDivElement>(null)
  const minimap = useRef<HTMLCanvasElement>(null)
  const onRide = useRef<((x: number, z: number, yaw: number) => void) | null>(null)
  const onChoose = useRef<((id: VenueId, index: number) => void) | null>(null)

  useEffect(() => {
    if (!canvas || !poster.current) return
    let gone = false, dropped = false, city: City | null = null
    const curtain = openCurtain(poster.current, attempt ? 0 : SAID)
    // Its buffers are gone with it: the painted city shows again and everything still works, without the flight.
    const lost = (event: Event): void => {
      event.preventDefault()
      dropped = true
      void curtain.lift(true)
      // At once, not when there is another: it was most likely for want of memory.
      city?.dispose()
      city = null
      setVisit(null)
      setNear(false)
      setMapped(false)
      setRiding(false)
      setLoaded(null)
      setFailed(true)
      retry()
    }
    const retry = (): void => again.fell(() => { setFailed(false); setAttempt(attempt + 1) })
    canvas.addEventListener('webglcontextlost', lost)
    void (async () => {
      try {
        const [engine, places, season, cases, services, blog] = await Promise.all([
          import('../city/createCity'), import('../city/places'), import('../city/season'),
          import('../content/generated/caseStudies'), import('../content/generated/services'), import('../content/generated/blogPosts'),
        ])
        if (gone) return
        const clients = inOrder(withFigures(cases.CASE_STUDIES))
        const shown = { services: staged(offered(services.SERVICES), clients), cases: clients, blog: blog.BLOG_POSTS }
        setContent(shown)
        const festive = season.isChristmas(new Date())
        city = await engine.createCity({
          canvas, base: '/city/', still: prefersReducedMotion(), festive,
          onProgress: (value) => { curtain.progress(value); if (value === 1) void curtain.lift(); if (SCOOTER && !gone) setShare(value) },
          onRide: ({ x, z, yaw }) => onRide.current?.(x, z, yaw),
          onVisit: (state) => { if (!gone) setVisit(state) },
          onNear: (is) => { if (!gone) setNear(is) },
          onMap: (is) => { if (!gone) setMapped(is) },
          onChoose: (id, index) => onChoose.current?.(id, index),
        })
        if (gone) { city.dispose(); return }
        const map = SCOOTER ? drawCityMap(city.data.mask) : null
        city.settle()
        await curtain.lift()
        if (gone || dropped) return
        again.stands()
        setLoaded({ city, map, places: places.PLACES, festive })
        void city.expect('services', shown.services)
      } catch (error) {
        console.error('[home] the city did not load', error)
        if (gone) return
        setFailed(true)
        void curtain.lift(true)
        // Without a graphics card there is no use in asking again: the painted city and the plain sheets have it all.
        if (!dropped && (error as Error).name !== 'NoCard') retry()
      }
    })()
    return () => {
      gone = true
      again.stop()
      canvas.removeEventListener('webglcontextlost', lost)
      curtain.dispose()
      city?.dispose()
      // What it was drawn on is let go of when the browser gets round to it, and until then it is as large as the window.
      canvas.width = canvas.height = 1
      setLoaded(null)
    }
    // `attempt` always comes with a canvas of its own.
  }, [canvas])

  const city = loaded?.city ?? null
  const busy = open !== null || contactOpen || legalDoc !== null || menu !== 'closed'

  useEffect(() => {
    if (!city) return
    // Without its canvas the city is taken down like any other time.
    return watchRest(document, () => { setVisit(null); setNear(false); setMapped(false); setRiding(false); setAsleep(true) })
  }, [city])
  useEffect(() => {
    if (!asleep || blogOpen) return
    const wake = (): void => { if (!document.hidden) { setAsleep(false); setAttempt((goes) => goes + 1) } }
    wake()
    document.addEventListener('visibilitychange', wake)
    return () => document.removeEventListener('visibilitychange', wake)
  }, [asleep, blogOpen])

  // `?medir`: how it goes on this device, in a corner of it.
  useEffect(() => {
    if (!city || !new URLSearchParams(location.search).has('medir')) return
    let close: (() => void) | null = null, gone = false
    const opened = performance.now()
    void import('./gauge').then(({ openGauge }) => { if (!gone) close = openGauge(city, opened) })
    return () => { gone = true; close?.() }
  }, [city])

  // The clock stops whenever nobody can see the city.
  useEffect(() => {
    if (!city) return
    const decide = (): void => city.run(!document.hidden && !blogOpen && !covered && menu !== 'open')
    decide()
    document.addEventListener('visibilitychange', decide)
    return () => { document.removeEventListener('visibilitychange', decide); city.run(false) }
  }, [city, blogOpen, covered, menu])
  useEffect(() => {
    if (!city || !canvas) return
    const observer = new ResizeObserver(() => city.resize())
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [city, canvas])
  useEffect(() => { city?.setRiding(riding) }, [city, riding])

  // The map is painted straight on its canvas, every other frame.
  useEffect(() => {
    if (!loaded || !riding) return
    let frame = 0
    onRide.current = (x, z, yaw) => {
      frame += 1
      if (frame % 2 === 0 && minimap.current && loaded.map) paintMinimap(minimap.current, loaded.map, x, z, yaw)
    }
    return () => { onRide.current = null }
  }, [loaded, riding])

  const rideActions = useMemo(() => ({
    onBite: () => city?.rider?.bite(),
    onSip: () => city?.rider?.sip(),
    onLeave: () => setRiding(false),
  }), [city])
  useRideControls(city, canvas, stick, riding && !busy && !blogOpen, rideActions)
  // Every way into a building: pressed in the city, or asked for in the header. Without the city, the plain sheet.
  const into = useCallback((id: Asked): void => {
    setOpen(null)
    // Without the city there is nothing to be a map of, nor anything that offers it.
    if (id === 'map') { setRiding(false); city?.air.map(true); canvas?.focus() }
    else if (city) { setRiding(false); city.enter(id, content[id]); canvas?.focus() }
    else if (id !== 'blog') setOpen(id)
    else nav.openBlogIndex()
  }, [city, canvas, content, nav])
  // Asked for while it loads, it waits: the plain sheet is only for when there will be no city.
  const { asked, ask: goInto, forget } = useAsked(city !== null || failed, into)
  /** Pressed again, it is the way back; and while the city loads, a change of mind. */
  const wantsMap = mapped || asked === 'map'
  const pressMap = (): void => { if (!wantsMap) { goInto('map'); return } forget(); city?.air.map(false); canvas?.focus() }
  /** What is pressed in the city itself: also what is in no menu. */
  const goTo = useCallback((id: PlaceId): void => {
    if (!isDoor(id)) { goInto(id); return }
    city?.climbTo(id)
    canvas?.focus()
  }, [city, canvas, goInto])
  useAirControls(city, canvas, !riding && !busy && !blogOpen, goTo)
  onChoose.current = (id, index) => {
    // The clients say it all on their own stage, and the services on theirs.
    const post = id === 'blog' && content.blog[index]
    if (post) nav.openPostFromScene(post.id)
  }

  const reading = visit?.id === 'blog'
  useEffect(() => { if (reading) prefetchBlog() }, [reading])

  const start = (): void => {
    setOpen(null)
    setBoarding(true)
    // The street is fetched and built now, not before: from the air nobody needs it.
    void city?.prepare().then(() => { setRiding(true); canvas?.focus() }).catch((error: unknown) => console.error('[home] the street did not load', error)).finally(() => setBoarding(false))
  }

  const leaveBlog = (): void => { if (!nav.exitToSceneByHistory()) window.location.assign('/') }
  const ask = useCallback(() => { setOpen(null); setContactRequest((n) => n + 1) }, [])
  const onContactOpen = useCallback((value: boolean) => { setContactOpen(value); if (value) { setOpen(null); forget() } }, [forget])
  const shortcut = (which: Exclude<Open, null>) => (): void => setOpen(which)
  /** Which of the buildings with something to read. There is none of it past the `DOORS`. */
  const section = visit && !isDoor(visit.id) ? visit.id : null, before = visit && section && content[section][visit.index]
  const sections = (
    <SiteNav current={wantsMap ? null : section ?? (asked as Exclude<Asked, 'map'> | null)} pictured={phone} map={failed ? undefined : { on: wantsMap, onPress: pressMap }} onGo={goInto} onPoint={(id) => { city?.air.point(id); if (id === 'blog') prefetchBlog() }} />
  )

  return (
    <div className="app">
      <div
        className="app__scene site-menu-surface"
        data-hidden={String(blogOpen && blogThere)}
        data-menu-open={menu !== 'closed' || undefined}
        data-menu-state={menu}
        inert={blogOpen}
      >
        <SiteHeader
          layout="scene"
          tone="dark"
          hasActions
          brand={
            <a className="home-mark" href="/" aria-label="Vértigo, inicio" onClick={(event) => { if (isPlainClick(event)) { event.preventDefault(); setRiding(false); forget(); city?.air.map(false); city?.visits.leave() } }}>
              <svg viewBox="0 0 397 400" aria-hidden="true">
                <path fill="currentColor" d="M33.7 13.6 7.7 39.4l4.7 3.4c92.3 67.2 193 82.8 292.7 45.5 30.2-11.3 63.8-30.1 85-47.4L354.1.2l-3.4 2.3c-37.9 26-78.1 42.2-118.4 47.7-19.1 2.6-39.4 2.9-58.5.7-26.4-3-52.3-10.2-77.5-21.7C79.3 21.5 62.2 11.4 49.9 1.8L47.5 0Z" />
                <path fill="currentColor" d="M34.5 99.7 168.6 399.5h62.5L365 99.7l-6 2.9c-20.4 10.2-45.7 20.3-65.4 26l-2.5.9-45.5 101.1-45.4 101.2-45.6-101.1L109.1 129.3l-1.7-.3c-13.6-2.4-43.2-14.2-69.4-27.7Z" />
              </svg>
            </a>
          }
          // One end for the sections and the other for the ask, with the mark between them; on a phone the sections fold away.
          leading={phone ? <div className="home-door" ref={setDoor} /> : sections}
          extra={phone && !failed ? <button type="button" className="home-map" aria-label={MAP.label} aria-pressed={wantsMap} onClick={pressMap}><MapIcon /></button> : undefined}
          panelOpen={contactOpen || legalDoc !== null || open !== null}
          menuHost={menuHost}
          onActionsHost={setActions}
          onMenuStateChange={setMenu}
        />
        <SiteMenuLayer className="app__menu" hostRef={setMenuHost} />
        <ConsentBanner onOpenLegal={setLegalDoc} />

        <main className="app__main">
          {/* Read aloud and by search engines; the client wants nothing written over the city for now. */}
          <h1 className="home-title">{HOME_HEADLINE.headline}</h1>
          <SiteMenuStage className="app__stage" viewportClassName="app__viewport">
            <div className="home-city" data-ready={loaded !== null} data-riding={riding} data-map={mapped}>
              <div ref={poster} className="home-city__poster"><div className="home-city__dusk" /><Wait /></div>
              {!loaded && !failed && <div className="home-said" role="progressbar" aria-label="Cargando Murcia" aria-valuemin={0} aria-valuemax={100} />}
              {!asleep && <canvas key={attempt} ref={setCanvas} className="home-city__canvas" tabIndex={-1} aria-label="Murcia en Navidad, vista en tres dimensiones" />}
            </div>
          </SiteMenuStage>

          {SCOOTER && !riding && !failed && !visit && (
            <button
              type="button"
              className="home-go"
              data-away={busy}
              data-ready={loaded !== null}
              data-busy={boarding || undefined}
              disabled={!loaded || boarding}
              aria-label={loaded ? 'Recorrer Murcia en patinete' : 'Cargando Murcia'}
              style={{ '--share': `${Math.round(share * 100)}%` } as CSSProperties}
              onClick={start}
            >
              <ScooterIcon />
            </button>
          )}

          {SCOOTER && riding && loaded && (
            <div className="home-ride" data-away={busy}>
              <button type="button" className="home-ride__map" aria-label="Ir a otro sitio de Murcia" onClick={shortcut('places')}>
                <canvas ref={minimap} width={300} height={300} />
              </button>
              <div className="home-ride__do">
                <button type="button" aria-label="Dar un bocado a la marinera (tecla E)" title="E" onClick={rideActions.onBite}><MarineraIcon /></button>
                <button type="button" aria-label="Dar un trago de cerveza (tecla Q)" title="Q" onClick={rideActions.onSip}><BottleIcon /></button>
                <button type="button" aria-label="Bajarme del patinete (tecla Esc)" title="Esc" onClick={rideActions.onLeave}><LeaveIcon /></button>
              </div>
            </div>
          )}
          {SCOOTER && <div ref={setStick} className="home-stick" hidden><i /></div>}

          {visit?.id === 'services' && content.services[visit.index] && (
            <ServiceAct act={content.services[visit.index]!} busy={busy || !visit.inside} onAsk={ask} onTurn={(way) => city?.visits.go(way)} />
          )}
          {/* The way up for whoever comes by keyboard: what shows that one of them has the focus is the thing itself, that lights up. */}
          {loaded && !visit && !riding && (Object.keys(DOORS) as DoorId[]).map((id) => (!DOORS[id].festive || loaded.festive) && (
            <button key={id} type="button" className="home-said" onFocus={() => city?.air.point(id)} onBlur={() => city?.air.point(null)} onClick={() => goTo(id)}>{DOORS[id].label}</button>
          ))}
          {(near || mapped) && !visit && (
            <div className="home-visit" data-away={busy}>
              <button type="button" className="home-visit__leave" aria-label={near ? 'Volver a la ciudad' : 'Cerrar el mapa'} title="Esc" onClick={() => city?.air.back()}><CloseIcon /></button>
            </div>
          )}
          {visit && (
            <div className="home-visit" data-show={visit.id} data-away={busy || !visit.inside}>
              {section && <button type="button" className="home-visit__turn" data-way="back" aria-label="Anterior" onClick={() => city?.visits.go(-1)}><ArrowIcon /></button>}
              {section && <button type="button" className="home-visit__turn" data-way="on" aria-label="Siguiente" onClick={() => city?.visits.go(1)}><ArrowIcon /></button>}
              <button type="button" className="home-visit__leave" aria-label="Salir a la ciudad" title="Esc" onClick={() => city?.visits.leave()}><CloseIcon /></button>
              {isDoor(visit.id) && DOORS[visit.id].sound && <Kept onMissing={() => {}}><Suspense><SoundToggle /></Suspense></Kept>}
              {/* What the building shows, for whoever hears it instead. */}
              <div className="home-said" aria-live="polite">
                {visit.inside && !section && <p>{visit.said}</p>}
                {visit.inside && before && visit.id !== 'services' && <><p>{`${visit.index + 1} de ${visit.count}`}</p><h2>{'title' in before ? before.title : before.name}</h2><p>{'excerpt' in before ? before.excerpt : 'summary' in before ? before.summary : before.body}</p></>}
              </div>
            </div>
          )}

        </main>

        {phone && actions && createPortal(sections, actions)}
        <Kept key={`letter ${letter}`} onMissing={() => { setContactOpen(false); setLetter((n) => n + 1) }}>
          <ContactSection ready triggerHost={phone ? door : actions} suppressed={false} onOpenChange={onContactOpen} onCoverChange={setCovered} onOpenLegal={setLegalDoc} openRequest={contactRequest} />
        </Kept>
        <CopyrightMark tone="dark" />
        <button type="button" className="home-credits" data-away={busy || riding} aria-label="Créditos del mapa" onClick={shortcut('credits')}><PinIcon /></button>

        {open === 'services' && (
          <Sheet title="Servicios" onClose={() => setOpen(null)}>
            <ul className="home-list">
              {content.services.map((act) => <li key={act.id}><h3>{act.headline}</h3>{act.claim && <p>{act.claim}</p>}<p>{act.lead}</p></li>)}
            </ul>
            <button type="button" className="home-sheet__ask" onClick={ask}>Contacto</button>
          </Sheet>
        )}
        {open === 'cases' && (
          <Sheet title="Casos de éxito" onClose={() => setOpen(null)}>
            <ul className="home-list home-list--cases">
              {content.cases.map((one) => (
                <li key={one.id}>
                  <span>{one.name}</span>
                  {one.metrics[0] && <strong>{one.metrics[0].value}</strong>}
                  {one.metrics[0] && <em>{one.metrics[0].label}</em>}
                </li>
              ))}
            </ul>
          </Sheet>
        )}
        {SCOOTER && open === 'places' && loaded && (
          <Sheet title="¿Adónde te llevo?" onClose={() => setOpen(null)}>
            <ul className="home-list home-list--places">
              {loaded.places.map((place) => (
                <li key={place.name}><button type="button" onClick={() => { loaded.city.goTo(place); setOpen(null) }}>{place.name}</button></li>
              ))}
            </ul>
          </Sheet>
        )}
        {open === 'credits' && (
          <Sheet title="Créditos del mapa" onClose={() => setOpen(null)}>
            <ul className="home-list home-list--credits">
              {CREDITS.map((credit) => <li key={credit.name}><h3>{credit.name}</h3><p>{credit.use}</p><p>{credit.licence}</p></li>)}
            </ul>
          </Sheet>
        )}
        <Kept key={`legal ${legalDoc !== null}`} onMissing={() => setLegalDoc(null)}>
          <LegalPanel doc={legalDoc} onClose={() => setLegalDoc(null)} />
        </Kept>
      </div>

      <Kept key={`blog ${blogOpen}`} onMissing={leaveBlog}>
        <LazyBlog
          route={nav.route}
          host={{
            exitToScene: leaveBlog,
            openPost: nav.openPost,
            returnToIndex: nav.returnToIndex,
            leavePost: nav.leavePost,
            replaceTopic: nav.replaceTopic,
            rememberScroll: nav.rememberScroll,
            storedScrollTop: nav.storedScrollTop,
            onMounted: () => setBlogThere(true),
          }}
        />
      </Kept>
    </div>
  )
}
