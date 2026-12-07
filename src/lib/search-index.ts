import { content } from '@/content/site';
import { sampleProducts, type ProductItem } from '@/data/sample-catalog';

export interface SearchCategoryHit {
  type: 'category';
  slug: string;
  name: string;
  description: string;
  image: string;
  matchedHint?: string;
  score: number;
}

export interface SearchProductHit {
  type: 'product';
  id: string;
  slug: string;
  name: string;
  categoryName: string;
  subCategory?: string;
  image: string;
  price?: number;
  score: number;
}

const CATEGORY_ALIASES: Record<string, { displayHint: string; terms: string[] }> = {
  'table-top': {
    displayHint: 'Table Decor & Accents',
    terms: ['table decor', 'tabletop', 'table top', 'centerpiece', 'urli', 'tealight', 'votive'],
  },
  clocks: {
    displayHint: 'Decorative, Gear & Tripod Clocks',
    terms: [
      'timepiece',
      'time piece',
      'alarm clock',
      'wall clock',
      'table clock',
      'rail clock',
      'vintage clock',
      'moving gear',
      'wooden clock',
      'grandfathers clock',
      'grandfather clock',
      'standing clock',
      'tripod clock',
      'wall art clock',
      'cnc cut clock',
      'metal clock',
      'solar quartz',
    ],
  },
  lamps: {
    displayHint: 'Table, Bedside & Reading Lamps',
    terms: ['lighting', 'table lamp', 'bedside', 'night lamp', 'reading lamp', 'bonsai light'],
  },
  buddha: {
    displayHint: 'Statues & Wall Art Carvings',
    terms: [
      'idol',
      'statues',
      'sculpture',
      'buddha statue',
      'ganesh',
      'kuber',
      'monks',
      'radha krishna',
      'wall art carving',
      'buddha face',
      'zen',
    ],
  },
  fountains: {
    displayHint: 'Indoor & Outdoor Waterfalls',
    terms: [
      'water fountain',
      'buddha fountain',
      'rock fountain',
      'cascade fountain',
      'table fountain',
      'cement fountain',
      'stone fountain',
      'stone founation',
    ],
  },
  grass: {
    displayHint: 'Garden & Sports Turf Rolls',
    terms: [
      'turf',
      'artificial grass',
      'synthetic grass',
      'plastic grass',
      'fake grass',
      'faux grass',
      '10mm',
      '20mm',
      '25mm',
      '25lgs',
      '25hdk',
      '25max',
      '30mm',
      '30mhd',
      '35mm',
      '35hdk',
      '35max',
      '35mhd',
      '35 hdpr',
      '40mm',
      '40 mhd',
      'sports turf',
      'football turf',
      'cricket turf',
      'multi sports',
      'kids play grass',
    ],
  },
  'drain-cell': {
    displayHint: '20mm & 30mm Terrace Drainage',
    terms: ['draincell', 'drain cell', '20mm', '25mm', '30mm', 'terrace drain', 'hdpe mat'],
  },
  'vertical-wall-plants': {
    displayHint: 'Green Wall & Wall Grass Panels',
    terms: ['artificial wall plant', 'green wall', 'vertical plant', 'wall grass', 'privacy panel'],
  },
  'wood-craft': {
    displayHint: 'Teak & Carved Wood Decor',
    terms: ['wooden', 'teak', 'timber', 'candle stand', 'wooden clock'],
  },
  curios: {
    displayHint: 'Show Pieces, Artifacts & Curios',
    terms: ['show pieces', 'artifacts', 'decors', 'handicrafts', 'return gift', 'collectible'],
  },
  vases: {
    displayHint: 'Flower Vases & Table Pots',
    terms: [
      'flower vase',
      'flower pot',
      'table pot',
      'ceramic',
      'wooden',
      'poly resin',
      'glass',
      'metal',
      'plastic',
    ],
  },
  pots: {
    displayHint: 'Plastic, FRP, Ceramic & Cement Pots',
    terms: [
      'planter pot',
      'plastic pot',
      'virgin plastic',
      'fiber pot',
      'frp pot',
      'ceramic pot',
      'cement pot',
      'ceramic tile pot',
      'pvc board pot',
    ],
  },
  plants: {
    displayHint: 'Artificial Trees & Indoor Plants',
    terms: ['artificial plant', 'artificial tree', 'plastic plant', 'areca palm', 'fiddle fig'],
  },
  flowers: {
    displayHint: 'Bunches, Pampas, Stems & Petals',
    terms: [
      'artificial flower',
      'flower bunches',
      'flower sticks',
      'dry flower',
      'pampas grass',
      'rose',
      'peony',
      'peoney',
      'hydrangea',
      'sunflower',
      'anthurium',
      'orchid',
      'orkid',
      'tulip',
      'daisy',
      'carnation',
      'lily',
      'lilly',
      'fillers',
      'wisteria',
      'flower petals',
      'flower mats',
    ],
  },
  mirrors: {
    displayHint: 'Standing, LED Backlit & Framed Mirrors',
    terms: [
      'decorative mirror',
      'standing mirror',
      'back lit mirror',
      'backlit',
      'led light mirror',
      'makeup mirror',
      'meake-up mirror',
      'touch sensor mirror',
      'framed mirror',
      'mirror shelf',
    ],
  },
  paintings: {
    displayHint: 'Canvas, Frameless & Mural Art',
    terms: ['canvas paintings', 'canavas', 'frameless', 'framed', 'laminated', 'mural'],
  },
  wallpaper: {
    displayHint: 'Vinyl, PVC Film, Acoustic & Ripple',
    terms: [
      'wall paper',
      'wall covering',
      'vinyl coated',
      'self adhesive pvc',
      'furniture film',
      'interior film',
      'inerior film',
      'non woven',
      'acoustic wall',
      'ripple laminate',
    ],
  },
  'metal-decor': {
    displayHint: 'M.S & Aluminium Metal Wall Art',
    terms: ['metal wall art', 'wall decor', 'm.s metal art', 'ms metal', 'aluminium framed'],
  },
  'islamic-decor': {
    displayHint: 'CNC Metal & Laser Acrylic Wall Art',
    terms: [
      'cnc metal wall art',
      'laser acrylic wall art',
      'arabic calligraphy',
      'ayatul kursi',
      'ayatul khurshi',
      'masha allah',
      'msha allah',
      'adiyogi',
      'aadi yogi',
      'al-falaq',
    ],
  },
  'garden-fence': {
    displayHint: 'Trellis, Flower, GI Mesh & PVC Fence',
    terms: [
      'garden fence',
      'privacy fence',
      'expandable fence',
      'trellis',
      'flower fence',
      'gi mesh',
      'pvc fence',
      'lattice',
    ],
  },
  'artificial-bushes': {
    displayHint: 'Bushes, Creepers, Hangings & Leafs',
    terms: [
      'artificial bushes',
      'shrubs',
      'ferns',
      'artificial hangings',
      'falling leaf',
      'artificial creepers',
      'leaf veil',
      'leaves viel',
      'ficus leaf',
      'bamboo leaf',
      'maple leaf',
      'cherry blossom',
    ],
  },
  'bonsai-cactus': {
    displayHint: 'Bonsai, Cactus & Topiary Grass Balls',
    terms: ['artificial grass ball', 'artificial bonsai', 'artificial cactus', 'plant with pot'],
  },
  'stone-pebbles': {
    displayHint: 'Polished, Unpolished & River Pebbles',
    terms: ['natural stone pebbles', 'polished pebbles', 'unpolished pebbles', 'river pebbles'],
  },
  'pot-stands': {
    displayHint: 'Wooden & Metal Planter Stands',
    terms: ['pot stand', 'wooden pot stand', 'metal pot stand'],
  },
  flooring: {
    displayHint: 'PVC, SPC, Laminate, Gym & WPC Deck',
    terms: [
      'pvc flooring',
      'spc flooring',
      'laminated wooden flooring',
      'carpet flooring',
      'gym rubber flooring',
      'interlocked rubber',
      'wpc interlock tile',
      'wpc deck flooring',
      'round hole',
      'rectangular hole',
      'wooden deck floor',
      'badminton flooring',
    ],
  },
  'grass-paver': {
    displayHint: '40mm Interlocking Parking Grass Paver',
    terms: ['grass paver', '40mm', 'driveway paver'],
  },
  'geo-textile': {
    displayHint: 'Geo Textile, Weed Mat & Seaming Tape',
    terms: [
      'non woven geo textile',
      'polypropylene',
      'polypropelene',
      'nylon geo textile',
      '50gsm',
      '100gsm',
      '120gsm',
      '150gsm',
      'weed mat',
      'turf joint tape',
      'seaming tape',
    ],
  },
  gifts: {
    displayHint: 'Return Gifts, Lamps, Kerala Craft & Curios',
    terms: [
      'return gift',
      'artifacts',
      'table lamp',
      'portable fan',
      'pen stand',
      '3 minute',
      '5 minute',
      'timer',
      'humidifier',
      'nettipattam',
      'kathakali face',
      'reading lamp',
      'vintage telephone',
      'religious idols',
      'religios idols',
      'animal sculptures',
      'handwash liquid dispenser',
      'bathroom set',
    ],
  },
  'key-holders': {
    displayHint: 'Wall Key Hangers & Entryway Organizers',
    terms: ['key holder', 'key stand', 'key hanger'],
  },
  'invisible-grill': {
    displayHint: 'Balcony & Window Safety Cable Grills',
    terms: ['invisible grill', 'balcony grill', 'safety cable'],
  },
  'door-mats': {
    displayHint: 'Door Mats, Carpets & Area Rugs',
    terms: ['door mat', 'carpet', 'rug', 'welcome mat'],
  },
  'outdoor-furniture': {
    displayHint: 'Garden Chairs, Swings, Canopies & Sofas',
    terms: [
      'outdoor garden furniture',
      'garden chair',
      'garden swing',
      'canopy',
      'garden table',
      'outdoor lounger',
      'outdoor sofa set',
    ],
  },
  'wall-paneling': {
    displayHint: 'Louvers, PU Stone, Charcoal, WPC & 3D',
    terms: [
      'wall paneling',
      'wall claddings',
      'louver panel',
      'fluted panel',
      'pu stone',
      'pu jally',
      'pu jali',
      'charcoal panel',
      'charcol panel',
      'wpc louver',
      'pvc louver',
      '3d panel',
      '3d foam',
    ],
  },
  partitions: {
    displayHint: 'Fluted Glass MS & SS PVD Partitions',
    terms: ['partitions', 'fluted glass', 'pvd coating', 'room divider'],
  },
  'room-fragrance': {
    displayHint: 'Reed Diffusers, Candles & Aroma Oils',
    terms: [
      'room fragrance',
      'reed diffuser',
      'reed diffucer',
      'scented candles',
      'aroma oil vaporiser',
      'waporiser',
      'potpourri',
      'pot pouri',
      'car spray',
    ],
  },
};

