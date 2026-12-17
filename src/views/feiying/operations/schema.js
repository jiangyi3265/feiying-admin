export const tabs = [['trips','团期管理'],['leaders','领队认证'],['proposals','行程审核'],['bookings','团期报名'],['plans','会员套餐'],['stores','合作门店'],['reviews','行程评价'],['payments','付款记录'],['messages','通知记录'],['refunds','退款记录'],['payouts','提现与备用金'],['settlements','团期结算'],['access','资料授权'],['audit','操作记录']]
const field=(key,label,type='text',extra={})=>({key,label,type,...extra})
export const forms = {
  'feature-settings':[field('discover_enabled','发现首页与底部入口开放','switch'),field('activities_enabled','活动路线与团期报名开放','switch'),field('community_enabled','车友广场页面与发布入口开放','switch'),field('mall_enabled','商城开放','switch'),field('withdrawal_enabled','提现开放（含领队备用金申请）','switch')],
  trips:[field('activity_id','关联活动','select',{options:'activities',value:'activity_id',labelKey:'title'}),field('leader_id','负责领队','select',{options:'leaders',value:'member_id',labelKey:'name'}),field('start_at','出发时间','date'),field('end_at','结束时间','date'),field('deadline','报名截止','date'),field('min_people','最低成团人数','number'),field('quota_mode','名额设置','select',{items:[{value:'SHARED',label:'共用总人数上限'},{value:'SPLIT',label:'自驾、拼车分别限额'}]}),field('capacity','共用人数上限','number'),field('drive_capacity','自驾名额（人，0 为不开放）','number'),field('ride_capacity','拼车名额（人，0 为不开放）','number'),field('drive_cents','自驾单人价（元）','money'),field('ride_cents','拼车单人价（元）','money'),field('manual_allowed','允许领队手动成团','switch'),field('settlement_bps','平台费用比例（%）','percent'),field('advance_limit_cents','备用金总额度（元）','money'),field('review_reward_cents','评价奖励（元）','money'),field('referral_coupon_cents','邀请奖励券额（元）','money'),field('referral_cash_cents','邀请券兑换余额（元）','money'),field('coupon_days','奖励券有效天数','number'),field('contract_text','合同说明','textarea'),field('contract_file','合同PDF','file')],
  plans:[field('name','会员套餐名称'),field('price_cents','购买价格（元）','money'),field('valid_days','有效天数','number'),field('lifetime','终身权益','switch'),field('rank_no','会员等级序号','number'),field('consumption_cents','消费升级门槛（元）','money'),field('discount_bps','指定活动实付比例（%）','percent'),field('activity_ids','专享活动ID（英文逗号分隔）'),field('benefits','权益说明','textarea'),field('enabled','启用','switch')],
  stores:[field('name','门店名称'),field('city','城市'),field('address','详细地址'),field('phone','联系电话'),field('benefits','门店权益与适用等级','textarea'),field('enabled','启用','switch')],
  access:[field('user_id','授权账号','select',{options:'users',value:'user_id',labelKey:'user_name'}),field('trip_id','授权团期','select',{options:'trips',value:'id',labelKey:'title'}),field('scope','资料用途','select',{items:[{value:'INSURANCE',label:'保险资料（含身份证）'},{value:'CUSTOMER_SERVICE',label:'客服对接（身份证脱敏）'}]})]
}
export const defaults={trips:{quota_mode:'SHARED',drive_capacity:0,ride_capacity:0,min_people:10,capacity:25,drive_cents:0,ride_cents:0,manual_allowed:false,settlement_bps:0,advance_limit_cents:0,review_reward_cents:0,referral_coupon_cents:0,referral_cash_cents:0,coupon_days:30,contract_text:'',contract_file:'',support:[]},plans:{price_cents:0,valid_days:365,lifetime:false,rank_no:1,consumption_cents:0,discount_bps:10000,activity_ids:'',benefits:'',enabled:false},stores:{phone:'',enabled:false},access:{scope:'CUSTOMER_SERVICE'}}
export const labels={quota_mode:'名额设置',drive_capacity:'自驾名额',ride_capacity:'拼车名额',payment_no:'支付单号',business_id:'业务编号',expires_at:'到期时间',paid_at:'付款时间',push_status:'微信通知状态',attempts:'发送次数',body:'通知内容',id:'编号',trip_id:'团期编号',activity_id:'活动编号',member_id:'会员编号',title:'活动 / 行程',name:'姓名 / 名称',leader_name:'领队',leader_phone:'联系电话',identity_masked:'身份证号',start_at:'出发时间',end_at:'结束时间',deadline:'报名截止',min_people:'成团人数',capacity:'人数上限',drive_cents:'自驾单价',ride_cents:'拼车单价',price_cents:'购买价格',rank_no:'等级序号',status:'状态',booking_no:'报名单号',contact_name:'联系人',people:'人数',mode:'出行方式',total_cents:'实付金额',content:'评价内容',experience_score:'体验评分',service_score:'服务评分',skill_score:'专业评分',visible:'展示',deleted:'已删除',refund_no:'退款单号',amount_cents:'金额',error_message:'处理提示',bill_no:'转账单号',kind:'类型',reason:'原因 / 用途',nick_name:'会员昵称',gross_cents:'报名费收入',platform_cents:'平台费用',advance_cents:'已扣备用金',net_cents:'结算入账',user_name:'授权账号',scope:'资料用途',actor:'操作人',action:'操作',detail:'说明',create_time:'创建时间',city:'城市',address:'地址',phone:'电话',benefits:'权益说明',rating:'综合评分',age:'年龄',experience:'带队经验',rescue_experience:'救援经验',agreement_version:'协议版本',agreement_at:'协议确认时间',enabled:'启用',lifetime:'终身权益',valid_days:'有效天数',consumption_cents:'升级消费门槛',activity_ids:'专享活动',contract_text:'合同说明'}
export const columns={payments:['id','payment_no','member_id','kind','business_id','amount_cents','status','expires_at'],messages:['id','member_id','title','push_status','attempts','error_message','create_time'],trips:['id','title','leader_name','start_at','drive_cents','ride_cents','quota_mode','drive_capacity','ride_capacity','capacity','status'],leaders:['member_id','name','leader_phone','identity_masked','age','experience','rating','status'],proposals:['id','title','leader_name','status','reason'],bookings:['id','title','contact_name','people','mode','total_cents','status'],plans:['id','name','price_cents','rank_no','enabled'],stores:['id','name','city','address','enabled'],reviews:['id','title','experience_score','service_score','skill_score','content','visible','deleted'],refunds:['id','refund_no','amount_cents','status','error_message'],payouts:['id','nick_name','kind','trip_id','amount_cents','status','reason','error_message'],settlements:['trip_id','gross_cents','platform_cents','advance_cents','net_cents'],access:['id','user_name','title','scope'],audit:['actor','action','business_id','detail','create_time']}
export const states={BOOKING:'团期报名',MEMBERSHIP:'会员购买',CREATING:'支付创建待核验',READY:'待微信付款',CLOSED:'已关单',SENT:'已发送',SENDING:'发送中',UNKNOWN:'结果待核验',SKIPPED:'站内消息已保留',OPEN:'招募中',FORMED:'已成团',COMPLETED:'已完成',FAILED:'未完成',UNPAID:'待付款',PAID:'已付款',REFUNDING:'退款中',REFUNDED:'已退款',CANCELLED:'已取消',PENDING:'待审核',APPROVED:'已通过',REJECTED:'已驳回',PROCESSING:'处理中',WAIT_USER_CONFIRM:'待用户确认收款',SUCCESS:'已成功',ADVANCE:'备用金',WITHDRAW:'提现',DRIVE:'自驾',RIDE:'拼车',INSURANCE:'保险资料',CUSTOMER_SERVICE:'客服对接'}

