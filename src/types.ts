export type HabitPeriod = 'any' | 'morning' | 'afternoon' | 'evening'
export type HabitKind = 'instant' | 'focus' | 'counter'
export type HabitFrequency =
  | { type: 'daily'; interval?: { days: number; start: string } }
  | { type: 'weekly'; times: number }
  | { type: 'custom'; days: number[] } // 1=周一, 2=周二 ... 7=周日

/** 提醒窗口："HH:mm"（24 小时制，同一天内，start < end） */
export interface HabitReminder {
  /** 开始提醒时刻（必填） */
  start: string
  /** 截止时刻（选填）：距截止 30 分钟内会再催一次；不填则当天 23:59 前有效 */
  end?: string
}

export interface Habit {
  id: string
  name: string
  frequency: HabitFrequency
  createdAt: string
  archivedAt?: string
  /** 字段级 LWW 时间戳：任何编辑（含归档/置顶）都会刷新，同步合并时新者胜 */
  updatedAt?: string
  /** 习惯形态：瞬时打卡 / 专注计时 / 步进量化 */
  kind?: HabitKind
  /** 选填：归属时段 */
  period?: HabitPeriod
  /** 选填：到点提醒窗口（缺省 = 不提醒） */
  reminder?: HabitReminder
  /** 选填：目标时长（分钟） */
  targetMinutes?: number
  /** 选填：量化目标数值（如 2000ml / 50个） */
  targetValue?: number
  /** 选填：量化单位（如 "ml" / "页" / "个"） */
  unit?: string
  /** 选填：单次步进值（如 250ml） */
  step?: number
  /** 选填：分类标签 */
  category?: string
  /** 选填：置顶标识 */
  pinned?: boolean
  /** 选填：备注 */
  note?: string
}

export interface HabitExtra {
  kind?: HabitKind
  period?: HabitPeriod
  reminder?: HabitReminder
  targetMinutes?: number
  targetValue?: number
  unit?: string
  step?: number
  category?: string
  pinned?: boolean
  note?: string
}

/** 打卡心境：4 个原始预设 + 4 个新增预设；自定义文本走 `CheckIn.moodNote` */
export type MicroMood =
  'energetic' | 'hard' | 'spark' | 'calm' | 'grateful' | 'focused' | 'tired' | 'proud'

export interface CheckIn {
  id: string
  habitId: string
  /** 本地时区 YYYY-MM-DD */
  date: string
  at: string
  /** 删除墓碑：撤销打卡的时间戳；同步合并时删除胜出，防止撤销被并集复活 */
  deletedAt?: string
  /** 此次打卡获得的积木 ID（用于撤销打卡时移除） */
  placedBlockId?: string
  /** 该积木落入的蓝图（v2 起记录，同步后按事实重建积木投影的依据） */
  blueprintId?: string
  /** 实际专注分钟数 */
  actualMinutes?: number
  /** 累积完成数值（counter 习惯） */
  value?: number
  /** 显式补签：恢复连胜但不代表真实数值 */
  streakRepair?: boolean
  /** 当日连胜里程碑已结算，撤销后仍保留以防重复发放 */
  streakMilestoneAwarded?: boolean
  /** 打卡感悟/微日记笔记 */
  note?: string
  /** 微状态心境胶囊（预设） */
  mood?: MicroMood
  /** 自定义心境文本（与 mood 互斥：填了它就忽略预设） */
  moodNote?: string
  /** 精选星标铭文 */
  starred?: boolean
  /** 该次打卡掉落的积木是否为连击里程碑奖励块（点缀色描边）；投影重建时据此还原 PlacedBlock.bonus */
  bonus?: boolean
}

export type BlockType = 'basic' | 'window' | 'gate'

export interface BlockDef {
  x: number
  y: number
  z: number
  type: BlockType
  /** 自定义建筑配色（低饱和度经典色，如陶土红棕、鼠尾草绿等） */
  color?: string
}

