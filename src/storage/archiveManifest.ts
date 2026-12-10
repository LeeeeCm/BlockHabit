/**
 * 档案包 manifest 语义与 README 生成（B3 拆分，见 D-20261110-062 / D-20261110-063）。
 *
 * - `archiveFormatVersion` 是档案**格式**版本（manifest 字段 / 目录布局），与 AppState.contentVersion 无关；
 * - `appContentVersion` 是导出时应用内置的蓝图内容版本（写出 CONTENT_VERSION），说明这批建筑属于哪一代内容；
 * - 本文件生成 manifest 类型和目录说明，导入读取的是快照中的 AppState JSON。
 */
import { getTranslation } from '../i18n'

/**
 * 档案包**格式**版本：manifest 字段与目录布局（README + manifest + data + checksums + buildings）。
 * 与 AppState.contentVersion（蓝图内容版本）是两回事，两者分别演进。
 */
export const ARCHIVE_FORMAT_VERSION = 1
export interface ArchiveBuilding {
  blueprintId: string
  /** 本地日期键（落成日 = 该蓝图全部积木 placedAt 最大值转本地日期） */
  completedAt: string
  blocks: number
  foundationNote?: string
}

export interface ArchiveManifestFile {
  path: string
  bytes: number
  sha256: string
}

export interface ArchiveManifest {
  appVersion: string
  schemaVersion: number
  /** 档案包**格式**版本（manifest 字段 / 目录布局）；与 AppState.contentVersion 无关 */
  archiveFormatVersion: number
  /** 导出时应用内置的蓝图内容版本（等价于 AppState.contentVersion），说明这批建筑属于哪一代内容 */
  appContentVersion: number
  exportedAt: string
  platform: 'desktop' | 'browser'
  /** 文件清单（不含 manifest.json / checksums.txt 自身，避免自引用） */
  files: ArchiveManifestFile[]
}

/** 人读 README（双语小节；档案包可能被十年后的自己或别人打开） */
export function buildArchiveReadme(input: {
  appVersion: string
  schemaVersion: number
  archiveFormatVersion: number
  appContentVersion: number
  exportedAt: string
  files: ArchiveManifestFile[]
  buildings: ArchiveBuilding[]
}): string {
  const lines: string[] = []
  lines.push('# BlockHabit 完整档案包 / Complete Archive', '')
  lines.push(`- appVersion: ${input.appVersion}`)
  lines.push(`- schemaVersion: ${input.schemaVersion}`)
  lines.push(`- archiveFormatVersion: ${input.archiveFormatVersion}`)
  lines.push(`- appContentVersion: ${input.appContentVersion}`)
  lines.push(`- exportedAt: ${input.exportedAt}`)
  lines.push('', '## 这是什么 / What this is', '')
  lines.push(
    '这是 BlockHabit 本地数据的只读快照，不含任何账号信息，也不含 WebDAV 凭据；生成过程不上传、不联网。'
  )
  lines.push(
    'This is a read-only snapshot of BlockHabit local data. No account information and no WebDAV credentials are included; nothing is uploaded.'
  )
  lines.push('', '## 版本字段怎么读 / Version fields', '')
  lines.push(
    '- `archiveFormatVersion`：档案包**格式**版本（manifest 字段与目录布局），与存档里的 `contentVersion` 无关。'
  )
  lines.push(
    '  The archive **format** version (manifest fields and folder layout); unrelated to `contentVersion` in the save file.'
  )
  lines.push(
    '- `appContentVersion`：导出时应用内置的蓝图内容版本（与存档里的 `contentVersion` 同义），用来说明这批建筑属于哪一代内容。'
  )
  lines.push(
    '  The blueprint content version built into the app at export time (same meaning as `contentVersion` in the save file), i.e. which content generation these buildings belong to.'
  )
  lines.push('- `schemaVersion`：存档数据形状版本（`data/blockhabit-state.json` 的兼容性看它）。')
  lines.push(
    '  The save-data shape version (use it to judge compatibility of `data/blockhabit-state.json`).'
  )
  lines.push('', '## 包含什么 / What is inside', '')
  lines.push(
    '- `data/blockhabit-state.json` — 全部数据，可被应用「导入数据」直接读回 / all data, importable by the app'
  )
  lines.push(
    '- `data/checksums.txt` — 每个文件的 SHA-256（外部可校验）/ SHA-256 per file (verifiable outside the app)'
  )
  lines.push('- `manifest.json` — 版本、导出时间与文件清单 / versions, export time and file list')
  lines.push(
    '- `buildings/*.png` — 已落成建筑的等距渲染图（透明背景 2×）/ isometric renders of completed buildings (transparent, 2×)'
  )
  lines.push(
    '- `buildings/README.md` — 建筑名、落成日期与奠基石铭言 / building names, completion dates and foundation notes'
  )
  lines.push('')
  lines.push(`建筑图数量 / Completed buildings: ${input.buildings.length}`)
  lines.push('')
  lines.push('## 如何恢复 / How to restore', '')
  lines.push('1. 打开 BlockHabit → 设置 → 数据备份 → 导入数据，选择 `data/blockhabit-state.json`。')
  lines.push(
    '   Open BlockHabit → Settings → Data → Import data and choose `data/blockhabit-state.json`.'
  )
  lines.push(
    '2. 请使用与导出时相同或更新版本的应用（manifest 里的 schemaVersion / appContentVersion 可用于判断兼容性）。'
  )
  lines.push(
    '   Use the same or a newer app version (see schemaVersion / appContentVersion in manifest.json).'
  )
  lines.push('3. 建筑图与年鉴图只是人看的派生文件，不参与恢复。')
  lines.push(
    '   Building images are for human reading only; they are not part of the restore path.'
  )
  lines.push('')
  lines.push('## 如何校验 / How to verify', '')
  lines.push('在档案包目录内执行 / run inside the archive folder:')
  lines.push('')
  lines.push('```')
  lines.push('sha256sum -c data/checksums.txt        # macOS / Linux')
  lines.push(
    'Get-FileHash <file> -Algorithm SHA256  # Windows PowerShell（逐文件对照 checksums.txt）'
  )
  lines.push('```')
  lines.push('')
  lines.push('校验和只能证明文件完整、未被改动，不能证明来源（档案包没有签名）。')
  lines.push('Checksums prove integrity, not authenticity — the archive is not signed.')
  lines.push('')
  lines.push('## 隐私提醒 / Privacy', '')
  lines.push('档案包含个人打卡与随笔，请自行保管；它没有加密，可以放进你自己的同步盘。')
  lines.push(
    'The archive contains personal check-ins and notes; keep it safe. It is not encrypted, and you may store it in your own sync folder.'
  )
  lines.push('', '## 文件清单 / File list', '')
  for (const file of input.files) {
    lines.push(`- ${file.path} (${file.bytes} bytes, sha256 ${file.sha256})`)
  }
  lines.push('')
  return lines.join('\n')
}

