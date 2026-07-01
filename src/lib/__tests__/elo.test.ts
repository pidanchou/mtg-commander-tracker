/**
 * ELO 算法测试（胜者制）
 *
 * 规则：只有 rank=1 的玩家（胜者）获得 ELO 加分。
 * 胜者与每个败者进行标准 1v1 ELO 计算，取平均值作为胜者加分。
 * 败者的总扣分按"输给胜者的原始损失"权重分摊。
 * 非胜者之间不互相比较。
 *
 * 手动运行方式：
 *   npx tsx src/lib/__tests__/elo.test.ts
 *
 * 预期输出：
 *   所有测试通过时打印 "✓" 标记，失败时抛出 AssertionError。
 */

import { calculateEloChanges } from '../elo'

let passed = 0
let failed = 0

function assertEqual(actual: number[], expected: number[], label: string) {
  const ok = actual.length === expected.length && actual.every((v, i) => v === expected[i])
  if (ok) {
    console.log(`  ✓ ${label}`)
    passed++
  } else {
    console.log(`  ✗ ${label}`)
    console.log(`    期望: [${expected.join(', ')}]`)
    console.log(`    实际: [${actual.join(', ')}]`)
    failed++
  }
}

function assertPositive(label: string, ...values: number[]) {
  const ok = values.every((v) => v > 0)
  if (ok) {
    console.log(`  ✓ ${label}`)
    passed++
  } else {
    console.log(`  ✗ ${label}`)
    console.log(`    期望全部为正数，实际: [${values.join(', ')}]`)
    failed++
  }
}

function assertNegative(label: string, ...values: number[]) {
  const ok = values.every((v) => v < 0)
  if (ok) {
    console.log(`  ✓ ${label}`)
    passed++
  } else {
    console.log(`  ✗ ${label}`)
    console.log(`    期望全部为负数，实际: [${values.join(', ')}]`)
    failed++
  }
}

function assertSumCloseToZero(label: string, values: number[], tolerance: number = 2) {
  const sum = values.reduce((a, b) => a + b, 0)
  if (Math.abs(sum) <= tolerance) {
    console.log(`  ✓ ${label}（总和=${sum}）`)
    passed++
  } else {
    console.log(`  ✗ ${label}（总和=${sum}，超出容差 ${tolerance}）`)
    console.log(`    结果: [${values.join(', ')}]`)
    failed++
  }
}

// ===== 测试用例 =====

// 1. 2人同分（标准 1v1 ELO）
// expected = 1/(1+10^((1000-1000)/400)) = 0.5
// winnerPairDelta = 32 * (1-0.5) = 16
// winnerDelta = 16/1 = 16
// rawLoserLoss = 32 * (0-0.5) = -16
// loser: -16 * (16/16) = -16
console.log('\n--- 2人同分（标准 1v1 ELO）---')
const result1 = calculateEloChanges([1000, 1000])
assertEqual(result1, [16, -16], '2人同分，胜者+16，败者-16')
assertPositive('胜者 delta > 0', result1[0])
assertNegative('败者 delta < 0', result1[1])

// 2. 3人同分
// winner vs loser1: +16, -16
// winner vs loser2: +16, -16
// winnerDelta = (16+16)/2 = 16
// rawLoserLosses = [-16, -16], total = -32
// loser1: -16 * (16/32) = -8
// loser2: -16 * (16/32) = -8
console.log('\n--- 3人同分（ELO 均为 1000）---')
const result2 = calculateEloChanges([1000, 1000, 1000])
assertEqual(result2, [16, -8, -8], '3人同分，胜者+16，败者各-8')
assertPositive('胜者 delta > 0', result2[0])
assertNegative('所有败者 delta < 0', result2[1], result2[2])

// 3. 4人同分
// winner vs 3 losers: each +16
// winnerDelta = (16*3)/3 = 16
// rawLoserLosses = [-16, -16, -16], total = -48
// each loser: -16 * (16/48) = -5.33 → -5
console.log('\n--- 4人同分（ELO 均为 1000）---')
const result3 = calculateEloChanges([1000, 1000, 1000, 1000])
assertEqual(result3, [16, -5, -5, -5], '4人同分，胜者+16，败者各-5')
assertPositive('胜者 delta > 0', result3[0])
assertNegative('所有败者 delta < 0', result3[1], result3[2], result3[3])

