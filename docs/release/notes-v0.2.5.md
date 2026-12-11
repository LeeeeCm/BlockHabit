## What's new

- Statistics, the showcase, and the build scene do less repeated work. The desktop pet redraws when its state changes.
- If the app cannot read a save, it pauses saving and sync to protect existing data. Archive import, WebDAV deletion, and cross-day reminders handle more edge cases.
- A counted habit earns a streak day when it reaches its daily target. A repaired check-in restores the streak and preserves the amount you actually recorded.
- The gallery now has 35 buildings, and the showcase supports multiple sandboxes. Blocks placed in retired pet blueprints are carried forward when older saves are migrated.

### Upgrading from 0.2.4

Version 0.2.5 opens existing 0.2.4 saves and upgrades their content format. A 0.2.4 device stops when it encounters an upgraded save, including one stored on WebDAV. Upgrade all devices that share a WebDAV save before syncing again.

## 中文说明

- 统计、展台和建造场景减少重复计算，桌宠在画面需要更新时绘制。
- 读档失败时暂停覆盖保存和同步，保护现有数据。补齐归档导入、WebDAV 删除和跨日提醒的边界处理。
- 量化习惯当天达标才计入连胜。补签可恢复连胜，已记录的实际数值照旧。
- 图鉴现有 35 座建筑，展台支持多沙盘。旧桌宠蓝图中已经落位的积木会随存档迁移保留。

### 从 0.2.4 升级

0.2.5 会读取并升级现有的 0.2.4 存档。0.2.4 遇到已升级的存档时会暂停读取或同步，保护新存档。使用同一 WebDAV 存档的设备，请都升级到 0.2.5 后再同步。
