const K = 32

/**
 * 计算预期得分
 * ELO 差越大，高分玩家预期得分越接近 1
 */
function expectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400))
}

/**
 * 计算多人 Commander 对局的 ELO 变动
 *
 * 思路：将多人局按最终排名拆成两两对局。
 * 每对玩家中，排名靠前的视为"胜者"，排名靠后的视为"败者"。
 * 每个玩家的总 ELO 变动 = 所有两两对局变动的平均值。
 *
 * @param rankings - 按排名排序的玩家 ELO 数组（rankings[0] = 第一名）
 * @returns 每个玩家的 ELO 变动值（与 rankings 顺序对应）
 */
export function calculateEloChanges(rankings: number[]): number[] {
  const n = rankings.length
  const changes: number[] = new Array(n).fill(0)

  // 对每一对玩家计算 ELO 变动
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      // i 排名比 j 高（i 赢了 j）
      const expectedI = expectedScore(rankings[i], rankings[j])
      const expectedJ = 1 - expectedI

      // i 赢了（score=1），j 输了（score=0）
      const changeI = K * (1 - expectedI)
      const changeJ = K * (0 - expectedJ)

      changes[i] += changeI
      changes[j] += changeJ
    }
  }

  // 取平均值
  const pairCount = n - 1
  return changes.map((c) => Math.round(c / pairCount))
}
