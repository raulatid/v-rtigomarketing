/** What everything is made of, and its colour. */
export const KINDS = { stone: 0, plaster: 1, brick: 2, glass: 3, iron: 4, rail: 5, baluster: 6, curtain: 7, tile: 8, glow: 9, wood: 10, leaf: 11, ashlar: 12, metal: 13, lacquer: 14, pane: 15, slate: 16 } as const
export type Kind = keyof typeof KINDS
export interface Paint { rgb: readonly [number, number, number]; kind: number }

const linear = (c: number): number => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
export const paint = (hex: number, kind: Kind = 'stone'): Paint => ({
  rgb: [linear((hex >> 16) & 255), linear((hex >> 8) & 255), linear(hex & 255)], kind: KINDS[kind],
})
export const GLASS = paint(0x10161c, 'glass'), IRON = paint(0x15171a, 'iron'), RAIL = paint(0x15171a, 'rail')
