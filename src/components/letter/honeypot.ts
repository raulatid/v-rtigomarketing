/**
 * What the honeypot caught. A browser that fills in a whole address at once may
 * well put the company's name in it, and that is a person: the server would
 * thank them and send nothing.
 */
export function trapped(input: HTMLInputElement | null): string {
  try {
    if (input?.matches(':autofill')) return ''
  } catch { /* A browser without the selector: whatever is there counts. */ }
  return input?.value ?? ''
}
