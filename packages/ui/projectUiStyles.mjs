import { basename } from 'node:path'

const SCOPE = '[data-bh-ui]'
const FRAME_NAMES = new Set(['overlay-fade-in', 'pop-in', 'toast-in'])
const THEME_SELECTOR = /^:root(?:\[data-theme=['"](dark|oat|fog)['"]\])?$/
const SHARED_COLOR_TOKENS = new Set([
  '--bg',
  '--surface',
  '--ink',
  '--ink-2',
  '--line',
  '--accent',
  '--accent-ink',
  '--accent-text',
  '--on-accent',
  '--on-success',
  '--on-danger',
  '--success-text',
  '--danger',
  '--danger-ink',
  '--progress-blue',
  '--progress-green',
  '--overlay',
  '--backdrop-filter'
])
const SHARED_SCALE_TOKEN =
  /^--(?:font-(?:family|display|body)|fs-[a-z]+|r-(?:xs|sm|md|lg)|dur-[a-z0-9]+|ease-[a-z]+)$/

// Keep mixed rules only for the listed selectors. All unlisted app rules stay private.
const SELECTORS = {
  'ui-base.css': new Set([
    '.btn',
    '.btn:hover',
    '.btn:active',
    '.btn.primary',
    '.btn.primary:hover',
    '.btn.ghost',
    '.btn.ghost:hover',
    '.btn:disabled',
    '.icon-btn',
    '.icon-btn:hover'
  ]),
  'ui-overlay.css': new Set([
    '.overlay',
    '.dialog',
    '.dialog-header',
    '.dialog-header h3',
    '.dialog-body',
    '.dialog-footer',
    '.field',
    '.field > label',
    ".field input[type='text']",
    ".field input[type='number']",
    '.field textarea',
    '.field input:focus',
    '.field textarea:focus',
    '.seg',
    '.seg button',
    '.seg button.active',
    '.seg button:active',
    '.apple-group',
    '.apple-group-title',
    '.btn',
    '.icon-btn',
    '.btn:active',
    '.icon-btn:active',
    '.toast',
    '.toast .accent'
  ]),
  'ui-cards.css': new Set(['.card']),
  'ui-drop.css': new Set(['.select-menu-panel', '.select-menu-panel.is-open', '.select-menu-clip']),
  'ui-misc.css': new Set([
    '.collapse',
    ".collapse[data-open='true']",
    '.collapse-inner',
    '.collapse-inner.collapse-group'
  ])
}

function projectThemeRule(node) {
  const match = THEME_SELECTOR.exec(node.selector)
  if (!match) return null
  const theme = match[1]
  const scope = theme ? `${SCOPE}[data-bh-theme='${theme}']` : SCOPE
  const nodes = node.nodes.filter(
    ({ type, prop }) =>
      type === 'decl' && (SHARED_COLOR_TOKENS.has(prop) || SHARED_SCALE_TOKEN.test(prop))
  )
  return nodes.length > 0 ? node.clone({ selector: `:where(${scope})`, nodes }) : null
}

function componentAliases(selectors) {
  if (selectors.includes('.btn:disabled')) {
    return ['.seg button:disabled', '.bh-ui-select-button:disabled']
  }
  if (selectors.includes(".field input[type='text']")) return ['.bh-ui-input', '.bh-ui-textarea']
  if (selectors.includes('.field input:focus'))
    return ['.bh-ui-input:focus', '.bh-ui-textarea:focus']
  if (selectors.length === 1 && selectors[0] === '.field textarea') return ['.bh-ui-textarea']
  return []
}

function projectComponentRule(node, source) {
  const allowed = SELECTORS[source]
  const selectors = node.selectors.filter((selector) => allowed?.has(selector))
  if (selectors.length === 0) return null
  const aliases = componentAliases(selectors)
  const nodes = node.nodes.map((child) => {
    if (child.type !== 'decl' || !/^animation(?:-name)?$/.test(child.prop)) return child
    return child.clone({
      value: child.value.replace(/(^|[\s,])([\w-]+)/g, (match, prefix, word) =>
        FRAME_NAMES.has(word) ? `${prefix}bh-ui-${word}` : match
      )
    })
  })
  const selector = [...selectors, ...aliases].map((part) => `:where(${SCOPE}) ${part}`).join(', ')
  return node.clone({ selector, nodes })
}

function projectNode(node) {
  const source = basename(node.source?.input.file ?? '')
  if (source === 'scope.css') return node.clone()
  if (node.type === 'rule') {
    return source === 'theme.css' ? projectThemeRule(node) : projectComponentRule(node, source)
  }
  if (node.type !== 'atrule') return null
  if (source === 'ui-overlay.css' && node.name === 'keyframes' && FRAME_NAMES.has(node.params)) {
    return node.clone({ params: `bh-ui-${node.params}` })
  }
  if (node.name === 'media' && node.params === '(prefers-reduced-motion: reduce)') {
    const nodes = node.nodes.map(projectNode).filter(Boolean)
    return nodes.length > 0 ? node.clone({ nodes }) : null
  }
  return null
}

// Vite runs postcss-import before this plugin, so each node retains its source file.
export const projectUiStyles = {
  postcssPlugin: 'blockhabit-ui-projection',
  Once(root) {
    const nodes = root.nodes.map(projectNode).filter(Boolean)
    // Replace only the library's PostCSS AST. Originals keep their exact cascade order.
    root.removeAll().append(nodes)
  }
}
