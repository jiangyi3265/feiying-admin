import request from '@/utils/request'

// 查询改装推荐列表
export function listRecommend(query) {
  return request({
    url: '/feiying/recommend/list',
    method: 'get',
    params: query
  })
}

// 查询改装推荐详细
export function getRecommend(recommendId) {
  return request({
    url: '/feiying/recommend/' + recommendId,
    method: 'get'
  })
}

// 新增改装推荐
export function addRecommend(data) {
  return request({
    url: '/feiying/recommend',
    method: 'post',
    data: data
  })
}

// 修改改装推荐
export function updateRecommend(data) {
  return request({
    url: '/feiying/recommend',
    method: 'put',
    data: data
  })
}

// 删除改装推荐
export function delRecommend(recommendId) {
  return request({
    url: '/feiying/recommend/' + recommendId,
    method: 'delete'
  })
}
