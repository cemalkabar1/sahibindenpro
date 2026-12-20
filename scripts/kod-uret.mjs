// scripts/doldur.kaynak.ts dosyasını düz JavaScript'e çevirip src/lib/doldur-kod.ts içine metin olarak yazar.
import ts from 'typescript'
import { readFileSync, writeFileSync } from 'node:fs'
const kaynak = readFileSync(new URL('./doldur.kaynak.ts', import.meta.url), 'utf8')
const js = ts.transpileModule(kaynak, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, removeComments: true } }).outputText
const govde = js.slice(js.indexOf('async function')).trim().replace(/\n\s*/g, ' ')
new Function(`return (${govde})`)
writeFileSync(new URL('../src/lib/doldur-kod.ts', import.meta.url), `// ÜRETİLMİŞ DOSYA: scripts/kod-uret.mjs. Elle düzenlemeyin.\nexport const DOLDUR_KOD = ${JSON.stringify(govde)}\n`)
console.log('yazıldı', govde.length)
