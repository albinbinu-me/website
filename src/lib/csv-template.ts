export interface CsvImportSummary {
  created: number;
  updated: number;
  errors: Array<{ row: number; message: string }>;
}

export const SAMPLE_PRODUCT_CSV = [
  'name,slug,categorySlug,brandName,shortDescription,description,price,mrp,featured,status,specs,imageFilename',
  '"Solar Quartz Leaf Wall Clock","solar-quartz-leaf-wall-clock","clocks","Solar Quartz","Brushed gold concentric metal rings with teak-tone leaf accents.","Architectural silent sweep wall clock for living and dining rooms.",3490,4290,true,available,"Movement:Solar Quartz Silent|Material:Metal & Wood","clock-solar-leaf.jpg"',
  '"White & Gold Meditating Buddha","white-gold-meditating-buddha","buddha","Serene Studio","Satin white and gold-trimmed meditating Buddha sculpture.","Fine resin sculpture suited for entryways and living niches.",,,true,available,"Finish:Satin White & Gold|Material:Polyresin","buddha-white-gold.jpg"',
].join('\n');
