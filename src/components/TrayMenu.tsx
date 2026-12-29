import { useQuickPanel } from './useQuickPanel'
import { QuickMenu } from './QuickMenu'
import { useMenuAppearance } from '../platform/useMenuAppearance'
import { invoke } from '@tauri-apps/api/core'
import { useI18n } from '../i18n'
import logoUrl from '../assets/logo-mark.svg'

async function act(action: 'open' | 'quit' | 'close') {
  await invoke('tray_menu', { action })
}

/** 托盘右键菜单：应用风格的迷你弹窗（白黑圆润） */
export function TrayMenu() {
  const { t } = useI18n()

  useMenuAppearance()
  const [quick, setQuick] = useQuickPanel()

  return (
    <div className="tray-menu-root" onClick={() => void act('close')}>
      <div className="tray-menu-card" onClick={(e) => e.stopPropagation()}>
        {quick ? (
          <QuickMenu target="tray-menu" back={() => setQuick(false)} />
        ) : (
          <>
            <div className="tray-menu-head">
              <img src={logoUrl} alt="" width={22} height={22} />
              <span style={{ fontFamily: "'Rubik', sans-serif", fontWeight: 700 }}>BlockHabit</span>
            </div>
            <button className="tray-menu-item" onClick={() => setQuick(true)}>
              {t.reminder.quick.title}
            </button>
            <button className="tray-menu-item" onClick={() => void act('open')}>
              {t.tray.openMain}
            </button>
            <button className="tray-menu-item quit" onClick={() => void act('quit')}>
              {t.tray.quit}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
