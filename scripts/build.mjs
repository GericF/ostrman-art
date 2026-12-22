/* ==========================================================================
   Ostrman Art - build.mjs
   Povlači kritike iz Sanityja i generira statičke stranice za GitHub Pages.

   Pokretanje (Node 18+):   node scripts/build.mjs
   Rezultat:                mapa _site/ (to se objavljuje)

   Generira:
     /hr/galerija/index.html           galerija s lightboxom (HR)
     /hr/press-galerija/index.html     press galerija s lightboxom (HR)
     /en/gallery/, /en/press-gallery/  isto na engleskom
     /hr/kritike/index.html            popis kritika (HR)
     /hr/kritike/[slug]/index.html     pojedinačna kritika (HR)
     /en/critiques/index.html          popis kritika (EN)
     /en/critiques/[slug]/index.html   pojedinačna kritika (EN)
   Na početnoj osvježava 6 najnovijih radova iz galerije (oznake SANITY:RADOVI),
   kartice kritika (oznake SANITY:KRITIKE),
   popis izložbi (oznake SANITY:IZLOZBE) i brojke izložbi (data-stat).

   Postavke: scripts/sanity.json ili varijable okoline
     SANITY_PROJECT_ID, SANITY_DATASET
   Probni podaci bez Sanityja:  node scripts/build.mjs --mock putanja.json
   ========================================================================== */

import {readFile, writeFile, mkdir, cp, rm} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, '_site')
const API_VERSION = '2025-01-01'

// Što se kopira u _site (sve ostalo, npr. studio/ i scripts/, ostaje vani)
const COPY = ['index.html', 'hr', 'en', 'assets', 'CNAME', 'favicon.ico']

/* --------------------------------------------------------------------------
   Tekstovi sučelja po jeziku
   -------------------------------------------------------------------------- */
