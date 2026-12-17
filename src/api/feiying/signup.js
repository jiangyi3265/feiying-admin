import request from '@/utils/request'

export const previewAdminRefund = id => request({ url: `/feiying/signup/trip-bookings/${id}/admin-refund`, method: 'get' })
export const submitAdminRefund = (id, data) => request({ url: `/feiying/signup/trip-bookings/${id}/admin-refund`, method: 'post', data, headers: { repeatSubmit: false } })

export function listSignupActivities(params) {
  return request({ url: '/feiying/signup/activities', method: 'get', params })
}

export function listTripSignups(tripId, params) {
  return request({ url: `/feiying/signup/trips/${tripId}/bookings`, method: 'get', params })
}

export function getSignupInsurance(signupId) {
  return request({ url: `/feiying/signup/${signupId}/insurance-identities`, method: 'post', headers: { repeatSubmit: false } })
}

// 查询活动报名列表
export function listSignup(query) {
  return request({
    url: '/feiying/signup/list',
    method: 'get',
    params: query
  })
}

// 查询活动报名详细
export function getSignup(signupId) {
  return request({
    url: '/feiying/signup/' + signupId,
    method: 'get'
  })
}

// 新增活动报名
export function addSignup(data) {
  return request({
    url: '/feiying/signup',
    method: 'post',
    data: data
  })
}

// 修改活动报名
export function updateSignup(data) {
  return request({
    url: '/feiying/signup',
    method: 'put',
    data: data
  })
}

// 删除活动报名
export function delSignup(signupId) {
  return request({
    url: '/feiying/signup/' + signupId,
    method: 'delete'
  })
}
