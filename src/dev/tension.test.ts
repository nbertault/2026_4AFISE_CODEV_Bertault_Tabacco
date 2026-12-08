import { describe, expect, it } from 'vitest'
import { parseDevOptions, resolveTension } from './tension'

describe('surcharge de tension (temporaire)', () => {
  it('ne fait rien sans paramètre', () => {
    const options = parseDevOptions('')
    expect(options.global).toBeNull()
    expect(options.byZone).toEqual({})
    expect(options.enabled).toBe(false)
  })

  it('applique un niveau global', () => {
    const options = parseDevOptions('?tension=3')
    expect(options.global).toBe(3)
    expect(resolveTension(7, 0, options)).toBe(3)
  })

  it('applique un niveau à une seule zone', () => {
    const options = parseDevOptions('?tension=2&zone=11')
    expect(options.byZone).toEqual({ 11: 2 })
    expect(options.global).toBeNull()
    expect(resolveTension(11, 0, options)).toBe(2)
    expect(resolveTension(12, 0, options)).toBe(0)
  })

  it('ignore une tension hors bornes', () => {
    expect(parseDevOptions('?tension=9').global).toBeNull()
    expect(parseDevOptions('?tension=-1').global).toBeNull()
    expect(parseDevOptions('?tension=abc').global).toBeNull()
  })

  it('ignore une zone invalide et retombe sur le niveau global', () => {
    const options = parseDevOptions('?tension=1&zone=42')
    expect(options.global).toBe(1)
    expect(options.byZone).toEqual({})
  })

  it('active le bandeau avec ?dev=1', () => {
    expect(parseDevOptions('?dev=1').enabled).toBe(true)
    expect(parseDevOptions('?dev=1&tension=3').enabled).toBe(true)
  })

  it('privilégie la zone sur le niveau global', () => {
    const options = parseDevOptions('?tension=3&zone=5')
    expect(resolveTension(5, 0, options)).toBe(3)
    expect(resolveTension(6, 1, options)).toBe(1)
  })
})
