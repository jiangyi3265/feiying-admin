/**
 * v-mobile-cards：手机上把 el-table 的每一行排成一条可读、可操作的记录。
 *
 * 桌面端什么都不改；只在窄屏（见 responsive.scss 里 [data-fy-mcards] 的媒体查询）生效。
 * 这里只负责两件事，排版全部交给 CSS：
 *   1. 把表头文字写到对应单元格的 data-label 上，卡片里才能显示"联系人：张三"。
 *   2. 标出勾选列和操作列，CSS 据此把勾选列藏起来、把操作列放到记录底部。
 *
 * 列的手机端优先级由页面自己用 el-table-column 的 class-name 声明：
 *   m-title   记录标题（大字、不带标签）
 *   m-status  状态标签，放在标题右侧
 *   m-thumb   缩略图，放在标题左侧
 *   m-hide    手机上不显示（ID、排序号这类桌面才需要的列）
 * 不声明的列按"标签：值"逐行显示，所以不加任何标注也能用。
 *
 * el-table 的行是它自己异步渲染的，数据刷新、翻页、排序都会重建 tbody，
 * 所以用 MutationObserver 盯着表体，变化后在下一帧重新打标签。
 */

const ROLE_SELECT = 'select'
const ROLE_ACTIONS = 'actions'

function headerCells(table) {
  // 多级表头取最后一行，才和表体的列一一对应
  const rows = table.querySelectorAll('.el-table__header-wrapper thead tr')
  const last = rows[rows.length - 1]
  return last ? Array.from(last.children) : []
}

function roleOf(th, td) {
  if (td.classList.contains('el-table-column--selection') || th?.classList.contains('el-table-column--selection')) {
    return ROLE_SELECT
  }
  // 若依约定操作列带 small-padding fixed-width；表头叫"操作"的也算
  if (td.classList.contains('fixed-width') || (th && th.innerText.trim() === '操作')) {
    return ROLE_ACTIONS
  }
  return ''
}

/** 有这些元素就不算空：图片、表单控件、按钮、标签等本身就是内容 */
const CONTENT = 'img, input, textarea, select, button, a, video, .el-tag, .el-switch, .el-image, .fy-media-thumb__slot'

function isEmpty(td) {
  return !td.querySelector(CONTENT) && td.textContent.trim() === ''
}

function label(table) {
  const headers = headerCells(table)
  if (!headers.length) return
  const rows = table.querySelectorAll('.el-table__body-wrapper tbody > tr.el-table__row')
  rows.forEach(row => {
    Array.from(row.children).forEach((td, index) => {
      const th = headers[index]
      const text = th ? th.innerText.trim() : ''
      if (td.dataset.label !== text) td.dataset.label = text
      const role = roleOf(th, td)
      if (role) td.dataset.mRole = role
      else if (td.dataset.mRole) delete td.dataset.mRole
      // 空字段在卡片里只会留下一个孤零零的标签；没有操作权限时操作列也会是空的
      if (isEmpty(td)) td.dataset.mEmpty = ''
      else if ('mEmpty' in td.dataset) delete td.dataset.mEmpty
    })
  })
}

function attach(el) {
  // 用 data 属性而不是 class：el-table 根元素的 class 是 Vue 响应式绑定的，
  // 组件每次重新渲染都会把手动 classList.add 的类冲掉；Vue 不管理的 data 属性则会保留
  el.dataset.fyMcards = ''
  let frame = 0
  const schedule = () => {
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      label(el)
    })
  }
  const observer = new MutationObserver(schedule)
  // characterData：同一行只改文字（例如状态由"待付款"变"已完成"）时也要重新判断空值
  observer.observe(el, { childList: true, subtree: true, characterData: true })
  el.__fyMobileCards = { observer, cancel: () => frame && cancelAnimationFrame(frame) }
  schedule()
}

export default {
  mounted(el) {
    attach(el)
  },
  beforeUnmount(el) {
    const state = el.__fyMobileCards
    if (!state) return
    state.observer.disconnect()
    state.cancel()
    delete el.__fyMobileCards
  }
}