tabs.splice(1,0,['drafts','领队团期申请'],['completions','结束审核'],['refund-requests','退款申请'],['rewards','奖励发放'],['community','车友广场审核'])
forms.trips=forms.trips.filter(f=>!['referral_coupon_cents','referral_cash_cents','coupon_days'].includes(f.key))
forms.trips.push(field('child_age','儿童年龄界限（未满周岁）','number'),field('gather_name','集合点名称'),field('gather_address','集合点详细地址'),field('gather_lat','集合点纬度（GCJ-02）'),field('gather_lng','集合点经度（GCJ-02）'),field('refund_enabled','允许客户申请退款','switch'),field('refund_policy','取消退款规则（报名时展示）','textarea'),field('refund_fee_bps','取消手续费比例（%）','percent'),field('refund_before_hours','出发前多少小时截止退款申请','number'),field('refund_sla_hours','退款申请处理时限（小时）','number'),field('referral_bps','邀请转化佣金比例（%）','percent'),field('referral_fixed_cents','邀请固定佣金（元／单）','money'),field('referral_delay_hours','结束后佣金延迟（小时）','number'),field('review_manual','评价奖励人工审核','switch'),field('review_delay_hours','评价奖励延迟（小时）','number'))
Object.assign(defaults.trips,{child_age:12,child_bps:5000,refund_enabled:false,refund_policy:'',refund_fee_bps:0,refund_before_hours:0,refund_sla_hours:24,referral_bps:100,referral_fixed_cents:0,referral_delay_hours:0,review_manual:false,review_delay_hours:0})
forms['withdraw-settings']=[field('processing_hours','提现处理时限（小时）','number')]
Object.assign(columns,{drafts:['id','title','leader_name','status','reason','trip_id'],completions:['id','trip_id','title','location_name','status','reason','create_time'],'refund-requests':['id','booking_no','contact_name','amount_cents','fee_cents','status','due_at','reason'],rewards:['id','member_id','booking_id','kind','amount_cents','status','due_at','reason'],community:['id','nick_name','parent_id','content','status','reason','create_time']})
Object.assign(labels,{location_name:'集散地',latitude:'纬度',longitude:'经度',note:'备注',fee_cents:'取消手续费',due_at:'约定处理／发放时间',review_reason:'审核意见',booking_id:'报名编号',parent_id:'回复帖子编号',accepted_at:'领队确认接团时间',reviewed_at:'审核时间'})
Object.assign(states,{REVIEW:'等待奖励审核',HIDDEN:'已隐藏',DELETED:'用户已删除',REFERRAL:'邀请佣金',REVIEW_REWARD:'评价奖励',SUPERSEDED:'已转未成团全额退款'})

