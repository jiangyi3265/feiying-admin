// Date arithmetic is deliberately independent of the operator computer's timezone.
const DAY = 86400000
function stamp(value) {
  const text = String(value || '').replace('T', ' ').slice(0, 19)
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(text)) throw new Error('请先填写作为模板的出发、结束和报名截止时间')
  const time = Date.parse(text.replace(' ', 'T') + 'Z')
  if (!Number.isFinite(time) || format(time) !== text) throw new Error('团期时间无效')
  return time
}
function format(value) { return new Date(value).toISOString().slice(0, 19).replace('T', ' ') }
function calendar(year, month, day) {
  const time = Date.UTC(year, month - 1, day), date = new Date(time)
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) throw new Error('日期不存在，请检查月份和天数')
  return time
}
export function validatePeriods(rows, now = Date.now()) {
  const seen = new Set()
  if (!rows.length || rows.length > 104) throw new Error('每次请安排 1–104 期')
  for (const [i, row] of rows.entries()) {
    const start = stamp(row.start_at), end = stamp(row.end_at), deadline = stamp(row.deadline)
    if (end <= start || deadline > start) throw new Error(`第 ${i + 1} 期：结束须晚于出发，报名截止不得晚于出发`)
    if (deadline - 8 * 3600000 <= now) throw new Error(`第 ${i + 1} 期报名截止已过，请调整日期或从列表移除`)
    if (seen.has(start)) throw new Error(`第 ${i + 1} 期出发时间重复`)
    seen.add(start)
  }
  return rows
}
export function periodsFromText(text, template, now = Date.now(), existingDates = new Set()) {
  const start = stamp(template.start_at), end = stamp(template.end_at), deadline = stamp(template.deadline)
  if (end <= start || deadline > start) throw new Error('请先检查模板的结束时间和报名截止时间')
  const lines = String(text || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean)
  const rows = lines.map((line, i) => {
    const m = line.match(/^(\d{4})[年\/-](\d{1,2})[月\/-](\d{1,2})日?\s*(?:—|–|~|～|至|到|-)\s*(?:(\d{4})[年\/-])?(?:(\d{1,2})[月\/-])?(\d{1,2})日?$/)
    if (!m) throw new Error(`第 ${i + 1} 行无法识别，请按“2026年11月13日–11月15日”填写，每行一期，不附说明`)
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]), em = Number(m[5] || mo), ed = Number(m[6])
    const ey = Number(m[4] || (em < mo ? y + 1 : y))
    const a = calendar(y, mo, d), b = calendar(ey, em, ed)
    if (b < a || b - a > 366 * DAY) throw new Error(`第 ${i + 1} 行的起止日期不正确`)
    const next = a + (start % DAY)
    return { start_at: format(next), end_at: format(b + (end % DAY)), deadline: format(next - (start - deadline)) }
  })
  // Forecasts describe days, not times. Match the server's forecast calendar.
  const fresh = new Map()
  for (const row of rows) {
    const day = row.start_at.slice(0, 10)
    if (existingDates.has(day)) continue
    const previous = fresh.get(day)
    if (previous && previous.end_at !== row.end_at) throw new Error(day + ' 写了两个结束日期，请保留正确的一行')
    fresh.set(day, row)
  }
  if (rows.length && !fresh.size) return []
  return validatePeriods([...fresh.values()], now)
}
export function weeklyPeriods(template, count, now = Date.now()) {
  if (!Number.isInteger(count) || count < 1 || count > 104) throw new Error('每次请安排 1–104 期')
  return validatePeriods(Array.from({ length: count }, (_, i) => Object.fromEntries(['start_at', 'end_at', 'deadline'].map(k => [k, format(stamp(template[k]) + i * 7 * DAY)]))), now)
}