const LANG = {
  hr: {
    dir: 'hr',
    section: 'kritike',
    other: 'en',
    otherSection: 'critiques',
    listTitle: 'Kritike',
    listHeading: ['Što o slikama pišu', 'povjesničari umjetnosti'],
    listLead: 'Tekstovi povjesničara umjetnosti, kritičara i kustosa o slikama Tomislava Ostrmana, uglavnom napisani za njegove izložbe.',
    listEmpty: 'Kritike uskoro dodajemo.',
    eyebrow: 'Kritika',
    read: 'Pročitaj',
    readHidden: 'kritiku',
    all: 'Sve kritike',
    prev: 'Prethodna kritika',
    next: 'Sljedeća kritika',
    ctaEyebrow: 'Galerija',
    ctaHeading: 'Pogledajte slike o kojima se piše',
    ctaGallery: 'Pogledaj galeriju',
    ctaGalleryHref: 'galerija',
    ctaWhatsapp: 'Pitaj za dostupne slike',
    whatsapp: 'https://wa.me/385914506944?text=Pozdrav%2C%20zanima%20me%20koje%20su%20slike%20trenutno%20dostupne.',
    metaList: 'Kritike i tekstovi povjesničara umjetnosti o slikama Tomislava Ostrmana.',
    siteSuffix: 'Ostrman Art',
    skip: 'Preskoči na sadržaj',
    // Galerije
    gallery: {
      section: 'galerija',
      eyebrow: 'Galerija',
      heading: 'Radovi',
      lead: 'Slike Tomislava Ostrmana. Kliknite na sliku za veći prikaz.',
      meta: 'Galerija slika Tomislava Ostrmana, akademskog slikara iz Zagreba.',
      alt: 'Tomislav Ostrman, slika',
    },
    press: {
      section: 'press-galerija',
      eyebrow: 'Press galerija',
      heading: 'S izložbi i događanja',
      lead: 'Fotografije s otvorenja izložbi i drugih događanja. Kliknite na fotografiju za veći prikaz.',
      meta: 'Fotografije s izložbi i događanja Tomislava Ostrmana.',
      alt: 'Fotografija s izložbe',
    },
    galleryEmpty: 'Slike uskoro dodajemo.',
    sold: 'Prodano',
    price: (n) => `${n} €`,
    galleryCtaHeading: 'Zanima vas neka slika?',
    galleryCta: 'Javite se i odgovorit ću koje su slike trenutno dostupne.',
    lbClose: 'Zatvori',
    lbPrev: 'Prethodna slika',
    lbNext: 'Sljedeća slika',
    lbDialog: 'Povećani prikaz slike',
    // Izložbe
    exSolo: 'Samostalne izložbe',
    exGroup: 'Skupne izložbe',
    yearSuffix: '.',
    yearRange: (a, b) => `${a}.-${b}.`,
  },
  en: {
    dir: 'en',
    section: 'critiques',
    other: 'hr',
    otherSection: 'kritike',
    listTitle: 'Critiques',
    listHeading: ['What art historians write', 'about the paintings'],
    listLead: 'Texts by art historians, critics and curators on the paintings of Tomislav Ostrman, mostly written for his exhibitions.',
    listEmpty: 'Critiques are coming soon.',
    eyebrow: 'Critique',
    read: 'Read',
    readHidden: 'critique',
    all: 'All critiques',
    prev: 'Previous critique',
    next: 'Next critique',
    ctaEyebrow: 'Gallery',
    ctaHeading: 'See the paintings these texts are about',
    ctaGallery: 'View the gallery',
    ctaGalleryHref: 'gallery',
    ctaWhatsapp: 'Ask about available paintings',
    whatsapp: 'https://wa.me/385914506944?text=Hello%2C%20I%20would%20like%20to%20know%20which%20paintings%20are%20currently%20available.',
    metaList: 'Critiques and texts by art historians on the paintings of Tomislav Ostrman.',
    siteSuffix: 'Ostrman Art',
    skip: 'Skip to content',
    gallery: {
      section: 'gallery',
      eyebrow: 'Gallery',
      heading: 'Works',
      lead: 'Paintings by Tomislav Ostrman. Click a painting to see it larger.',
      meta: 'Gallery of paintings by Tomislav Ostrman, an academic painter from Zagreb.',
      alt: 'Tomislav Ostrman, painting',
    },
    press: {
      section: 'press-gallery',
      eyebrow: 'Press gallery',
      heading: 'From exhibitions and events',
      lead: 'Photos from exhibition openings and other events. Click a photo to see it larger.',
      meta: 'Photos from exhibitions and events of Tomislav Ostrman.',
      alt: 'Photo from an exhibition',
    },
    galleryEmpty: 'Images are coming soon.',
    sold: 'Sold',
    price: (n) => `€${n}`,
    galleryCtaHeading: 'Interested in a painting?',
    galleryCta: 'Get in touch and I will tell you which ones are currently available.',
    lbClose: 'Close',
    lbPrev: 'Previous image',
    lbNext: 'Next image',
    lbDialog: 'Enlarged image',
    exSolo: 'Solo exhibitions',
    exGroup: 'Group exhibitions',
    yearSuffix: '',
    yearRange: (a, b) => `${a}-${b}`,
  },
}

/* --------------------------------------------------------------------------
   Pomoćne funkcije
   -------------------------------------------------------------------------- */
const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const pick = (obj, lang) => (obj && (obj[lang] || obj.hr || obj.en)) || ''

const initials = (name = '') =>
  name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase()

const arrow = '<svg class="icon icon--small" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"></path><path d="M13 6l6 6-6 6"></path></svg>'
const arrowBack = '<svg class="icon icon--small" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5"></path><path d="M11 6l-6 6 6 6"></path></svg>'
const waIcon = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.4-4.1A8 8 0 1 1 8.2 18.7z"></path><path d="M9.2 9.2c.3 2.4 2.2 4.4 4.6 4.8l1-1.2 1.6.8-.3 1.4c-3.6.2-6.9-3.1-6.7-6.7l1.4-.3.8 1.6z"></path></svg>'

/* --------------------------------------------------------------------------
   Postavke i dohvat iz Sanityja
   -------------------------------------------------------------------------- */
async function loadConfig() {
  let file = {}
  const p = path.join(ROOT, 'scripts', 'sanity.json')
  if (existsSync(p)) file = JSON.parse(await readFile(p, 'utf8'))
  return {
    projectId: process.env.SANITY_PROJECT_ID || file.projectId,
    dataset: process.env.SANITY_DATASET || file.dataset || 'production',
  }
}

