const K = 32

/**
 * 计算预期得分
 * ELO 差越大，高分玩家预期得分越接近 1
 */
function expectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400))
}

/**
 * 计算多人 Commander 对局的 ELO 变动（胜者制）
 *
 * 思路：只有 rank=1 的玩家（胜者）获得 ELO 加分。
 * 胜者与每个败者进行标准 1v1 ELO 计算，取平均值作为胜者加分。
 * 败者的总扣分按"输给胜者的原始损失"权重分摊，使总分尽量接近 0。
 * 非胜者之间不互相比较。
 *
 * @param rankings - 按排名排序的玩家 ELO 数组（rankings[0] = 第一名/胜者）
 * @returns 每个玩家的 ELO 变动值（与 rankings 顺序对应）
 */
export function calculateEloChanges(rankings: number[]): number[] {
  const n = rankings.length
  if (n < 2) return [0]

  const changes: number[] = new Array(n).fill(0)
  const winnerElo = rankings[0]

  // 胜者与每个败者的 pairwise delta
  const winnerPairDeltas: number[] = []
  const rawLoserLosses: number[] = []

  for (let j = 1; j < n; j++) {
    const expectedWinner = expectedScore(winnerElo, rankings[j])
    const expectedLoser = 1 - expectedWinner

    // 胜者击败该败者的原始 delta
    const winnerPairDelta = K * (1 - expectedWinner)
    // 该败者输给胜者的原始损失
    const rawLoserLoss = K * (0 - expectedLoser) // 负值

    winnerPairDeltas.push(winnerPairDelta)
    rawLoserLosses.push(rawLoserLoss)
  }

  // 胜者加分 = 所有 pairwise delta 的平均值
  const winnerDelta = winnerPairDeltas.reduce((a, b) => a + b, 0) / (n - 1)
  changes[0] = winnerDelta

  // 败者按权重分摊总扣分
  const totalRawLoss = rawLoserLosses.reduce((a, b) => a + b, 0)

  for (let j = 1; j < n; j++) {
    const weight = rawLoserLosses[j - 1] / totalRawLoss
    // 每个败者扣分 = 胜者加分的相反数 × 权重
    changes[j] = -winnerDelta * weight
  }

  // 四舍五入到整数
  return changes.map((c) => Math.round(c))
}