function scoreTextMatch(text: string, query: string, weight: number): number {
  const lower = text.toLowerCase();
  if (!lower) {
    return 0;
  }
  if (lower === query) {
    return weight * 2;
  }
  if (lower.startsWith(query)) {
    return weight * 1.6;
  }
  const words = lower.split(/[\s\-·,/&()]+/).filter(Boolean);
  if (words.some((word) => word === query)) {
    return weight * 1.7;
  }
  if (words.some((word) => word.startsWith(query))) {
    return weight * 1.25;
  }
  if (lower.includes(query)) {
    return weight * 0.7;
  }
  return 0;
}

export function scoreProductMatch(product: ProductItem, rawQuery: string): number {
  const query = rawQuery.trim().toLowerCase();
  if (!query) {
    return 0;
  }

  const categoryAliases = CATEGORY_ALIASES[product.categorySlug]?.terms ?? [];
  let bestScore = 0;

  bestScore = Math.max(bestScore, scoreTextMatch(product.name, query, 100));
  bestScore = Math.max(bestScore, scoreTextMatch(product.categoryName, query, 90));
  if (product.subCategory) {
    bestScore = Math.max(bestScore, scoreTextMatch(product.subCategory, query, 85));
  }
  for (const term of categoryAliases) {
    bestScore = Math.max(bestScore, scoreTextMatch(term, query, 78));
  }
  bestScore = Math.max(bestScore, scoreTextMatch(product.brandName, query, 55));
  bestScore = Math.max(bestScore, scoreTextMatch(product.shortDescription, query, 45));
  bestScore = Math.max(bestScore, scoreTextMatch(product.description, query, 25));

  for (const spec of product.specs) {
    bestScore = Math.max(bestScore, scoreTextMatch(`${spec.label} ${spec.value}`, query, 30));
  }

  if (bestScore > 0 && product.featured) {
    bestScore += 5;
  }

  return bestScore;
}

