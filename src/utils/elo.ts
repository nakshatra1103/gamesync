const K = 32

const expected = (ra: number, rb: number) =>
  1 / (1 + Math.pow(10, (rb - ra) / 400))

export const calcElo = (
  ratings: number[],
  scores: number[]
): number[] => {
  const n = ratings.length
  const deltas = new Array<number>(n).fill(0)

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const ea = expected(ratings[i], ratings[j])
      const sa = scores[i] > scores[j] ? 1 : scores[i] === scores[j] ? 0.5 : 0
      const da = Math.round(K * (sa - ea))
      deltas[i] += da
      deltas[j] += -da
    }
  }

  return deltas
}

export const floorElo = (current: number, delta: number) =>
  Math.max(100, current + delta)
