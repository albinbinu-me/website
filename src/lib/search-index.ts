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
    displayHint: 'Wall & Table Clocks',
    terms: ['timepiece', 'wall clock', 'table clock', 'twin bell', 'solar quartz'],
  },
  lamps: {
    displayHint: 'Table & Bedside Lamps',
    terms: ['lighting', 'table lamp', 'bedside', 'night lamp', 'bonsai light', 'rattan lamp'],
  },
  buddha: {
    displayHint: 'Serene Buddha Statues',
    terms: ['idol', 'sculpture', 'meditating buddha', 'statue', 'zen'],
  },
  fountains: {
    displayHint: 'Tabletop & Floor Waterfalls',
    terms: ['water fountain', 'tabletop waterfall', 'led cascade', 'indoor fountain'],
  },
  grass: {
    displayHint: 'Terrace & Balcony Turf',
    terms: ['turf', 'artificial grass', 'lawn', 'terrace grass', 'balcony grass', 'green carpet'],
  },
  'drain-cell': {
    displayHint: 'Terrace Drainage Grid Mats',
    terms: ['terrace drain', 'hdpe mat', 'drainage panel', '20mm', '25mm'],
  },
  'vertical-wall-plants': {
    displayHint: 'Green Wall & Balcony Panels',
    terms: ['green wall', 'wall greenery', 'privacy panel', 'fern wall', 'artificial wall plants'],
  },
  'wood-craft': {
    displayHint: 'Teak & Carved Wood Decor',
    terms: ['wooden', 'teak', 'timber', 'candle stand', 'wooden clock'],
  },
  curios: {
    displayHint: 'Vintage Metal Collectibles',
    terms: ['vintage car', 'metal jeep', 'motorcycle', 'locomotive', 'collectible'],
  },
  vases: {
    displayHint: 'Ceramic & Metallic Vases',
    terms: ['flower vase', 'table vase', 'textured vase', 'ceramic pot'],
  },
  pots: {
    displayHint: 'Planter Pots & Fiberstone',
    terms: ['planter', 'terrace pot', 'ceramic planter', 'indoor pot'],
  },
  plants: {
    displayHint: 'Indoor Trees & Palms',
    terms: ['tree', 'areca palm', 'fiddle fig', 'tall plant', 'artificial plant'],
  },
  flowers: {
    displayHint: 'Floral Stems & Bouquets',
    terms: ['bouquet', 'rose', 'lavender', 'hibiscus', 'floral'],
  },
  mirrors: {
    displayHint: 'Vanity & Statement Mirrors',
    terms: ['wall mirror', 'brass mirror', 'dressing mirror', 'entryway mirror'],
  },
  paintings: {
    displayHint: 'Framed Canvas & Wall Art',
    terms: ['canvas', 'artwork', 'wall art', 'framed painting', 'horse painting'],
  },
  wallpaper: {
    displayHint: 'Textured Feature Wallpapers',
    terms: ['wall covering', 'textured wall', 'feature wall', 'fluted wallpaper'],
  },
  'metal-decor': {
    displayHint: 'Geometric Metal Wall Art',
    terms: ['brass wall art', 'wall sculpture', '3d metal decor'],
  },
  'islamic-decor': {
    displayHint: 'Arabic Calligraphy Wall Art',
    terms: ['calligraphy', 'ayatul kursi', 'medallion', 'arabic wall art'],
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
  const words = lower.split(/[\s\-·,/&]+/);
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
