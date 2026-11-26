import type { CollectionConfig } from 'payload';
import { isAdminOrEditor, publicRead } from '@/access/roles';
import { createCollectionRevalidateHooks } from '@/hooks/revalidate';

const { afterChange, afterDelete } = createCollectionRevalidateHooks(['/', '/about', '/contact']);

export const Showrooms: CollectionConfig = {
  slug: 'showrooms',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'phone', 'hours', 'isPrimary'],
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
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'address',
      type: 'textarea',
      required: true,
    },
    {
      name: 'phone',
      type: 'text',
      required: true,
    },
    {
      name: 'whatsappDigits',
      type: 'text',
    },
    {
      name: 'hours',
      type: 'text',
      required: true,
    },
    {
      name: 'mapLink',
      type: 'text',
      required: true,
    },
    {
      name: 'isPrimary',
      type: 'checkbox',
      defaultValue: true,
    },
  ],
};