export function querySearchIndex(
  rawQuery: string,
  options?: { categoryLimit?: number; productLimit?: number },
): { categories: SearchCategoryHit[]; products: SearchProductHit[] } {
  const query = rawQuery.trim().toLowerCase();
  if (!query) {
    return { categories: [], products: [] };
  }

  const categoryLimit = options?.categoryLimit ?? 4;
  const productLimit = options?.productLimit ?? 6;

  const categoryHits: SearchCategoryHit[] = [];
  for (const cat of content.categories) {
    const aliasInfo = CATEGORY_ALIASES[cat.slug];
    let score = Math.max(
      scoreTextMatch(cat.name, query, 110),
      scoreTextMatch(cat.description, query, 40),
    );
    if (aliasInfo) {
      for (const term of aliasInfo.terms) {
        score = Math.max(score, scoreTextMatch(term, query, 95));
      }
    }
    if (score > 0) {
      categoryHits.push({
        type: 'category',
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        image: cat.image,
        matchedHint: aliasInfo?.displayHint,
        score,
      });
    }
  }
  categoryHits.sort((a, b) => b.score - a.score);

  const productHits: SearchProductHit[] = [];
  for (const prod of sampleProducts) {
    const score = scoreProductMatch(prod, query);
    if (score > 0) {
      productHits.push({
        type: 'product',
        id: prod.id,
        slug: prod.slug,
        name: prod.name,
        categoryName: prod.categoryName,
        subCategory: prod.subCategory,
        image: prod.images[0]?.url ?? '/images/logo.svg',
        price: prod.price,
        score,
      });
    }
  }
  productHits.sort((a, b) => b.score - a.score);

  return {
    categories: categoryHits.slice(0, categoryLimit),
    products: productHits.slice(0, productLimit),
  };
}
