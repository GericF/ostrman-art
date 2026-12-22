import {defineType, defineField, defineArrayMember} from 'sanity'

// Jedna slika u galeriji. Opis je neobavezan.
const galleryImage = (captionHelp) =>
  defineArrayMember({
    type: 'image',
    options: {hotspot: true},
    fields: [
      defineField({
        name: 'caption',
        title: 'Opis (neobavezno)',
        description: captionHelp,
        type: 'localeString',
      }),
    ],
    preview: {
      select: {media: 'asset', title: 'caption.hr'},
      prepare: ({media, title}) => ({media, title: title || 'Bez opisa'}),
    },
  })

const imagesField = (captionHelp) =>
  defineField({
    name: 'images',
    title: 'Slike',
    description:
      'Povuci više slika odjednom s računala u ovo polje. Redoslijed mijenjaš povlačenjem. Klik na sliku otvara opis.',
    type: 'array',
    of: [galleryImage(captionHelp)],
    options: {layout: 'grid'},
  })

export const gallery = defineType({
  name: 'gallery',
  title: 'Galerija',
  type: 'document',
  fields: [
    imagesField('Npr. "Regata, akril na platnu, 100 x 100 cm". Prikazuje se ispod slike u povećanom prikazu.'),
  ],
  preview: {prepare: () => ({title: 'Galerija'})},
})

export const pressGallery = defineType({
  name: 'pressGallery',
  title: 'Press galerija',
  type: 'document',
  fields: [
    imagesField('Npr. "Otvorenje izložbe, Gradska galerija Crikvenica, 2024."'),
  ],
  preview: {prepare: () => ({title: 'Press galerija'})},
})
