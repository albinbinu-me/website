export interface NavLink {
  label: string;
  href: string;
}

export interface HeroSlide {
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

export interface CategoryMeta {
  name: string;
  slug: string;
  description: string;
  image: string;
  imageAlt: string;
  order: number;
  isPlaceholder: boolean;
}

export interface SampleBrand {
  name: string;
  slug: string;
  tagline: string;
  image: string;
  imageAlt: string;
  isPlaceholder: boolean;
}

export interface StoreValue {
  title: string;
  description: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  image: string;
  imageAlt: string;
  isPlaceholder: boolean;
}

export const content = {
  brand: {
    name: 'Mall of Decor',
    shortName: 'MOD',
    tagline: 'Curated Home Decor & Interior Accents — Mavoor Road - Kottoli Kozhikode',
    logoPath: '/images/logo.png',
    logoAlt: 'Mall of Decor architectural emblem',
    domain: 'https://mallofdecor.in',
  },

  contact: {
    addressLine1: 'Mavoor Road - Kottoli Kozhikode',
    cityStatePin: 'Mavoor Road - Kottoli Kozhikode',
    phoneDisplay: 'Call Showroom (Kottoli)',
    phoneHref: 'tel:+918714170666',
    whatsappDigits: '918714170666',
    whatsappPlaceholderNote: 'Update WhatsApp digits in src/content/site.ts or /admin Showroom tab',
    email: 'mallofdecor.sales@gmail.com',
    emailHref: 'mailto:mallofdecor.sales@gmail.com',
    hoursLabel: 'Opening Hours',
    hoursValue: 'Open Daily - 10:00 AM – 8:30 PM',
    mapUrl:
      'https://www.google.com/maps/place/MALL+OF+DECOR/@11.2644867,75.8112772,17z/data=!4m15!1m8!3m7!1s0x3ba65b1285c37a69:0xf8ab3fa03d6147c6!2sMALL+OF+DECOR!8m2!3d11.2644867!4d75.8112772!10e1!16s%2Fg%2F11y2npqzlk!3m5!1s0x3ba65b1285c37a69:0xf8ab3fa03d6147c6!8m2!3d11.2644867!4d75.8112772!16s%2Fg%2F11y2npqzlk?entry=ttu',
    mapEmbedUrl: 'https://maps.google.com/maps?q=11.2644867,75.8112772&z=17&output=embed',
    coordinates: {
      latitude: 11.2644867,
      longitude: 75.8112772,
    },
    socials: {
      instagramLabel: 'Instagram',
      instagramHref: 'https://instagram.com/mallofdecor',
      facebookLabel: 'Facebook',
      facebookHref: 'https://facebook.com/mallofdecor',
    },
  },

  nav: {
    skipToContent: 'Skip to main content',
    menuOpenLabel: 'Open navigation menu',
    menuCloseLabel: 'Close navigation menu',
    searchPlaceholder: 'Search clocks, lamps, Buddha idols, artificial grass...',
    searchButtonLabel: 'Search',
    shopDropdownLabel: 'Shop',
    shopDropdownAllLabel: 'View All 19 Categories',
    allDepartmentsLabel: 'All Departments',
    brandTagline: 'Curated Home Decor & Interiors',
    storeLocatorLabel: 'Showroom',
    hoursCompact: 'Open Daily 10 AM – 8:30 PM',
    shortlistLabel: 'Shortlist',
    callCta: 'Call Showroom',
    whatsappCta: 'WhatsApp',
    megaPromoTitle: 'Kottoli Flagship Showroom',
    megaPromoSubtitle:
      'Compare textures, finishes & lighting scale in person on Mavoor Road, Kozhikode.',
    megaPromoCta: 'Browse Full Catalog',
    mobileDepartmentsLabel: 'Shop by Department',
    megaMenuColumns: [
      {
        title: 'Wall Art & Statements',
        items: [
          { label: 'Designer Clocks', slug: 'clocks' },
          { label: 'Canvas Paintings', slug: 'paintings' },
          { label: 'Statement Mirrors', slug: 'mirrors' },
          { label: 'Metal Wall Decor', slug: 'metal-decor' },
          { label: 'Feature Wallpaper', slug: 'wallpaper' },
          { label: 'Islamic Calligraphy', slug: 'islamic-decor' },
        ],
      },
      {
        title: 'Lighting, Zen & Curios',
        items: [
          { label: 'Lamps & Lighting', slug: 'lamps' },
          { label: 'Meditating Buddha Idols', slug: 'buddha' },
          { label: 'Indoor Water Fountains', slug: 'fountains' },
          { label: 'Sculptural Vases', slug: 'vases' },
          { label: 'Table Top Accents', slug: 'table-top' },
          { label: 'Handcrafted Curios', slug: 'curios' },
          { label: 'Natural Wood Craft', slug: 'wood-craft' },
        ],
      },
      {
        title: 'Turf, Drain Cell & Greens',
        items: [
          { label: 'Artificial Grass Turf', slug: 'grass' },
          { label: 'HDPE Drain Cells', slug: 'drain-cell' },
          { label: 'Vertical Wall Plants', slug: 'vertical-wall-plants' },
          { label: 'Indoor Plants & Palms', slug: 'plants' },
          { label: 'Floral Arrangements', slug: 'flowers' },
          { label: 'Planters & Fiber Pots', slug: 'pots' },
        ],
      },
    ],
    quickDepartments: [
      { label: 'Clocks', slug: 'clocks' },
      { label: 'Lamps', slug: 'lamps' },
      { label: 'Buddha', slug: 'buddha' },
      { label: 'Fountains', slug: 'fountains' },
      { label: 'Artificial Grass', slug: 'grass' },
      { label: 'Vertical Walls', slug: 'vertical-wall-plants' },
      { label: 'Wood Craft', slug: 'wood-craft' },
    ],
    announcementText:
      'Mavoor Road - Kottoli Kozhikode | 19 Home Decor & Improvement Departments | Enquire Directly on WhatsApp',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Products', href: '/products' },
      { label: 'Offers', href: '/offers' },
      { label: 'Gallery', href: '/gallery' },
      { label: 'About', href: '/about' },
      { label: 'Contact', href: '/contact' },
    ] satisfies NavLink[],
  },

