import type { CollectionConfig } from 'payload';
import { isAdmin, isAdminFieldAccess, isAdminOrSelf, isAdminPanelUser } from '@/access/roles';

export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['name', 'email', 'role'],
  },
  access: {
    admin: isAdminPanelUser,
    read: isAdminOrSelf,
    create: async ({ req }) => {
      const user = req.user as { role?: string } | null | undefined;
      if (user?.role === 'admin') {
        return true;
      }
      const existing = await req.payload.count({ collection: 'users' });
      return existing.totalDocs === 0;
    },
    update: isAdminOrSelf,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      saveToJWT: true,
      access: {
        update: isAdminFieldAccess,
      },
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Editor', value: 'editor' },
      ],
    },
  ],
};
