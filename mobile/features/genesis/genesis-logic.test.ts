import { describe, expect, it } from 'vitest'
import { genesisResult } from './genesis-logic'

describe('genesisResult', () => {
  it('says no for a wallet without SGTs', () => {
    expect(genesisResult([])).toEqual({ holds: false })
  })
  it('picks the lowest member number and counts them', () => {
    expect(genesisResult([{ memberNumber: 4021n }, { memberNumber: 77n }])).toEqual({
      holds: true,
      memberNumber: '77',
      count: 2,
    })
  })
})