  hero: {
    previousSlideLabel: 'Previous slide',
    nextSlideLabel: 'Next slide',
    slideDotPrefix: 'Go to slide',
    sidePromo: {
      eyebrow: 'Terrace & Garden Special',
      title: 'Artificial Grass + Drain Cell Combos',
      subtitle: 'HDPE 30mm - 50mm turf rolls & 20mm/25mm drain cells stocked in Kottoli.',
      ctaLabel: 'Explore Turf & Drain Cell',
      ctaHref: '/products?category=grass',
      image: '/images/banners/promo-turf-draincell.jpg',
      imageAlt: 'High-density artificial grass turf roll layered over HDPE drain cell mat',
    },
    slides: [
      {
        id: 'hero-showroom',
        eyebrow: 'Mall of Decor -  Mavoor Road - Kottoli Kozhikode',
        title: 'Thoughtful accents for modern Kerala homes.',
        subtitle:
          'Explore handcrafted wall clocks, serene Buddha idols, metal curios, ceramic vases, and lush artificial turf at our Mavoor Road - Kottoli Kozhikode showroom.',
        ctaLabel: 'Browse Products',
        ctaHref: '/products',
        secondaryCtaLabel: 'Visit Showroom',
        secondaryCtaHref: '/contact',
        desktopImage: '/images/banners/hero-showroom-living.jpg',
        mobileImage: '/images/banners/hero-showroom-living.jpg',
        imageAlt:
          'Curated modern Kerala living room showcase with statement gold wall clock, lamps, and ceramic vases at Mall of Decor',
        isPlaceholder: false,
      },
      {
        id: 'hero-clocks-curios',
        eyebrow: 'Signature Collection',
        title: 'Serene Buddha idols & handcrafted metal curios.',
        subtitle:
          'Compare finishes and textures in person — from gilded Buddha sculptures to vintage metal collectibles.',
        ctaLabel: 'Explore Collection',
        ctaHref: '/products?category=buddha',
        secondaryCtaLabel: 'Enquire on WhatsApp',
        secondaryCtaHref: '/contact',
        desktopImage: '/images/banners/hero-buddha-curios.jpg',
        mobileImage: '/images/banners/hero-buddha-curios.jpg',
        imageAlt:
          'White and gold meditating Buddha sculpture paired with antique bronze car curios at Mall of Decor',
        isPlaceholder: false,
      },
      {
        id: 'hero-clocks-mirrors',
        eyebrow: 'Wall Art & Timepieces',
        title: 'Statement gold clocks & sculptural wall mirrors.',
        subtitle:
          'Elevate living room feature walls with Solar Quartz sunburst dials, hammered brass mirrors, and canvas art.',
        ctaLabel: 'Shop Clocks & Mirrors',
        ctaHref: '/products?category=clocks',
        secondaryCtaLabel: 'Explore Mirrors',
        secondaryCtaHref: '/products?category=mirrors',
        desktopImage: '/images/banners/hero-clocks-wall-art.jpg',
        mobileImage: '/images/banners/hero-clocks-wall-art.jpg',
        imageAlt:
          'Sculptural hammered brass wall mirror, gold sunburst wall clock, and neutral canvas art at Mall of Decor',
        isPlaceholder: false,
      },
      {
        id: 'hero-lamps-fountains',
        eyebrow: 'Warm Lighting & Zen',
        title: 'Ambient table lamps & soothing LED fountains.',
        subtitle:
          'Pair warm rattan and driftwood bedside lamps with whispering slate cascade fountains crafted for calm evenings.',
        ctaLabel: 'Browse Lamps & Fountains',
        ctaHref: '/products?category=lamps',
        secondaryCtaLabel: 'View Fountains',
        secondaryCtaHref: '/products?category=fountains',
        desktopImage: '/images/banners/hero-lamps-fountains.jpg',
        mobileImage: '/images/banners/hero-lamps-fountains.jpg',
        imageAlt:
          'Tiered slate LED indoor fountain next to woven rattan sphere lamp and driftwood table lamp',
        isPlaceholder: false,
      },
      {
        id: 'hero-greenery',
        eyebrow: 'Balcony & Interior Styling',
        title: 'High-density artificial grass & vertical gardens.',
        subtitle:
          'Low-maintenance 30mm–50mm turf rolls, drain cells, and botanical green wall panels stocked in Kottoli.',
        ctaLabel: 'Shop Grass & Planters',
        ctaHref: '/products?category=grass',
        secondaryCtaLabel: 'View Active Offers',
        secondaryCtaHref: '/offers',
        desktopImage: '/images/banners/hero-terrace-turf.jpg',
        mobileImage: '/images/banners/hero-terrace-turf.jpg',
        imageAlt:
          'Modern villa balcony and terrace styled with emerald artificial turf, planters, and vertical wall greenery',
        isPlaceholder: false,
      },
    ] satisfies HeroSlide[],
  },

