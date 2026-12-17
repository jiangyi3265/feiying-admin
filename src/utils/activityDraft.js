// Emergency browser backups are account-scoped. Durable drafts use the separate server API.
export const ACTIVITY_DRAFT_PREFIX = 'feiying:activity-draft:v1:'
export const activityDraftFields = [
  'title', 'image', 'galleryImages', 'video', 'category', 'dateText', 'scheduleText',
  'durationText', 'location', 'gatherPlace', 'endPlace', 'waypoints', 'routeText',
  'price', 'rating', 'commentCount', 'recruitStatus', 'capacity', 'isFeatured',
  'intro', 'introBlocks', 'vehicleRequirementsBlocks', 'logisticsServicesBlocks',
  'feeIncludesBlocks', 'feeExcludesBlocks', 'officialArticleUrl', 'guideQrImage',
  'riskNotice', 'orderNum', 'status', 'remark'
]
export const tripDraftFields = [
  'leader_id', 'drive_price', 'ride_price', 'quota_mode', 'drive_capacity',
  'ride_capacity', 'capacity', 'min_people', 'manual_allowed', 'child_age',
  'child_bps', 'start_at', 'end_at', 'deadline', 'gather_name', 'gather_address',
  'gather_lat', 'gather_lng', 'cancel_enabled', 'cancel_before_hours',
  'refund_fee_mode', 'refund_enabled', 'refund_before_hours', 'refund_sla_hours', 'refund_fee_bps',
  'refund_policy', 'contract_file', 'contract_text', 'support'
]
export function draftChanges(current, baseline, fields) {
  const changes = {}
  for (const field of fields) {
    if (JSON.stringify(current[field]) !== JSON.stringify(baseline[field])) {
      changes[field] = current[field] === undefined ? null : JSON.parse(JSON.stringify(current[field]))
    }
  }
  return changes
}
export function applyDraftChanges(current, changes, fields) {
  const next = { ...current }
  for (const field of fields) {
    if (Object.hasOwn(changes || {}, field)) next[field] = changes[field]
  }
  return next
}
const accountPrefix = owner => `${ACTIVITY_DRAFT_PREFIX}${encodeURIComponent(String(owner))}:`
export function writeActivityDraft(storage, owner, draft) {
  if (!owner || !draft.id) throw new Error('无法确认草稿所属账号')
  const value = { ...draft, owner: String(owner), version: 1 }
  storage.setItem(accountPrefix(owner) + draft.id, JSON.stringify(value))
  return value
}
export function listActivityDrafts(storage, owner) {
  if (!owner) return []
  const prefix = accountPrefix(owner), drafts = []
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index)
    if (!key?.startsWith(prefix)) continue
    try {
      const draft = JSON.parse(storage.getItem(key))
      if (draft?.version === 1 && draft.owner === String(owner) && typeof draft.id === 'string'
        && key === prefix + draft.id && draft.changes && typeof draft.changes === 'object') drafts.push(draft)
    } catch { /* A corrupt entry must not prevent other drafts from being recovered. */ }
  }
  return drafts.sort((a, b) => b.updatedAt - a.updatedAt)
}
export function removeActivityDraft(storage, owner, id) {
  storage.removeItem(accountPrefix(owner) + id)
}
