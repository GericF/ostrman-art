import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes, singletonTypes} from './schemaTypes/index.js'

// Project "Ostrman Art" na sanity.io
const projectId = process.env.SANITY_STUDIO_PROJECT_ID || 'mzq88be8'
const dataset = process.env.SANITY_STUDIO_DATASET || 'production'

// Akcije koje su dopuštene za galeriju i press galeriju (nema brisanja ni dupliciranja)
const singletonActions = new Set(['publish', 'discardChanges', 'restore'])

export default defineConfig({
  name: 'default',
  title: 'Ostrman Art',
  projectId,
  dataset,
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Sadržaj')
          .items([
            S.listItem()
              .title('Galerija')
              .id('gallery')
              .child(S.document().schemaType('gallery').documentId('gallery').title('Galerija')),
            S.listItem()
              .title('Press galerija')
              .id('pressGallery')
              .child(
                S.document().schemaType('pressGallery').documentId('pressGallery').title('Press galerija'),
              ),
            S.divider(),
            S.listItem()
              .title('Kritike')
              .schemaType('critique')
              .child(
                S.documentTypeList('critique')
                  .title('Kritike')
                  .defaultOrdering([{field: 'order', direction: 'asc'}]),
              ),
            S.listItem()
              .title('Izložbe')
              .schemaType('exhibition')
              .child(
                S.documentTypeList('exhibition')
                  .title('Izložbe')
                  .defaultOrdering([
                    {field: 'year', direction: 'desc'},
                    {field: 'order', direction: 'asc'},
                  ]),
              ),
          ]),
    }),
    visionTool(),
  ],
  schema: {
    types: schemaTypes,
    // Galerija i press galerija ne nude se kod "Create new"
    templates: (templates) => templates.filter(({schemaType}) => !singletonTypes.has(schemaType)),
  },
  document: {
    actions: (input, context) =>
      singletonTypes.has(context.schemaType)
        ? input.filter(({action}) => action && singletonActions.has(action))
        : input,
  },
})
