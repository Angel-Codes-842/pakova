import type { CartItem, Product, ProductSpec, ProductVariant } from '@/types';

export const SHOP_CATEGORIES: Array<{ id: 'todos' | Exclude<Product['category'], 'decants'>; label: string }> = [
  { id: 'todos', label: 'Todos los Productos' },
  { id: 'perfumes', label: 'Perfumes & Decants' },
  { id: 'ropa', label: 'Ropa & Streetwear' },
  { id: 'accesorios', label: 'Accesorios & Billeteras' },
  { id: 'cuidado', label: 'Grooming & Auto Care' },
];

const CATEGORY_LABELS: Record<Product['category'], string> = {
  decants: 'Perfumes & Decants',
  perfumes: 'Perfumes & Decants',
  ropa: 'Ropa & Streetwear',
  accesorios: 'Accesorios',
  cuidado: 'Grooming & Auto Care',
};

export function getCategoryLabel(category: Product['category']): string {
  return CATEGORY_LABELS[category] || category;
}

export function matchesShopCategory(
  productCategory: Product['category'],
  selectedCategory: string,
): boolean {
  if (selectedCategory === 'todos') return true;
  if (selectedCategory === 'perfumes') {
    return productCategory === 'perfumes' || productCategory === 'decants';
  }
  return productCategory === selectedCategory;
}

export function getProductVariants(product: Product): ProductVariant[] {
  return Array.isArray(product.variants) ? product.variants : [];
}

export function getProductSpecs(product: Product): ProductSpec[] {
  return Array.isArray(product.specs) ? product.specs : [];
}

export function isProductAvailable(product: Product): boolean {
  const variants = getProductVariants(product);
  if (variants.length > 0) {
    return product.inStock && variants.some((variant) => variant.inStock);
  }
  return product.inStock;
}

export function getDefaultVariant(product: Product): ProductVariant | undefined {
  const variants = getProductVariants(product);
  if (variants.length === 0) return undefined;
  return variants.find((variant) => variant.inStock) ?? variants[0];
}

export function getProductDisplayPrice(product: Product): {
  price: number;
  hasRange: boolean;
} {
  const variants = getProductVariants(product);
  if (variants.length === 0) {
    return { price: product.price, hasRange: false };
  }

  const inStockVariants = variants.filter((variant) => variant.inStock);
  const pool = inStockVariants.length > 0 ? inStockVariants : variants;
  const prices = pool.map((variant) => variant.price);
  const minPrice = Math.min(...prices);
  const allPrices = new Set(variants.map((variant) => variant.price));

  return {
    price: minPrice,
    hasRange: allPrices.size > 1,
  };
}

export function getCartItemKey(productId: string, variantId?: string): string {
  return `${productId}::${variantId || ''}`;
}

export function getCartItemVariant(item: CartItem): ProductVariant | undefined {
  const variants = getProductVariants(item.product);
  if (variants.length === 0 || !item.selectedVariantId) return undefined;
  return variants.find((variant) => variant.id === item.selectedVariantId);
}

export function getCartItemUnitPrice(item: CartItem): number {
  const matchedVariant = getCartItemVariant(item);
  return matchedVariant ? matchedVariant.price : item.product.price;
}

export function getCartItemDisplayLabel(item: CartItem): string | undefined {
  const matchedVariant = getCartItemVariant(item);
  return matchedVariant?.label || item.selectedVariantLabel || item.selectedSize || item.product.volumeMl;
}

export function getCartItemDisplayName(item: CartItem): string {
  const label = getCartItemDisplayLabel(item);
  if (label && item.selectedVariantId) {
    return `${item.product.name} (${label})`;
  }
  return item.product.name;
}
