import { extraSampleProducts } from '@/data/catalog-extra';
import { officialCatalogProducts } from '@/data/catalog-official';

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
  subCategory?: string;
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
  stockQty?: number;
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

const baseProducts: ProductItem[] = [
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
    name: 'White & Gold Meditating Buddha Idol (2 ft)',
    slug: 'white-gold-meditating-buddha-idol',
    categorySlug: 'buddha',
    categoryName: 'Buddha',
    subCategory: '2 ft',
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
    name: 'Sandstone Finish Blessing Buddha Statue (2 ft)',
    slug: 'sandstone-finish-blessing-buddha-statue',
    categorySlug: 'buddha',
    categoryName: 'Buddha',
    subCategory: '2 ft',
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
    name: 'HDPE 35mm UPR Premium Lawn Grass Turf',
    slug: 'premium-natural-look-artificial-grass-turf',
    categorySlug: 'grass',
    categoryName: 'Grass',
    subCategory: 'Lawn',
    brandName: 'GreenScape Turf',
    images: [
      {
        url: '/images/products/grass-turf-closeup.jpg',
        alt: 'Close-up of dual-tone green artificial grass blades',
      },
    ],
    shortDescription:
      'Soft dual-tone green turf with realistic thatch layer and heavy-duty drainage backing.',
    description:
      'Transform balconies, sit-outs, terraces, and indoor play zones with plush UV-stabilized artificial turf. Cut-to-size showroom orders available in multiple pile heights.',
    specs: [
      { label: 'Pile Height', value: '35mm Dual-Tone Soft Yarn' },
      { label: 'Backing', value: 'Reinforced Drainage Latex' },
      { label: 'Use Case', value: 'Balcony / Terrace / Wall / Lawn' },
      { label: 'Sizing', value: 'Custom Roll Cut Available In-Store' },
    ],
    featured: true,
    status: 'available',
  },
  {
    id: 'prod-grass-vertical-panel',
    name: 'Vertical Green Wall Foliage Mat (60×40 cm)',
    slug: 'vertical-green-wall-foliage-mat',
    categorySlug: 'vertical-wall-plants',
    categoryName: 'Vertical Wall Plants',
    subCategory: '3D Botanical',
    brandName: 'GreenScape Turf',
    images: [
      {
        url: '/images/products/vertical-wall-tropical-panel.jpg',
        alt: 'Indoor vertical green wall foliage feature panel with tropical plants',
      },
    ],
    shortDescription:
      'Interlocking UV-protected artificial leaf & grass wall tiles for balconies and TV backdrops.',
    description:
      'Easy clip-together green wall mats suited for apartment balconies, compound walls, cafe corners, and staircase feature walls with zero watering required.',
    specs: [
      { label: 'Panel Size', value: '60 cm × 40 cm Interlocking Grid' },
      { label: 'Weather Rating', value: 'UV-Stabilized Outdoor & Indoor' },
      { label: 'Mounting', value: 'Cable Ties / Wall Screws' },
    ],
    price: 590,
    mrp: 750,
    featured: false,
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
  {
    id: 'prod-vase-ivory-floor',
    name: 'Tall Fluted Ivory & Brass Floor Vase',
    slug: 'tall-fluted-ivory-brass-floor-vase',
    categorySlug: 'vases',
    categoryName: 'Vases',
    brandName: 'Serene Studio',
    images: [
      {
        url: '/images/placeholders/items/tall-fluted-ivory-brass-floor-vase.svg',
        alt: 'Tall fluted ivory and brass floor vase',
      },
    ],
    shortDescription:
      'Elevated living-room corner floor vase ideal for tall pampas grass and palm stems.',
    description:
      'Designed for contemporary foyers and sofa corners, adding vertical height without cluttering floor space.',
    specs: [
      { label: 'Material', value: 'Glazed Ceramic' },
      { label: 'Placement', value: 'Living Corner / Foyer' },
      { label: 'Height Class', value: 'Tall Floor Accent' },
    ],
    price: 2650,
    mrp: 3100,
    featured: false,
    status: 'available',
  },
  {
    id: 'prod-metal-ginkgo-wall',
    name: 'Botanical Ginkgo Gold Metal Wall Sculpture',
    slug: 'botanical-ginkgo-gold-metal-wall-sculpture',
    categorySlug: 'metal-decor',
    categoryName: 'Metal Decor',
    brandName: 'Artisan Metalworks',
    images: [
      {
        url: '/images/placeholders/items/botanical-ginkgo-gold-metal-wall-sculpture.svg',
        alt: 'Botanical gold metal wall decor sculpture',
      },
    ],
    shortDescription:
      'Hand-forged layered gold & champagne metal leaf wall art for sofa and headboard walls.',
    description:
      'Lightweight powder-coated wrought iron wall panel with 3D leaf layering and concealed keyhole hooks for clean flush wall mounting.',
    specs: [
      { label: 'Material', value: 'Powder-Coated Wrought Iron' },
      { label: 'Finish', value: 'Antique Champagne Gold' },
      { label: 'Mounting', value: 'Ready-to-Hang Keyhole Hooks' },
    ],
    price: 4250,
    mrp: 5200,
    featured: true,
    status: 'available',
  },
  {
    id: 'prod-metal-sunburst',
    name: 'Geometric Sunburst Iron Wall Medallion',
    slug: 'geometric-sunburst-iron-wall-medallion',
    categorySlug: 'metal-decor',
    categoryName: 'Metal Decor',
    brandName: 'Artisan Metalworks',
    images: [
      {
        url: '/images/placeholders/items/geometric-sunburst-iron-wall-medallion.svg',
        alt: 'Geometric sunburst iron wall decor medallion',
      },
    ],
    shortDescription:
      'Radiating matte-black and brushed-gold wall centerpiece for modern dining walls.',
    description:
      'Crisp geometric spokes bring architectural symmetry to plain plaster walls, corridors, and home office backdrops.',
    specs: [
      { label: 'Material', value: 'Formed Steel Frame' },
      { label: 'Finish', value: 'Matte Black & Brushed Brass' },
    ],
    price: 2890,
    mrp: 3490,
    featured: false,
    status: 'available',
  },
  {
    id: 'prod-islamic-ayatul-kursi',
    name: 'Ayatul Kursi Laser-Cut Metal Calligraphy Art',
    slug: 'ayatul-kursi-laser-cut-metal-calligraphy',
    categorySlug: 'islamic-decor',
    categoryName: 'Islamic Decor',
    brandName: 'Serene Studio',
    images: [
      {
        url: '/images/placeholders/items/ayatul-kursi-laser-cut-metal-calligraphy.svg',
        alt: 'Ayatul Kursi Islamic calligraphy metal wall art',
      },
    ],
    shortDescription:
      'Precision laser-cut steel Ayatul Kursi wall piece with floating 1.5 cm shadow spacers.',
    description:
      'Finished in rust-resistant electrostatic matte black or champagne gold, creating an elegant 3D wall shadow under warm downlights.',
    specs: [
      { label: 'Material', value: '2mm Laser-Cut Mild Steel' },
      { label: 'Finish', value: 'Matte Black / Champagne Gold' },
      { label: 'Mounting', value: 'Stand-Off Shadow Spacers Included' },
    ],
    price: 3490,
    mrp: 4200,
    featured: true,
    status: 'available',
  },
  {
    id: 'prod-islamic-kufic-triptych',
    name: 'Framed Kufic Calligraphy 3-Piece Wall Set',
    slug: 'framed-kufic-calligraphy-3-piece-wall-set',
    categorySlug: 'islamic-decor',
    categoryName: 'Islamic Decor',
    brandName: 'Serene Studio',
    images: [
      {
        url: '/images/placeholders/items/framed-kufic-calligraphy-3-piece-wall-set.svg',
        alt: 'Framed Kufic Islamic calligraphy wall art set',
      },
    ],
    shortDescription:
      'Minimalist SubhanAllah, Alhamdulillah & AllahuAkbar framed prints on textured cotton board.',
    description:
      'Clean matte-black wooden gallery frames paired with archival print quality for calm living rooms and prayer corners.',
    specs: [
      { label: 'Set Count', value: '3 Matching Framed Panels' },
      { label: 'Frame', value: 'Matte Black Engineered Wood' },
    ],
    price: 2450,
    mrp: 2990,
    featured: false,
    status: 'available',
  },
  {
    id: 'prod-painting-coastal-triptych',
    name: 'Minimalist Gold-Foil Abstract Framed Painting',
    slug: 'minimalist-gold-foil-abstract-framed-painting',
    categorySlug: 'paintings',
    categoryName: 'Paintings',
    brandName: 'Serene Studio',
    images: [
      {
        url: '/images/placeholders/items/minimalist-gold-foil-abstract-framed-painting.svg',
        alt: 'Framed minimalist abstract gold-foil canvas painting',
      },
    ],
    shortDescription:
      'Large-format textured neutral canvas accented with subtle metallic gold leaf strokes.',
    description:
      'Neutral stone, ivory, and warm gold tones blend effortlessly with both white minimalist interiors and traditional Kerala teak furniture.',
    specs: [
      { label: 'Medium', value: 'Textured Print & Metallic Foil on Canvas' },
      { label: 'Frame', value: 'Slim Floating Brass-Tone Frame' },
    ],
    price: 2950,
    mrp: 3600,
    featured: true,
    status: 'available',
  },
  {
    id: 'prod-plant-fiddle-fig',
    name: 'Artificial Fiddle Leaf Fig Tree with Planter (4 ft)',
    slug: 'artificial-fiddle-leaf-fig-tree-4ft',
    categorySlug: 'plants',
    categoryName: 'Plants',
    subCategory: 'Big Plants',
    brandName: 'GreenScape Turf',
    images: [
      {
        url: '/images/products/plant-fiddle-leaf-fig-tree.jpg',
        alt: 'Artificial fiddle leaf fig tree in textured stoneware planter',
      },
    ],
    shortDescription:
      'Lifelike broad-leaf indoor fig tree with natural-look trunk and weighted starter pot.',
    description:
      'Brings instant indoor greenery to low-light corners, hallways, and offices with zero shedding or maintenance.',
    specs: [
      { label: 'Height', value: 'Approx. 4 Feet (120 cm)' },
      { label: 'Foliage', value: 'Bendable Wire Stems & Matte Leaves' },
    ],
    price: 2390,
    mrp: 2890,
    featured: false,
    status: 'available',
  },
  {
    id: 'prod-wallpaper-linen-pvc',
    name: 'Washable Linen-Texture PVC Wallpaper Roll (57 sq ft)',
    slug: 'washable-linen-texture-pvc-wallpaper-roll',
    categorySlug: 'wallpaper',
    categoryName: 'Wallpaper',
    brandName: 'Serene Studio',
    images: [
      {
        url: '/images/placeholders/items/washable-linen-texture-pvc-wallpaper-roll.svg',
        alt: 'Washable textured linen PVC wallpaper roll',
      },
    ],
    shortDescription:
      'Moisture-resistant subtle woven linen wallpaper roll ideal for bedrooms and TV feature walls.',
    description:
      'Durable wipe-clean PVC surface suited for Kerala humidity. Visit Mavoor Road - Kottoli Kozhikode to browse over 200 physical wallpaper swatch books.',
    specs: [
      { label: 'Roll Coverage', value: 'Approx. 57 sq. ft. (0.53m × 10m)' },
      { label: 'Material', value: 'Non-Woven Backed Textured PVC' },
      { label: 'Maintenance', value: 'Damp Cloth Wipeable' },
    ],
    price: 1450,
    mrp: 1850,
    featured: true,
    status: 'available',
  },
  {
    id: 'prod-mirror-brass-round',
    name: 'Brushed Brass Round Wall Mirror (24 inch)',
    slug: 'brushed-brass-round-wall-mirror-24in',
    categorySlug: 'mirrors',
    categoryName: 'Mirrors',
    brandName: 'Artisan Metalworks',
    images: [
      {
        url: '/images/placeholders/items/brushed-brass-round-wall-mirror-24in.svg',
        alt: 'Round brushed brass metal framed wall mirror',
      },
    ],
    shortDescription:
      'Distortion-free 5mm HD mirror glass framed in sleek brushed brass aluminum alloy.',
    description:
      'Elevates washbasin counters, entryways, and dressing consoles with slim Apple-clean metal bezel proportions.',
    specs: [
      { label: 'Diameter', value: '24 Inches (60 cm)' },
      { label: 'Glass', value: '5mm Copper-Free HD Mirror' },
      { label: 'Frame', value: 'Rust-Proof Brushed Brass Aluminum' },
    ],
    price: 3250,
    mrp: 3990,
    featured: true,
    status: 'available',
  },
  {
    id: 'prod-mirror-led-backlit',
    name: 'Warm-White LED Backlit Pebble Vanity Mirror',
    slug: 'warm-white-led-backlit-pebble-mirror',
    categorySlug: 'mirrors',
    categoryName: 'Mirrors',
    brandName: 'Serene Studio',
    images: [
      {
        url: '/images/placeholders/items/warm-white-led-backlit-pebble-mirror.svg',
        alt: 'LED backlit designer vanity and foyer wall mirror',
      },
    ],
    shortDescription:
      'Touch-sensor 3-tone LED illuminated designer mirror for wash areas and dressing spaces.',
    description:
      'Switch smoothly between warm, neutral, and cool daylight tones with integrated touch dimmer.',
    specs: [
      { label: 'Lighting', value: '3000K / 4000K / 6000K Touch Sensor' },
      { label: 'Power', value: '220V AC Direct Concealed Driver' },
    ],
    featured: false,
    status: 'available',
  },
  {
    id: 'prod-pots-fluted-set',
    name: 'Fluted Matte Fiberstone Planter Pots (Set of 3)',
    slug: 'fluted-matte-fiberstone-planter-pots-set',
    categorySlug: 'pots',
    categoryName: 'Pots',
    brandName: 'GreenScape Turf',
    images: [
      {
        url: '/images/placeholders/items/fluted-matte-fiberstone-planter-pots-set.svg',
        alt: 'Fluted matte stone-finish balcony and indoor planter pots',
      },
    ],
    shortDescription:
      'Lightweight weather-resistant vertical-ribbed pots in warm alabaster and charcoal.',
    description:
      'Designed for living room corners, balconies, and covered sit-outs — durable fiberstone finish without heavy concrete weight.',
    specs: [
      { label: 'Set Sizes', value: 'Small, Medium & Tall Nesting Trio' },
      { label: 'Material', value: 'Reinforced Fiber-Resin Composite' },
    ],
    price: 2150,
    mrp: 2600,
    featured: false,
    status: 'available',
  },
  {
    id: 'prod-flowers-eucalyptus-bouquet',
    name: 'Velvet Rose & Silver Eucalyptus Table Bouquet',
    slug: 'velvet-rose-silver-eucalyptus-bouquet',
    categorySlug: 'flowers',
    categoryName: 'Flowers',
    subCategory: 'Bouquets',
    brandName: 'Serene Studio',
    images: [
      {
        url: '/images/placeholders/items/velvet-rose-silver-eucalyptus-bouquet.svg',
        alt: 'Artificial velvet rose and eucalyptus floral arrangement',
      },
    ],
    shortDescription:
      'Ready-to-style soft-touch floral stem bundle curated for ceramic and glass vases.',
    description:
      'Naturalistic petal veining and muted sage leaves bring lasting freshness to coffee tables and dining centerpieces.',
    specs: [
      { label: 'Stems Included', value: '9 Layered Silk & Soft-Touch Stems' },
      { label: 'Ideal Vase Height', value: '20 – 30 cm' },
    ],
    price: 890,
    mrp: 1150,
    featured: false,
    status: 'available',
  },
  {
    id: 'prod-fountain-tiered-slate',
    name: 'Tiered Slate Indoor Tabletop Water Fountain (LED)',
    slug: 'tiered-slate-indoor-tabletop-water-fountain',
    categorySlug: 'fountains',
    categoryName: 'Fountains',
    brandName: 'Serene Studio',
    images: [
      {
        url: '/images/products/fountain-tiered-slate-led.jpg',
        alt: 'Tiered matte slate tabletop indoor water fountain with warm LED light',
      },
    ],
    shortDescription:
      'Whisper-quiet recirculating rockery cascade fountain with warm ambient LED glow.',
    description:
      'Creates soothing water sound for living rooms, foyers, and work desks. Includes submersible quiet pump and natural river pebbles.',
    specs: [
      { label: 'Pump', value: 'Low-Noise Submersible Recirculating Pump' },
      { label: 'Lighting', value: 'Warm Ambient Underwater LED' },
      { label: 'Placement', value: 'Console / Coffee Table / Foyer' },
    ],
    price: 2790,
    mrp: 3450,
    featured: true,
    status: 'available',
  },
  {
    id: 'prod-fountain-buddha-cascade',
    name: 'Cascading Buddha Serenity Floor Water Fountain',
    slug: 'cascading-buddha-serenity-floor-fountain',
    categorySlug: 'fountains',
    categoryName: 'Fountains',
    brandName: 'Serene Studio',
    images: [
      {
        url: '/images/placeholders/items/cascading-buddha-serenity-floor-fountain.svg',
        alt: 'Cascading Buddha serenity indoor water fountain',
      },
    ],
    shortDescription:
      'Statement lotus-bowl water fountain pairing a meditating Buddha with warm LED ripples.',
    description:
      'Built from weather-safe fiber polyresin for sheltered verandas, double-height foyers, and tranquil living room corners.',
    specs: [
      { label: 'Material', value: 'Weather-Safe Fiber Polyresin' },
      { label: 'Power', value: 'Standard 220V Plug-and-Play Pump' },
    ],
    featured: false,
    status: 'available',
  },
];

