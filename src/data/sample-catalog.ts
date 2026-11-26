export type ProductStatus = 'available' | 'sold_out';

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductItem {
  id: string;
  name: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  brandName: string;
  images: Array<{
    url: string;
    alt: string;
  }>;
  shortDescription: string;
  description: string;
  specs: ProductSpec[];
  price?: number;
  mrp?: number;
  featured: boolean;
  status: ProductStatus;
}

export interface OfferItem {
  id: string;
  title: string;
  slug: string;
  subtitle: string;
  badge: string;
  desktopBanner: string;
  mobileBanner: string;
  bannerAlt: string;
  startDate: string;
  endDate: string;
  linkedProductSlugs: string[];
  ctaLabel: string;
  ctaHref: string;
}

export const sampleProducts: ProductItem[] = [
  {
    id: 'prod-clock-solar-leaf',
    name: 'Solar Quartz Leaf & Ring Wall Clock',
    slug: 'solar-quartz-leaf-ring-wall-clock',
    categorySlug: 'clocks',
    categoryName: 'Clocks',
    brandName: 'Solar Quartz',
    images: [
      {
        url: '/images/products/clock-solar-leaf.jpg',
        alt: 'Solar Quartz gold ring and carved wood leaf wall clock',
      },
    ],
    shortDescription:
      'Brushed gold concentric metal rings paired with warm textured wood leaf accents.',
    description:
      'An architectural wall clock designed as functional wall art. Features a silent sweep Solar Quartz movement, brushed brass-finish double ring frame, and sculptural wood-grain leaf blades.',
    specs: [
      { label: 'Movement', value: 'Solar Quartz Silent Sweep' },
      { label: 'Material', value: 'Brushed Metal & Engineered Wood' },
      { label: 'Finish', value: 'Matte Gold & Warm Teak' },
      { label: 'Placement', value: 'Living Room / Dining / Foyer' },
    ],
    price: 3490,
    mrp: 4290,
    featured: true,
    status: 'available',
  },
  {
    id: 'prod-clock-world-map',
    name: 'Solar Quartz World Map Wall Clock',
    slug: 'solar-quartz-world-map-wall-clock',
    categorySlug: 'clocks',
    categoryName: 'Clocks',
    brandName: 'Solar Quartz',
    images: [
      {
        url: '/images/products/clock-solar-world-map.jpg',
        alt: 'Solar Quartz bronze world map decorative wall clock',
      },
    ],
    shortDescription:
      'Open-frame bronze and gold wall clock centered around a textured world map silhouette.',
    description:
      'Make a bold focal point in living spaces, home offices, or reception lobbies. Raised gold numerals sit cleanly against a sculpted globe grid and warm wood-toned continents.',
    specs: [
      { label: 'Movement', value: 'Solar Quartz Precision' },
      { label: 'Frame', value: 'Bronze Metal Ring with Raised Numerals' },
      { label: 'Style', value: 'Contemporary Travel & Study' },
      { label: 'Power', value: '1 × AA Battery' },
    ],
    price: 3950,
    mrp: 4800,
    featured: true,
    status: 'available',
  },
  {
    id: 'prod-clock-twin-bell',
    name: 'Classic Twin-Bell Quartz Table Clock',
    slug: 'classic-twin-bell-quartz-table-clock',
    categorySlug: 'clocks',
    categoryName: 'Clocks',
    brandName: 'Time Decor',
    images: [
      {
        url: '/images/products/clock-twin-bell-table.jpg',
        alt: 'Black and white classic twin-bell quartz table clock',
      },
    ],
    shortDescription:
      'Timeless matte-black twin-bell bedside and shelf clock with high-contrast numerals.',
    description:
      'A crisp retro-inspired table clock with bold serif numbers, luminous hour dots, and polished chrome top handle — easy to read from across the room.',
    specs: [
      { label: 'Movement', value: 'Quartz Analog' },
      { label: 'Body', value: 'Matte Black Metal Case' },
      { label: 'Dial', value: 'High-Contrast White with Luminous Dots' },
      { label: 'Placement', value: 'Bedside / Study Desk / Console' },
    ],
    price: 1150,
    mrp: 1450,
    featured: false,
    status: 'available',
  },
  {
    id: 'prod-buddha-white-gold',
    name: 'White & Gold Meditating Buddha Idol',
    slug: 'white-gold-meditating-buddha-idol',
    categorySlug: 'buddha',
    categoryName: 'Buddha',
    brandName: 'Serene Studio',
    images: [
      {
        url: '/images/products/buddha-white-gold.jpg',
        alt: 'White and metallic gold meditating Buddha idol in showroom',
      },
    ],
    shortDescription:
      'Peaceful Abhaya mudra Buddha sculpture finished in satin ivory white and hand-gilded gold.',
    description:
      'Crafted with fine drapery folds and serene facial detailing, this large-format Buddha statue brings calm balance to entryways, living room niches, and meditation corners.',
    specs: [
      { label: 'Finish', value: 'Satin White with Gold Leaf Trim' },
      { label: 'Material', value: 'High-Density Polyresin' },
      { label: 'Posture', value: 'Seated Blessing (Abhaya Mudra)' },
      { label: 'Care', value: 'Dry Microfiber Wipe' },
    ],
    featured: true,
    status: 'available',
  },
  {
    id: 'prod-buddha-sandstone',
    name: 'Sandstone Finish Blessing Buddha Statue',
    slug: 'sandstone-finish-blessing-buddha-statue',
    categorySlug: 'buddha',
    categoryName: 'Buddha',
    brandName: 'Serene Studio',
    images: [
      {
        url: '/images/products/buddha-sandstone-gold.jpg',
        alt: 'Warm sandstone gold Buddha statue displayed in Mall of Decor showroom',
      },
    ],
    shortDescription:
      'Warm ochre-sandstone finish Buddha sculpture suited for wooden consoles and foyer pedestals.',
    description:
      'Warm earthy tones pair effortlessly with teak furniture, indoor plants, and ambient spotlighting. Ideal for housewarming gifts and serene interior corners.',
    specs: [
      { label: 'Finish', value: 'Warm Sandstone Ochre' },
      { label: 'Material', value: 'Hand-Finished Polyresin' },
      { label: 'Placement', value: 'Foyer / Console / Living Niche' },
      { label: 'Occasion', value: 'Home Styling & Housewarming Gift' },
    ],
    featured: true,
    status: 'available',
  },
  {
    id: 'prod-curio-jeep',
    name: 'Handcrafted Metal Vintage Jeep Curio',
    slug: 'handcrafted-metal-vintage-jeep-curio',
    categorySlug: 'curios',
    categoryName: 'Curios',
    brandName: 'Artisan Metalworks',
    images: [
      {
        url: '/images/products/curio-metal-jeep.jpg',
        alt: 'Handcrafted gunmetal miniature vintage Jeep tabletop curio',
      },
    ],
    shortDescription:
      'Welded gunmetal miniature Jeep with perforated canopy, grille details, and rolling wheels.',
    description:
      'Individually assembled from formed steel plates, mesh, and nuts for an authentic industrial craft look. Built for bookshelves, study desks, and gifting.',
    specs: [
      { label: 'Material', value: 'Hand-Welded Iron & Steel' },
      { label: 'Finish', value: 'Lacquered Gunmetal Polish' },
      { label: 'Category', value: 'Tabletop Collectible Curio' },
      { label: 'Care', value: 'Keep Dry; Dust with Soft Brush' },
    ],
    price: 1650,
    mrp: 1990,
    featured: true,
    status: 'available',
  },
  {
    id: 'prod-curio-classic-car',
    name: 'Copper & Black Vintage Roadster Curio',
    slug: 'copper-black-vintage-roadster-curio',
    categorySlug: 'curios',
    categoryName: 'Curios',
    brandName: 'Artisan Metalworks',
    images: [
      {
        url: '/images/products/curio-metal-classic-car.jpg',
        alt: 'Handcrafted copper and black vintage car metal curio',
      },
      {
        url: '/images/products/curio-metal-roadster.jpg',
        alt: 'Handcrafted open-top metal vintage roadster curio',
      },
    ],
    shortDescription: 'Two-tone copper and matte-black handcrafted classic automobile sculpture.',
    description:
      'Detailed with spring-coil accents, washer headlights, and brushed copper bonnet plating. A distinctive tabletop accent for lounges and executive desks.',
    specs: [
      { label: 'Material', value: 'Hand-Welded Iron with Copper Tone' },
      { label: 'Finish', value: 'Antique Copper & Matte Black' },
      { label: 'Placement', value: 'TV Unit / Study / Office Desk' },
    ],
    price: 1750,
    featured: false,
    status: 'available',
  },
  {
    id: 'prod-curio-locomotive',
    name: 'Handcrafted Metal Steam Locomotive',
    slug: 'handcrafted-metal-steam-locomotive',
    categorySlug: 'curios',
    categoryName: 'Curios',
    brandName: 'Artisan Metalworks',
    images: [
      {
        url: '/images/products/curio-metal-locomotive.jpg',
        alt: 'Handcrafted steel steam locomotive train miniature',
      },
    ],
    shortDescription:
      'Detailed steel steam engine sculpture crafted with spoke wheels, boiler, and hex-nut lamps.',
    description:
      'A conversation-starting industrial collectible featuring welded railings, roof bells, and a high-gloss protective lacquer coat.',
    specs: [
      { label: 'Material', value: 'Handcrafted Steel & Hardware Parts' },
      { label: 'Finish', value: 'Polished Pewter Lacquer' },
      { label: 'Placement', value: 'Bookshelf / Showcase / Gift' },
    ],
    price: 1890,
    mrp: 2250,
    featured: true,
    status: 'available',
  },
  {
    id: 'prod-curio-motorcycle',
    name: 'Chain-Wheel Metal Cruiser Motorcycle',
    slug: 'chain-wheel-metal-cruiser-motorcycle',
    categorySlug: 'curios',
    categoryName: 'Curios',
    brandName: 'Artisan Metalworks',
    images: [
      {
        url: '/images/products/curio-metal-motorcycle.jpg',
        alt: 'Handcrafted metal motorcycle curio with roller-chain wheels',
      },
    ],
    shortDescription:
      'Sculpted metal cruiser bike built with authentic roller-chain tires and spring fork.',
    description:
      'A standout gift for motorcycle enthusiasts and modern industrial shelves, crafted from steel chains, springs, and brushed metal tank plating.',
    specs: [
      { label: 'Material', value: 'Steel Chain, Coil & Formed Metal' },
      { label: 'Finish', value: 'Brushed Steel & Bronze Tint' },
      { label: 'Availability Note', value: 'Limited showroom batch' },
    ],
    price: 1490,
    featured: false,
    status: 'sold_out',
  },
  {
    id: 'prod-grass-turf',
    name: 'Premium Natural-Look Artificial Grass Turf',
    slug: 'premium-natural-look-artificial-grass-turf',
    categorySlug: 'grass',
    categoryName: 'Grass',
    brandName: 'GreenScape Turf',
    images: [
      {
        url: '/images/products/grass-turf-closeup.jpg',
        alt: 'Close-up of dual-tone green artificial grass blades',
      },
      {
        url: '/images/products/grass-turf-edge.jpg',
        alt: 'Cross-section of artificial turf pile and heavy-duty backing',
      },
      {
        url: '/images/products/grass-turf-top.jpg',
        alt: 'Top-down texture of dense artificial lawn grass',
      },
    ],
    shortDescription:
      'Soft dual-tone green turf with realistic thatch layer and heavy-duty drainage backing.',
    description:
      'Transform balconies, sit-outs, terraces, and indoor play zones with plush UV-stabilized artificial turf. Cut-to-size showroom orders available in multiple pile heights.',
    specs: [
      { label: 'Blade Tone', value: 'Multi-Tone Natural Olive & Emerald' },
      { label: 'Backing', value: 'Reinforced Weather-Resistant Latex' },
      { label: 'Use Case', value: 'Balcony / Terrace / Wall / Lawn' },
      { label: 'Sizing', value: 'Custom Roll Cut Available In-Store' },
    ],
    featured: true,
    status: 'available',
  },
  {
    id: 'prod-vase-grey-gold',
    name: 'Textured Slate Grey & Gold Ceramic Vase',
    slug: 'textured-slate-grey-gold-ceramic-vase',
    categorySlug: 'vases',
    categoryName: 'Vases',
    brandName: 'Serene Studio',
    images: [
      {
        url: '/images/products/vase-grey-gold.jpg',
        alt: 'Textured matte grey ceramic vase with gold flecks in showroom',
      },
    ],
    shortDescription:
      'Sculptural bottle-neck ceramic vase with matte slate texture and organic gold accents.',
    description:
      'Pairs effortlessly with dried pampas, eucalyptus stems, or stands solo as a minimalist centerpiece on dining tables, sideboards, and entryway consoles.',
    specs: [
      { label: 'Material', value: 'Kiln-Fired Ceramic' },
      { label: 'Finish', value: 'Matte Slate Grey with Metallic Gold' },
      { label: 'Silhouette', value: 'Wide Base, Flared Neck' },
      { label: 'Pairing', value: 'Dry Stems / Artificial Flowers / Standalone' },
    ],
    price: 1850,
    mrp: 2200,
    featured: true,
    status: 'available',
  },
];

