'use client';

import React, { useState } from 'react';
import { X, ShoppingBag, Plus, Check, Star, Filter } from 'lucide-react';
import { STORE_PRODUCTS } from '@/data/mockData';
import { Product } from '@/types';
import { formatPrice } from '@/utils/whatsapp';

interface ShopCatalogModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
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
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
  const [addedProductId, setAddedProductId] = useState<string | null>(null);

  if (!isOpen) return null;

  const categories = [
    { id: 'todos', label: 'Todo el Catálogo' },
    { id: 'perfumes', label: 'Perfumes Originales' },
    { id: 'ropa', label: 'Ropa & Streetwear' },
    { id: 'accesorios', label: 'Accesorios & Billeteras' },
    { id: 'cuidado', label: 'Grooming & Auto Care' },
  ];

  const filteredProducts = selectedCategory === 'todos'
    ? STORE_PRODUCTS
    : STORE_PRODUCTS.filter((p) => p.category === selectedCategory);

  const handleAdd = (product: Product) => {
    onAddToCart(product);
    setAddedProductId(product.id);
    setTimeout(() => {
      setAddedProductId(null);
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProducts.map((product) => {
              const isAdded = addedProductId === product.id;
              return (
                <div
                  key={product.id}
                  className="group rounded-2xl bg-white/[0.02] border border-white/5 hover:border-rose-500/40 overflow-hidden flex flex-col justify-between transition-all duration-300 hover:shadow-xl hover:shadow-rose-950/20"
                >
                  <div className="relative aspect-square overflow-hidden bg-black/40">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-2 left-2 flex flex-col gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-gray-300 border border-white/10">
                        {product.brand}
                      </span>
                      {product.featured && (
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-rose-500 text-white shadow-sm flex items-center gap-1">
                          <Star className="w-2.5 h-2.5 fill-current" /> Destacado
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 flex flex-col flex-1 justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-white group-hover:text-rose-400 transition-colors line-clamp-1">
                        {product.name}
                      </h4>
                      <p className="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
                      <div>
                        <span className="text-xs text-gray-500 block">Precio</span>
                        <span className="text-base font-extrabold text-white">
                          {formatPrice(product.price)}
                        </span>
                      </div>

                      <button
                        onClick={() => handleAdd(product)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 ${
                          isAdded
                            ? 'bg-emerald-500 text-white'
                            : 'bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/40'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Agregado</span>
                          </>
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
    </div>
  );
};

