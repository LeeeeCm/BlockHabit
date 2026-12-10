import { useAppStore } from '../store/appStore'
import type { AppStore } from '../store/appStoreTypes'
import { emptyArchive } from './fixtures'

export function resetShowcaseStore(overrides: Partial<AppStore> = {}): void {
  useAppStore.setState({
    ...emptyArchive({ deletedDayClaims: [], showcasePlacements: [] }),
    showcaseSandboxes: undefined,
    activeSandboxId: undefined,
    ...overrides
  })
}
