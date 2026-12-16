'use client';

import React, { useEffect, useState } from 'react';
import { X, ShoppingBag, Check, Star, Sparkles, Tag, PackageCheck, PackageX, Minus, Plus } from 'lucide-react';
import type { Product, ProductVariant } from '@/types';
import { formatPrice } from '@/utils/whatsapp';
import {
  getCategoryLabel,
  getDefaultVariant,
  getProductSpecs,
  getProductVariants,
  isProductAvailable,
} from '@/utils/shop';

interface ProductDetailModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, variant?: ProductVariant, quantity?: number) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  isOpen,
  onClose,
  onAddToCart,
}) => {
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!product) {
      setSelectedVariantId(null);
      setQuantity(1);
      return;
    }
    const defaultVariant = getDefaultVariant(product);
    setSelectedVariantId(defaultVariant?.id ?? null);
    setQuantity(1);
    setJustAdded(false);
  }, [product]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const variants = getProductVariants(product);
  const specs = getProductSpecs(product);
  const selectedVariant = variants.find((variant) => variant.id === selectedVariantId) ?? variants[0];
  const hasVariants = variants.length > 0;
  const productAvailable = isProductAvailable(product);
  const selectionAvailable = hasVariants
    ? Boolean(product.inStock && selectedVariant?.inStock)
    : product.inStock;
  const displayPrice = selectedVariant ? selectedVariant.price : product.price;
  const displayVolume = selectedVariant?.label || product.volumeMl;

  const handleAdd = () => {
    if (!selectionAvailable) return;
    onAddToCart(product, selectedVariant, quantity);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
    >
      <div
        className="relative w-full max-w-3xl bg-[#0e1117] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 flex items-center justify-between bg-black/40">
          <div className="flex items-center gap-2 text-xs text-gray-300">
            <Tag className="w-3.5 h-3.5 text-[#E32636]" />
            <span className="font-bold uppercase tracking-wider text-white">{product.brand}</span>
            <span className="text-gray-600">·</span>
            <span className="text-gray-400">{getCategoryLabel(product.category)}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle del producto"
            className="min-h-10 min-w-10 p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors"
          >
            <X className="icon-md" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-12">
          {/* Image Column */}
          <div className="md:col-span-5 bg-black/50 relative aspect-square md:aspect-auto md:min-h-[340px]">
            <img
              src={product.image}
              alt={product.name}
              className={`w-full h-full object-cover ${!productAvailable ? 'opacity-50 grayscale-[40%]' : ''}`}
            />
            <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
              {product.featured && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[#E32636] text-white flex items-center gap-1 shadow-md">
                  <Star className="w-3 h-3 fill-current" /> Destacado
                </span>
              )}
              {displayVolume && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[#20BFFF] text-[#08090B] font-mono shadow-md">
                  {displayVolume}
                </span>
              )}
            </div>
            {!selectionAvailable && (
              <div className="absolute inset-x-0 bottom-3 flex justify-center">
                <span className="px-3.5 py-1 rounded-full bg-red-950/90 text-red-300 border border-red-500/40 text-xs font-extrabold uppercase tracking-wider shadow-lg">
                  {hasVariants && productAvailable ? 'Presentación Agotada' : 'Agotado'}
                </span>
              </div>
            )}
          </div>

          {/* Info Column */}
          <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-3 flex-wrap mb-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#E32636]">
                    {product.brand}
                  </span>
                  {selectionAvailable ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold">
                      <PackageCheck className="w-3.5 h-3.5" />
                      En stock
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-[11px] font-bold">
                      <PackageX className="w-3.5 h-3.5" />
                      Sin stock
                    </span>
                  )}
                </div>
                <h2 id="product-detail-title" className="text-lg sm:text-xl font-black text-white leading-snug">
                  {product.name}
                </h2>
              </div>

              {/* Price */}
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold block">
                    {selectedVariant ? `Precio (${selectedVariant.label})` : 'Precio'}
                  </span>
                  <span className="text-2xl font-black text-white font-mono">
                    {formatPrice(displayPrice)}
                  </span>
                </div>
                {displayVolume && (
                  <span className="px-3 py-1 rounded-lg bg-[#20BFFF]/15 border border-[#20BFFF]/30 text-[#20BFFF] text-xs font-bold font-mono">
                    {displayVolume}
                  </span>
                )}
              </div>

              {/* Variants Selector */}
              {hasVariants && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-300 block">
                    Presentación / ml disponible
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {variants.map((variant) => {
                      const isSelected = selectedVariant?.id === variant.id;
                      const variantAvailable = product.inStock && variant.inStock;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => {
                            setSelectedVariantId(variant.id);
                            setQuantity(1);
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-all ${
                            isSelected
                              ? variantAvailable
                                ? 'bg-[#E32636]/15 border-[#E32636] text-white shadow-md shadow-[#E32636]/10'
                                : 'bg-red-950/30 border-red-500/50 text-red-200'
                              : variantAvailable
                              ? 'bg-white/[0.02] border-white/10 text-gray-300 hover:border-white/25'
                              : 'bg-black/30 border-white/5 text-gray-500 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold font-mono">{variant.label}</span>
                            {!variantAvailable && (
                              <span className="text-[9px] font-bold uppercase text-red-400">
                                Agotado
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-gray-400 block mt-0.5 font-mono">
                            {formatPrice(variant.price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Full Description */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">
                  Descripción
                </span>
                <p className="text-xs sm:text-sm text-gray-300 leading-relaxed whitespace-pre-line">
                  {product.description}
                </p>
              </div>

              {/* Technical Specs / Olfactory Notes */}
              {specs.length > 0 && (
                <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.07] space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
                    <Sparkles className="w-3.5 h-3.5 text-[#E32636]" />
                    <span>Notas olfativas y especificaciones</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {specs.map((spec, index) => (
                      <div
                        key={`${spec.label}-${index}`}
                        className="p-2.5 rounded-lg bg-black/30 border border-white/[0.05]"
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                          {spec.label}
                        </span>
                        <span className="text-xs text-gray-100 font-medium block mt-0.5">
                          {spec.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Action */}
            <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {selectionAvailable && (
                <div className="flex items-center justify-between sm:justify-start gap-1 px-2 py-1 rounded-xl bg-white/[0.04] border border-white/10 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Disminuir cantidad"
                    className="min-h-10 min-w-10 p-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="min-w-7 text-center text-xs font-extrabold text-white font-mono">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                    aria-label="Aumentar cantidad"
                    className="min-h-10 min-w-10 p-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleAdd}
                disabled={!selectionAvailable}
                className={`flex-1 min-h-12 px-5 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 ${
                  !selectionAvailable
                    ? 'bg-white/5 text-gray-500 border border-white/10 cursor-not-allowed'
                    : justAdded
                    ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                    : 'bg-[#E32636] hover:bg-[#d02030] text-white shadow-lg shadow-[#E32636]/25'
                }`}
              >
                {!selectionAvailable ? (
                  <>
                    <PackageX className="w-4 h-4" />
                    <span>
                      {hasVariants && productAvailable ? 'Presentación Agotada' : 'Producto Agotado'}
                    </span>
                  </>
                ) : justAdded ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>¡Agregado al carrito!</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>
                      Agregar al carrito · {formatPrice(displayPrice * quantity)}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
