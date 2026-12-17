import request from '@/utils/request'
const path = activityId => `/feiying/activity/${activityId}/footprints`
export const listFootprints = (id, params) => request({ url: path(id), method: 'get', params })
export const createFootprint = (id, data) => request({ url: path(id), method: 'post', data })
export const updateFootprint = (id, entry, data) => request({ url: `${path(id)}/${entry}`, method: 'put', data })
export const deleteFootprint = (id, entry, version) => request({ url: `${path(id)}/${entry}`, method: 'delete', params: { version } })