export interface Blueprint {
  id: string
  /** 数组顺序即拼建顺序：自下而上、由内向外 */
  blocks: BlockDef[]
}

export interface PlacedBlock {
  id: string
  blueprintId: string
  index: number
  placedAt: string
  fromHabitId: string
  /** 连击里程碑奖励块：点缀色描边渲染 */
  bonus: boolean
  /** 删除墓碑（撤销打卡/回收全勤块）；合并后积木层由事实重建，此字段仅用于调试 */
  deletedAt?: string
}

/** 每日全勤领取记录：date 是事实主键，blockId 用于撤销时精确回收全勤块 */
export interface DayClaim {
  date: string
  claimedAt: string
  blockId: string
  /** 领取时掉落全勤块的蓝图 */
  blueprintId: string
}

/** 全勤领取的删除墓碑：与 claimedAt 按时间 LWW，支持同日跨设备反复领取/撤销收敛 */
export interface DeletedDayClaim {
  date: string
  deletedAt: string
}

/** 删除习惯的墓碑：同步合并时删除胜出，防止远端旧存档把习惯及其打卡/积木复活 */
export interface DeletedHabit {
  id: string
  deletedAt: string
}

export interface ShowcasePlacement {
  blueprintId: string
  gridX: number
  gridY: number
  /** 已落位建筑的 90° 象限（0–3）；右键旋转后持久化，0/缺省 = 原朝向 */
  rotation?: number
  /**
   * 最近一次落位 / 移动 / 旋转的时间。同步合并时同一建筑有多个落位则新者胜，
   * 并与撤下墓碑比较；旧档与旧客户端写的落位没有它，视为最早。
   */
  placedAt?: string
}

/** 沙盘删除墓碑：同步合并时删除胜出，防止远端旧存档把已删沙盘复活 */
export interface DeletedSandbox {
  id: string
  deletedAt: string
}

/** 沙盘颜色方案（D-20261128-129）：只决定底座颜色，展台不再生成植被 */
export type SandboxDesign = 'moss' | 'stone' | 'bloom' | 'bare'

export interface ShowcaseSandbox {
  id: string
  placements: ShowcasePlacement[]
  /** 底座颜色方案；缺省 moss（苔绿） */
  design?: SandboxDesign
}

export type Theme = 'light' | 'dark' | 'oat' | 'fog'
export type Language = 'zh' | 'en'
export type SoundMaterial = 'classic' | 'walnut' | 'crystal' | 'metal' | 'mute'

