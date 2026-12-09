export type PortalTab =
  | 'overview'
  | 'orders'
  | 'customers'
  | 'reviews'
  | 'products'
  | 'categories'
  | 'brands'
  | 'offers'
  | 'showroom'
  | 'enquiries'
  | 'visitors'
  | 'users'
  | 'security';

export interface PortalUserDto {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'editor';
  created_at?: string;
}

export interface ProductRowDto {
  id: number;
  name: string;
  slug: string;
  category_slug: string;
  sub_category: string;
  brand_name: string;
  images_json: Array<{ url: string; alt: string }>;
  short_description: string;
  description: string;
  specs_json: Array<{ label: string; value: string }>;
  price: number | null;
  mrp: number | null;
  featured: boolean;
  status: 'available' | 'sold_out';
  stock_qty: number;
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
  product_name: string;
  message: string;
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
  isPlaceholder: boolean;
}

export interface VisitorLogDto {
  id: number;
  ip: string;
  host: string;
  method: string;
  path: string;
  event_type: 'visit' | 'admin_access' | 'enquiry' | 'blocked_ip' | string;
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

export interface OrderItemDto {
  product_slug: string;
  product_name: string;
  unit_price_inr: number;
  quantity: number;
  line_total_inr: number;
}

export interface OrderRowDto {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  address_line: string;
  city: string;
  state: string;
  pincode: string;
  notes: string;
  delivery_method: 'kozhikode_local' | 'india_courier' | 'showroom_pickup';
  payment_method: 'razorpay' | 'showroom_pickup' | 'whatsapp' | 'cod';
  payment_status: 'pending' | 'whatsapp_pending' | 'paid' | 'failed' | 'cod_pending';
  order_status: 'pending' | 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';
  subtotal_inr: number;
  shipping_inr: number;
  total_inr: number;
  created_at: string;
  items: OrderItemDto[];
}

export interface CustomerRecommendationInsightDto {
  slug: string;
  name: string;
  reason: string;
}

export interface CustomerAdminDto {
  id: number;
  name: string;
  email: string;
  phone: string;
  auth_provider: string;
  whatsapp_opt_in: boolean;
  default_city: string;
  last_login_at: string;
  created_at: string;
  orders_count: number;
  reviews_count: number;
  recent_searches: string[];
  recommended_products: CustomerRecommendationInsightDto[];
}

export interface CustomerActivityDto {
  id: number;
  customer_id: number | null;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  anon_session_id: string;
  event_type: string;
  product_slug: string;
  category_slug: string;
  search_query: string;
  meta_json: Record<string, unknown>;
  ip: string;
  created_at: string;
}

export interface ProductReviewDto {
  id: number;
  product_slug: string;
  customer_id: number;
  customer_name: string;
  rating: number;
  title: string;
  comment: string;
  verified_purchase: boolean;
  status: 'published' | 'hidden';
  created_at: string;
}

export interface TopSearchDto {
  search_query: string;
  search_count: number;
}

export interface SecurityMetaDto {
  currentIp: string;
  idleTimeoutSeconds?: number;
  activeSessionsCount?: number;
}

export interface OverviewPayload {
  user: PortalUserDto;
  products: ProductRowDto[];
  categories: CategoryRowDto[];
  brands: BrandRowDto[];
  offers: OfferRowDto[];
  showroom: ShowroomRowDto | null;
  enquiries: EnquiryRowDto[];
  orders?: OrderRowDto[];
  customers?: CustomerAdminDto[];
  customerActivities?: CustomerActivityDto[];
  reviews?: ProductReviewDto[];
  topSearches?: TopSearchDto[];
  siteSettings: {
    hero_slides_json: HeroSlideDto[];
    featured_title: string;
    featured_subtitle: string;
  } | null;
  users: PortalUserDto[];
  visitorLogs?: VisitorLogDto[];
  blockedIps?: BlockedIpDto[];
  securityMeta?: SecurityMetaDto | null;
}
