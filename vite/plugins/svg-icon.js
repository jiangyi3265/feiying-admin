import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

// Repository-owned icons only, preserving icon IDs without obsolete svg-baker.
export default function createSvgIcon() {
  const directory = path.resolve(process.cwd(), 'src/assets/icons/svg')
  const publicId = 'virtual:svg-icons-register'
  const moduleId = '\0' + publicId
  function symbols(folder = directory) {
    return readdirSync(folder, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name)).map(entry => {
      const file = path.join(folder, entry.name)
      if (entry.isDirectory()) return symbols(file)
      if (!entry.name.endsWith('.svg')) return ''
      const match = readFileSync(file, 'utf8').match(/<svg\b([^>]*)>([\s\S]*?)<\/svg>/i)
      if (!match) throw new Error(`Invalid repository SVG: ${file}`)
      const attr = name => match[1].match(new RegExp(`\\b${name}=["']([^"']+)["']`, 'i'))?.[1]
      const viewBox = attr('viewBox') || `0 0 ${parseFloat(attr('width')) || 1024} ${parseFloat(attr('height')) || 1024}`
      const name = path.relative(directory, file).replace(/\.svg$/, '').replaceAll(path.sep, '-')
      if (!/^[\w-]+$/.test(name) || !/^[\d.eE+\s,-]+$/.test(viewBox)) throw new Error(`Invalid SVG identifier or bounds: ${file}`)
      const id = `icon-${name}`
      const body = match[2].replace(/\bid=["']([^"']+)["']/g, `id="${id}-$1"`)
        .replace(/url\(#([^)]+)\)/g, `url(#${id}-$1)`)
        .replace(/((?:xlink:)?href=["'])#([^"']+)/g, `$1#${id}-$2`)
      return `<symbol id="${id}" viewBox="${viewBox}">${body}</symbol>`
    }).join('')
  }
  return {
    name: 'feiying-local-svg-sprite',
    resolveId(id) { if (id === publicId) return moduleId },
    load(id) {
      if (id !== moduleId) return
      return `const content=${JSON.stringify(symbols())};
const mount=()=>{let svg=document.getElementById('__svg__icons__dom__');if(!svg){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.id='__svg__icons__dom__';svg.setAttribute('aria-hidden','true');svg.style.cssText='position:absolute;width:0;height:0;overflow:hidden';document.body.prepend(svg)}svg.innerHTML=content};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();`
    },
    handleHotUpdate({file, server}) {
      if (file.startsWith(directory + path.sep) && file.endsWith('.svg')) {
        const module = server.moduleGraph.getModuleById(moduleId)
        if (module) server.moduleGraph.invalidateModule(module)
        server.ws.send({ type: 'full-reload' })
      }
    }
  }
}
