import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const root = fileURLToPath(new URL('../', import.meta.url))
const assets = new URL('../public/', import.meta.url)
const dest = new URL('../dist/', import.meta.url)

// Keep the hosted build's split chunks. A file:// page instead needs the
// module, stylesheet, font and icon inside one portable HTML document.
const { output } = await build({
  root,
  configFile: false,
  base: './',
  build: {
    write: false,
    copyPublicDir: false,
    cssCodeSplit: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})

function single(match, label) {
  const entries = output.filter(match)
  if (entries.length !== 1) throw new Error(`离线版需要一个${label}，找到 ${entries.length} 个`)
  return entries[0]
}

const js = single((asset) => asset.type === 'chunk', '入口脚本').code
const css = single((asset) => asset.fileName.endsWith('.css'), '样式文件').source
const head = single((asset) => asset.fileName === 'index.html', '入口页面').source
async function uri(name, mime) {
  const bytes = await readFile(new URL(name, assets))
  return `data:${mime};base64,${bytes.toString('base64')}`
}

const font = await uri('margin.woff2', 'font/woff2')
const icon = await uri('margin.svg', 'image/svg+xml')
const licenses = await Promise.all(
  ['Three-LICENSE.txt', 'OFL-NotoSerifSC.txt'].map((name) => readFile(new URL(name, assets), 'utf8')),
)
const licenseText = licenses.join('\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
const style = css.replace(/(?:\.\.?\/|\/)*margin\.woff2/g, font)
const html = head
  .replace(/<link[^>]+rel="(?:preload|manifest)"[^>]*>/gi, '')
  .replace('./margin.svg', icon)
  .replace(/<link\s+rel="stylesheet"[^>]*>/, () => `<style>${style}</style>`)
  .replace(/<script type="module"[^>]*><\/script>/, () =>
    `<script type="module">${js.replaceAll('</script', '<\\/script')}</script>`,
  )
  .replace('</body>', () => `<template id="licenses"><pre>${licenseText}</pre></template></body>`)

if (
  !html.includes(font) ||
  !html.includes(icon) ||
  !html.includes('<script type="module">') ||
  /<(?:link|script)\b[^>]+(?:href|src)="(?!data:)/i.test(html) ||
  /url\(\s*['"]?(?!data:|['"])/i.test(style)
) {
  throw new Error('离线页面仍有未嵌入的资源，请检查 Vite 的输出')
}
await mkdir(dest, { recursive: true })
await writeFile(new URL('Margin.html', dest), html)
console.log(`dist/Margin.html  ${Math.round(Buffer.byteLength(html) / 1024)} KiB`)
