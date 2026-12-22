import {defineType, defineField, defineArrayMember} from 'sanity'

/* --------------------------------------------------------------------------
   Slika u galeriji: rad s nazivom, tehnikom, dimenzijama i (neobavezno) cijenom.
   Prvih 6 slika u popisu prikazuje se na početnoj kao "Najnoviji radovi".
   -------------------------------------------------------------------------- */
const paintingImage = defineArrayMember({
  type: 'image',
  title: 'Rad',
  options: {hotspot: true},
  fields: [
    defineField({
      name: 'title',
      title: 'Naziv rada',
      type: 'localeString',
    }),
    defineField({
      name: 'technique',
      title: 'Tehnika',
      description: 'Npr. Akril na platnu / Acrylic on canvas',
      type: 'localeString',
      initialValue: {hr: 'Akril na platnu', en: 'Acrylic on canvas'},
    }),
    defineField({
      name: 'dimensions',
      title: 'Dimenzije',
      description: 'Npr. "100 x 100 cm" ili "Ø 100 cm"',
      type: 'string',
    }),
    defineField({
      name: 'year',
      title: 'Godina (neobavezno)',
      type: 'number',
    }),
    defineField({
      name: 'price',
      title: 'Cijena u eurima (neobavezno)',
      description: 'Samo broj, npr. 550. Ako je prazno, cijena se ne prikazuje.',
      type: 'number',
    }),
    defineField({
      name: 'sold',
      title: 'Prodano',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'round',
      title: 'Okrugla slika',
      description: 'Uključi za okrugla platna (npr. Ø 100 cm). Na početnoj se prikazuje kao krug.',
      type: 'boolean',
      initialValue: false,
    }),
  ],
  preview: {
    select: {media: 'asset', title: 'title.hr', dimensions: 'dimensions', sold: 'sold'},
    prepare: ({media, title, dimensions, sold}) => ({
      media,
      title: title || 'Bez naziva',
      subtitle: [dimensions, sold ? 'prodano' : ''].filter(Boolean).join(' · '),
    }),
  },
})

/* Fotografija u press galeriji: samo neobavezan opis */
const pressImage = defineArrayMember({
  type: 'image',
  options: {hotspot: true},
  fields: [
    defineField({
      name: 'caption',
      title: 'Opis (neobavezno)',
      description: 'Npr. "Otvorenje izložbe, Gradska galerija Crikvenica, 2024."',
      type: 'localeString',
    }),
  ],
  preview: {
    select: {media: 'asset', title: 'caption.hr'},
    prepare: ({media, title}) => ({media, title: title || 'Bez opisa'}),
  },
})

const imagesField = (member, description) =>
  defineField({
    name: 'images',
    title: 'Slike',
    description,
    type: 'array',
    of: [member],
    options: {layout: 'grid'},
  })

export const gallery = defineType({
  name: 'gallery',
  title: 'Galerija',
  type: 'document',
  fields: [
    imagesField(
      paintingImage,
      'Povuci više slika odjednom s računala. Najnovije stavi na početak: prvih 6 prikazuje se na početnoj stranici. Klik na sliku otvara naziv, tehniku i dimenzije.',
    ),
  ],
  preview: {prepare: () => ({title: 'Galerija'})},
})

export const pressGallery = defineType({
  name: 'pressGallery',
  title: 'Press galerija',
  type: 'document',
  fields: [
    imagesField(
      pressImage,
      'Povuci više fotografija odjednom s računala. Redoslijed mijenjaš povlačenjem.',
    ),
  ],
  preview: {prepare: () => ({title: 'Press galerija'})},
})