  home: {
    shopHighlights: [
      {
        title: '19 Home Decor Departments',
        subtitle: 'Clocks, lamps, drain cells, wood craft, vertical plants, turf & more',
      },
      {
        title: 'Visit Mavoor Road - Kottoli',
        subtitle: 'Compare textures, finishes, and scale at our Kozhikode showroom',
      },
      {
        title: 'Instant WhatsApp Pricing',
        subtitle: 'Tap any piece for live showroom stock & bundle quotes',
      },
      {
        title: 'Custom Turf & Wall Sizing',
        subtitle: 'Cut-to-fit artificial grass rolls & feature wallpaper guidance',
      },
    ],
    categoriesEyebrow: 'Curated Departments',
    categoriesTitle: 'Shop by Category',
    categoriesSubtitle:
      'Nineteen home decor & home improvement departments stocked in our showroom.',
    categoriesViewAll: 'View All Categories',
    scrollPrevLabel: 'Scroll left',
    scrollNextLabel: 'Scroll right',
    curatedEyebrow: 'Curated Styling Stories',
    curatedTitle: 'Featured Departments',
    curatedSubtitle: 'Signature decor lines arranged for every room and outdoor space.',
    curatedCollections: [
      {
        title: 'Designer Clocks',
        subtitle: 'Solar Quartz world map & floral dial centerpieces',
        slug: 'clocks',
        badge: 'Bestseller',
      },
      {
        title: 'Lamps & Lighting',
        subtitle: 'Warm driftwood, woven rattan & LED bonsai lamps',
        slug: 'lamps',
        badge: 'New Arrival',
      },
      {
        title: 'Buddha & Fountains',
        subtitle: '1 ft to 3 ft serenity idols & indoor waterfalls',
        slug: 'buddha',
        badge: 'Showroom Hit',
      },
      {
        title: 'Grass & Drain Cell',
        subtitle: 'HDPE 30mm–50mm turf & 20mm/25mm drainage grids',
        slug: 'grass',
        badge: 'Custom Cut',
      },
      {
        title: 'Wood Craft & Table Top',
        subtitle: 'Hand-carved teak accents, brass urlis & votives',
        slug: 'wood-craft',
        badge: 'Handcrafted',
      },
      {
        title: 'Vertical Wall Plants',
        subtitle: 'UV-safe 3D green wall panels & moss mats',
        slug: 'vertical-wall-plants',
        badge: 'Easy Install',
      },
    ],
    curatedCtaLabel: 'Explore',
    dealsHeading: 'Showroom Deals & Spotlight',
    dealsTagPrimary: 'Limited Time',
    dealsTagSecondary: 'In-Store Value',
    newArrivalsEyebrow: 'Fresh in Showroom',
    newArrivalsTitle: 'New Arrivals & Popular Picks',
    newArrivalsViewAll: 'View All Products',
    offersEyebrow: 'Showroom Offers & Events',
    offersTitle: 'New Offers & Events',
    offersSubtitle:
      'Explore featured banner promotions, seasonal decor bundles, and in-store styling events at Mavoor Road - Kottoli Kozhikode.',
    offersViewAll: 'All Offers & Events',
    featuredEyebrow: 'Mall of Decor Selections',
    featuredTitle: 'Shop Home Improvement & Decor',
    featuredSubtitle:
      'Curated picks across lighting mirrors, wall art, clocks, indoor fountains, artificial grass, and ceramic accents.',
    featuredViewAll: 'Explore Full Catalog',
    selectionTabs: [
      { id: 'all', label: 'Showroom Picks' },
      { id: 'lamps_tabletop', label: 'Lamps & Table Top' },
      { id: 'grass_drain', label: 'Grass & Drain Cell' },
      { id: 'buddha_fountains', label: 'Buddha & Fountains' },
      { id: 'plants_walls', label: 'Plants & Wall Greens' },
      { id: 'value', label: 'Best Value' },
    ],
    showroomEyebrow: 'Visit Us in Kozhikode',
    showroomTitle: 'Experience every piece in person at Mavoor Road - Kottoli Kozhikode.',
    showroomSubtitle:
      'See finishes, textures, and proportions up close. Our team helps you match pieces to your walls, lighting, and rooms.',
    showroomDirectionsCta: 'Open in Google Maps',
    showroomContactCta: 'Send an Enquiry',
    showroomExteriorImage: '/images/banners/hero-terrace-turf.jpg',
    showroomExteriorAlt:
      'Mall of Decor showroom outdoor turf and planter display at Mavoor Road - Kottoli Kozhikode',
    showroomInteriorImage: '/images/banners/hero-showroom-living.jpg',
    showroomInteriorAlt:
      'Mall of Decor showroom interior display at Mavoor Road - Kottoli Kozhikode',
    brandsEyebrow: 'Trusted Makers',
    brandsTitle: 'Featured Brands & Craft Houses',
    brandsSubtitle: 'Carefully sourced decor lines built for lasting finish and everyday elegance.',
  },

