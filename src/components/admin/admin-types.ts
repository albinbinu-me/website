export type PortalRole = 'admin' | 'editor';

export interface PortalUserDto {
  id: number;
  name: string;
  email: string;
  role: PortalRole;
  created_at?: string;
}

export interface ProductRowDto {
  id: number;
  name: string;
  slug: string;
  category_slug: string;
  sub_category?: string;
  brand_name: string;
  images_json: Array<{ url: string; alt: string }>;
  short_description: string;
  description: string;
  specs_json: Array<{ label: string; value: string }>;
  price: number | null;
  mrp: number | null;
  featured: boolean;
  status: 'available' | 'sold_out';
}

export interface CategoryRowDto {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: number;
}

export interface BrandRowDto {
  id: number;
  name: string;
  slug: string;
  tagline: string;
  image_url: string;
  sort_order: number;
}

export interface OfferRowDto {
  id: number;
  title: string;
  slug: string;
  subtitle: string;
  badge: string;
  desktop_banner: string;
  mobile_banner: string;
  start_date: string;
  end_date: string;
  linked_product_slugs_json: string[];
  cta_label: string;
  cta_link: string;
}

export interface ShowroomRowDto {
  id: number;
  name: string;
  address: string;
  phone: string;
  whatsapp_digits: string;
  hours: string;
  map_link: string;
}

export interface EnquiryRowDto {
  id: number;
  name: string;
  phone: string;
  message: string;
  product_name: string;
  status: 'new' | 'contacted' | 'closed';
  created_at: string;
}

export interface HeroSlideDto {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  desktopImage: string;
  mobileImage: string;
  imageAlt: string;
  isPlaceholder?: boolean;
}

export interface VisitorLogDto {
  id: number;
  ip: string;
  host: string;
  method: string;
  path: string;
  event_type: string;
  status_code: number;
  user_agent: string;
  location: string;
  created_at: string;
}

export interface BlockedIpDto {
  id: number;
  ip: string;
  reason: string;
  blocked_until: string;
  created_by: string;
  created_at: string;
}

export interface AllowedIpDto {
  id: number;
  ip: string;
  label: string;
  created_at: string;
}

export interface SecurityMetaDto {
  currentIp: string;
  currentHost: string;
  allowedHosts: string[];
  adminAllowedHosts: string[];
}

export interface OverviewPayload {
  user: PortalUserDto;
  products: ProductRowDto[];
  categories: CategoryRowDto[];
  brands: BrandRowDto[];
  offers: OfferRowDto[];
  showroom: ShowroomRowDto | null;
  enquiries: EnquiryRowDto[];
  siteSettings: {
    hero_slides_json: HeroSlideDto[];
    featured_title: string;
    featured_subtitle: string;
  } | null;
  users: PortalUserDto[];
  visitorLogs?: VisitorLogDto[];
  blockedIps?: BlockedIpDto[];
  allowedIps?: AllowedIpDto[];
  securityMeta?: SecurityMetaDto | null;
}
