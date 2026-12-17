import request from '@/utils/request'

// 查询种草内容列表
export function listStory(query) {
  return request({
    url: '/feiying/story/list',
    method: 'get',
    params: query
  })
}

// 查询种草内容详细
export function getStory(storyId) {
  return request({
    url: '/feiying/story/' + storyId,
    method: 'get'
  })
}

// 新增种草内容
export function addStory(data) {
  return request({
    url: '/feiying/story',
    method: 'post',
    data: data
  })
}

// 修改种草内容
export function updateStory(data) {
  return request({
    url: '/feiying/story',
    method: 'put',
    data: data
  })
}

// 删除种草内容
export function delStory(storyId) {
  return request({
    url: '/feiying/story/' + storyId,
    method: 'delete'
  })
}
