import request from '@/utils/request'

export const listServerDrafts = () => request({ url: '/feiying/activity/drafts' })
export const getServerDraft = (id, backgroundSession = false) => request({ url: `/feiying/activity/drafts/${id}`, backgroundSession })
export const compareServerDraft = (id, version) => request({ url: `/feiying/activity/drafts/${id}/compare`, params: { version } })
export const reconcileServerDraft = (id, data) => request({ url: `/feiying/activity/drafts/${id}/reconcile`, method: 'post', data })
export const saveServerDraft = data => request({ url: '/feiying/activity/drafts', method: 'put', data, backgroundSession: true, headers: { repeatSubmit: false } })
export const deleteServerDraft = (id, version) => request({ url: `/feiying/activity/drafts/${id}`, method: 'delete', params: { version } })
export const publishServerDraft = (id, version) => request({ url: `/feiying/activity/drafts/${id}/publish`, method: 'post', data: { version }, backgroundSession: true, headers: { repeatSubmit: false } })
export const publishDraftContent = (id, version) => request({ url: `/feiying/activity/drafts/${id}/publish-content`, method: 'post', data: { version }, backgroundSession: true, headers: { repeatSubmit: false } })
export const getActivityEditor = id => request({ url: `/feiying/activity/editor/${id}` })
export const unpublishActivity = id => request({ url: `/feiying/activity/${id}/unpublish`, method: 'post' })


// 查询越野活动列表
export function listActivity(query) {
  return request({
    url: '/feiying/activity/list',
    method: 'get',
    params: query
  })
}

// 查询越野活动详细
export function getActivity(activityId) {
  return request({
    url: '/feiying/activity/' + activityId,
    method: 'get'
  })
}

// 新增越野活动
export function addActivity(data) {
  return request({
    url: '/feiying/activity',
    method: 'post',
    data: data
  })
}

// 修改越野活动
export function updateActivity(data) {
  return request({
    url: '/feiying/activity',
    method: 'put',
    data: data
  })
}

// 删除越野活动
export function delActivity(activityId) {
  return request({
    url: '/feiying/activity/' + activityId,
    method: 'delete'
  })
}

// 查询活动行程列表
export function listItinerary(query) {
  return request({
    url: '/feiying/activity/itinerary/list',
    method: 'get',
    params: query
  })
}

// 新增活动行程
export function addItinerary(data) {
  return request({
    url: '/feiying/activity/itinerary',
    method: 'post',
    data: data
  })
}

// 修改活动行程
export function updateItinerary(data) {
  return request({
    url: '/feiying/activity/itinerary',
    method: 'put',
    data: data
  })
}

// 删除活动行程
export function delItinerary(itineraryId) {
  return request({
    url: '/feiying/activity/itinerary/' + itineraryId,
    method: 'delete'
  })
}

// 查询活动保障列表
export function listGuarantee(query) {
  return request({
    url: '/feiying/activity/guarantee/list',
    method: 'get',
    params: query
  })
}

// 新增活动保障
export function addGuarantee(data) {
  return request({
    url: '/feiying/activity/guarantee',
    method: 'post',
    data: data
  })
}

// 修改活动保障
export function updateGuarantee(data) {
  return request({
    url: '/feiying/activity/guarantee',
    method: 'put',
    data: data
  })
}

// 删除活动保障
export function delGuarantee(guaranteeId) {
  return request({
    url: '/feiying/activity/guarantee/' + guaranteeId,
    method: 'delete'
  })
}
