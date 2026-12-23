export type Category = {
  slug: string;
  name: string;
  image: number;
  subs: string[];
};
export type Seller = {
  slug: string;
  storeName: string;
  isOfficial: boolean;
  followers: number;
  score: number;
  joinedAt: string;
  city: string;
};
export type Variant = {
  options: Record<string, string>;
  sku: string;
  price: number;
  stock: number;
  colour: string;
  size: string;
  image: string;
};
export type Product = {
  family: string;
  id: string;
  slug: string;
  name: string;
  brand: string;
  seller: string;
  category: string;
  sub: string;
  images: string[];
  price: number;
  oldPrice?: number;
  rating: number;
  stock: number;
  variants: Variant[];
  specs: Record<string, string>;
  express: boolean;
  official: boolean;
  origin: string;
  flash: boolean;
  daysOld: number;
  sales: number;
  description: string;
};
export type Review = {
  name: string;
  score: number;
  text: string;
  photo: boolean;
  verified: boolean;
};
export type Catalogue = {
  categories: Category[];
  sellers: Seller[];
  products: Product[];
  brands: string[];
  endsAt: number;
};
