import {localeString, localeText, localeBlocks} from './locale.js'
import {critique} from './critique.js'
import {exhibition} from './exhibition.js'
import {gallery, pressGallery} from './gallery.js'

export const schemaTypes = [
  localeString,
  localeText,
  localeBlocks,
  critique,
  exhibition,
  gallery,
  pressGallery,
]

// Galerija i press galerija postoje samo jednom (ne mogu se dodavati nove)
export const singletonTypes = new Set(['gallery', 'pressGallery'])
