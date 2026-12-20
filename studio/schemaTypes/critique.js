import {defineType, defineField} from 'sanity'

export const critique = defineType({
  name: 'critique',
  title: 'Kritika',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Naslov kritike',
      type: 'localeString',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug (dio adrese)',
      description: 'Npr. barbara-vujanovic -> /hr/kritike/barbara-vujanovic i /en/critiques/barbara-vujanovic',
      type: 'slug',
      options: {source: 'author', maxLength: 96},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'author',
      title: 'Autor',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'authorRole',
      title: 'Uloga autora',
      description: 'Npr. Povjesničarka umjetnosti i likovna kritičarka',
      type: 'localeString',
    }),
    defineField({
      name: 'authorImage',
      title: 'Fotografija autora',
      description: 'Ako je nema, prikazuju se inicijali.',
      type: 'image',
      options: {hotspot: true},
    }),
    defineField({
      name: 'excerpt',
      title: 'Ulomak',
      description: 'Najviše 2 rečenice. Prikazuje se na karticama.',
      type: 'localeText',
    }),
    defineField({
      name: 'body',
      title: 'Tekst kritike',
      type: 'localeBlocks',
    }),
    defineField({
      name: 'order',
      title: 'Redoslijed',
      description: 'Manji broj = prikazuje se prije.',
      type: 'number',
      initialValue: 10,
    }),
  ],
  orderings: [
    {title: 'Redoslijed', name: 'orderAsc', by: [{field: 'order', direction: 'asc'}]},
  ],
  preview: {
    select: {title: 'title.hr', subtitle: 'author', media: 'authorImage'},
  },
})
