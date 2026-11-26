import type { CollectionConfig } from 'payload';
import { isAdminOrEditor, publicRead } from '@/access/roles';
import { createCollectionRevalidateHooks } from '@/hooks/revalidate';

const { afterChange, afterDelete } = createCollectionRevalidateHooks(['/', '/offers'], '/offers');

export const Offers: CollectionConfig = {
  slug: 'offers',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'startDate', 'endDate'],
  },
  access: {
    read: publicRead,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  hooks: {
    afterChange: [afterChange],
    afterDelete: [afterDelete],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'subtitle',
      type: 'textarea',
    },
    {
      name: 'badge',
      type: 'text',
    },
    {
      name: 'desktopBanner',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'mobileBanner',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'startDate',
      type: 'date',
      required: true,
    },
    {
      name: 'endDate',
      type: 'date',
      required: true,
      index: true,
    },
    {
      name: 'linkedProducts',
      type: 'relationship',
      relationTo: 'products',
      hasMany: true,
    },
    {
      name: 'ctaLabel',
      type: 'text',
      required: true,
    },
    {
      name: 'ctaLink',
      type: 'text',
      required: true,
    },
  ],
};