  categories: [
    {
      name: 'Clocks',
      slug: 'clocks',
      description: 'Designer wall clocks, world-map dials, and classic twin-bell table clocks.',
      image: '/images/products/clock-solar-leaf.jpg',
      imageAlt: 'Solar Quartz gold and wood wall clock',
      order: 1,
      isPlaceholder: false,
    },
    {
      name: 'Metal Decor',
      slug: 'metal-decor',
      description:
        'Sculptural metal wall art, geometric frames, and contemporary metallic accents.',
      image: '/images/placeholders/cat-metal-decor.svg',
      imageAlt: 'Metal decor category placeholder',
      order: 2,
      isPlaceholder: true,
    },
    {
      name: 'Buddha',
      slug: 'buddha',
      description: 'Serene meditating Buddha idols in white-gold, sandstone, and resin finishes.',
      image: '/images/products/buddha-white-gold.jpg',
      imageAlt: 'White and gold meditating Buddha idol',
      order: 3,
      isPlaceholder: false,
    },
    {
      name: 'Islamic Decor',
      slug: 'islamic-decor',
      description: 'Framed Arabic calligraphy, architectural motifs, and spiritual wall pieces.',
      image: '/images/placeholders/cat-islamic-decor.svg',
      imageAlt: 'Islamic decor category placeholder',
      order: 4,
      isPlaceholder: true,
    },
    {
      name: 'Paintings',
      slug: 'paintings',
      description: 'Framed canvas art, landscapes, and contemporary gallery wall sets.',
      image: '/images/products/painting-horse-crimson-ink.jpg',
      imageAlt: 'Crimson and charcoal brushstroke horse canvas painting',
      order: 5,
      isPlaceholder: false,
    },
    {
      name: 'Plants',
      slug: 'plants',
      description: 'Lifelike indoor foliage, palms, and vertical green wall panels.',
      image: '/images/products/plant-fiddle-leaf-fig-tree.jpg',
      imageAlt: 'Artificial fiddle leaf fig indoor tree in textured pot',
      order: 6,
      isPlaceholder: false,
    },
    {
      name: 'Curios',
      slug: 'curios',
      description:
        'Handcrafted vintage metal vehicles, collectibles, and tabletop conversation pieces.',
      image: '/images/products/curio-metal-jeep.jpg',
      imageAlt: 'Handcrafted metal vintage Jeep curio',
      order: 7,
      isPlaceholder: false,
    },
    {
      name: 'Grass',
      slug: 'grass',
      description: 'Natural-feel artificial turf rolls for balconies, terraces, and lawns.',
      image: '/images/products/grass-turf-closeup.jpg',
      imageAlt: 'High-density green artificial turf grass',
      order: 8,
      isPlaceholder: false,
    },
    {
      name: 'Wallpaper',
      slug: 'wallpaper',
      description: 'Textured, minimalist, and patterned wall coverings for feature walls.',
      image: '/images/placeholders/cat-wallpaper.svg',
      imageAlt: 'Wallpaper category placeholder',
      order: 9,
      isPlaceholder: true,
    },
    {
      name: 'Mirrors',
      slug: 'mirrors',
      description: 'Statement vanity, entryway, and decorative metal-framed mirrors.',
      image: '/images/placeholders/cat-mirrors.svg',
      imageAlt: 'Mirrors category placeholder',
      order: 10,
      isPlaceholder: true,
    },
    {
      name: 'Pots',
      slug: 'pots',
      description: 'Ceramic, fiber, and minimalist indoor/outdoor planter pots.',
      image: '/images/products/pot-cream-black-banded.jpg',
      imageAlt: 'Cream and matte black banded ceramic planter pot',
      order: 11,
      isPlaceholder: false,
    },
    {
      name: 'Vases',
      slug: 'vases',
      description: 'Textured ceramic, metallic-accent, and floor vases for modern interiors.',
      image: '/images/products/vase-grey-gold.jpg',
      imageAlt: 'Textured grey and gold ceramic vase',
      order: 12,
      isPlaceholder: false,
    },
    {
      name: 'Flowers',
      slug: 'flowers',
      description: 'Long-lasting floral arrangements, stems, and table centerpiece bouquets.',
      image: '/images/products/flower-lavender-rosemary-bouquet.jpg',
      imageAlt: 'Lavender and rosemary hand-tied floral bouquet',
      order: 13,
      isPlaceholder: false,
    },
    {
      name: 'Fountains',
      slug: 'fountains',
      description: 'Soothing indoor tabletop and entryway water fountains with ambient LED light.',
      image: '/images/products/fountain-tiered-slate-led.jpg',
      imageAlt: 'Tiered matte slate tabletop indoor LED water fountain',
      order: 14,
      isPlaceholder: false,
    },
    {
      name: 'Drain Cell',
      slug: 'drain-cell',
      description: '20mm and 25mm interlocking HDPE drainage cells for terrace gardens and lawns.',
      image: '/images/products/drain-cell-20mm.jpg',
      imageAlt: '20mm interlocking HDPE drainage cell mat',
      order: 15,
      isPlaceholder: false,
    },
    {
      name: 'Lamps',
      slug: 'lamps',
      description: 'Warm bed lamps, ceramic table lamps, touch night lamps, and study lighting.',
      image: '/images/products/lamp-zen-petal-driftwood.jpg',
      imageAlt: 'Zen flower petal driftwood desk and bedside lamp',
      order: 16,
      isPlaceholder: false,
    },
    {
      name: 'Table Top',
      slug: 'table-top',
      description: 'Sculptural tabletop accents, brass urlis, candle holders, globes, and trays.',
      image: '/images/products/tabletop-brass-ginkgo-sculpture.jpg',
      imageAlt: 'Sculpted brass ginkgo leaf tabletop accent',
      order: 17,
      isPlaceholder: false,
    },
    {
      name: 'Wood Craft',
      slug: 'wood-craft',
      description:
        'Hand-carved teak sculptures, mango wood bowls, wall panels, and wooden lanterns.',
      image: '/images/products/wood-craft-slice-clock.jpg',
      imageAlt: 'Handcrafted natural wood slice wall craft clock',
      order: 18,
      isPlaceholder: false,
    },
    {
      name: 'Vertical Wall Plants',
      slug: 'vertical-wall-plants',
      description: 'UV-stabilized artificial green wall mats, boxwood panels, and moss wall tiles.',
      image: '/images/products/vertical-wall-3d-botanical.jpg',
      imageAlt: '3D vertical wall plants botanical feature panel',
      order: 19,
      isPlaceholder: false,
    },
  ] satisfies CategoryMeta[],

  brands: [
    {
      name: 'Solar Quartz',
      slug: 'solar-quartz',
      tagline: 'Precision architectural timepieces',
      image: '/images/placeholders/brand-placeholder.svg',
      imageAlt: 'Solar Quartz brand mark placeholder',
      isPlaceholder: true,
    },
    {
      name: 'Time Decor',
      slug: 'time-decor',
      tagline: 'Contemporary wall & desk clocks',
      image: '/images/placeholders/brand-placeholder.svg',
      imageAlt: 'Time Decor brand mark placeholder',
      isPlaceholder: true,
    },
    {
      name: 'Artisan Metalworks',
      slug: 'artisan-metalworks',
      tagline: 'Handcrafted vintage curios & sculptures',
      image: '/images/placeholders/brand-placeholder.svg',
      imageAlt: 'Artisan Metalworks brand mark placeholder',
      isPlaceholder: true,
    },
    {
      name: 'GreenScape Turf',
      slug: 'greenscape-turf',
      tagline: 'UV-stabilized artificial grass & foliage',
      image: '/images/placeholders/brand-placeholder.svg',
      imageAlt: 'GreenScape Turf brand mark placeholder',
      isPlaceholder: true,
    },
    {
      name: 'Serene Studio',
      slug: 'serene-studio',
      tagline: 'Spiritual idols, fountains & ceramic vases',
      image: '/images/placeholders/brand-placeholder.svg',
      imageAlt: 'Serene Studio brand mark placeholder',
      isPlaceholder: true,
    },
  ] satisfies SampleBrand[],

  productsPage: {
    eyebrow: 'Showroom Catalog',
    title: 'All Home Decor',
    subtitle:
      'Browse our curated collection. No online checkout — enquire directly for availability and showroom pricing.',
    allCategoriesLabel: 'All Categories',
    allSubCategoriesLabel: 'All Types',
    subCategoryHeading: 'Sub-Category',
    searchLabel: 'Search products',
    searchPlaceholder: 'Search by product name or style...',
    filterHeading: 'Filter by Category',
    clearFiltersLabel: 'Reset Filters',
    resultsCountPrefix: 'Showing',
    resultsCountMiddle: 'of',
    resultsCountSuffix: 'pieces',
    emptyTitle: 'No matching decor pieces found',
    emptyDescription: 'Try clearing your search term or selecting a different category.',
    previousPageLabel: 'Previous',
    nextPageLabel: 'Next',
    pageIndicatorPrefix: 'Page',
    pageIndicatorSeparator: 'of',
    sortLabel: 'Sort by',
    sortFeatured: 'Featured First',
    sortPriceLow: 'Price: Low to High',
    sortPriceHigh: 'Price: High to Low',
    inStockOnlyLabel: 'In Stock Only',
    filterByHeading: 'Filter By',
    mobileFiltersBtn: 'Filters',
    categoriesFilterTitle: 'Categories',
    brandsFilterTitle: 'Brands',
    priceFilterTitle: 'Price Range',
    availabilityFilterTitle: 'Availability',
    allBrandsLabel: 'All Brands',
    allPricesLabel: 'All Prices',
    priceUnder1500Label: 'Under ₹1,500',
    price1500To3000Label: '₹1,500 – ₹3,000',
    priceAbove3000Label: 'Above ₹3,000',
  },