const IMAGE = `{
    "url": asset->url,
    "w": asset->metadata.dimensions.width,
    "h": asset->metadata.dimensions.height,
    "lqip": asset->metadata.lqip,
    caption,
    title,
    technique,
    dimensions,
    year,
    price,
    sold,
    round
  }`

const QUERY = `{
  "critiques": *[_type == "critique" && defined(slug.current) && !(_id in path("drafts.**"))]
    | order(coalesce(order, 999) asc, _createdAt asc) {
      "slug": slug.current,
      title,
      author,
      authorRole,
      excerpt,
      "authorImage": authorImage.asset->url,
      "body": {
        "hr": body.hr[]{..., _type == "image" => {"url": asset->url, alt}},
        "en": body.en[]{..., _type == "image" => {"url": asset->url, alt}}
      }
    },
  "exhibitions": *[_type == "exhibition" && defined(year) && !(_id in path("drafts.**"))]
    | order(year desc, coalesce(order, 999) asc, _createdAt asc) {year, type, venue, city, country},
  "gallery": *[_id == "gallery"][0].images[defined(asset)]${IMAGE},
  "press": *[_id == "pressGallery"][0].images[defined(asset)]${IMAGE}
}`

async function fetchContent() {
  const mockIndex = process.argv.indexOf('--mock')
  if (mockIndex !== -1) {
    const file = process.argv[mockIndex + 1]
    console.log(`Koristim probne podatke: ${file}`)
    const data = JSON.parse(await readFile(path.resolve(file), 'utf8'))
    return normalize(Array.isArray(data) ? {critiques: data} : data)
  }

  const {projectId, dataset} = await loadConfig()
  if (!projectId || projectId === 'TVOJ_PROJECT_ID') {
    throw new Error('Nema Sanity project ID-ja. Upiši ga u scripts/sanity.json ili postavi SANITY_PROJECT_ID.')
  }
  const url = `https://${projectId}.apicdn.sanity.io/v${API_VERSION}/data/query/${dataset}?query=${encodeURIComponent(QUERY)}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Sanity je vratio ${res.status}: ${await res.text()}`)
  const json = await res.json()
  return normalize(json.result || {})
}

function normalize(data) {
  return {
    critiques: data.critiques || [],
    exhibitions: data.exhibitions || [],
    gallery: (data.gallery || []).filter((img) => img && img.url),
    press: (data.press || []).filter((img) => img && img.url),
  }
}

/* --------------------------------------------------------------------------
   Portable Text -> HTML (odlomci, podnaslovi, citati, liste, linkovi, slike)
   -------------------------------------------------------------------------- */
function renderSpans(block) {
  const defs = Object.fromEntries((block.markDefs || []).map((d) => [d._key, d]))
  return (block.children || [])
    .map((span) => {
      let html = esc(span.text || '').replace(/\n/g, '<br>')
      for (const mark of span.marks || []) {
        if (mark === 'strong') html = `<strong>${html}</strong>`
        else if (mark === 'em') html = `<em>${html}</em>`
        else if (defs[mark] && defs[mark]._type === 'link' && defs[mark].href) {
          const href = defs[mark].href
          const ext = /^https?:/.test(href) ? ' rel="noopener" target="_blank"' : ''
          html = `<a href="${esc(href)}"${ext}>${html}</a>`
        }
      }
      return html
    })
    .join('')
}

function renderBody(blocks = []) {
  const out = []
  let list = null
  const closeList = () => {
    if (list) out.push(`</${list}>`)
    list = null
  }
  for (const block of blocks || []) {
    if (block._type === 'image') {
      closeList()
      if (block.url) {
        out.push(`<figure class="critique-body__figure"><img src="${esc(block.url)}?w=1200&amp;auto=format" alt="${esc(block.alt || '')}" loading="lazy"></figure>`)
      }
      continue
    }
    if (block._type !== 'block') continue
    const content = renderSpans(block)
    if (block.listItem) {
      const tag = block.listItem === 'number' ? 'ol' : 'ul'
      if (list !== tag) {
        closeList()
        list = tag
        out.push(`<${tag}>`)
      }
      out.push(`<li>${content}</li>`)
      continue
    }
    closeList()
    if (!content.trim()) continue
    if (block.style === 'h2') out.push(`<h2>${content}</h2>`)
    else if (block.style === 'blockquote') out.push(`<blockquote><p>${content}</p></blockquote>`)
    else out.push(`<p>${content}</p>`)
  }
  closeList()
  return out.join('\n          ')
}

