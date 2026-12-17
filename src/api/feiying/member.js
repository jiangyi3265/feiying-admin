import request from '@/utils/request'

// 查询会员列表
export function listMember(query) {
  return request({
    url: '/feiying/member/list',
    method: 'get',
    params: query
  })
}

// 查询会员详细
export function getMember(memberId) {
  return request({
    url: '/feiying/member/' + memberId,
    method: 'get'
  })
}

// 新增会员
export function addMember(data) {
  return request({
    url: '/feiying/member',
    method: 'post',
    headers: { repeatSubmit: false }, // 身份资料不写入防重复提交的 sessionStorage
    data: data
  })
}

// 修改会员
export function updateMember(data) {
  return request({
    url: '/feiying/member',
    method: 'put',
    headers: { repeatSubmit: false }, // 身份资料不写入防重复提交的 sessionStorage
    data: data
  })
}

// 删除会员
export function delMember(memberId) {
  return request({
    url: '/feiying/member/' + memberId,
    method: 'delete'
  })
}

export function getInsuranceIdentity(memberId) {
  return request({ url: `/feiying/member/${memberId}/insurance-identity`, method: 'post', headers: { repeatSubmit: false } })
}

export function resetMemberPassword(memberId) {
  return request({ url: `/feiying/member/${memberId}/reset-password`, method: 'post', headers: { repeatSubmit: false } })
}
