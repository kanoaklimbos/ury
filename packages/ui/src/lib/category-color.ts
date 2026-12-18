/**
 * Colours for menu categories (URY Menu Course).
 *
 * A course can carry its own colour (`custom_color` on URY Menu Course). When it
 * has none, a colour is picked from a fixed, calm palette based on the course
 * name, so the same course always gets the same colour on every device.
 */

/** Distinct mid-tone hues: readable as a dot on white, pleasant as a light tint. */
export const CATEGORY_PALETTE = [
  '#3b82f6', // blue
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#f97316', // orange
  '#84cc16', // lime
  '#a16207', // brown
] as const

export interface CategoryColorShades {
  /** The category colour itself (dots, bars). */
  base: string
  /** Very light tint for backgrounds. */
  tint: string
  /** Dark shade for text on the tint (WCAG AA contrast against `tint`). */
  ink: string
}

type Rgb = [number, number, number]

function parseHex(value?: string | null): Rgb | null {
  if (!value) return null
  const hex = value.trim().replace(/^#/, '')
  const full = hex.length === 3 ? hex.replace(/./g, (c) => c + c) : hex
  if (!/^[0-9a-f]{6}$/i.test(full)) return null
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb
}

function toHex(rgb: Rgb): string {
  return '#' + rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')
}

function mix(rgb: Rgb, target: number, amount: number): Rgb {
  return rgb.map((c) => c + (target - c) * amount) as Rgb
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(parseHex(a) ?? [0, 0, 0])
  const lb = luminance(parseHex(b) ?? [0, 0, 0])
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

function hashName(name: string): number {
  // FNV-1a: small, stable across browsers.
  let hash = 0x811c9dc5
  for (const ch of name.trim().toLowerCase()) {
    hash ^= ch.codePointAt(0)!
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/**
 * Base colour for a category: the course's own colour when valid, otherwise a
 * palette colour chosen from the name. Returns null when there is neither.
 */
export function categoryBaseColor(name?: string | null, customColor?: string | null): string | null {
  const custom = parseHex(customColor)
  if (custom) return toHex(custom)
  if (!name || !name.trim()) return null
  return CATEGORY_PALETTE[hashName(name) % CATEGORY_PALETTE.length]
}

/**
 * Colours for a whole category list. Courses with their own colour keep it;
 * the others get a palette colour from their name, moving on to the next
 * unused colour when that one is already taken, so up to ten categories all
 * look different. Names are handled in sorted order, so the result does not
 * depend on the order the server returns them in.
 */
export function categoryColorMap(
  categories: ReadonlyArray<{ name: string; color?: string | null }>
): Record<string, string> {
  const map: Record<string, string> = {}
  const used = new Set<string>()
  for (const c of categories) {
    const custom = parseHex(c.color)
    if (custom) {
      map[c.name] = toHex(custom)
      used.add(map[c.name])
    }
  }
  const rest = categories
    .filter((c) => !map[c.name] && c.name && c.name.trim())
    .map((c) => c.name)
    .sort((a, b) => a.localeCompare(b))
  for (const name of rest) {
    const start = hashName(name) % CATEGORY_PALETTE.length
    let pick: string = CATEGORY_PALETTE[start]
    for (let i = 0; i < CATEGORY_PALETTE.length; i++) {
      const candidate = CATEGORY_PALETTE[(start + i) % CATEGORY_PALETTE.length]
      if (!used.has(candidate)) {
        pick = candidate
        break
      }
    }
    map[name] = pick
    used.add(pick)
  }
  return map
}

/** Light tint + dark ink derived from a base colour; null for invalid input. */
export function categoryShades(base?: string | null): CategoryColorShades | null {
  const rgb = parseHex(base)
  if (!rgb) return null
  const tint = toHex(mix(rgb, 255, 0.85))
  let darken = 0.45
  let ink = toHex(mix(rgb, 0, darken))
  while (contrastRatio(ink, tint) < 4.5 && darken < 0.95) {
    darken += 0.05
    ink = toHex(mix(rgb, 0, darken))
  }
  return { base: toHex(rgb), tint, ink }
}
