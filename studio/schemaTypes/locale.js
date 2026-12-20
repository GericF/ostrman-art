import {defineType, defineField} from 'sanity'

// Pomoćni tipovi za dvojezična polja (HR / EN)

const languages = [
  {id: 'hr', title: 'Hrvatski'},
  {id: 'en', title: 'English'},
]

export const localeString = defineType({
  name: 'localeString',
  title: 'Tekst (HR/EN)',
  type: 'object',
  fields: languages.map((lang) =>
    defineField({name: lang.id, title: lang.title, type: 'string'}),
  ),
})

export const localeText = defineType({
  name: 'localeText',
  title: 'Duži tekst (HR/EN)',
  type: 'object',
  fields: languages.map((lang) =>
    defineField({name: lang.id, title: lang.title, type: 'text', rows: 3}),
  ),
})

const blockContent = [
  {
    type: 'block',
    styles: [
      {title: 'Odlomak', value: 'normal'},
      {title: 'Podnaslov', value: 'h2'},
      {title: 'Citat', value: 'blockquote'},
    ],
    lists: [
      {title: 'Natuknice', value: 'bullet'},
      {title: 'Brojevi', value: 'number'},
    ],
    marks: {
      decorators: [
        {title: 'Podebljano', value: 'strong'},
        {title: 'Kurziv', value: 'em'},
      ],
      annotations: [
        {
          name: 'link',
          type: 'object',
          title: 'Link',
          fields: [{name: 'href', type: 'url', title: 'URL'}],
        },
      ],
    },
  },
  {
    type: 'image',
    options: {hotspot: true},
    fields: [{name: 'alt', type: 'string', title: 'Opis slike (alt)'}],
  },
]

export const localeBlocks = defineType({
  name: 'localeBlocks',
  title: 'Tekst kritike (HR/EN)',
  type: 'object',
  fields: languages.map((lang) =>
    defineField({name: lang.id, title: lang.title, type: 'array', of: blockContent}),
  ),
})
