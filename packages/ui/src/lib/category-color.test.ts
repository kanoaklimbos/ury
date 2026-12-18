import { describe, expect, it } from 'vitest'
import { CATEGORY_PALETTE, categoryBaseColor, categoryColorMap, categoryShades, contrastRatio } from './category-color'

describe('categoryBaseColor', () => {
  it('uses the course colour when it is a valid hex', () => {
    expect(categoryBaseColor('Bier van de tap', '#123ABC')).toBe('#123abc')
    expect(categoryBaseColor('Bier van de tap', '#f00')).toBe('#ff0000')
  })

  it('picks the same palette colour for the same name', () => {
    const a = categoryBaseColor('Frisdranken')
    expect(CATEGORY_PALETTE).toContain(a)
    expect(categoryBaseColor('Frisdranken')).toBe(a)
    expect(categoryBaseColor('  frisdranken ')).toBe(a)
  })

  it('falls back to the palette for empty or invalid course colours', () => {
    const auto = categoryBaseColor('IJs')
    expect(categoryBaseColor('IJs', '')).toBe(auto)
    expect(categoryBaseColor('IJs', 'not-a-colour')).toBe(auto)
  })

  it('returns null without a name or colour', () => {
    expect(categoryBaseColor(undefined)).toBeNull()
    expect(categoryBaseColor('  ')).toBeNull()
  })
})

describe('categoryColorMap', () => {
  const names = ['Beach food', 'Finger food', 'Wijn rosé', 'Bier van de tap', 'Frisdranken', 'Outdoor espresso', 'IJs']

  it('gives every category its own colour while the palette lasts', () => {
    const map = categoryColorMap(names.map((name) => ({ name })))
    expect(new Set(Object.values(map)).size).toBe(names.length)
  })

  it('does not depend on the order of the list', () => {
    const a = categoryColorMap(names.map((name) => ({ name })))
    const b = categoryColorMap([...names].reverse().map((name) => ({ name })))
    expect(b).toEqual(a)
  })

  it('keeps a course colour and avoids it for the others', () => {
    const map = categoryColorMap([
      { name: 'Bier van de tap', color: '#f59e0b' },
      ...names.filter((n) => n !== 'Bier van de tap').map((name) => ({ name })),
    ])
    expect(map['Bier van de tap']).toBe('#f59e0b')
    expect(Object.values(map).filter((c) => c === '#f59e0b')).toHaveLength(1)
  })

  it('reuses colours once the palette is used up', () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ name: `Categorie ${i}` }))
    const map = categoryColorMap(many)
    expect(Object.keys(map)).toHaveLength(12)
    expect(new Set(Object.values(map)).size).toBe(CATEGORY_PALETTE.length)
  })
})

describe('categoryShades', () => {
  it('gives readable initials on the tint for every palette colour', () => {
    for (const base of CATEGORY_PALETTE) {
      const shades = categoryShades(base)!
      expect(contrastRatio(shades.ink, shades.tint)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('stays readable for very light custom colours', () => {
    for (const base of ['#ffff00', '#ffffff', '#e0f2fe']) {
      const shades = categoryShades(base)!
      expect(contrastRatio(shades.ink, shades.tint)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('returns null for invalid input', () => {
    expect(categoryShades(null)).toBeNull()
    expect(categoryShades('blue')).toBeNull()
  })
})
