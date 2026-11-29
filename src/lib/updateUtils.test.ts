import { describe, it, expect } from 'vitest'
import { isNewerVersion, parseSemver } from './updateUtils'

describe('updateUtils', () => {
  it('parses semver strings with or without leading v', () => {
    expect(parseSemver('v0.6.0')).toEqual([0, 6, 0])
    expect(parseSemver('1.2.3')).toEqual([1, 2, 3])
    expect(parseSemver('2.0')).toEqual([2, 0, 0])
  })

  it('detects newer versions accurately', () => {
    expect(isNewerVersion('0.5.0', 'v0.6.0')).toBe(true)
    expect(isNewerVersion('0.6.0', 'v0.6.1')).toBe(true)
    expect(isNewerVersion('0.6.0', 'v1.0.0')).toBe(true)
    expect(isNewerVersion('0.6.0', 'v0.6.0')).toBe(false)
    expect(isNewerVersion('0.6.0', 'v0.5.9')).toBe(false)
  })
})
