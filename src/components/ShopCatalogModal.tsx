'use client';

import React, { useEffect, useState } from 'react';
import { X, ShoppingBag, Plus, Check, Star, Filter } from 'lucide-react';
import { STORE_PRODUCTS } from '@/data/mockData';
import type { Product, ProductVariant } from '@/types';
import { formatPrice, PAKOVA_WHATSAPP_NUMBER } from '@/utils/whatsapp';
import { DEFAULT_SETTINGS, getStoredProducts } from '@/lib/adminStore';
import { loadBusinessSettings } from '@/lib/businessSettings';
import { getActiveShopProducts, isSupabaseConfigured } from '@/lib/supabase';
import { ProductDetailModal } from '@/components/ProductDetailModal';
import { SectionInProgressView } from '@/components/SectionInProgressView';
import {
  getCartItemKey,
  getDefaultVariant,
  getProductDisplayPrice,
  getProductVariants,
  isProductAvailable,
  matchesShopCategory,
  SHOP_CATEGORIES,
} from '@/utils/shop';

interface ShopCatalogModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, variant?: ProductVariant, quantity?: number) => void;
  onOpenCart: () => void;
  cartCount: number;
}

export const ShopCatalogModal: React.FC<ShopCatalogModalProps> = ({
  isOpen,
  onClose,
  onAddToCart,
  onOpenCart,
  cartCount,
}) => {
  const [products, setProducts] = useState<Product[]>(STORE_PRODUCTS);
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
  const [addedCartKey, setAddedCartKey] = useState<string | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [sectionEnabled, setSectionEnabled] = useState(true);
  const [disabledMessage, setDisabledMessage] = useState(DEFAULT_SETTINGS.shopDisabledMessage);
  const [shopWhatsapp, setShopWhatsapp] = useState(PAKOVA_WHATSAPP_NUMBER);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    void loadBusinessSettings().then((settings) => {
      if (!active) return;
      if (settings.whatsappNumber) setShopWhatsapp(settings.whatsappNumber);
      setSectionEnabled(settings.shopEnabled);
      setDisabledMessage(settings.shopDisabledMessage);
    });
    if (isSupabaseConfigured) {
      void getActiveShopProducts()
        .then((loaded) => {
          if (active) setProducts(loaded);
        })
        .catch((error) => {
          console.error('Error al cargar productos en modal de tienda:', error);
        });
    } else {
      setProducts(getStoredProducts());
    }
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const categories = SHOP_CATEGORIES;

  const filteredProducts = products.filter((p) =>
    matchesShopCategory(p.category, selectedCategory),
  );

  const handleAdd = (product: Product, variant?: ProductVariant, quantity = 1) => {
    const resolvedVariant = variant ?? getDefaultVariant(product);
    const hasVariants = getProductVariants(product).length > 0;
    if (!product.inStock) return;
    if (hasVariants && (!resolvedVariant || !resolvedVariant.inStock)) return;

    onAddToCart(product, resolvedVariant, quantity);
    const key = getCartItemKey(product.id, resolvedVariant?.id);
    setAddedCartKey(key);
    setTimeout(() => {
      setAddedCartKey(null);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-4xl bg-[#0b0e14] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-black/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-rose-400">
              <ShoppingBag className="icon-sm" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Telephone Shop</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-gray-300 font-semibold">
                  Exclusivo Pakova
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Perfumes de diseñador, indumentaria, accesorios y cuidado premium
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* View Cart Button */}
            <button
              onClick={onOpenCart}
              className="relative px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 text-xs font-semibold flex items-center gap-2 transition-all active:scale-95"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Carrito ({cartCount})</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
            >
              <X className="icon-md" />
            </button>
          </div>
        </div>

        {/* Categories Bar */}
        <div className="px-6 py-3 border-b border-white/5 flex items-center gap-2 overflow-x-auto bg-black/20">
          <Filter className="w-3.5 h-3.5 text-gray-500 mr-1 shrink-0" />
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === cat.id
                  ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30'
                  : 'bg-white/[0.03] text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="p-6 overflow-y-auto flex-1">
          {!sectionEnabled ? (
            <SectionInProgressView
              section="tienda"
              message={disabledMessage}
              whatsappNumber={shopWhatsapp}
              compact
              onClose={onClose}
            />
          ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProducts.map((product) => {
              const variants = getProductVariants(product);
              const available = isProductAvailable(product);
              const { price: displayPrice, hasRange } = getProductDisplayPrice(product);
              const defaultVariant = getDefaultVariant(product);
              const itemKey = getCartItemKey(product.id, defaultVariant?.id);
              const isAdded = addedCartKey === itemKey;
              const hasMultipleVariants = variants.length > 1;

              return (
                <div
                  key={product.id}
                  onClick={() => setDetailProduct(product)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setDetailProduct(product);
                    }
                  }}
                  className={`group cursor-pointer rounded-2xl bg-white/[0.02] border overflow-hidden flex flex-col justify-between transition-all duration-300 text-left ${
                    available
                      ? 'border-white/5 hover:border-rose-500/40 hover:shadow-xl hover:shadow-rose-950/20'
                      : 'border-white/5 opacity-80'
                  }`}
                >
                  <div className="relative aspect-square overflow-hidden bg-black/40">
                    <img
                      src={product.image}
                      alt={product.name}
                      className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
                        !available ? 'opacity-50 grayscale-[45%]' : ''
                      }`}
                    />
                    <div className="absolute top-2 left-2 flex flex-col gap-1 items-start">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-gray-300 border border-white/10">
                        {product.brand}
                      </span>
                      {variants.length === 0 && product.volumeMl && (
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#20BFFF] text-[#08090B] font-mono">
                          {product.volumeMl}
                        </span>
                      )}
                      {product.featured && (
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-rose-500 text-white shadow-sm flex items-center gap-1">
                          <Star className="w-2.5 h-2.5 fill-current" /> Destacado
                        </span>
                      )}
                    </div>
                    {!available && (
                      <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                        <span className="px-3 py-1 rounded-full bg-red-950/90 text-red-300 border border-red-500/40 text-[11px] font-extrabold uppercase">
                          Agotado
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-4 flex flex-col flex-1 justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-white group-hover:text-rose-400 transition-colors line-clamp-1">
                        {product.name}
                      </h4>
                      <p className="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                      {variants.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {variants.map((variant) => (
                            <span
                              key={variant.id}
                              className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                                product.inStock && variant.inStock
                                  ? 'bg-[#20BFFF]/10 border-[#20BFFF]/30 text-[#20BFFF]'
                                  : 'bg-white/[0.02] border-white/10 text-gray-500 line-through'
                              }`}
                            >
                              {variant.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
                      <div>
                        <span className="text-xs text-gray-500 block">
                          {hasRange ? 'Desde' : 'Precio'}
                        </span>
                        <span className="text-base font-extrabold text-white">
                          {formatPrice(displayPrice)}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={!available}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!available) return;
                          if (hasMultipleVariants) {
                            setDetailProduct(product);
                          } else {
                            handleAdd(product, defaultVariant);
                          }
                        }}
                        className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 ${
                          !available
                            ? 'bg-white/5 text-gray-500 border border-white/10 cursor-not-allowed'
                            : isAdded
                            ? 'bg-emerald-500 text-white'
                            : 'bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/40'
                        }`}
                      >
                        {!available ? (
                          <span>Agotado</span>
                        ) : isAdded ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Agregado</span>
                          </>
                        ) : hasMultipleVariants ? (
                          <span>Elegir ml</span>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Agregar</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>

        {/* Footer Note */}
        <div className="px-6 py-3 border-t border-white/10 bg-black/40 flex items-center justify-between text-xs text-gray-400">
          <span>📦 Retiro inmediato en el local mientras te atienden en la barbería o carwash.</span>
          <button
            onClick={onOpenCart}
            className="text-rose-400 hover:underline font-semibold"
          >
            Ir al Carrito →
          </button>
        </div>

      </div>

      <ProductDetailModal
        product={detailProduct}
        isOpen={Boolean(detailProduct)}
        onClose={() => setDetailProduct(null)}
        onAddToCart={handleAdd}
      />
    </div>
  );
};

