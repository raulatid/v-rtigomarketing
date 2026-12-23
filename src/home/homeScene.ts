/**
 * Which world `/` opens on.
 *
 * - `murcia`: the real city (`src/city`), with this folder's page round it.
 * - `universe`: the Earth, its satellites and the model city (`src/App.tsx`).
 *
 * Read by `vite.config.ts` to choose the page's entry, so the world that is
 * not shown is not downloaded either. Changing the word is the whole switch.
 */
export const HOME_SCENE = 'murcia' as 'murcia' | 'universe'

/**
 * Whether the city can also be ridden through, on an electric scooter. Put away for now (December 2026): with `false`
 * there is no button for it and nothing of it is downloaded. `true` brings all of it back.
 */
export const SCOOTER = false as boolean
