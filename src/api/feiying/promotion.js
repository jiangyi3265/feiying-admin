import request from '@/utils/request'

// 查询推广客户列表
export function listPromotion(query) {
  return request({
    url: '/feiying/promotion/list',
    method: 'get',
    params: query
  })
}

// 查询推广客户详细
export function getPromotion(customerId) {
  return request({
    url: '/feiying/promotion/' + customerId,
    method: 'get'
  })
}

// 新增推广客户
export function addPromotion(data) {
  return request({
    url: '/feiying/promotion',
    method: 'post',
    data: data
  })
}

// 修改推广客户
export function updatePromotion(data) {
  return request({
    url: '/feiying/promotion',
    method: 'put',
    data: data
  })
}

// 删除推广客户
export function delPromotion(customerId) {
  return request({
    url: '/feiying/promotion/' + customerId,
    method: 'delete'
  })
}
