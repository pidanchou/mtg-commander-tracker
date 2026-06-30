/**
 * ELO 算法测试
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

// ===== 测试用例 =====

// 1. 4人同分（ELO 均为 1000）
// A(1st) vs B(2nd): +16, -16
// A vs C(3rd): +16, -16
// A vs D(4th): +16, -16
// B vs C: +16, -16
// B vs D: +16, -16
// C vs D: +16, -16
// A: (16+16+16)/3 = 16
// B: (-16+16+16)/3 = 5.33 → 5
// C: (-16-16+16)/3 = -5.33 → -5
// D: (-16-16-16)/3 = -16
console.log('\n--- 4人同分（ELO 均为 1000）---')
assertEqual(
  calculateEloChanges([1000, 1000, 1000, 1000]),
  [16, 5, -5, -16],
  '4人同分，第1名+16，第2名+5，第3名-5，第4名-16'
)

// 2. 3人同分
// A(1st) vs B(2nd): +16, -16
// A vs C(3rd): +16, -16
// B vs C: +16, -16
// A: (16+16)/2 = 16
// B: (-16+16)/2 = 0
// C: (-16-16)/2 = -16
console.log('\n--- 3人同分（ELO 均为 1000）---')
assertEqual(
  calculateEloChanges([1000, 1000, 1000]),
  [16, 0, -16],
  '3人同分，第1名+16，第2名0，第3名-16'
)

// 3. 2人对局（标准 ELO）
// expected = 1/(1+10^((1000-1000)/400)) = 0.5
// change = 32 * (1 - 0.5) = 16
console.log('\n--- 2人对局（标准 ELO）---')
assertEqual(
  calculateEloChanges([1000, 1000]),
  [16, -16],
  '2人同分，胜者+16，败者-16'
)

// 4. 强弱悬殊（高分 vs 低分）
// expected = 1/(1+10^((800-1200)/400)) = 1/(1+10^(-1)) = 0.909
// 高分赢: 32 * (1 - 0.909) = 2.9 → 3
// 低分输: 32 * (0 - 0.091) = -2.9 → -3
console.log('\n--- 强弱悬殊 ---')
const result4 = calculateEloChanges([1200, 800])
assertEqual(
  result4,
  [3, -3],
  `1200 vs 800，高分胜+3，低分败-3（实际: [${result4.join(', ')}]）`
)

// 5. 4人不同分
// A(1st, 1200), B(2nd, 1100), C(3rd, 1000), D(4th, 900)
console.log('\n--- 4人不同分 ---')
const result5 = calculateEloChanges([1200, 1100, 1000, 900])
console.log(`  结果: [${result5.join(', ')}]`)
console.log('  (验证 ELO 总和变化是否为 0)')
const sum5 = result5.reduce((a, b) => a + b, 0)
if (sum5 === 0) {
  console.log('  ✓ ELO 总和变化为 0')
  passed++
} else {
  console.log(`  ✗ ELO 总和变化不为 0: ${sum5}`)
  failed++
}

// 6. 4人同分但排名不同（验证对称性）
// 如果 A(1st),B(2nd),C(3rd),D(4th) 的变化是 [a,b,c,d]
// 那么 D(1st),C(2nd),B(3rd),A(4th) 的变化应该是 [-d,-c,-b,-a]
console.log('\n--- 4人同分对称性验证 ---')
const result6a = calculateEloChanges([1000, 1000, 1000, 1000])
// 反转排名顺序：D(1st), C(2nd), B(3rd), A(4th)
const result6b = calculateEloChanges([1000, 1000, 1000, 1000])
// result6a = [16, 5, -5, -16] 对应 A(1st),B(2nd),C(3rd),D(4th)
// 如果 D(1st),C(2nd),B(3rd),A(4th)，结果应为 [16, 5, -5, -16]（因为同分，ELO 变化只取决于排名）
// 但更准确的对称性验证：A 第1 vs A 第4 的变化应互为相反数
const symmetric =
  result6a[0] === -result6a[3] && // 第1名 vs 第4名
  result6a[1] === -result6a[2]    // 第2名 vs 第3名
if (symmetric) {
  console.log('  ✓ ELO 变化对称（第1与第4相反，第2与第3相反）')
  passed++
} else {
  console.log('  ✗ ELO 变化不对称')
  console.log(`    结果: [${result6a.join(', ')}]`)
  failed++
}

// ===== 汇总 =====
console.log(`\n========================`)
console.log(`通过: ${passed}, 失败: ${failed}, 总计: ${passed + failed}`)
if (failed > 0) {
  process.exit(1)
}
