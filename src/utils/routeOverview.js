/** Explicit day labels delimit days; following lines belong to the same day. */
export function parseRouteOverview(value) {
  const lines = String(value || '').replace(/\r\n?/g, '\n')
    .replace(/[|｜;；]\s*(?=(?:DAY\s*\d+|D\s*\d+|第\s*\d+\s*天)(?:\s|[:：|｜、.\-]|$))/gi, '\n')
    .split('\n').map(line => line.trim())
  const rows = []
  for (const line of lines) {
    const match = /^(?:DAY\s*(\d+)|D\s*(\d+)|第\s*(\d+)\s*天)(?=\s|[:：|｜、.\-]|$)\s*[:：|｜、.\-]?\s*(.*)$/i.exec(line)
    const previous = rows[rows.length - 1]
    if (match) rows.push({ day: `D${Number(match[1] || match[2] || match[3])}`, summary: match[4] })
    else if (previous?.day) previous.summary += `\n${line}`
    else if (line) rows.push({ day: '', summary: line })
  }
  return rows.map(row => ({ ...row, summary: row.summary.trim() }))
}

export function serializeRouteOverview(rows) {
  return rows.map((row, index) => `D${index + 1}｜${row.summary.replace(/\r\n?/g, '\n').trim()}`).join('\n')
}
