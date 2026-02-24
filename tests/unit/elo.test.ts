import { calcElo, floorElo } from '../../src/utils/elo'

describe('calcElo', () => {
  it('winner gains elo, loser loses', () => {
    const deltas = calcElo([1000, 1000], [100, 0])
    expect(deltas[0]).toBeGreaterThan(0)
    expect(deltas[1]).toBeLessThan(0)
  })

  it('is zero-sum across all players', () => {
    const deltas = calcElo([1200, 800, 1000], [90, 60, 30])
    const sum = deltas.reduce((a, b) => a + b, 0)
    expect(sum).toBe(0)
  })

  it('higher rated player gains less from expected win', () => {
    const [dWin] = calcElo([1400, 800], [100, 0])
    const [dUnderdog] = calcElo([800, 1400], [100, 0])
    expect(dUnderdog).toBeGreaterThan(dWin)
  })

  it('draw produces small deltas', () => {
    const [da, db] = calcElo([1000, 1000], [50, 50])
    expect(Math.abs(da)).toBeLessThan(5)
    expect(Math.abs(db)).toBeLessThan(5)
  })
})

describe('floorElo', () => {
  it('never drops below 100', () => {
    expect(floorElo(105, -200)).toBe(100)
  })

  it('applies positive delta normally', () => {
    expect(floorElo(1000, 16)).toBe(1016)
  })
})