  productCard: {
    featuredBadge: 'Featured',
    availableBadge: 'In Stock',
    soldOutBadge: 'Sold Out',
    discountSuffix: '% OFF',
    currencySymbol: '₹',
    mrpLabel: 'MRP',
    enquireForPrice: 'Enquire for Price',
    viewDetailsLabel: 'View Details',
    whatsappQuickCta: 'Enquire on WhatsApp',
    addToShortlistLabel: 'Save to shortlist',
    removeFromShortlistLabel: 'Remove from shortlist',
  },

  shortlistDrawer: {
    title: 'Saved Decor Shortlist',
    subtitle: 'Compare pieces & send one combined WhatsApp enquiry to our showroom.',
    emptyTitle: 'Your shortlist is empty',
    emptyDescription: 'Tap the heart icon on any decor piece to save it for a quick quote.',
    browseCta: 'Browse Catalog',
    clearAllLabel: 'Clear All',
    removeLabel: 'Remove',
    sendWhatsappCta: 'Enquire All on WhatsApp',
    closeLabel: 'Close shortlist',
    whatsappMessageHeader:
      'Hello Mall of Decor! I shortlisted these items and would like pricing & availability:',
  },

  productDetail: {
    breadcrumbsHome: 'Home',
    breadcrumbsProducts: 'Products',
    breadcrumbSeparator: '/',
    categoryLabel: 'Category',
    brandLabel: 'Brand',
    availabilityLabel: 'Availability',
    priceLabel: 'Showroom Price',
    youSavePrefix: 'You save',
    specsHeading: 'Specifications',
    descriptionHeading: 'Overview',
    highlightsHeading: 'Product Highlights',
    showroomVisitHeading: 'Showroom Visit & Custom Orders',
    showroomVisitHours: 'Open Daily 10:00 AM – 8:30 PM at Mavoor Road - Kottoli Kozhikode',
    showroomVisitNote:
      'See finishes under natural light, compare scale, or request cut-to-fit turf & drain cell rolls.',
    enquireWhatsappCta: 'Enquire on WhatsApp',
    callNowCta: 'Call Now',
    enquireFormCta: 'Send Web Enquiry',
    relatedHeading: 'More in this look',
    thumbnailSelectPrefix: 'Select image',
    whatsappMessageIntro: 'Hello Mall of Decor! I would like to enquire about:',
    whatsappMessageProductPrefix: 'Product:',
    whatsappMessageUrlPrefix: 'Link:',
    whatsappMessageClosing: 'Please share availability and showroom pricing.',
    showroomNote:
      'Available to inspect in person at our Mavoor Road - Kottoli Kozhikode showroom. Call or WhatsApp to reserve or request more photos.',
  },

  offersPage: {
    eyebrow: 'Showroom Promotions & Events',
    title: 'New Offers & Showroom Events',
    subtitle:
      'Active seasonal offers, festival bundles, and in-store showcase events at Mall of Decor, Mavoor Road - Kottoli Kozhikode.',
    activeUntilPrefix: 'Valid until',
    viewOfferCta: 'View Offer Details',
    linkedProductsHeading: 'Featured Products in This Offer',
    emptyTitle: 'No active offers right now',
    emptyDescription:
      'Check back soon or message us on WhatsApp for ongoing in-store bundle pricing.',
    backToOffersLabel: 'Back to All Offers',
    enquireOfferCta: 'Enquire About This Offer',
  },

