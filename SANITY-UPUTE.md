# Ostrman Art - sadržaj preko Sanityja

Stranica ostaje čisti HTML (radi na GitHub Pagesu). Kritike se unose u Sanity Studio,
a skripta `scripts/build.mjs` iz njih generira statičke stranice:

- `/hr/kritike/` i `/en/critiques/` - popis kritika
- `/hr/kritike/[slug]/` i `/en/critiques/[slug]/` - pojedinačna kritika
- kartice kritika na početnoj (između oznaka `SANITY:KRITIKE` u `hr/index.html` i `en/index.html`)

Header i footer skripta uzima s početne, pa kad promijeniš početnu, promijene se i stranice kritika.

## Struktura

```
ostrman-art-pocetna/
  index.html, hr/, en/, assets/    stranica (kao i prije)
  assets/kritike.css               stilovi za stranice kritika
  studio/                          Sanity Studio (unos kritika)
  scripts/build.mjs                generira stranice -> _site/
  scripts/sanity.json              project ID
  .github/workflows/deploy.yml     automatski deploy na GitHub Pages
```

Treba ti Node.js 20 ili noviji (https://nodejs.org).

## 1. Sanity projekt i Studio

1. Napravi projekt na https://www.sanity.io/manage (Create project, dataset `production`, **public**).
   Kopiraj **Project ID**.
2. Upiši Project ID na dva mjesta:
   - `scripts/sanity.json` -> `"projectId": "..."`
   - napravi `studio/.env` s retkom `SANITY_STUDIO_PROJECT_ID=...`
3. U terminalu:
   ```
   cd studio
   npm install
   npx sanity login
   npm run dev
   ```
   Studio se otvori na http://localhost:3333.
4. Objavi Studio na internet (da Tomislav može unositi bez tvog računala):
   ```
   npm run deploy
   ```
   Bit će na https://ostrman-art.sanity.studio (ili traži drugo ime ako je zauzeto).
   Tomislava dodaš u projekt preko sanity.io/manage -> Members.

## 2. Unos kritika

Za svaku kritiku: naslov HR/EN, slug, autor, uloga HR/EN, ulomak HR/EN, tekst HR/EN, redoslijed.
Klikni **Publish** (draftovi se ne prikazuju).

Slugovi koje početna već koristi (upiši ih točno ovako):

| Kritika | slug |
|---|---|
| Barbara Vujanović | `barbara-vujanovic` |
| Branka Arh | `branka-arh` |
| Stanko Špoljarić | `stanko-spoljaric` |
| Iva Körbler | `iva-korbler` |
| Enes Quien | `enes-quien` |
| Sanda Stanaćev Bajzek (svjetonazor) | `sanda-stanacev-bazjek` |
| Sanda Stanaćev Bajzek (Homo Ludens) | `u-kraljevstvu-homo-ludensa` |
| Vanja Babić | `vanja-babic` |

Ako nema EN prijevoda, stranica prikaže HR tekst.

## 3. Pregled na svom računalu

U glavnoj mapi stranice:
```
node scripts/build.mjs
npx http-server _site -p 8080
```
Otvori http://localhost:8080/hr/kritike/

(Koristi `http-server`, a ne `serve`: `serve` miče kosu crtu s kraja adrese pa se relativni linkovi pokvare.)

## 4. GitHub Pages

1. Premjesti `deploy.yml` iz glavne mape u `.github/workflows/deploy.yml` (napravi te mape ako ne postoje).
2. Napravi repozitorij na GitHubu i pushaj cijelu mapu (`.gitignore` već preskače `node_modules` i `_site`).
3. Repo -> **Settings -> Pages -> Source: GitHub Actions**.
4. Repo -> **Settings -> Secrets and variables -> Actions -> Variables**, dodaj:
   - `SANITY_PROJECT_ID` = tvoj Project ID
5. Svaki push na `main` gradi i objavljuje stranicu.
   Adresa: `https://TVOJE-IME.github.io/IME-REPOZITORIJA/hr/`

## 5. Automatski rebuild kad se objavi kritika

Bez ovoga nova kritika se pojavi tek nakon sljedećeg pusha ili ručnog pokretanja
(Actions -> Deploy -> Run workflow).

1. GitHub -> Settings (tvog profila) -> Developer settings -> **Fine-grained tokens** -> Generate.
   Repository access: samo ovaj repo. Permissions -> **Contents: Read and write**. Kopiraj token.
2. sanity.io/manage -> projekt -> **API -> Webhooks -> Create webhook**:
   - URL: `https://api.github.com/repos/TVOJE-IME/IME-REPOZITORIJA/dispatches`
   - Dataset: `production`
   - Trigger on: Create, Update, Delete
   - Filter: `_type in ["critique", "exhibition", "gallery", "pressGallery"]`
   - Projection: `{"event_type": "sanity-publish"}`
   - HTTP method: POST
   - HTTP headers:
     - `Authorization`: `Bearer TVOJ_TOKEN`
     - `Accept`: `application/vnd.github+json`
   - Drafts: isključeno
3. Objavi kritiku u Studiju. Za 1-2 minute nova verzija je na stranici.

## 6. Vlastita domena (kasnije)

GitHub Pages radi i s ostrman-art.com:
1. Napravi datoteku `CNAME` u glavnoj mapi s jednim retkom: `www.ostrman-art.com`
2. Kod registrara domene postavi CNAME zapis `www` -> `TVOJE-IME.github.io`
3. Settings -> Pages -> Custom domain -> `www.ostrman-art.com`, uključi Enforce HTTPS.

Dok je domena na Webflowu, ne diraj DNS: testiraj na github.io adresi.

## 7. Galerija, press galerija i izložbe

U Studiju su uz Kritike još:

- **Galerija** i **Press galerija**: po jedan dokument. Povuci više slika odjednom s računala u polje "Slike", redoslijed mijenjaj povlačenjem, Publish. Opis slike je neobavezan i prikazuje se ispod slike u povećanom prikazu (lightbox).
- **Izložbe**: svaka izložba je zaseban zapis (godina, samostalna/skupna, mjesto, grad). Popis na početnoj i brojke iznad njega (broj samostalnih izložbi, raspon godina, broj gradova) skripta računa sama.

Stranice: `/hr/galerija/`, `/hr/press-galerija/`, `/en/gallery/`, `/en/press-gallery/`.
Stilovi: `assets/galerija.css`. Lightbox: `assets/lightbox.js`.

Na početnoj moraju ostati oznake `<!-- SANITY:IZLOZBE START -->` / `<!-- SANITY:IZLOZBE END -->` unutar `<div class="exhibitions">` i atributi `data-stat="solo"`, `data-stat="years"`, `data-stat="cities"` na brojkama.

Webhook mora slušati sve tipove, filter: `_type in ["critique", "exhibition", "gallery", "pressGallery"]`.