export interface AppSettings {
  theme: Theme
  language: Language
  /** 时段感知昼夜环境光照 (晨曦/正午/黄昏/夜灯平滑映射) */
  enableAmbientLighting?: boolean
  /** 抗断卡温和风化机制 (Gentle Decay: 晨雾休整期 vs 经典断卡清零) */
  enableGentleDecay?: boolean
  /** 物理合成 ASMR 敲击音色 (经典/原木/晶体/合金/静音) */
  soundMaterial?: SoundMaterial
  /** 全局静音开关（重启保持） */
  soundMuted?: boolean
  /** 习惯到点提醒总开关（免打扰闸，默认开；重启保持） */
  remindersEnabled?: boolean
  /** 主音量 0~100（默认 100，重启保持） */
  volume?: number
  /** 晚间收尾提醒开关（D-20261110-055）：默认关，首次打卡后由用户显式开启 */
  eveningNudgeEnabled?: boolean
  /** 晚间收尾提醒时刻 "HH:mm"，默认 21:00 */
  eveningNudgeTime?: string
  /** 移动端陀螺仪重力微视差 (默认关闭，遵循 Apple 减弱动态无障碍规范) */
  enableGyroscope?: boolean
  /** 全局快捷键唤起主窗并回到今日页（D-20261124-086；默认关，需用户显式开启） */
  quickCheckInEnabled?: boolean
  /** 积木透视考古探针模式 (透视幽灵蓝图 + 琥珀色随笔高亮) */
  enableXRayInspection?: boolean
  /** 透明悬浮桌宠（D-20261124-091）；缺省视为开启 */
  enablePet?: boolean
  petSize?: 'small' | 'medium' | 'large'
  petRoam?: boolean
  petMode?: 'quiet' | 'companion' | 'lively'
  /** 桌宠材质色；空/缺省跟随主题（值域见 PET_COLORS） */
  petColor?: string
}
export interface AppState {
  schemaVersion: 2
  /** 蓝图内容版本（B1）：独立于 schemaVersion；缺省视为 1，高于本安装包时旧客户端必须拒绝读取 */
  contentVersion?: number
  habits: Habit[]
  checkIns: CheckIn[]
  builds: PlacedBlock[]
  activeBlueprintId: string
  completedBlueprintIds: string[]
  settings: AppSettings
  /** 每日全任务完成后领取积木的记录 */
  dayClaims: DayClaim[]
  /** 全勤领取墓碑 */
  deletedDayClaims?: DeletedDayClaim[]
  /** 习惯删除墓碑（D-20261128-133）：远端旧存档不得复活已删习惯及其打卡 */
  deletedHabits?: DeletedHabit[]
  /** 修复积木库存数量（月度额度 2 + 连击里程碑，最高 4 块） */
  repairBricks?: number
  /** 最近一次发放月度额度的月份键（'YYYY-MM'），用于补签时结算月额度（F8） */
  repairBrickMonth?: string
  /** 展台沙盘模型摆放位置（当前沙盘的镜像；新代码以 showcaseSandboxes 为准） */
  showcasePlacements?: ShowcasePlacement[]
  /** 展台多沙盘（D-20261127-127）；缺省时由 showcasePlacements 迁移为单沙盘 */
  showcaseSandboxes?: ShowcaseSandbox[]
  /** 当前展台沙盘 id */
  activeSandboxId?: string
  /** 展台撤下墓碑：blueprintId → 撤下时间。一座建筑全局最多陈列一次，故按蓝图记 */
  showcaseTombstones?: Record<string, string>
  /** 沙盘删除墓碑（D-20261127-127 遗留的「沙盘删除没有墓碑」在此补上） */
  deletedSandboxes?: DeletedSandbox[]
  /** 蓝图落成奠基石铭言：blueprintId -> noteText（清空存空串） */
  foundationNotes?: Record<string, string>
  /** 铭言最近一次写入时间：同步合并时新者胜，清空因此能跨设备收敛；旧档没有它时保持本地优先 */
  foundationNoteUpdatedAt?: Record<string, string>
  /** 提醒当日处置记录：habitId -> { date, action }，用于「跳过今天」跨重启静默 */
  reminderLog?: Record<string, ReminderLogEntry>
}

/** 提醒处置记录：date 是事实主键（本地时区 YYYY-MM-DD），跨天自动失效 */
export interface ReminderLogEntry {
  date: string
  action: 'skipped'
}

export interface CheckInResult {
  placed?: BlockDef
  bonus: boolean
  complete: boolean
  reason?: 'no-habit' | 'archived' | 'already' | 'weekly-full'
  /** 本次动作是否让习惯首次跨过当日目标（counter 中途步进/减量时为 false） */
  metNow?: boolean
  /** 本次打卡结算后的连胜数（瞬态投影，不落盘）：toast/音高用真实值，不写死（D-20261213-008） */
  streakAfter?: number
  checkInId?: string
  /** 本次落块的槽位快照（蓝图 + 序号）：里程碑弹窗按快照渲染，避免落成后误用下一蓝图（D-20261213-005） */
  placement?: { blueprintId: string; index: number }
}

export interface ClaimDayResult {
  placed?: BlockDef
  bonus: boolean
  complete: boolean
  reason?: 'no-habits' | 'incomplete' | 'already'
}

export interface UndoResult {
  ok: boolean
  habitId: string
  removedBlock?: boolean
  reason?: 'no-checkin' | 'not-found'
}
