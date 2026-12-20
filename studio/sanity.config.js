import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes} from './schemaTypes/index.js'

// Project "Ostrman Art" na sanity.io
const projectId = process.env.SANITY_STUDIO_PROJECT_ID || 'mzq88be8'
const dataset = process.env.SANITY_STUDIO_DATASET || 'production'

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
              .title('Kritike')
              .schemaType('critique')
              .child(
                S.documentTypeList('critique')
                  .title('Kritike')
                  .defaultOrdering([{field: 'order', direction: 'asc'}]),
              ),
          ]),
    }),
    visionTool(),
  ],
  schema: {types: schemaTypes},
})