function blueprintNames(blueprintId: string): { zh: string; en: string } {
  const chinese: Readonly<Record<string, string>> = getTranslation('zh').blueprints
  const english: Readonly<Record<string, string>> = getTranslation('en').blueprints
  return { zh: chinese[blueprintId] || blueprintId, en: english[blueprintId] || blueprintId }
}

/** 建筑年表 README（双语；供人对照 PNG 阅读） */
export function buildBuildingsReadme(buildings: ArchiveBuilding[]): string {
  const lines: string[] = ['# 已落成建筑 / Completed buildings', '']
  if (buildings.length === 0) {
    lines.push('这份档案包生成时还没有落成的建筑。')
    lines.push('No buildings had been completed when this archive was created.')
    lines.push('')
    return lines.join('\n')
  }
  lines.push('| # | id | 名称 / Name | 落成日 / Completed | 铭言 / Foundation note |')
  lines.push('| --- | --- | --- | --- | --- |')
  buildings.forEach((building, index) => {
    const names = blueprintNames(building.blueprintId)
    // Markdown 表格转义：必须先转义反斜杠，再转义竖线（顺序反了会让反斜杠被 Markdown 吃掉，
    // 单元格仍可能被拆开；CodeQL js/incomplete-sanitization 首次扫描指出，见 D-20261115-079）。
    const note = (building.foundationNote ?? '')
      .replace(/\\/g, '\\\\')
      .replace(/\|/g, '\\|')
      .replace(/\n/g, ' ')
    lines.push(
      `| ${index + 1} | ${building.blueprintId} | ${names.zh} / ${names.en} | ${building.completedAt} | ${note} |`
    )
  })
  lines.push('')
  lines.push('图片为透明背景等距渲染（2×），只用于阅读，不参与数据恢复。')
  lines.push(
    'Images are transparent isometric renders (2×) for reading only; they are not used for data restore.'
  )
  lines.push('')
  return lines.join('\n')
}