  galleryPage: {
    eyebrow: 'Inside Mall of Decor',
    title: 'Showroom & Collection Gallery',
    subtitle:
      'A closer look at our Mavoor Road - Kottoli Kozhikode displays, clocks, lamps, idols, curios, turf, and ceramic accents.',
    allFilterLabel: 'All Photos',
    closeLightboxLabel: 'Close photo preview',
    items: [
      {
        id: 'gal-clock-leaf',
        title: 'Solar Quartz Leaf Wall Clock',
        category: 'Clocks',
        image: '/images/products/clock-solar-leaf.jpg',
        imageAlt: 'Solar Quartz gold and wood leaf wall clock',
        isPlaceholder: false,
      },
      {
        id: 'gal-clock-world',
        title: 'Solar Quartz World Map Wall Clock',
        category: 'Clocks',
        image: '/images/products/clock-solar-world-map.jpg',
        imageAlt: 'Solar Quartz bronze and wood world map wall clock',
        isPlaceholder: false,
      },
      {
        id: 'gal-clock-bell',
        title: 'Classic Twin-Bell Table Clock',
        category: 'Clocks',
        image: '/images/products/clock-twin-bell-table.jpg',
        imageAlt: 'Black and white twin-bell quartz table clock',
        isPlaceholder: false,
      },
      {
        id: 'gal-buddha-white',
        title: 'White & Gold Meditating Buddha',
        category: 'Buddha',
        image: '/images/products/buddha-white-gold.jpg',
        imageAlt: 'White and gold Buddha idol displayed in showroom',
        isPlaceholder: false,
      },
      {
        id: 'gal-buddha-sandstone',
        title: 'Sandstone Gold Buddha Idol',
        category: 'Buddha',
        image: '/images/products/buddha-sandstone-gold.jpg',
        imageAlt: 'Sandstone gold Buddha idol in showroom with paintings behind',
        isPlaceholder: false,
      },
      {
        id: 'gal-vase-grey',
        title: 'Textured Grey & Gold Ceramic Vase',
        category: 'Vases',
        image: '/images/products/vase-grey-gold.jpg',
        imageAlt: 'Textured grey ceramic vase with gold flecks inside showroom',
        isPlaceholder: false,
      },
      {
        id: 'gal-curio-jeep',
        title: 'Handcrafted Metal Vintage Jeep',
        category: 'Curios',
        image: '/images/products/curio-metal-jeep.jpg',
        imageAlt: 'Handcrafted gunmetal miniature vintage Jeep on turf',
        isPlaceholder: false,
      },
      {
        id: 'gal-curio-car',
        title: 'Copper & Black Vintage Roadster',
        category: 'Curios',
        image: '/images/products/curio-metal-classic-car.jpg',
        imageAlt: 'Handcrafted copper and black classic car metal curio',
        isPlaceholder: false,
      },
      {
        id: 'gal-curio-train',
        title: 'Metal Steam Locomotive Curio',
        category: 'Curios',
        image: '/images/products/curio-metal-locomotive.jpg',
        imageAlt: 'Handcrafted steel locomotive miniature on green turf',
        isPlaceholder: false,
      },
      {
        id: 'gal-curio-moto',
        title: 'Chain-Wheel Metal Motorcycle',
        category: 'Curios',
        image: '/images/products/curio-metal-motorcycle.jpg',
        imageAlt: 'Handcrafted metal motorcycle curio with chain wheels',
        isPlaceholder: false,
      },
      {
        id: 'gal-grass-edge',
        title: 'Multi-Layer Artificial Grass Turf',
        category: 'Grass',
        image: '/images/products/grass-turf-edge.jpg',
        imageAlt: 'Cross-section of durable artificial grass turf backing',
        isPlaceholder: false,
      },
      {
        id: 'gal-fountain-slate',
        title: 'Tiered Slate LED Waterfall Fountain',
        category: 'Fountains',
        image: '/images/products/fountain-tiered-slate-led.jpg',
        imageAlt: 'Tiered matte slate tabletop indoor fountain',
        isPlaceholder: false,
      },
      {
        id: 'gal-lamp-driftwood',
        title: 'Zen Petal Crescent Driftwood Lamp',
        category: 'Lamps',
        image: '/images/products/lamp-zen-petal-driftwood.jpg',
        imageAlt: 'Crescent driftwood desk lamp with petal shade',
        isPlaceholder: false,
      },
      {
        id: 'gal-vertical-wall',
        title: '3D Tropical Vertical Green Wall Panel',
        category: 'Vertical Wall Plants',
        image: '/images/products/vertical-wall-3d-botanical.jpg',
        imageAlt: 'Indoor vertical green wall foliage panel',
        isPlaceholder: false,
      },
      {
        id: 'gal-wood-craft',
        title: 'Live-Edge Natural Wood Slice Clock',
        category: 'Wood Craft',
        image: '/images/products/wood-craft-slice-clock.jpg',
        imageAlt: 'Handcrafted live-edge wood slice wall clock',
        isPlaceholder: false,
      },
      {
        id: 'gal-showroom-wide',
        title: 'Mavoor Road - Kottoli Showroom Floor',
        category: 'Showroom',
        image: '/images/banners/hero-showroom-living.jpg',
        imageAlt: 'Mall of Decor showroom interior layout at Mavoor Road - Kottoli Kozhikode',
        isPlaceholder: false,
      },
    ] satisfies GalleryItem[],
  },

  aboutPage: {
    eyebrow: 'Our Story',
    title: 'Designed for warm, memorable spaces in Kozhikode.',
    lead: 'Mall of Decor brings together nineteen categories of interior accents under one roof at Mavoor Road - Kottoli Kozhikode — making it effortless for homeowners, architects, and gift buyers to discover pieces in person.',
    storyHeading: 'Why we built Mall of Decor',
    storyParagraphs: [
      'Home decor looks very different on a phone screen than it does under natural light. We opened Mall of Decor at Mavoor Road - Kottoli Kozhikode so families and designers can compare finishes, weights, textures, and scale before choosing the right piece for their living room, entryway, or balcony.',
      'From architectural wall clocks and serene Buddha sculptures to Islamic wall calligraphy, indoor fountains, planters, and realistic artificial turf, every shelf is curated for balanced craft and lasting visual calm.',
    ],
    valuesHeading: 'What guides our curation',
    values: [
      {
        title: 'See Before You Choose',
        description:
          'Every piece in our catalog can be experienced up close at our Mavoor Road - Kottoli Kozhikode showroom with personal guidance from our team.',
      },
      {
        title: 'Curated Across 19 Categories',
        description:
          'Whether styling a single console table or finishing a new home, find clocks, vases, curios, greenery, and wall art in one visit.',
      },
      {
        title: 'Direct, Personal Enquiries',
        description:
          'No automated carts or guesswork — message us on WhatsApp or call the showroom for instant stock checks, pricing, and room advice.',
      },
    ] satisfies StoreValue[],
    photosHeading: 'Inside Our Mavoor Road - Kottoli Kozhikode Showroom',
  },

  contactPage: {
    eyebrow: 'Get in Touch',
    title: 'Visit or Enquire with Mall of Decor',
    subtitle:
      'Have a question about an item, bulk gifting, or artificial grass sizing? Send us a message or reach us directly on WhatsApp.',
    detailsHeading: 'Showroom Details',
    addressLabel: 'Address',
    phoneLabel: 'Phone',
    whatsappLabel: 'WhatsApp',
    emailLabel: 'Email',
    hoursLabel: 'Opening Hours',
    mapHeading: 'Find Us on Google Maps',
    openMapsLabel: 'Get Directions on Google Maps',
    form: {
      heading: 'Send an Enquiry',
      subtitle: 'We respond promptly during showroom hours.',
      nameLabel: 'Your Name',
      namePlaceholder: 'Enter your full name',
      phoneLabel: 'Phone / WhatsApp Number',
      phonePlaceholder: '+91 98765 43210',
      productLabel: 'Product Interested In (Optional)',
      productPlaceholder: 'e.g. Solar Quartz World Map Clock',
      messageLabel: 'Message',
      messagePlaceholder: 'Tell us what you are looking for, preferred size, or questions...',
      honeypotLabel: 'Leave this field empty',
      submitLabel: 'Send Enquiry',
      submittingLabel: 'Sending...',
      successTitle: 'Enquiry sent successfully',
      successMessage:
        'Thank you for reaching out to Mall of Decor. Our showroom team will contact you shortly.',
      validationErrors: {
        nameRequired: 'Please enter your name (at least 2 characters).',
        phoneInvalid: 'Please enter a valid 10-digit or international phone number.',
        messageRequired: 'Please enter a short message (at least 5 characters).',
        rateLimited: 'Too many requests. Please wait a minute or reach us directly on WhatsApp.',
        genericError: 'Unable to send enquiry right now. Please try WhatsApp or call us directly.',
      },
    },
  },

