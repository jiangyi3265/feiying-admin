import request from '@/utils/request'

// 查询越野装备列表
export function listProduct(query) {
  return request({
    url: '/feiying/product/list',
    method: 'get',
    params: query
  })
}

// 查询越野装备详细
export function getProduct(productId) {
  return request({
    url: '/feiying/product/' + productId,
    method: 'get'
  })
}

// 新增越野装备
export function addProduct(data) {
  return request({
    url: '/feiying/product',
    method: 'post',
    data: data
  })
}

// 修改越野装备
export function updateProduct(data) {
  return request({
    url: '/feiying/product',
    method: 'put',
    data: data
  })
}

// 删除越野装备
export function delProduct(productId) {
  return request({
    url: '/feiying/product/' + productId,
    method: 'delete'
  })
}
