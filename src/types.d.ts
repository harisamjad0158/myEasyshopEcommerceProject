type SearchParamsType = { [key: string]: string | string[] | undefined };

type GroceryProduct = {
  _id: string;
  title: string;
  description: string;
  price: number;
  oldPrice?: number;
  categories: string[];
  image: string[];
  unit_of_measure: string;
  shop_category: string;
};

type GadgetProduct = {
  _id: string;
  title: string;
  description: string;
  price: number;
  oldPrice?: number;
  categories: string[];
  image: string[];
  rating: number;
  amount: number;
  shop_category: string;
  unit_of_measure: string;
};

type BakeryProduct = {
  _id: string;
  title: string;
  description: string;
  price: number;
  oldPrice?: number;
  categories: string[];
  image: string[];
  rating: number;
  amount: number;
  shop_category: string;
  unit_of_measure: string;
};

type ClothingProduct = {
  _id: string;
  title: string;
  description: string;
  price: number;
  oldPrice?: number;
  categories: string[];
  image: string[];
  rating: number;
  amount: number;
  shop_category: string;
  unit_of_measure: string;
  colors: string[];
  sizes: string[];
};

type MakeupProduct = {
  _id: string;
  title: string;
  description: string;
  price: number;
  oldPrice?: number;
  categories: string[];
  image: string[];
  rating: number;
  amount: number;
  shop_category: string;
  unit_of_measure: string;
  colors: string[];
};

type BagsProduct = {
  _id: string;
  title: string;
  description: string;
  price: number;
  oldPrice?: number;
  categories: string[];
  image: string[];
  rating: number;
  amount: number;
  shop_category: string;
  unit_of_measure: string;
  colors: string[];
};

type BooksProduct = {
  _id: string;
  title: string;
  description: string;
  price: number;
  oldPrice?: number;
  authors: string[];
  categories: string[];
  image: string[];
  rating: number;
  amount: number;
  shop_category: string;
  unit_of_measure: string;
};

type MedicineProduct = {
  _id: string;
  title: string;
  description: string;
  price: number;
  oldPrice?: number;
  categories: string[];
  image: string[];
  rating: number;
  amount: number;
  shop_category: string;
  unit_of_measure: string;
  colors: string[];
};

type ElectronicsSpecs = {
  display?: string;
  processor?: string;
  camera?: string;
  battery?: string;
  connectivity?: string;
  os?: string;
  ram?: string;
  compatibility?: string;
  form?: string;
};

/** Mobiles & Electronics catalogue product: every electronics field is optional. */
type ElectronicsProduct = GadgetProduct & {
  colors?: string[];
  sizes?: string[];
  brand?: string;
  model?: string;
  productType?: string;
  specs?: ElectronicsSpecs;
  storageOptions?: string[];
  storageGb?: number[];
  ramGb?: number[];
  screenInches?: number;
  osFamily?: string;
  connectivityTags?: string[];
  releaseYear?: number;
  sources?: string[];
  verifiedAt?: string;
  officialPriceEUR?: number;
  isDemoPrice?: boolean;
  isDemoStock?: boolean;
  imageIsIllustration?: boolean;
  imageSource?: string;
  catalogNote?: string;
};

type AllProduct =
  | ElectronicsProduct
  | GroceryProduct
  | GadgetProduct
  | BakeryProduct
  | ClothingProduct
  | MakeupProduct
  | BagsProduct
  | BooksProduct
  | MedicineProduct;

type SingleProductType = GroceryProduct &
  ElectronicsProduct &
  GadgetProduct &
  BakeryProduct &
  ClothingProduct &
  MakeupProduct &
  BagsProduct &
  BooksProduct &
  MedicineProduct & { descriptionDe?: string };