/* --------------------------------------------------------------------------
   Header i footer preuzimaju se s početne stranice tog jezika,
   pa su uvijek isti kao na početnoj.
   -------------------------------------------------------------------------- */
function shellFromHome(homeHtml, lang, depth, otherHref, active = LANG[lang].section) {
  const head = homeHtml.match(/<head>([\s\S]*?)<\/head>/)[1]
  const fonts = head.match(/<link rel="preconnect"[\s\S]*?<link href="https:\/\/fonts[^>]*>/)[0]
  let header = homeHtml.match(/<header class="site-header">[\s\S]*?<\/header>/)[0]
  let footer = homeHtml.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)[0]

  // Početna je u /hr/ (dubina 1); dublje stranice trebaju više "../"
  const prefix = '../'.repeat(depth)
  const fix = (s) => s.replace(/(href|src)="\.\.\//g, `$1="${prefix}`)
  header = fix(header)
  footer = fix(footer)

  // Aktivni link u navigaciji = Kritike / Critiques
  header = header
    .replace(/ aria-current="page"/g, '')
    .replace(new RegExp(`(class="site-nav__link" href="[^"]*/${active}")`), '$1 aria-current="page"')

  // Prekidač jezika vodi na istu stranicu na drugom jeziku
  header = header.replace(
    /(<div class="lang-switch"[\s\S]*?<a href=")[^"]*(")/,
    `$1${otherHref}$2`,
  )

  return {fonts, header, footer, prefix}
}

function page({lang, title, description, canonical, alternate, shell, main, css = ['kritike.css'], js = []}) {
  const L = LANG[lang]
  const hrUrl = lang === 'hr' ? canonical : alternate
  const enUrl = lang === 'en' ? canonical : alternate
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${canonical}">
  <link rel="alternate" hreflang="hr" href="${hrUrl}">
  <link rel="alternate" hreflang="en" href="${enUrl}">
  <link rel="alternate" hreflang="x-default" href="${hrUrl}">
  ${shell.fonts}
  <link rel="icon" type="image/png" sizes="32x32" href="${shell.prefix}assets/img/favicon.png">
  <link rel="stylesheet" href="${shell.prefix}assets/style.css">
${css.map((f) => `  <link rel="stylesheet" href="${shell.prefix}assets/${f}">`).join('\n')}
  <script src="${shell.prefix}assets/main.js" defer></script>
${js.map((f) => `  <script src="${shell.prefix}assets/${f}" defer></script>`).join('\n')}
</head>
<body>
<a class="visually-hidden" href="#sadrzaj">${L.skip}</a>

${shell.header}
<main id="sadrzaj">
${main}
</main>

${shell.footer}

</body>
</html>
`
}

/* --------------------------------------------------------------------------
   Dijelovi stranica
   -------------------------------------------------------------------------- */
function avatar(c) {
  return c.authorImage
    ? `<img src="${esc(c.authorImage)}?w=128&amp;h=128&amp;fit=crop&amp;auto=format" alt="" width="64" height="64">`
    : esc(initials(c.author))
}

// Kartica za početnu (ista struktura kao postojeće kartice)
function homeCard(c, lang) {
  const L = LANG[lang]
  return `        <!-- PONAVLJA SE: critique -->
        <article class="critique" data-slug="${esc(c.slug)}">
          <blockquote class="critique__excerpt">
            <p data-field="excerpt">${esc(pick(c.excerpt, lang))}</p>
          </blockquote>
          <div class="critique__person">
            <div class="critique__avatar" data-field="authorImage">${avatar(c)}</div>
            <div>
              <p class="critique__author" data-field="author">${esc(c.author)}</p>
              <p class="critique__role" data-field="authorRole">${esc(pick(c.authorRole, lang))}</p>
            </div>
          </div>
          <a class="link-arrow" href="../${L.dir}/${L.section}/${esc(c.slug)}/" data-field="slug">${L.read}<span class="visually-hidden"> ${L.readHidden}: ${esc(pick(c.title, lang))}</span>${arrow}</a>
        </article>
        <!-- /PONAVLJA SE: critique -->`
}

function listMain(critiques, lang) {
  const L = LANG[lang]
  const rows = critiques.length
    ? critiques
        .map(
          (c) => `        <!-- PONAVLJA SE: critique -->
        <li class="critique-row">
          <div class="critique-row__person">
            <div class="critique__avatar">${avatar(c)}</div>
            <div>
              <p class="critique__author">${esc(c.author)}</p>
              <p class="critique-row__role">${esc(pick(c.authorRole, lang))}</p>
            </div>
          </div>
          <div class="critique-row__text">
            <h2 class="h3"><a class="critique-row__link" href="${esc(c.slug)}/">${esc(pick(c.title, lang))}</a></h2>
            ${pick(c.excerpt, lang) ? `<p class="critique-row__excerpt">${esc(pick(c.excerpt, lang))}</p>` : ''}
            <a class="link-arrow" href="${esc(c.slug)}/" aria-hidden="true" tabindex="-1">${L.read}${arrow}</a>
          </div>
        </li>
        <!-- /PONAVLJA SE: critique -->`,
        )
        .join('\n')
    : `        <li class="critique-row"><p class="muted">${L.listEmpty}</p></li>`

  return `  <section class="section section--first">
    <div class="container">
      <header class="page-head">
        <div>
          <p class="eyebrow">${L.listTitle}</p>
          <h1 class="h2 page-head__title">${L.listHeading.map((line) => `<span>${line}</span>`).join(' ')}</h1>
        </div>
        <p class="lead page-head__lead">${L.listLead}</p>
      </header>

      <ul class="critique-list">
${rows}
      </ul>
    </div>
  </section>`
}

function detailMain(c, i, critiques, lang, prefix) {
  const L = LANG[lang]
  const prev = critiques[i - 1]
  const next = critiques[i + 1]
  const body = renderBody(pick(c.body, lang))
  const navLink = (item, label, cls) =>
    item
      ? `<a class="critique-nav__link ${cls}" href="../${esc(item.slug)}/">
            <span class="critique-nav__label">${label}</span>
            <span class="critique-nav__title">${esc(pick(item.title, lang))}</span>
            <span class="critique-nav__author">${esc(item.author)}</span>
          </a>`
      : '<span></span>'

  return `  <article class="section section--first">
    <div class="container critique-page">
      <a class="link-arrow critique-page__back" href="../">${arrowBack}${L.all}</a>

      <header class="critique-page__head">
        <p class="eyebrow">${L.eyebrow}</p>
        <h1 class="critique-page__title">${esc(pick(c.title, lang))}</h1>
        <div class="critique-page__person">
          <div class="critique__avatar">${avatar(c)}</div>
          <div>
            <p class="critique__author">${esc(c.author)}</p>
            <p class="critique-row__role">${esc(pick(c.authorRole, lang))}</p>
          </div>
        </div>
      </header>

      <div class="critique-body">
          ${body}
        <p class="critique-body__signature">${esc(c.author)}</p>
      </div>

      <nav class="critique-nav" aria-label="${L.all}">
          ${navLink(prev, L.prev, 'critique-nav__link--prev')}
          ${navLink(next, L.next, 'critique-nav__link--next')}
      </nav>
    </div>
  </article>

  <section class="section">
    <div class="container critique-cta">
      <div>
        <p class="eyebrow">${L.ctaEyebrow}</p>
        <h2 class="h2">${L.ctaHeading}</h2>
      </div>
      <div class="critique-cta__actions">
        <a class="btn btn--primary" href="${L.whatsapp}">${waIcon}${L.ctaWhatsapp}</a>
        <a class="btn btn--secondary" href="${prefix}${L.dir}/${L.ctaGalleryHref}">${L.ctaGallery}</a>
      </div>
    </div>
  </section>`
}

/* --------------------------------------------------------------------------
   Glavni tijek
   -------------------------------------------------------------------------- */
/* --------------------------------------------------------------------------
   Izložbe na početnoj
   -------------------------------------------------------------------------- */
function exhibitionsHtml(exhibitions, lang) {
  const L = LANG[lang]
  const latest = Math.max(...exhibitions.map((e) => e.year))
  const column = (type, title) => {
    const items = exhibitions.filter((e) => (e.type || 'solo') === type)
    if (!items.length) return ''
    const years = [...new Set(items.map((e) => e.year))]
    const rows = years
      .map((year) => {
        // Godine starije od zadnjih 10 skrivene su iza "Prikaži sve izložbe"
        const older = year < latest - 9 ? ' ex-year--older' : ''
        const places = items
          .filter((e) => e.year === year)
          .map((e) => `<li>${esc(e.venue)}</li>`)
          .join('')
        return `            <!-- PONAVLJA SE: exhibition-year -->
            <li class="ex-year${older}">
              <span class="ex-year__year">${year}${L.yearSuffix}</span>
              <ul class="ex-year__places">${places}</ul>
            </li>`
      })
      .join('\n')
    return `        <div>
          <h3 class="h3 exhibitions__title">${title}</h3>
          <ul>
${rows}
          </ul>
        </div>`
  }
  return [column('solo', L.exSolo), column('group', L.exGroup)].filter(Boolean).join('\n')
}

function exhibitionStats(exhibitions, lang) {
  const solo = exhibitions.filter((e) => (e.type || 'solo') === 'solo')
  const years = exhibitions.map((e) => e.year)
  const croatianCities = new Set(
    solo
      .filter((e) => !e.country || /hrvatsk|croatia/i.test(e.country))
      .map((e) => (e.city || '').trim().toLowerCase())
      .filter(Boolean),
  )
  return {
    solo: String(solo.length),
    years: years.length ? LANG[lang].yearRange(Math.min(...years), Math.max(...years)) : '',
    cities: String(croatianCities.size),
  }
}

/* --------------------------------------------------------------------------
   Galerija i press galerija (mreža + lightbox)
   -------------------------------------------------------------------------- */
const sized = (url, w, extra = '') => `${url}?w=${w}&fit=max&auto=format${extra}`

// Opis rada: "Akril na platnu, 100 x 100 cm, 2024."
function workMeta(img, lang) {
  return [pick(img.technique, lang), img.dimensions, img.year ? (lang === 'hr' ? `${img.year}.` : String(img.year)) : '']
    .filter(Boolean)
    .join(', ')
}

// Kartica rada na početnoj (ista struktura kao statične kartice iz Designa)
function homePainting(img, lang) {
  const L = LANG[lang]
  const title = pick(img.title, lang)
  const meta = workMeta(img, lang)
  const r = img.w && img.h ? img.w / img.h : 1
  let cls = ''
  let style = ''
  if (img.round) cls = ' format--krug'
  else if (Math.abs(r - 1) < 0.05) cls = ' format--kvadrat'
  else if (r > 1) style = ` style="aspect-ratio: ${r.toFixed(4)}"`
  else style = ` style="aspect-ratio: ${r.toFixed(4)}; width: ${(r * 100).toFixed(2)}%"`
  const sold = img.sold ? ' painting--sold' : ''
  const alt = [title, meta].filter(Boolean).join(', ') || L.gallery.alt
  const price = img.price ? `\n          <p class="painting__price" data-field="price">${esc(L.price(img.price))}</p>` : ''
  return `        <!-- PONAVLJA SE: painting -->
        <article class="painting${sold}" data-sold="${img.sold ? 'true' : 'false'}">
          <div class="painting__media">
            <img class="painting__img${cls}" data-field="image" src="${esc(sized(img.url, 800))}" srcset="${esc(sized(img.url, 600))} 600w, ${esc(sized(img.url, 1000))} 1000w" sizes="(max-width: 768px) 100vw, 33vw" alt="${esc(alt)}"${style} loading="lazy" decoding="async">
            <span class="painting__badge" data-field="sold">${L.sold}</span>
          </div>
          ${title ? `<h3 class="painting__title" data-field="title">${esc(title)}</h3>` : ''}
          ${meta ? `<p class="painting__meta" data-field="meta">${esc(meta)}</p>` : ''}${price}
        </article>
        <!-- /PONAVLJA SE: painting -->`
}

function galleryMain(images, lang, kind) {
  const L = LANG[lang]
  const G = L[kind]
  const items = images.length
    ? images
        .map((img, i) => {
          const title = pick(img.title, lang)
          const meta = kind === 'gallery' ? workMeta(img, lang) : ''
          const caption = kind === 'gallery' ? [title, meta].filter(Boolean).join(' · ') : pick(img.caption, lang)
          const alt = (kind === 'gallery' ? [title, meta].filter(Boolean).join(', ') : caption) || `${G.alt} ${i + 1}`
          const label =
            kind === 'gallery' && (title || meta)
              ? `
          <div class="gallery-grid__caption">
            ${title ? `<p class="gallery-grid__title">${esc(title)}</p>` : ''}
            ${meta ? `<p class="gallery-grid__meta">${esc(meta)}</p>` : ''}
            ${img.sold ? `<p class="gallery-grid__sold">${L.sold}</p>` : ''}
          </div>`
              : ''
          const ratio = img.w && img.h ? ` width="${img.w}" height="${img.h}"` : ''
          const lqip = img.lqip ? ` style="background-image:url('${img.lqip}')"` : ''
          const r = img.w && img.h ? (img.w / img.h).toFixed(4) : '1'
          return `        <!-- PONAVLJA SE: gallery-image -->
        <li class="gallery-grid__item" style="--r: ${r}">
          <a class="gallery-grid__link" href="${esc(sized(img.url, 2400, '&q=85'))}" data-lightbox-item data-caption="${esc(caption)}">
            <img src="${esc(sized(img.url, 800))}"
                 srcset="${esc(sized(img.url, 400))} 400w, ${esc(sized(img.url, 800))} 800w, ${esc(sized(img.url, 1200))} 1200w"
                 sizes="(max-width: 768px) 50vw, 40vw"${ratio}
                 alt="${esc(alt)}" loading="${i < 6 ? 'eager' : 'lazy'}" decoding="async"${lqip}>
          </a>${label}
        </li>`
        })
        .join('\n')
    : `        <li class="gallery-grid__empty muted">${L.galleryEmpty}</li>`

  const cta =
    kind === 'gallery'
      ? `
  <section class="section">
    <div class="container critique-cta">
      <div>
        <h2 class="h2">${L.galleryCtaHeading}</h2>
        <p class="page-lead">${L.galleryCta}</p>
      </div>
      <div class="critique-cta__actions">
        <a class="btn btn--primary" href="${L.whatsapp}">${waIcon}${L.ctaWhatsapp}</a>
      </div>
    </div>
  </section>`
      : ''

  return `  <section class="section section--first">
    <div class="container">
      <p class="eyebrow">${G.eyebrow}</p>
      <h1 class="h2 page-title">${G.heading}</h1>
      <p class="lead page-lead">${G.lead}</p>

      <ul class="gallery-grid gallery-grid--${kind}" data-lightbox-group
          data-label-close="${L.lbClose}" data-label-prev="${L.lbPrev}" data-label-next="${L.lbNext}" data-label-dialog="${L.lbDialog}">
${items}
      </ul>
    </div>
  </section>${cta}`
}

async function write(file, html) {
  await mkdir(path.dirname(file), {recursive: true})
  await writeFile(file, html, 'utf8')
}

async function main() {
  const {critiques, exhibitions, gallery, press} = await fetchContent()
  console.log(`Iz Sanityja: ${critiques.length} kritika, ${exhibitions.length} izložbi, ${gallery.length} slika u galeriji, ${press.length} u press galeriji`)

  await rm(OUT, {recursive: true, force: true})
  await mkdir(OUT, {recursive: true})
  for (const item of COPY) {
    const src = path.join(ROOT, item)
    if (existsSync(src)) await cp(src, path.join(OUT, item), {recursive: true})
  }
  await writeFile(path.join(OUT, '.nojekyll'), '')

  const SITE = 'https://www.ostrman-art.com'

  for (const lang of ['hr', 'en']) {
    const L = LANG[lang]
    const O = LANG[L.other]
    const homeFile = path.join(OUT, L.dir, 'index.html')
    let home = await readFile(homeFile, 'utf8')

    // 1. Kartice na početnoj (samo ako postoje oznake i ima kritika)
    const markers = /(<!-- SANITY:KRITIKE START[^>]*-->)[\s\S]*?(<!-- SANITY:KRITIKE END -->)/
    if (critiques.length && markers.test(home)) {
      const cards = critiques.map((c) => homeCard(c, lang)).join('\n')
      home = home.replace(markers, `$1\n${cards}\n        $2`)
    }

    // 1a. Najnoviji radovi: prvih 6 slika iz galerije (oznake SANITY:RADOVI)
    const workMarkers = /(<!-- SANITY:RADOVI START[^>]*-->)[\s\S]*?(<!-- SANITY:RADOVI END -->)/
    if (gallery.length && workMarkers.test(home)) {
      const cards = gallery.slice(0, 6).map((img) => homePainting(img, lang)).join('\n')
      home = home.replace(workMarkers, `$1\n${cards}\n        $2`)
    }

    // 1b. Izložbe i brojke na početnoj (samo ako postoje oznake i ima izložbi)
    const exMarkers = /(<!-- SANITY:IZLOZBE START[^>]*-->)[\s\S]*?(<!-- SANITY:IZLOZBE END -->)/
    if (exhibitions.length && exMarkers.test(home)) {
      home = home.replace(exMarkers, `$1\n${exhibitionsHtml(exhibitions, lang)}\n        $2`)
      for (const [key, value] of Object.entries(exhibitionStats(exhibitions, lang))) {
        home = home.replace(new RegExp(`(data-stat="${key}">)[^<]*(<)`), `$1${value}$2`)
      }
    }
    await write(homeFile, home)

    // 1c. Galerija i press galerija
    for (const [kind, images] of [['gallery', gallery], ['press', press]]) {
      const G = L[kind]
      const OG = O[kind]
      await write(
        path.join(OUT, L.dir, G.section, 'index.html'),
        page({
          lang,
          title: `${G.eyebrow} | ${L.siteSuffix}`,
          description: G.meta,
          canonical: `${SITE}/${L.dir}/${G.section}/`,
          alternate: `${SITE}/${O.dir}/${OG.section}/`,
          shell: shellFromHome(home, lang, 2, `../../${O.dir}/${OG.section}/`, G.section),
          main: galleryMain(images, lang, kind),
          css: ['kritike.css', 'galerija.css'],
          js: ['lightbox.js'],
        }),
      )
    }

    // 2. Popis kritika
    const listShell = shellFromHome(home, lang, 2, `../../${O.dir}/${O.section}/`)
    await write(
      path.join(OUT, L.dir, L.section, 'index.html'),
      page({
        lang,
        title: `${L.listTitle} | ${L.siteSuffix}`,
        description: L.metaList,
        canonical: `${SITE}/${L.dir}/${L.section}/`,
        alternate: `${SITE}/${O.dir}/${O.section}/`,
        shell: listShell,
        main: listMain(critiques, lang),
      }),
    )

    // 3. Pojedinačne kritike
    for (const [i, c] of critiques.entries()) {
      const shell = shellFromHome(home, lang, 3, `../../../${O.dir}/${O.section}/${c.slug}/`)
      const title = pick(c.title, lang)
      await write(
        path.join(OUT, L.dir, L.section, c.slug, 'index.html'),
        page({
          lang,
          title: `${title} - ${c.author} | ${L.siteSuffix}`,
          description: pick(c.excerpt, lang) || `${title}, ${c.author}`,
          canonical: `${SITE}/${L.dir}/${L.section}/${c.slug}/`,
          alternate: `${SITE}/${O.dir}/${O.section}/${c.slug}/`,
          shell,
          main: detailMain(c, i, critiques, lang, shell.prefix),
        }),
      )
    }
  }

  console.log(`Gotovo. Stranica je u: ${path.relative(process.cwd(), OUT) || '.'}`)
}

main().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
