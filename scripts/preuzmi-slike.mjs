/* ==========================================================================
   Ostrman Art - preuzmi-slike.mjs
   Preuzima sve slike sa stare Webflow stranice (galerija i press galerija)
   u najvećoj dostupnoj veličini, redom kako su na stranici.

   Pokretanje (Node 18+), iz glavne mape projekta:
     node scripts/preuzmi-slike.mjs

   Rezultat:
     slike-stara-stranica/galerija/001-ime.jpg, 002-...
     slike-stara-stranica/press-galerija/001-ime.jpg, ...

   Brojevi na početku čuvaju redoslijed sa stare stranice.
   Mapa slike-stara-stranica je u .gitignore i ne ide na GitHub.
   ========================================================================== */

import {mkdir, writeFile, readdir} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'slike-stara-stranica')

const PAGES = [
  {name: 'galerija', url: 'https://www.ostrman-art.com/hr/galerija'},
  {name: 'press-galerija', url: 'https://www.ostrman-art.com/hr/press-galerija'},
]

// Slike koje nisu dio galerije (logo, ikone, pozadine) preskačemo
const SKIP = /(logo|icon|favicon|whatsapp|facebook|instagram|tiktok|arrow|close|menu|\.svg(\?|$))/i

/* --------------------------------------------------------------------------
   Pomoćne funkcije
   -------------------------------------------------------------------------- */
const decode = (s) =>
  s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')

// Webflow sprema manje verzije kao "ime-p-500.jpg"; original je "ime.jpg"
const toOriginal = (url) => url.replace(/-p-\d+(\.[a-z0-9]+)(\?|$)/i, '$1$2')

// Ključ za prepoznavanje iste slike u različitim veličinama
const keyOf = (url) => decodeURIComponent(toOriginal(url).split('?')[0]).toLowerCase()

function largestFromSrcset(srcset) {
  let best = null
  for (const part of srcset.split(',')) {
    const [u, size] = part.trim().split(/\s+/)
    if (!u) continue
    const w = parseInt(size, 10) || 0
    if (!best || w > best.w) best = {u, w}
  }
  return best && best.u
}

function absolute(url, base) {
  try {
    return new URL(decode(url), base).href
  } catch {
    return null
  }
}

/* --------------------------------------------------------------------------
   Izvlačenje slika iz HTML-a, redom kako se pojavljuju
   -------------------------------------------------------------------------- */
function extractImages(html, base) {
  const found = [] // {pos, url}

  // 1) <img src srcset>
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0]
    const src = (tag.match(/\ssrc="([^"]+)"/i) || [])[1]
    const srcset = (tag.match(/\ssrcset="([^"]+)"/i) || [])[1]
    let url = srcset ? largestFromSrcset(decode(srcset)) : null
    url = url || src
    if (url) found.push({pos: m.index, url})
  }

  // 2) Linkovi na slike (npr. lightbox: <a href="....jpg">)
  for (const m of html.matchAll(/<a\b[^>]*\shref="([^"]+\.(?:jpe?g|png|webp|avif|gif)(?:\?[^"]*)?)"/gi)) {
    found.push({pos: m.index, url: m[1]})
  }

  // 3) Webflow lightbox podaci: <script type="application/json" class="w-json">{"items":[{"url":...}]}
  for (const m of html.matchAll(/<script[^>]*class="[^"]*w-json[^"]*"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1])
      for (const item of data.items || []) {
        if (item.url) found.push({pos: m.index, url: item.url})
      }
    } catch {
      /* nije ispravan JSON, preskoči */
    }
  }

  // 4) Pozadinske slike u style="background-image:url(...)"
  for (const m of html.matchAll(/background-image:\s*url\((?:&quot;|["'])?([^"')&]+)(?:&quot;|["'])?\)/gi)) {
    found.push({pos: m.index, url: m[1]})
  }

  // Redoslijed na stranici, bez duplikata (ista slika u više veličina = jedna)
  found.sort((a, b) => a.pos - b.pos)
  const seen = new Map()
  for (const {url} of found) {
    const abs = absolute(url, base)
    if (!abs || !/^https?:/.test(abs) || SKIP.test(abs)) continue
    if (!/\.(jpe?g|png|webp|avif|gif)(\?|$)/i.test(abs)) continue
    const key = keyOf(abs)
    // Original (bez -p-500) je najveći; verzija sa stranice je rezerva
    if (!seen.has(key)) seen.set(key, {url: toOriginal(abs), fallback: abs})
  }
  return [...seen.values()]
}

/* --------------------------------------------------------------------------
   Preuzimanje
   -------------------------------------------------------------------------- */
function fileName(url, index) {
  let name = decodeURIComponent(url.split('?')[0].split('/').pop() || `slika-${index}`)
  // Webflow dodaje ID ispred imena: "64ab12cd34ef_IMG_1234.jpg" -> "IMG_1234.jpg"
  name = name.replace(/^[0-9a-f]{20,}_/i, '')
  name = name.replace(/[^\p{L}\p{N}._ -]+/gu, '-')
  return `${String(index).padStart(3, '0')}-${name}`
}

async function download({url, fallback}, file, tries = 3) {
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      let res = await fetch(url)
      // Ako original ne postoji, uzmi veličinu koju je stranica prikazivala
      if (res.status === 404 && fallback !== url) res = await fetch(fallback)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      await writeFile(file, Buffer.from(await res.arrayBuffer()))
      return true
    } catch (err) {
      if (attempt === tries) {
        console.log(`   ! nije uspjelo: ${url} (${err.message})`)
        return false
      }
      await new Promise((r) => setTimeout(r, 1000 * attempt))
    }
  }
}

async function main() {
  for (const {name, url} of PAGES) {
    console.log(`\n${name}: otvaram ${url}`)
    const res = await fetch(url, {headers: {'User-Agent': 'Mozilla/5.0 (preuzimanje vlastitih slika)'}})
    if (!res.ok) {
      console.log(`   ! stranica je vratila ${res.status}, preskačem`)
      continue
    }
    const images = extractImages(await res.text(), url)
    console.log(`   pronađeno slika: ${images.length}`)

    const dir = path.join(OUT, name)
    await mkdir(dir, {recursive: true})
    const existing = new Set(existsSync(dir) ? await readdir(dir) : [])

    let ok = 0
    for (const [i, img] of images.entries()) {
      const file = fileName(img.url, i + 1)
      if (existing.has(file)) {
        ok++
        continue // već preuzeto ranije
      }
      process.stdout.write(`   ${i + 1}/${images.length} ${file}\r`)
      if (await download(img, path.join(dir, file))) ok++
    }
    console.log(`\n   preuzeto: ${ok}/${images.length} -> ${path.relative(ROOT, dir)}`)
  }
  console.log('\nGotovo.')
}

main().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