// 4. 6人同分
// winner vs 5 losers: each +16
// winnerDelta = (16*5)/5 = 16
// rawLoserLosses = [-16, -16, -16, -16, -16], total = -80
// each loser: -16 * (16/80) = -3.2 → -3
console.log('\n--- 6人同分（ELO 均为 1000）---')
const result4 = calculateEloChanges([1000, 1000, 1000, 1000, 1000, 1000])
assertEqual(result4, [16, -3, -3, -3, -3, -3], '6人同分，胜者+16，败者各-3')
assertPositive('胜者 delta > 0', result4[0])
assertNegative('所有败者 delta < 0', result4[1], result4[2], result4[3], result4[4], result4[5])

// 5. 强者胜弱者（高分胜低分）
// winnerElo=1200, loserElo=1000
// expectedWinner = 1/(1+10^((1000-1200)/400)) = 1/(1+10^(-0.5)) = 0.759
// winnerPairDelta = 32 * (1-0.759) = 7.71
// winnerDelta = (7.71*3)/3 = 7.71 → 8 (四舍五入)
// rawLoserLoss = 32 * (0-0.759) = -24.29 (each)
// totalRawLoss = -72.87
// each loser: -7.71 * (24.29/72.87) = -2.57 → -3
console.log('\n--- 强者胜弱者（1200 vs 3×1000）---')
const result5 = calculateEloChanges([1200, 1000, 1000, 1000])
assertEqual(result5, [8, -3, -3, -3], '强者胜弱者，胜者+8，败者各-3')
assertPositive('胜者 delta > 0', result5[0])
assertNegative('所有败者 delta < 0', result5[1], result5[2], result5[3])
// 强者胜弱者的胜者加分应小于同分局的胜者加分
if (result5[0] < result3[0]) {
  console.log('  ✓ 强者胜弱者加分（8）< 同分局胜者加分（16）')
  passed++
} else {
  console.log(`  ✗ 强者胜弱者加分（${result5[0]}）应小于同分局胜者加分（${result3[0]}）`)
  failed++
}

// 6. 弱者爆冷（低分胜高分）
// winnerElo=900, loserElo=1200
// expectedWinner = 1/(1+10^((1200-900)/400)) = 1/(1+10^(0.75)) = 0.151
// winnerPairDelta = 32 * (1-0.151) = 27.17
// winnerDelta = (27.17*3)/3 = 27.17 → 27 (四舍五入)
// rawLoserLoss = 32 * (0-0.151) = -4.83 (each)
// totalRawLoss = -14.49
// each loser: -27.17 * (4.83/14.49) = -9.06 → -9
console.log('\n--- 弱者爆冷（900 vs 3×1200）---')
const result6 = calculateEloChanges([900, 1200, 1200, 1200])
assertEqual(result6, [27, -9, -9, -9], '弱者爆冷，胜者+27，败者各-9')
assertPositive('胜者 delta > 0', result6[0])
assertNegative('所有败者 delta < 0', result6[1], result6[2], result6[3])
// 弱者爆冷的胜者加分应明显高于同分局
if (result6[0] > result3[0]) {
  console.log(`  ✓ 弱者爆冷加分（27）> 同分局胜者加分（16）`)
  passed++
} else {
  console.log(`  ✗ 弱者爆冷加分（${result6[0]}）应大于同分局胜者加分（${result3[0]}）`)
  failed++
}

// 7. 验证所有测试的 ELO 总和接近 0
console.log('\n--- ELO 总和验证 ---')
assertSumCloseToZero('2人同分总和接近 0', result1)
assertSumCloseToZero('3人同分总和接近 0', result2)
assertSumCloseToZero('4人同分总和接近 0', result3)
assertSumCloseToZero('6人同分总和接近 0', result4)
assertSumCloseToZero('强者胜弱者总和接近 0', result5)
assertSumCloseToZero('弱者爆冷总和接近 0', result6)

// ===== 汇总 =====
console.log(`\n========================`)
console.log(`通过: ${passed}, 失败: ${failed}, 总计: ${passed + failed}`)
if (failed > 0) {
  process.exit(1)
}