  footer: {
    aboutSummary:
      'Curated home decor showroom at Mavoor Road - Kottoli Kozhikode — wall clocks, lamps, metal decor, Buddha idols, wood craft, drain cells, artificial grass, vertical wall plants, vases, and fountains.',
    quickLinksHeading: 'Explore',
    categoriesHeading: 'Popular Categories',
    visitHeading: 'Showroom',
    followHeading: 'Connect',
    whatsappDirectCta: 'Chat on WhatsApp',
    copyrightPrefix: '©',
    copyrightSuffix: 'Mall of Decor, Mavoor Road - Kottoli Kozhikode. All rights reserved.',
    noCheckoutNote: 'Showroom Showcase • Direct Enquiry Only',
  },

  floatingWhatsapp: {
    ariaLabel: 'Chat with Mall of Decor on WhatsApp',
    tooltip: 'Enquire on WhatsApp',
    backToTopLabel: 'Scroll to top',
    defaultMessage:
      'Hello Mall of Decor! I would like to enquire about your home decor collection.',
  },

  adminCsvImport: {
    heading: 'Bulk Import Products (CSV)',
    description:
      'Upload a CSV file to create or update products by slug. Required columns: name, slug, categorySlug, shortDescription.',
    downloadTemplateLabel: 'Download Sample CSV Template',
    uploadLabel: 'Choose CSV File',
    importingLabel: 'Importing products...',
    successPrefix: 'Import complete:',
    createdLabel: 'created',
    updatedLabel: 'updated',
    errorPrefix: 'Import failed:',
    rowPrefix: 'Row',
    sampleFileName: 'mall-of-decor-products-template.csv',
  },

  adminPortal: {
    title: 'Mall of Decor Admin Portal',
    subtitle: 'Manage products, offers, categories, showroom details, and customer enquiries.',
    securityBadge: 'PBKDF2-SHA256 & AES-256-GCM Encrypted Session',
    viewStorefrontLabel: 'View Storefront',
    logoutLabel: 'Sign Out',
    login: {
      heading: 'Staff Sign In',
      description: 'Authorized Mall of Decor administrators and editors only.',
      emailLabel: 'Email Address',
      emailPlaceholder: 'admin@mallofdecor.in',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter your password',
      submitLabel: 'Sign In',
      signingInLabel: 'Signing in...',
      errorFallback: 'Sign in failed. Check your email and password.',
    },
    tabs: {
      overview: 'Overview',
      products: 'Products',
      categories: 'Categories',
      brands: 'Brands',
      offers: 'Offers',
      showroom: 'Showroom & Hero',
      enquiries: 'Enquiries',
      visitors: 'Visitors & Security',
      users: 'Users',
      security: 'Account & Security',
    },
    common: {
      addNew: 'Add New',
      edit: 'Edit',
      delete: 'Delete',
      save: 'Save Changes',
      saving: 'Saving...',
      cancel: 'Cancel',
      loading: 'Loading portal data...',
      refresh: 'Refresh',
      autoSyncLabel: 'Auto-sync interval',
      autoSyncOff: 'Auto: Off',
      autoSync1m: 'Auto: 1m',
      autoSync3m: 'Auto: 3m',
      autoSync5m: 'Auto: 5m',
      autoSync10m: 'Auto: 10m',
      syncedPrefix: 'Synced',
      uploadImage: 'Upload Image',
      uploadingImage: 'Uploading...',
      imageTooLarge: 'Image must be smaller than 4 MB.',
      searchPlaceholder: 'Search items...',
      noResults: 'No items found.',
      confirmDeletePrompt: 'Are you sure you want to delete this item?',
      savedSuccess: 'Saved successfully.',
      deletedSuccess: 'Deleted successfully.',
      genericError: 'Request failed. Please verify inputs and try again.',
      roleLabel: 'Role',
      adminRole: 'Admin',
      editorRole: 'Editor',
    },
    overview: {
      heading: 'Showroom Snapshot',
      totalProducts: 'Total Products',
      inStockProducts: 'In Stock',
      activeOffers: 'Active Offers',
      totalCategories: 'Categories',
      newEnquiries: 'New Enquiries',
      recentEnquiriesHeading: 'Recent Enquiries',
    },
    products: {
      heading: 'Products Catalog',
      addTitle: 'Add Product',
      editTitle: 'Edit Product',
      nameLabel: 'Product Name',
      slugLabel: 'URL Slug',
      categoryLabel: 'Category',
      subCategoryLabel: 'Sub-Category (optional, e.g. Garden, Lawn, Bed Lamps, 1 ft)',
      brandLabel: 'Brand',
      shortDescLabel: 'Short Description',
      descLabel: 'Full Description',
      priceLabel: 'Price (INR, optional)',
      mrpLabel: 'MRP (INR, optional)',
      featuredLabel: 'Featured on Home Page',
      statusLabel: 'Availability Status',
      availableOption: 'Available',
      soldOutOption: 'Sold Out',
      imageUrlLabel: 'Primary Image URL or Upload',
      specsLabel: 'Specifications',
      addSpecLabel: 'Add Spec Row',
      specKeyPlaceholder: 'Label (e.g. Material)',
      specValuePlaceholder: 'Value (e.g. Brass & Wood)',
    },
    categories: {
      heading: 'Categories',
      addTitle: 'Add Category',
      editTitle: 'Edit Category',
      nameLabel: 'Category Name',
      slugLabel: 'Slug',
      orderLabel: 'Display Order',
      descLabel: 'Description',
      imageUrlLabel: 'Thumbnail Image URL or Upload',
    },
    brands: {
      heading: 'Brands',
      addTitle: 'Add Brand',
      editTitle: 'Edit Brand',
      nameLabel: 'Brand Name',
      slugLabel: 'Slug',
      orderLabel: 'Display Order',
      taglineLabel: 'Tagline',
      imageUrlLabel: 'Logo URL or Upload',
    },
    offers: {
      heading: 'Showroom Offers',
      addTitle: 'Create Offer',
      editTitle: 'Edit Offer',
      titleLabel: 'Offer Title',
      slugLabel: 'Slug',
      badgeLabel: 'Badge Text',
      subtitleLabel: 'Offer Summary',
      startDateLabel: 'Start Date',
      endDateLabel: 'End Date',
      ctaLabel: 'Button Label',
      ctaLinkLabel: 'Button Link',
      desktopBannerLabel: 'Desktop Banner URL or Upload',
      mobileBannerLabel: 'Mobile Banner URL or Upload',
      linkedProductsLabel: 'Linked Product Slugs (comma-separated)',
      activePill: 'Active',
      expiredPill: 'Expired',
    },
    showroom: {
      heading: 'Showroom Details',
      nameLabel: 'Showroom Name',
      addressLabel: 'Full Address',
      phoneLabel: 'Phone Display',
      whatsappLabel: 'WhatsApp Digits (e.g. 91XXXXXXXXXX)',
      hoursLabel: 'Opening Hours',
      mapLinkLabel: 'Google Maps URL',
      heroHeading: 'Home Hero Slider',
      addSlideLabel: 'Add Hero Slide',
      eyebrowLabel: 'Eyebrow',
      slideTitleLabel: 'Headline',
      slideSubtitleLabel: 'Subtitle',
      slideImageLabel: 'Slide Image URL or Upload',
      slideCtaLabel: 'Primary CTA Label',
      slideCtaHrefLabel: 'Primary CTA Link',
      slideSecondaryLabel: 'Secondary CTA Label',
      slideSecondaryHrefLabel: 'Secondary CTA Link',
      saveHeroLabel: 'Save Hero Slides',
    },
    enquiries: {
      heading: 'Customer Enquiries',
      empty: 'No enquiries received yet.',
      statusNew: 'New',
      statusContacted: 'Contacted',
      statusClosed: 'Closed',
      productPrefix: 'Product:',
      phonePrefix: 'Phone:',
    },
    users: {
      heading: 'Portal Users (Admin Only)',
      addTitle: 'Create Staff Account',
      nameLabel: 'Full Name',
      emailLabel: 'Email',
      passwordLabel: 'Initial Password (min 8 chars)',
      roleLabel: 'Role',
      createUserLabel: 'Create User',
      resetPasswordPlaceholder: 'New password (8+ chars)',
      resetPasswordLabel: 'Reset Password',
    },
    security: {
      heading: 'Account & Encryption Security',
      description:
        'Passwords are stored using salted PBKDF2-HMAC-SHA256 (210,000 iterations) and sessions are encrypted with AES-256-GCM using a SHA-256 derived key.',
      currentPasswordLabel: 'Current Password',
      newPasswordLabel: 'New Password (min 8 chars)',
      updatePasswordLabel: 'Update Password',
      passwordUpdatedMsg: 'Password updated successfully.',
    },
    visitors: {
      heading: 'Visitors, Request Logs & IP Blocking',
      subtitle:
        'Monitor visitors, customer requests, and /admin visits. Block spamming IPs across the entire site and forms for 20 minutes.',
      statTotalLogs: 'Logged Requests',
      statEnquiryRequests: 'Enquiry Requests',
      statAdminVisits: '/admin Visits',
      statActiveBlocks: 'Active 20m Blocks',
      currentIpLabel: 'Your Current IP',
      blockedIpsHeading: '20-Minute Blocked IPs (Site & Forms)',
      blockIpPlaceholder: 'IP address to block (20 mins)',
      blockReasonPlaceholder: 'Reason (e.g. Enquiry spam / abuse)',
      blockFor20mBtn: 'Block 20 Mins',
      unblockBtn: 'Unblock',
      noBlockedIps: 'No IPs are currently blocked.',
      logsHeading: 'Live Visitor & Request Logs',
      clearLogsBtn: 'Clear Logs',
      filterAll: 'All Traffic',
      filterVisits: 'Page Visits',
      filterEnquiries: 'Enquiries',
      filterAdminVisits: '/admin Visits',
      filterBlockedHits: 'IP Blocked',
      searchLogsPlaceholder: 'Filter by IP or URL path...',
      blockThisIpBtn: 'Block 20m',
      blockedBadge: 'Blocked',
      hitsSuffix: 'hits',
      expiresPrefix: 'Until',
      noLogs: 'No matching visitor logs recorded yet.',
      eventVisit: 'Visit',
      eventAdminAccess: '/admin Visit',
      eventEnquiry: 'Enquiry',
      eventBlockedIp: 'IP Blocked',
    },
  },

