/**
 * What one goes into by pressing the thing itself: in no menu and with no sign over it. A row for each, and nobody else has to be told:
 * the page takes from here the button of whoever comes by keyboard, and the city how to draw it. Besides its row, each has its way in
 * (`Door`, in `../extra.ts`) and what opens it (`OPENERS`, in `visits.ts`).
 */
interface Row {
  /** What pressing it does, for whoever hears the page. */
  label: string
  /** Only there at Christmas (`../season.ts`). */
  festive?: boolean
  /** It has sound, and the page the button to have it or not. */
  sound?: boolean
  /** The city is what one sees from it, from so close or so moving that it counts its own points of the picture. */
  aboard?: boolean
}
const rows = <K extends string>(all: Record<K, Row>): Record<K, Row> => all
export const DOORS = rows({
  belfry: { label: 'Subir al campanario de la catedral', sound: true },
  wheel: { label: 'Montar en la noria', festive: true, aboard: true },
  boat: { label: 'Coger una barca por el río', aboard: true },
  helicopter: { label: 'Subir al helicóptero', aboard: true },
  christ: { label: 'Ver de cerca el Cristo de Monteagudo' },
})
export type DoorId = keyof typeof DOORS
export const isDoor = (id: string): id is DoorId => id in DOORS
