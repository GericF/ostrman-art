/* ==========================================================================
   Ostrman Art - ucitaj-slike.mjs
   Učitava slike preuzete sa stare stranice u Sanity:
     slike-stara-stranica/galerija/        -> dokument "Galerija"
     slike-stara-stranica/press-galerija/  -> dokument "Press galerija"

   Slike se dodaju redom po imenu datoteke (001-, 002-, ...), bez naziva
   i opisa: te tekstove Tomislav upisuje u Studiju.

   Prije ovoga preuzmi slike (iz glavne mape projekta):
     node scripts/preuzmi-slike.mjs

   Pokretanje (iz mape studio):
     npx sanity exec scripts/ucitaj-slike.mjs --with-user-token

   Sigurno je pokrenuti više puta: slika koja je već u galeriji ne dodaje se
   ponovno (Sanity prepoznaje istu datoteku), a nove se dodaju na kraj.
   ========================================================================== */

import {getCliClient} from 'sanity/cli'
import {createReadStream, existsSync} from 'node:fs'
import {readdir} from 'node:fs/promises'
import path from 'node:path'
import {randomUUID} from 'node:crypto'

const client = getCliClient({apiVersion: '2025-01-01'})

const SOURCE = path.resolve(process.cwd(), '..', 'slike-stara-stranica')
const SETS = [
  {id: 'gallery', type: 'gallery', dir: 'galerija', label: 'Galerija'},
  {id: 'pressGallery', type: 'pressGallery', dir: 'press-galerija', label: 'Press galerija'},
]
const IMAGE_EXT = /\.(jpe?g|png|webp|avif|gif|tiff?)$/i
const BATCH = 10 // nakon svakih 10 slika spremi napredak u dokument

const key = () => randomUUID().replace(/-/g, '').slice(0, 12)

async function upload(file, tries = 3) {
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      return await client.assets.upload('image', createReadStream(file), {filename: path.basename(file)})
    } catch (err) {
      if (attempt === tries) throw err
      await new Promise((r) => setTimeout(r, 1500 * attempt))
    }
  }
}

async function run({id, type, dir, label}) {
  const folder = path.join(SOURCE, dir)
  if (!existsSync(folder)) {
    console.log(`\n${label}: nema mape ${folder}. Prvo pokreni: node scripts/preuzmi-slike.mjs`)
    return
  }
  const files = (await readdir(folder)).filter((f) => IMAGE_EXT.test(f)).sort()
  console.log(`\n${label}: ${files.length} slika u ${path.relative(process.cwd(), folder)}`)
  if (!files.length) return

  // Dokument postoji samo jednom (id "gallery" / "pressGallery")
  await client.createIfNotExists({_id: id, _type: type})
  const doc = await client.getDocument(id)
  const already = new Set((doc.images || []).map((img) => img.asset && img.asset._ref).filter(Boolean))

  const draft = await client.getDocument(`drafts.${id}`)
  if (draft) {
    console.log(`   ! U Studiju postoji neobjavljena verzija (draft) dokumenta "${label}".`)
    console.log('     Slike se dodaju u objavljenu verziju. Odbaci draft u Studiju (Discard changes),')
    console.log('     inače bi njegov Publish pregazio ove slike.')
  }

  let pending = []
  let added = 0
  let skipped = 0
  let failed = 0

  const save = async () => {
    if (!pending.length) return
    await client.patch(id).setIfMissing({images: []}).append('images', pending).commit()
    added += pending.length
    pending = []
  }

  for (const [i, name] of files.entries()) {
    process.stdout.write(`   ${i + 1}/${files.length} ${name}                    \r`)
    try {
      const asset = await upload(path.join(folder, name))
      if (already.has(asset._id)) {
        skipped++
        continue
      }
      already.add(asset._id)
      pending.push({_type: 'image', _key: key(), asset: {_type: 'reference', _ref: asset._id}})
      if (pending.length >= BATCH) await save()
    } catch (err) {
      failed++
      console.log(`\n   ! ${name}: ${err.message}`)
    }
  }
  await save()

  console.log(`\n   dodano: ${added}, već postojalo: ${skipped}${failed ? `, nije uspjelo: ${failed}` : ''}`)
}

for (const set of SETS) {
  await run(set)
}
console.log('\nGotovo. Slike su objavljene; webhook pokreće objavu stranice.')
