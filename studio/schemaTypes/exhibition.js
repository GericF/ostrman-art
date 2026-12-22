import {defineType, defineField} from 'sanity'

export const exhibition = defineType({
  name: 'exhibition',
  title: 'Izložba',
  type: 'document',
  fields: [
    defineField({
      name: 'year',
      title: 'Godina',
      type: 'number',
      validation: (rule) => rule.required().integer().min(1990).max(2100),
    }),
    defineField({
      name: 'type',
      title: 'Vrsta',
      type: 'string',
      options: {
        list: [
          {title: 'Samostalna', value: 'solo'},
          {title: 'Skupna', value: 'group'},
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'solo',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'venue',
      title: 'Mjesto izložbe',
      description: 'Kako se prikazuje na stranici, npr. "Knjižnica Marina Držića, Zagreb". Isto na HR i EN.',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'city',
      title: 'Grad',
      description: 'Samo grad, npr. "Zagreb". Koristi se za brojku gradova na početnoj.',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'country',
      title: 'Država',
      description: 'Ostavi "Hrvatska" za izložbe u Hrvatskoj.',
      type: 'string',
      initialValue: 'Hrvatska',
    }),
    defineField({
      name: 'order',
      title: 'Redoslijed unutar godine',
      description: 'Manji broj = prikazuje se prije. Može ostati prazno.',
      type: 'number',
    }),
  ],
  orderings: [
    {
      title: 'Godina (najnovije prvo)',
      name: 'yearDesc',
      by: [
        {field: 'year', direction: 'desc'},
        {field: 'order', direction: 'asc'},
      ],
    },
  ],
  preview: {
    select: {year: 'year', venue: 'venue', type: 'type'},
    prepare: ({year, venue, type}) => ({
      title: venue,
      subtitle: `${year || '?'} · ${type === 'group' ? 'skupna' : 'samostalna'}`,
    }),
  },
})