tabs.splice(8,0,['offers','商城限时优惠'],['shop-refunds','商城退款申请'],['gifts','会员礼包发放'])
forms.offers=[field('product_id','优惠商品','select',{options:'products',value:'product_id',labelKey:'title'}),field('name','优惠名称'),field('price_cents','活动单价（元）','money'),field('starts_at','开始时间','date'),field('ends_at','结束时间','date'),field('enabled','启用','switch')]
defaults.offers={price_cents:0,enabled:false}
forms.plans.push(field('shop_product_ids','商城专享商品ID（英文逗号分隔）'),field('shop_discount_bps','商城指定商品实付比例（%）','percent'),field('gift_text','等级礼包内容（每等级领取一次）','textarea'))
Object.assign(defaults.plans,{shop_product_ids:'',shop_discount_bps:10000,gift_text:''})
Object.assign(columns,{offers:['id','title','name','price_cents','starts_at','ends_at','enabled'],'shop-refunds':['id','order_id','amount_cents','status','reason','audit_remark'],gifts:['id','member_id','name','gift_text','recipient','phone','address','status','remark']})
Object.assign(labels,{order_id:'商城订单编号',audit_remark:'审核意见',gift_text:'礼包内容',recipient:'收件人',remark:'发放备注',starts_at:'优惠开始',ends_at:'优惠结束'})
Object.assign(states,{REQUESTED:'待审核',FULFILLED:'已发放',SHOP:'商城订单'})

columns.trips.push('accepted_at')
columns.community.splice(2,0,'activity_id')

// 首页内容独立维护，关闭后立即从用户端隐藏。
tabs.push(['discovery','首页内容'])
forms.discovery=[field('kind','展示位置','select',{items:[{value:'BANNER',label:'首页轮播'},{value:'RECAP',label:'精彩回顾'}]}),field('title','展示标题'),field('image','封面图片','image'),field('activity_id','关联活动','select',{options:'activities',value:'activity_id',labelKey:'title'}),field('order_num','显示顺序','number'),field('enabled','启用','switch')]
defaults.discovery={kind:'BANNER',title:'',image:'',order_num:0,enabled:false}
columns.discovery=['id','kind','title','activity_id','order_num','enabled']
Object.assign(labels,{order_num:'顺序',image:'封面'})
Object.assign(states,{BANNER:'首页轮播',RECAP:'精彩回顾'})

forms.trips.push(field('cancel_enabled','允许独立取消报名','switch'),field('cancel_before_hours','取消截止（出发前小时）','number'))
Object.assign(defaults.trips,{cancel_enabled:false,cancel_before_hours:48})
Object.assign(labels,{cancel_enabled:'允许独立取消',cancel_before_hours:'取消截止（出发前小时）'})

forms.stores.splice(4,0,field('image','门店封面','image'),field('opening_hours','营业时间'),field('longitude','经度（高德 GCJ-02）'),field('latitude','纬度（高德 GCJ-02）'),field('service_product_ids','服务商品编号（英文逗号分隔）'))

// Legacy registrations retain their own approval workflow and original paid amount.
tabs.splice(tabs.findIndex(t=>t[0]==='refund-requests')+1,0,['signup-refunds','活动报名退款']);
columns['signup-refunds']=['id','signup_no','title','contact_name','amount_cents','status','reason','review_reason','create_time'];
Object.assign(labels,{signup_no:'活动报名单号',signup_status:'报名状态',review_reason:'审核说明'});
Object.assign(states,{SIGNUP:'活动报名',SHOP:'商城订单'});

export const calendarRefundPolicy='【退订活动】按北京时间自然日和成功取消报名时间计算，以订单实付金额为基数。活动不成行全额退款；出发前3天及更早取消不扣费；前2天扣40%；前1天扣60%；出发当天因个人原因退出或未按时到达集合地点不退费。例：9月10日出发，9月7日及之前全退，9月8日退60%，9月9日退40%，9月10日不退。改期按上述退出规则结算，重新报名另行办理。因生病、受伤、交通延误、证件丢失、工作、亲友等个人或第三方原因无法出行，按上述规则扣费。成功取消后再申请退款，扣费档位不随申请时间变化。'
forms.trips.push(field('refund_fee_mode','退款计费方式','select',{items:[{value:'CALENDAR_DAYS_V1',label:'按自然日分档（0% / 40% / 60% / 100%）'},{value:'FIXED',label:'固定扣费比例'}]}))
Object.assign(defaults.trips,{refund_fee_mode:'CALENDAR_DAYS_V1',cancel_enabled:true,refund_enabled:true,cancel_before_hours:0,refund_before_hours:0,refund_policy:calendarRefundPolicy})
