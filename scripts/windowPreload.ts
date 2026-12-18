import type { Plugin } from 'vite'

// 仅提前请求，不执行主窗代码。主窗初始化、错误边界和实际路由仍由 main.tsx 负责。
// 使用同源外部脚本兼容桌面 CSP。哈希随主窗文件名更新，未命中提示也不影响启动。
export function windowPreload(): Plugin {
  return {
    name: 'blockhabit-window-preload',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const html = bundle['index.html']
        if (html?.type !== 'asset' || typeof html.source !== 'string') return
        const main = Object.values(bundle).find(
          (chunk) => chunk.type === 'chunk' && chunk.facadeModuleId?.endsWith('/app/MainWindow.tsx')
        )
        if (main?.type !== 'chunk') return
        const page = html.source
        // 仅补齐主窗直接依赖，排除 HTML 已引用的入口和公共模块。
        const files = [
          main.fileName,
          ...main.imports.filter(
            (file) => bundle[file]?.type === 'chunk' && !page.includes('/' + file)
          )
        ].map((file) => '/' + file)
        const source = `(() => {
  const bridge = window.__TAURI_INTERNALS__
  if (bridge ? bridge.metadata?.currentWindow?.label !== 'main' : new URLSearchParams(location.search).has('pet-preview')) return
  for (const href of ${JSON.stringify(files)}) {
    const link = document.createElement('link')
    link.rel = 'modulepreload'
    link.crossOrigin = ''
    link.href = href
    document.head.append(link)
  }
})()`
        const ref = this.emitFile({ type: 'asset', name: 'window-preload.js', source })
        html.source = html.source.replace(
          '</title>',
          `</title>\n    <script async src="/${this.getFileName(ref)}"></script>`
        )
      }
    }
  }
}
