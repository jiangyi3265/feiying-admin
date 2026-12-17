// Shared with the mini-program: migrate presentation fields without discarding text.
const key = value => String(value || '').replace(/\s+/g, '')
const dayOnly = /^(?:D(?:AY)?\s*\d+|第\s*\d+\s*天)$/i
const dayPrefix = /^(?:D(?:AY)?\s*\d+|第\s*\d+\s*天)(?:\s*[:：.、|｜\-]\s*|\s+)/i

function textBlocks(text, heading = false) {
  const value = String(text || '').trim()
  if (!value) return []
  if (heading && value.length <= 100) return [{ type: 'heading', text: value }]
  // Old title/guarantee fields can exceed a single rich-text block's limit.
  const result = []
  for (let start = 0; start < value.length;) {
    let end = Math.min(start + 4000, value.length)
    if (end < value.length && /[\uD800-\uDBFF]/.test(value[end - 1])) end--
    result.push({ type: 'text', text: value.slice(start, end) }); start = end
  }
  return result
}
function copyBlocks(blocks, fallback = '') {
  return Array.isArray(blocks) ? blocks.map(block => ({ ...block })) : textBlocks(fallback)
}
function knownText(blocks) {
  return new Set(blocks.filter(block => block.type !== 'image').flatMap(block => [key(block.text), ...String(block.text || '').split(/\r?\n/).map(key)]).filter(Boolean))
}

export function mergeLogistics(blocks, guarantees = []) {
  const result = copyBlocks(blocks)
  for (const item of guarantees) {
    const parts = [item.title, item.description, item.fullDescription].map(value => String(value || '').trim()).filter(Boolean)
    const known = knownText(result)
    // A complete legacy entry may already be present in one text block.
    if (known.has(key(parts.join('\n')))) continue
    for (const [index, text] of parts.entries()) {
      if (known.has(key(text))) continue
      result.push(...textBlocks(text, index === 0 && text === String(item.title || '').trim()))
      known.add(key(text))
    }
  }
  return result
}

export function displayDayTitle(value, label) {
  const title = String(value || '').trim()
  return dayOnly.test(title) || key(title) === key(label) ? '' : title.replace(dayPrefix, '').trim()
}

export function itineraryContent(day, index) {
  return normalizeItineraryDay(day, index).descriptionBlocks
}

export function normalizeItineraryDay(day, index) {
  const originalLabel = String(day.dayLabel || '').trim()
  const original = String(day.title || '').trim()
  const labelIsTitle = !!originalLabel && !dayOnly.test(originalLabel) && (dayOnly.test(original) || key(original) === key(originalLabel))
  const labelTooLong = Array.from(originalLabel).length > 20
  const dayLabel = labelIsTitle || labelTooLong ? `D${index + 1}` : originalLabel || `D${index + 1}`
  const legacyDayTitle = !!original && !displayDayTitle(original, originalLabel)
  const blocks = copyBlocks(day.descriptionBlocks, day.description)
  let title = displayDayTitle(original, dayLabel)
  // Earlier editors allowed route titles in the 20-character day marker. Move
  // them into the restored title field; never truncate an existing route name.
  if (labelIsTitle || (labelTooLong && !title)) title = displayDayTitle(originalLabel, dayLabel)
  else if (labelTooLong && key(originalLabel) !== key(title) && !knownText(blocks).has(key(originalLabel))) blocks.unshift(...textBlocks(originalLabel, true))
  // The simplified editor stored a day-only title and moved its real title into
  // the first heading. Restore that field once, without consuming normal text.
  const firstHeading = blocks[0]?.type === 'heading' ? displayDayTitle(blocks[0].text, dayLabel) : ''
  if (!title && legacyDayTitle && firstHeading && Array.from(firstHeading).length <= 100) title = firstHeading
  if (title && Array.from(title).length > 100) {
    // Historical oversized titles remain intact in the article, never truncated.
    const known = knownText(blocks)
    if (!known.has(key(title)) && !known.has(key(original))) blocks.unshift(...textBlocks(title))
    title = `第${index + 1}天`
  } else if (title && firstHeading && key(firstHeading) === key(title)) {
    blocks.shift()
  }
  // Retain valid day-only legacy records; an explicitly cleared new title stays
  // empty so a later edit cannot resurrect an unrelated article heading.
  if (!title && (legacyDayTitle || day.title == null)) title = `第${index + 1}天`
  return { ...day, dayLabel, title, descriptionBlocks: blocks,
    description: blocks.map(block => block.text || '').filter(Boolean).join('\n'), orderNum: index + 1 }
}

export function normalizeEditorContent(content) {
  return { ...content,
    activity: { ...content.activity, logisticsServicesBlocks: mergeLogistics(content.activity.logisticsServicesBlocks, content.guarantees || []) },
    itineraries: (content.itineraries || []).map(normalizeItineraryDay), guarantees: [] }
}

export function displayDayLabel(label, index) {
  const value = String(label || '').trim()
  const match = /^(?:D(?:AY)?\s*|第\s*)(\d+)(?:\s*天)?$/i.exec(value)
  return match ? `第 ${Number(match[1])} 天` : value || `第 ${index + 1} 天`
}
