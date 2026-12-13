export const blueprints = {
  plant: '绿意盆栽',
  coffee: '晨光咖啡',
  camera: '复古相机',
  windmill: '风车磨坊',
  cabin: '林间木屋',
  rocket: '复古火箭',
  lighthouse: '蔚蓝灯塔',
  factory: '红砖工坊',
  monument: '纪元方尖碑',
  pyramid: '黄沙金字塔',
  robot: '复古机甲',
  castle: '灰岩城堡',
  treehouse: '林间树屋',
  greenhouse: '玻璃温室',
  clocktower: '钟楼',
  bridge: '石拱桥',
  observatory: '山顶天文台',
  library: '旧图书馆',
  bakery: '街角面包房',
  bookshop: '旧书店',
  postoffice: '邮政所',
  firestation: '消防站',
  watertower: '水塔',
  station: '火车站',
  theater: '剧院',
  museum: '博物馆',
  hospital: '医院',
  school: '学校',
  chapel: '教堂',
  temple: '寺庙',
  carousel: '旋转木马',
  pier: '码头',
  fountain: '喷泉',
  market: '集市',
  stadium: '体育馆'
}

export const build = {
  blocksCount: (p: number, t: number) => `${p} / ${t} 块`,
  polaroidBtn: '纪念相纸',
  galleryBtn: '图鉴',
  rotCcw: '逆时针旋转 90°',
  rotCw: '顺时针旋转 90°',
  nextTargetPrompt: (name: string) => `下一个建造目标：${name}`,
  /** F2：全部蓝图落成后的显式完成态 */
  allDoneBadge: '已全部落成',
  allDoneHint: (total: number) =>
    `${total} 座蓝图全部落成。打卡仍会记录在案，但已没有新积木可掉；你可以随时切回任意蓝图重看，或去「展台」重新摆布模型。`,
  startBuildBtn: '开始建造',
  ceremonyTitle: (name: string) => `《${name}》落成！`,
  ceremonySubtitle: (total: number) => `由 ${total} 块自律积木构筑`,
  dedication: '奠基铭言',
  dedicate: '镌刻奠基',
  xray: {
    toggleTooltip: '开启/关闭透视考古探针',
    btn: '透视考古'
  },
  foundationGuide: (name: string) =>
    `虚线框是「${name}」的地基范围。\n回到「今日」完成打卡，积木会一层层落进来。`
}

export const gallery = {
  title: '模型图鉴',
  completed: '已落成',
  inProgress: '建造中',
  locked: '待解锁',
  completePreviousFirst: '请完成上一个积木拼装任务',
  /** 未开始（可建造）时显示总块数，避免 total/total 被读成进度 */
  totalBlocks: (total: number) => `共 ${total} 块`
}

export const polaroid = {
  modalTitle: '建筑落成纪念相纸',
  cardTitle: (name: string) => `《${name}》`,
  cardDetails: (blocks: number, date: string) => `共 ${blocks} 块积木 · 完美落成纪念 · ${date}`,
  savePng: '保存图片',
  copyImage: '复制图片',
  copiedToast: '已复制相纸到剪贴板！',
  copyFailedToast: '复制失败，可点击保存图片',
  builderChronicle: '筑造手账纪事',
  foundationInscription: '奠基石铭言 · FOUNDATION',
  defaultDedication: '每一块积木落下的声音，都是击碎拖延的响指。',
  emptyNotesHint: '整座建筑在专注中悄然落成，每一砖一瓦皆是静水流深。',
  modalTitleBack: '筑造手账相卡 (背面)',
  flipTooltip: '翻转卡片正反面',
  viewFront: '查看相片正面',
  viewBack: '翻转手账背面'
}

export const showcase = {
  title: '展台沙盘',
  countDisplay: (c: number) => `陈列 ${c} 座建筑`,
  autoArrange: '自动排列',
  dragHint: '拖拽建筑摆放 · 右键建筑可旋转或收拢',
  emptyHint: '还没有落成的建筑。去「今日」打卡完成拼搭，建筑会自动陈列在沙盘上。',
  emptySandboxHint: '从右侧「堆场」选一座建筑放上来。',
  goToday: '去今日',
  fullHint: '展台空间已满，部分建筑未能重新排列',
  /** 左抽屉：沙盘列表（D-20261127-127） */
  sandboxTab: '沙盘',
  sandboxName: (n: number) => `沙盘 ${n}`,
  buildingCount: (n: number) => `${n} 座`,
  addSandbox: '新建沙盘',
  addSandboxFull: '最多 4 个沙盘',
  removeSandbox: '删除沙盘',
  removeSandboxConfirmTitle: '删除这个沙盘？',
  removeSandboxConfirmMsg: (name: string) =>
    `删除「${name}」后，上面的建筑会回到堆场，建筑本身不会被删除。`,
  /** 右抽屉：堆场（未陈列建筑） */
  yardTab: '堆场',
  yardEmpty: '落成的建筑都已陈列在当前沙盘。',
  yardElsewhere: '在其他沙盘',
  yardPlace: '陈列',
  yardFull: '当前沙盘已满，先收拢一座建筑。',
  yardPlaced: (name: string) => `「${name}」已陈列`,
  /** 沙盘设计（只选底座颜色） */
  designLabel: '沙盘颜色',
  designs: {
    moss: '苔绿',
    stone: '石白',
    bloom: '暖沙',
    bare: '素盘'
  },
  /** 右键 / 长按菜单 */
  contextRotate: '旋转 90°',
  contextTuck: '收拢回堆场',
  tucked: '已收拢回堆场',
  rotateBlocked: '旋转后会与其他模型重叠，已还原',
  expandPanel: (name: string) => `展开${name}`,
  collapsePanel: (name: string) => `收起${name}`
}
