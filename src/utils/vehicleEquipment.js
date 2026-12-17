import catalog from './vehicle-equipment.json'

export const equipmentGroups = catalog
export const requiredEquipment = catalog.filter(group => group.required)
export const optionalEquipment = catalog.filter(group => !group.required)
const aliases = { '护板': '护板：有', '辅助灯': '辅助灯光：有', '救援绳': '救援绳：有' }
export function normalizeEquipment(values) {
  return [...new Set(values.filter(Boolean).map(value => aliases[value] || value))]
}
export function equipmentComplete(values) {
  return requiredEquipment.every(group => group.options.filter(option => values.includes(option.value)).length === 1)
}
