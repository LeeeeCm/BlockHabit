import { useEffect, useRef, useState, type JSX } from 'react'
import { createRoot } from 'react-dom/client'
import './host.css'
import '@blockhabit/ui/styles.css'
import {
  Button,
  Card,
  Dialog,
  Field,
  Group,
  GuideTip,
  IconButton,
  IconPlus,
  Input,
  SegmentedControl,
  SelectMenu,
  Textarea,
  Toast,
  UiTheme,
  useReducedMotion,
  useTransient,
  type UiThemeName
} from '@blockhabit/ui'
import { copy } from './i18n'

const THEMES: readonly UiThemeName[] = ['light', 'dark', 'oat', 'fog']
const VIEWS = ['compact', 'comfortable']

function Demo(): JSX.Element {
  const [language, setLanguage] = useState<'en' | 'zh'>('en')
  const [theme, setTheme] = useState<UiThemeName>('light')
  const [view, setView] = useState('compact')
  const [dialog, setDialog] = useState(false)
  const [hint, setHint] = useState(true)
  const [toast, show] = useTransient<string>(2400)
  const reduceMotion = useReducedMotion()
  const notes = useRef<HTMLTextAreaElement>(null)
  const t = copy[language]
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])
  const themeOptions = THEMES.map((value, i) => ({ value, label: t.themes[i] }))
  const views = VIEWS.map((value, i) => ({ value, label: t.views[i] }))
  const selectTheme = (value: string) => {
    const picked = THEMES.find((item) => item === value)
    if (picked) setTheme(picked)
  }

  return (
    <main className="example">
      <button className="btn" data-testid="host-button">
        {t.outside}
      </button>
      <UiTheme theme={theme} className="kit-demo">
        <header className="kit-header">
          <div>
            <h1>{t.heading}</h1>
            <p>{t.caption}</p>
          </div>
          <div className="kit-controls">
            <SelectMenu
              ariaLabel={t.theme}
              options={themeOptions}
              value={theme}
              onChange={selectTheme}
            />
            <SegmentedControl
              ariaLabel={t.language}
              options={[
                { value: 'en', label: 'EN' },
                { value: 'zh', label: '中文' }
              ]}
              value={language}
              onChange={(value) => setLanguage(value === 'zh' ? 'zh' : 'en')}
            />
          </div>
        </header>
        <Card className="kit-card">
          <Field label={t.name} htmlFor="demo-name">
            <Input id="demo-name" />
          </Field>
          <Group title={t.advanced} collapsible>
            <Field label={t.notes} htmlFor="demo-notes">
              <Textarea id="demo-notes" ref={notes} />
            </Field>
            <SegmentedControl
              value={view}
              options={views}
              ariaLabel={t.appearance}
              onChange={setView}
            />
          </Group>
          <div className="kit-controls">
            <Button variant="primary" onClick={() => setDialog(true)}>
              {t.open}
            </Button>
            <IconButton aria-label={t.add} onClick={() => notes.current?.focus()}>
              <IconPlus />
            </IconButton>
          </div>
        </Card>
        {hint && (
          <GuideTip
            title={t.hint}
            body={t.hintBody}
            dismissLabel={t.dismiss}
            onDismiss={() => setHint(false)}
          />
        )}
        <p className="kit-caption">
          {t.motion}: {reduceMotion ? t.reduced : t.standard}
        </p>
        <Dialog
          open={dialog}
          title={t.dialog}
          closeLabel={t.close}
          onClose={() => setDialog(false)}
          footer={
            <Button
              variant="primary"
              onClick={() => {
                setDialog(false)
                show(t.saved)
              }}
            >
              {t.save}
            </Button>
          }
        >
          <SelectMenu
            ariaLabel={t.theme}
            options={themeOptions}
            value={theme}
            onChange={selectTheme}
            listLayout="inline"
          />
        </Dialog>
        <Toast>{toast}</Toast>
      </UiTheme>
    </main>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Missing demo root')
createRoot(root).render(<Demo />)