  seo: {
    titleTemplate: '%s | Mall of Decor — Mavoor Road - Kottoli Kozhikode',
    defaultTitle: 'Mall of Decor | Home Decor Showroom — Mavoor Road - Kottoli Kozhikode',
    defaultDescription:
      'Discover curated wall clocks, lamps, wood craft, metal decor, Buddha idols, Islamic decor, paintings, drain cells, artificial grass, vertical wall plants, vases, and fountains at Mall of Decor, Mavoor Road - Kottoli Kozhikode.',
    keywords: [
      'Mall of Decor',
      'Home decor Mavoor Road Kozhikode',
      'Home decor Kottoli',
      'Home decor Calicut',
      'Home decor Kozhikode',
      'Wall clocks Kozhikode',
      'Artificial grass and drain cell Kozhikode',
      'Buddha idols Kozhikode',
      'Lamps vases and wood craft Kerala',
    ],
    pages: {
      home: {
        title: 'Mall of Decor | Home Decor & Improvement — Mavoor Road - Kottoli Kozhikode',
        description:
          'Explore 19 curated home decor & improvement departments at Mall of Decor, Mavoor Road - Kottoli Kozhikode.',
      },
      products: {
        title: 'Products Catalog',
        description:
          'Browse all 19 home decor departments stocked at Mall of Decor, Mavoor Road - Kottoli Kozhikode. Enquire directly on WhatsApp or by phone.',
      },
      offers: {
        title: 'New Offers & Showroom Events',
        description:
          'View active seasonal banner offers and in-store showcase events at Mall of Decor, Mavoor Road - Kottoli Kozhikode.',
      },
      gallery: {
        title: 'Showroom Gallery',
        description:
          'Tour photos of Mall of Decor, Mavoor Road - Kottoli Kozhikode — wall clocks, lamps, ceramic vases, Buddha idols, vintage metal curios, and artificial grass.',
      },
      about: {
        title: 'About Mall of Decor',
        description:
          'Learn about Mall of Decor at Mavoor Road - Kottoli Kozhikode — our curation philosophy, 19 decor departments, and in-store showroom experience.',
      },
      contact: {
        title: 'Contact & Showroom Directions',
        description:
          'Visit Mall of Decor at Mavoor Road - Kottoli Kozhikode or send a product enquiry via form, WhatsApp, or phone.',
      },
    },
  },
} as const;

export type SiteContent = typeof content;