export const sampleOffers: OfferItem[] = [
  {
    id: 'offer-living-room-refresh',
    title: 'Showroom Living Room Styling Bundle',
    slug: 'living-room-styling-bundle',
    subtitle:
      'Pair any Solar Quartz wall clock with a handcrafted vase or Buddha idol for special in-store bundle savings.',
    badge: 'Showroom Exclusive',
    desktopBanner: '/images/placeholders/offer-banner-desktop.svg',
    mobileBanner: '/images/placeholders/offer-banner-mobile.svg',
    bannerAlt: 'Living room styling bundle offer banner',
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: '2027-03-31T23:59:59.000Z',
    linkedProductSlugs: [
      'solar-quartz-leaf-ring-wall-clock',
      'solar-quartz-world-map-wall-clock',
      'textured-slate-grey-gold-ceramic-vase',
      'white-gold-meditating-buddha-idol',
    ],
    ctaLabel: 'Explore Offer Details',
    ctaHref: '/offers/living-room-styling-bundle',
  },
  {
    id: 'offer-balcony-turf',
    title: 'Balcony & Terrace Turf Makeover Offer',
    slug: 'balcony-terrace-turf-makeover',
    subtitle:
      'Special per-sq-ft pricing at Nellikode on artificial grass turf rolls plus matching planter pots and outdoor accents.',
    badge: 'Seasonal Deal',
    desktopBanner: '/images/placeholders/offer-banner-desktop.svg',
    mobileBanner: '/images/placeholders/offer-banner-mobile.svg',
    bannerAlt: 'Balcony and terrace artificial turf offer banner',
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: '2027-06-30T23:59:59.000Z',
    linkedProductSlugs: [
      'premium-natural-look-artificial-grass-turf',
      'handcrafted-metal-vintage-jeep-curio',
    ],
    ctaLabel: 'View Turf Offer',
    ctaHref: '/offers/balcony-terrace-turf-makeover',
  },
  {
    id: 'offer-expired-sample',
    title: 'Archived Onam Preview Offer',
    slug: 'archived-onam-preview',
    subtitle: 'Sample expired offer to verify automatic hiding past end date.',
    badge: 'Expired',
    desktopBanner: '/images/placeholders/offer-banner-desktop.svg',
    mobileBanner: '/images/placeholders/offer-banner-mobile.svg',
    bannerAlt: 'Expired offer banner',
    startDate: '2025-08-01T00:00:00.000Z',
    endDate: '2025-09-30T23:59:59.000Z',
    linkedProductSlugs: [],
    ctaLabel: 'Expired',
    ctaHref: '/offers',
  },
];

export function getActiveOffers(now: Date = new Date()): OfferItem[] {
  return sampleOffers.filter((offer) => {
    const start = new Date(offer.startDate);
    const end = new Date(offer.endDate);
    return start <= now && end >= now;
  });
}