export const sampleProducts: ProductItem[] = [
  ...baseProducts,
  ...extraSampleProducts,
  ...officialCatalogProducts,
];

export const sampleOffers: OfferItem[] = [
  {
    id: 'offer-living-room-refresh',
    title: 'Showroom Living Room Styling Bundle',
    slug: 'living-room-styling-bundle',
    subtitle:
      'Pair any Solar Quartz wall clock with a handcrafted vase or Buddha idol for special in-store bundle savings.',
    badge: 'Showroom Exclusive',
    desktopBanner: '/images/banners/banner-living-bundle.jpg',
    mobileBanner: '/images/banners/banner-living-bundle.jpg',
    bannerAlt:
      'Living room styling bundle featuring sunburst wall clock, ceramic vases, ambient lamp, and Buddha idol',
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
    title: 'Balcony, Drain Cell & Turf Makeover Event',
    slug: 'balcony-terrace-turf-makeover',
    subtitle:
      'Special per-sq-ft pricing at Mavoor Road - Kottoli Kozhikode on HDPE 30mm–50mm artificial grass, 20mm/25mm drain cells, and outdoor planters.',
    badge: 'Store Event',
    desktopBanner: '/images/banners/banner-balcony-makeover.jpg',
    mobileBanner: '/images/banners/banner-balcony-makeover.jpg',
    bannerAlt:
      'Balcony and terrace artificial grass turf, vertical wall garden, and fluted planters makeover banner',
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: '2027-06-30T23:59:59.000Z',
    linkedProductSlugs: [
      'premium-natural-look-artificial-grass-turf',
      'vertical-green-wall-foliage-mat',
      'fluted-matte-fiberstone-planter-pots-set',
      'drain-cell-20mm-hdpe-interlocking-mat',
    ],
    ctaLabel: 'View Event Deal',
    ctaHref: '/offers/balcony-terrace-turf-makeover',
  },
  {
    id: 'event-lighting-tabletop-showcase',
    title: 'Ambient Lighting & Wooden Craft Showcase',
    slug: 'ambient-lighting-woodcraft-showcase',
    subtitle:
      'Discover warm bedside lamps, bonsai LED trees, carved wood candle stands, and curated tabletop accents at our Kozhikode showroom.',
    badge: 'New Arrival Event',
    desktopBanner: '/images/banners/banner-lighting-woodcraft.jpg',
    mobileBanner: '/images/banners/banner-lighting-woodcraft.jpg',
    bannerAlt:
      'Ambient driftwood and rattan bedside lamps with golden bonsai tree lamp and carved wood candle stands',
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: '2027-08-31T23:59:59.000Z',
    linkedProductSlugs: [
      'zen-flower-petal-driftwood-desk-lamp',
      'woven-rattan-sphere-curved-bed-lamp',
      'golden-fairy-light-bonsai-table-lamp',
      'carved-wood-ring-candle-holder-trio',
    ],
    ctaLabel: 'Explore Showcase',
    ctaHref: '/offers/ambient-lighting-woodcraft-showcase',
  },
  {
    id: 'offer-expired-sample',
    title: 'Archived Onam Preview Offer',
    slug: 'archived-onam-preview',
    subtitle: 'Sample expired offer to verify automatic hiding past end date.',
    badge: 'Expired',
    desktopBanner: '/images/banners/banner-living-bundle.jpg',
    mobileBanner: '/images/banners/banner-living-bundle.jpg',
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
