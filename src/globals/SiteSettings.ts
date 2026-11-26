import type { GlobalConfig } from 'payload';
import { isAdminOrEditor, publicRead } from '@/access/roles';
import { siteSettingsRevalidateHook } from '@/hooks/revalidate';

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  access: {
    read: publicRead,
    update: isAdminOrEditor,
  },
  hooks: {
    afterChange: [siteSettingsRevalidateHook],
  },
  fields: [
    {
      name: 'heroSlides',
      type: 'array',
      fields: [
        {
          name: 'eyebrow',
          type: 'text',
          required: true,
        },
        {
          name: 'title',
          type: 'text',
          required: true,
        },
        {
          name: 'subtitle',
          type: 'textarea',
          required: true,
        },
        {
          name: 'ctaLabel',
          type: 'text',
          required: true,
        },
        {
          name: 'ctaHref',
          type: 'text',
          required: true,
        },
        {
          name: 'secondaryCtaLabel',
          type: 'text',
          required: true,
        },
        {
          name: 'secondaryCtaHref',
          type: 'text',
          required: true,
        },
        {
          name: 'image',
          type: 'upload',
          relationTo: 'media',
          required: true,
        },
      ],
    },
    {
      name: 'featuredTitle',
      type: 'text',
    },
    {
      name: 'featuredSubtitle',
      type: 'textarea',
    },
  ],
};
