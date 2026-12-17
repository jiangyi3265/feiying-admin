import request from '@/utils/request'
export const getStock = id => request({url:`/feiying/shop/stock/${id}`,method:'get'})
export const adjustStock = (id,data) => request({url:`/feiying/shop/stock/${id}`,method:'post',data})
export const listShopOrders = params => request({url:'/feiying/shop/orders',method:'get',params})
export const getShopOrder = id => request({url:`/feiying/shop/orders/${id}`,method:'get'})
export const shipShopOrder = (id,data) => request({url:`/feiying/shop/orders/${id}/ship`,method:'post',data})
export const shopStatuses = {UNPAID:'待付款',PAID:'待发货',SHIPPED:'待收货',COMPLETED:'已完成',CANCELLED:'已取消',REFUND_PENDING:'退款处理中',REFUNDED:'已退款'}
