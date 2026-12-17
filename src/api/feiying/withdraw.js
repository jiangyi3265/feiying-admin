import request from '@/utils/request'

// 查询提现申请列表
export function listWithdraw(query) {
  return request({
    url: '/feiying/withdraw/list',
    method: 'get',
    params: query
  })
}

// 查询提现申请详细
export function getWithdraw(withdrawId) {
  return request({
    url: '/feiying/withdraw/' + withdrawId,
    method: 'get'
  })
}

// 新增提现申请
export function addWithdraw(data) {
  return request({
    url: '/feiying/withdraw',
    method: 'post',
    data: data
  })
}

// 修改提现申请
export function updateWithdraw(data) {
  return request({
    url: '/feiying/withdraw',
    method: 'put',
    data: data
  })
}

// 删除提现申请
export function delWithdraw(withdrawId) {
  return request({
    url: '/feiying/withdraw/' + withdrawId,
    method: 'delete'
  })
}
