/**
 * Host half of the accent-theme bundle.
 *
 * Exposes the accent color as a Volatile Host Config field so the value is
 * stored in the profile (survives restarts and is shared by every browser)
 * and projected to the Client through the settings form for the `theme-kit` entry.
 */
import z from '@deepseek-ai/schemastery'

export const ACCENT_FIELD = 'accent'
export const ACCENT_DEFAULT = '#7c3aed'

/** Live accent preference consumed through the configuration form projection. */
export const Config = z.object({
  accent: z.string().default(ACCENT_DEFAULT).volatile(),
})

/** Suppress the automatic settings page; the Client draws its own row. */
export function apply(ctx) {
  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber))
  })
}
