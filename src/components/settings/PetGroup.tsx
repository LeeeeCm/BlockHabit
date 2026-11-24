import { useId } from 'react'
import type { AppSettings, PetModel } from '../../types'
import { blueprintProgress } from '../../logic/blueprint'
import { PET_MODELS, petBlueprintId, resolvePetModel } from '../../logic/petModels'
import { useAppStore } from '../../store/appStore'
import type { TranslationSchema } from '../../i18n'
import { triggerHaptic } from '../../platform'
import { Group } from './Group'

interface Props {
  settings: AppSettings
  t: TranslationSchema
  onUpdateSettings: (patch: Partial<AppSettings>) => void
  onOpenPetBlueprints?: () => void
}

/** 桌宠独立分组：形象与悬浮开关集中在这里，不再散落在实验室里 */
export function PetGroup({ settings, t, onUpdateSettings, onOpenPetBlueprints }: Props) {
  return (
    <Group title={t.settings.petTitle} collapsible defaultOpen>
      <PetModelPicker
        choice={settings.petModel}
        t={t}
        onUpdateSettings={onUpdateSettings}
        onOpenPetBlueprints={onOpenPetBlueprints}
      />
      <div className="field" style={{ marginTop: 12, marginBottom: 0 }}>
        <label>{t.settings.miniWidgetLabel}</label>
        <div className="seg">
          <button
            type="button"
            className={Boolean(settings.enableMiniWidget) ? 'active' : ''}
            onClick={() => {
              triggerHaptic('selection')
              onUpdateSettings({ enableMiniWidget: true })
            }}
          >
            {t.settings.miniWidgetOn}
          </button>
          <button
            type="button"
            className={!settings.enableMiniWidget ? 'active' : ''}
            onClick={() => {
              triggerHaptic('selection')
              onUpdateSettings({ enableMiniWidget: false })
            }}
          >
            {t.settings.miniWidgetOff}
          </button>
        </div>
        <div style={{ fontSize: 'var(--fs-caption)', color: 'var(--ink-2)', marginTop: 3 }}>
          {t.settings.miniWidgetHint}
        </div>
      </div>
      <div className="field" style={{ marginTop: 12, marginBottom: 0 }}>
        <label>{t.settings.miniAlwaysOnTopLabel}</label>
        <div className="seg">
          <button
            type="button"
            className={settings.miniWidgetAlwaysOnTop === true ? 'active' : ''}
            onClick={() => {
              triggerHaptic('selection')
              onUpdateSettings({ miniWidgetAlwaysOnTop: true })
            }}
          >
            {t.settings.miniAlwaysOnTopOn}
          </button>
          <button
            type="button"
            className={settings.miniWidgetAlwaysOnTop !== true ? 'active' : ''}
            onClick={() => {
              triggerHaptic('selection')
              onUpdateSettings({ miniWidgetAlwaysOnTop: false })
            }}
          >
            {t.settings.miniAlwaysOnTopOff}
          </button>
        </div>
        <div style={{ fontSize: 'var(--fs-caption)', color: 'var(--ink-2)', marginTop: 3 }}>
          {t.settings.miniAlwaysOnTopHint}
        </div>
      </div>
    </Group>
  )
}

interface PetModelPickerProps {
  choice: PetModel | undefined
  t: TranslationSchema
  onUpdateSettings: (patch: Partial<AppSettings>) => void
  onOpenPetBlueprints?: () => void
}

function PetModelPicker({ choice, t, onUpdateSettings, onOpenPetBlueprints }: PetModelPickerProps) {
  const titleId = useId()
  const builds = useAppStore((s) => s.builds)
  const equipped = resolvePetModel(choice, builds)

  function equip(model: PetModel): void {
    if (resolvePetModel(model, useAppStore.getState().builds) !== model) return
    triggerHaptic('selection')
    onUpdateSettings({ petModel: model })
  }

  return (
    <section className="field" aria-labelledby={titleId}>
      <h4 id={titleId} style={{ margin: 0, fontSize: 'var(--fs-subhead)' }}>
        {t.pet.modelsTitle}
      </h4>
      {PET_MODELS.map((model) => {
        const id = petBlueprintId(model)
        const progress = id ? blueprintProgress(builds, id) : null
        const isLocked = progress !== null && !progress.complete
        const isEquipped = model === equipped
        const statusId = titleId + '-' + model
        const name = t.pet.modelNames[model]
        const count = progress ? t.build.blocksCount(progress.placed, progress.total) : ''
        const source = progress
          ? t.pet.blueprints + ' · ' + (isLocked ? t.pet.locked(count) : count)
          : ''
        const status = [isEquipped ? t.pet.equipped : '', source].filter(Boolean).join(' · ')
        return (
          <div
            key={model}
            style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}
          >
            <button
              className={`btn ${isEquipped ? 'primary' : 'ghost'}`}
              type="button"
              aria-pressed={isEquipped}
              aria-describedby={status ? statusId : undefined}
              disabled={isLocked}
              onClick={() => equip(model)}
            >
              {name}
            </button>
            {status && (
              <span id={statusId} style={{ color: 'var(--ink-2)', fontSize: 'var(--fs-caption)' }}>
                {status}
              </span>
            )}
            {isLocked && onOpenPetBlueprints && (
              <button
                className="btn ghost"
                type="button"
                aria-label={`${t.pet.viewBlueprints} · ${name}`}
                onClick={onOpenPetBlueprints}
              >
                {t.pet.viewBlueprints}
              </button>
            )}
          </div>
        )
      })}
    </section>
  )
}
