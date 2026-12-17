import hasRole from './permission/hasRole'
import hasPermi from './permission/hasPermi'
import copyText from './common/copyText'
import mobileCards from './common/mobileCards'

export default function directive(app){
  app.directive('hasRole', hasRole)
  app.directive('hasPermi', hasPermi)
  app.directive('copyText', copyText)
  // 手机上把列表表格排成记录卡片，桌面端不受影响
  app.directive('mobileCards', mobileCards)
}