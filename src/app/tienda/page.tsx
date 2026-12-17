'use client';

import React, { useCallback, useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  X,
  Search,
  Filter,
  Check,
  Star,
  Phone,
  ArrowRight,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { STORE_PRODUCTS } from '@/data/mockData';
import { CartItem, Product, ProductVariant } from '@/types';
import { createWhatsAppUrl, formatPrice, PAKOVA_WHATSAPP_NUMBER } from '@/utils/whatsapp';
import { DEFAULT_SETTINGS, getStoredProducts, saveShopOrder, type BusinessSettings } from '@/lib/adminStore';
import { loadBusinessSettings } from '@/lib/businessSettings';
import { getActiveShopProducts, isSupabaseConfigured } from '@/lib/supabase';
import { submitPublicForm } from '@/lib/publicSubmissions';
import { TurnstileField } from '@/components/TurnstileField';
import { ProductDetailModal } from '@/components/ProductDetailModal';
import { SectionInProgressView } from '@/components/SectionInProgressView';
import {
  getCartItemDisplayLabel,
  getCartItemDisplayName,
  getCartItemKey,
  getCartItemUnitPrice,
  getDefaultVariant,
  getProductDisplayPrice,
  getProductVariants,
  isProductAvailable,
  matchesShopCategory,
  SHOP_CATEGORIES,
} from '@/utils/shop';

export default function TiendaPage() {
  const [products, setProducts] = useState<Product[]>(STORE_PRODUCTS);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [addedCartKey, setAddedCartKey] = useState<string | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [shopWhatsapp, setShopWhatsapp] = useState<string>(PAKOVA_WHATSAPP_NUMBER);
  const [sectionEnabled, setSectionEnabled] = useState(true);
  const [disabledMessage, setDisabledMessage] = useState(DEFAULT_SETTINGS.shopDisabledMessage);
  const [isSettingsLoaded, setIsSettingsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const syncSettings = () => {
      void loadBusinessSettings()
        .then((settings: BusinessSettings) => {
          if (!active) return;
          if (settings.whatsappNumber) {
            setShopWhatsapp(settings.whatsappNumber);
          }
          setSectionEnabled(settings.shopEnabled);
          setDisabledMessage(settings.shopDisabledMessage);
        })
        .finally(() => {
          if (active) setIsSettingsLoaded(true);
        });
    };
    syncSettings();
    window.addEventListener('pakova_storage_update', syncSettings);
    return () => {
      active = false;
      window.removeEventListener('pakova_storage_update', syncSettings);
    };
  }, []);

  // Load the public catalog from Supabase when configured.
  useEffect(() => {
    let active = true;
    if (isSupabaseConfigured) {
      setProducts([]);
      void getActiveShopProducts()
        .then((loaded) => {
          if (active) setProducts(loaded);
        })
        .catch((error) => {
          console.error('Error al cargar productos de Supabase:', error);
          if (active) setCatalogError('No se pudo cargar el catálogo. Inténtalo de nuevo más tarde.');
        });
    } else {
      setProducts(getStoredProducts());
    }

    return () => {
      active = false;
    };
  }, []);

  // Checkout form
  const [deliveryType, setDeliveryType] = useState<'local' | 'envio'>('local');
  const [clientName, setClientName] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string>('');
  const [clientAddress, setClientAddress] = useState<string>('');
  const [clientNotes, setClientNotes] = useState<string>('');

  // Local storage cart sync
  useEffect(() => {
    try {
      const stored = localStorage.getItem('pakova_shop_cart');
      if (stored) setCartItems(JSON.parse(stored));
    } catch (e) {}
  }, []);

  const saveCart = (items: CartItem[]) => {
    setCartItems(items);
    try {
      localStorage.setItem('pakova_shop_cart', JSON.stringify(items));
    } catch (e) {}
  };

  const handleAddToCart = (product: Product, variant?: ProductVariant, quantity = 1) => {
    const resolvedVariant = variant ?? getDefaultVariant(product);
    const hasVariants = getProductVariants(product).length > 0;
    if (!product.inStock) return;
    if (hasVariants && (!resolvedVariant || !resolvedVariant.inStock)) return;

    const safeQty = Math.max(1, Math.min(99, Math.round(quantity)));
    const variantId = resolvedVariant?.id;
    const itemKey = getCartItemKey(product.id, variantId);
    const existingIndex = cartItems.findIndex(
      (i) => getCartItemKey(i.product.id, i.selectedVariantId) === itemKey,
    );
    let updated: CartItem[];
    if (existingIndex > -1) {
      updated = [...cartItems];
      updated[existingIndex] = {
        ...updated[existingIndex],
        product,
        quantity: Math.min(99, updated[existingIndex].quantity + safeQty),
        selectedVariantId: variantId,
        selectedVariantLabel: resolvedVariant?.label,
      };
    } else {
      updated = [
        ...cartItems,
        {
          product,
          quantity: safeQty,
          selectedVariantId: variantId,
          selectedVariantLabel: resolvedVariant?.label,
        },
      ];
    }
    saveCart(updated);
    setAddedCartKey(itemKey);
    setTimeout(() => setAddedCartKey(null), 1200);
  };

  const handleUpdateQuantity = (itemKey: string, quantity: number) => {
    if (quantity <= 0) {
      const updated = cartItems.filter(
        (i) => getCartItemKey(i.product.id, i.selectedVariantId) !== itemKey,
      );
      saveCart(updated);
    } else {
      const updated = cartItems.map((i) =>
        getCartItemKey(i.product.id, i.selectedVariantId) === itemKey ? { ...i, quantity } : i,
      );
      saveCart(updated);
    }
  };

  const categories = SHOP_CATEGORIES;

  // Filtering
  const filteredProducts = products.filter((p) => {
    const matchesCat = matchesShopCategory(p.category, selectedCategory);
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const cartCount = cartItems.reduce((acc, i) => acc + i.quantity, 0);
  const subtotal = cartItems.reduce((acc, i) => acc + getCartItemUnitPrice(i) * i.quantity, 0);
  const deliveryCost = deliveryType === 'envio' ? 15000 : 0;
  const total = subtotal + deliveryCost;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);
  const [confirmedWhatsAppUrl, setConfirmedWhatsAppUrl] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const handleTurnstileTokenChange = useCallback((token: string) => setTurnstileToken(token), []);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmedWhatsAppUrl) {
      window.open(confirmedWhatsAppUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (cartItems.length === 0) {
      alert('Tu carrito está vacío. Agrega productos antes de finalizar.');
      return;
    }
    if (!clientName.trim() || !clientPhone.trim()) {
      alert('Por favor ingresa tu Nombre y Teléfono antes de finalizar por WhatsApp.');
      return;
    }
    if (deliveryType === 'envio' && !clientAddress.trim()) {
      alert('Por favor ingresa tu dirección de entrega para el envío a domicilio.');
      return;
    }
    if (isSupabaseConfigured && !turnstileToken) {
      alert('Completa la verificación de seguridad antes de continuar.');
      return;
    }

    setIsSubmitting(true);
    const orderId = `PAK-ORD-${Math.floor(1000 + Math.random() * 9000)}`;

    try {
      const orderItemsToSave = cartItems.map((item) => {
        const unitPrice = getCartItemUnitPrice(item);
        const variantLabel = item.selectedVariantId ? getCartItemDisplayLabel(item) : undefined;
        return {
          order_id: orderId,
          product_id: item.product.id,
          variant_id: item.selectedVariantId,
          variant_label: variantLabel,
          product_name: getCartItemDisplayName(item),
          quantity: item.quantity,
          unit_price: unitPrice,
          subtotal: unitPrice * item.quantity,
        };
      });

      let confirmedItems = orderItemsToSave;
      let confirmedSubtotal = subtotal;
      let confirmedDeliveryCost = deliveryCost;
      let confirmedTotal = total;
      const order = {
        id: orderId,
        client_name: clientName.trim(),
        client_phone: clientPhone.trim(),
        delivery_type: deliveryType,
        delivery_address: deliveryType === 'envio' ? clientAddress.trim() : undefined,
        delivery_cost: deliveryCost,
        subtotal: subtotal,
        total: total,
        status: 'pendiente' as const,
        notes: clientNotes.trim() || undefined,
      };
      if (isSupabaseConfigured) {
        const saved = await submitPublicForm<{
          order: { subtotal: number; delivery_cost: number; total: number };
          items: typeof orderItemsToSave;
        }>(
          'tienda',
          { ...order, items: orderItemsToSave },
          turnstileToken,
        );
        if (!saved) throw new Error('El servidor no devolvió los precios confirmados.');
        confirmedItems = saved.items;
        confirmedSubtotal = saved.order.subtotal;
        confirmedDeliveryCost = saved.order.delivery_cost;
        confirmedTotal = saved.order.total;
      } else if (process.env.NODE_ENV === 'production') {
        throw new Error('Los pedidos no están disponibles porque falta configurar Supabase.');
      } else {
        saveShopOrder({
          ...order,
          created_at: new Date().toISOString(),
          items: orderItemsToSave,
        });
      }

      setConfirmedOrderId(orderId);

      const itemsSummary = cartItems
        .map((item, idx) => {
          const confirmed = confirmedItems.find(
            (saved) =>
              saved.product_id === item.product.id &&
              (saved.variant_id || '') === (item.selectedVariantId || ''),
          );
          const unitPrice = confirmed?.unit_price ?? getCartItemUnitPrice(item);
          const itemName = confirmed?.product_name ?? getCartItemDisplayName(item);
          return `${idx + 1}. *${itemName}*\n   • Cantidad: ${item.quantity} | Subtotal: ${formatPrice(
            unitPrice * item.quantity,
          )}`;
        })
        .join('\n');

      const whatsappMessage = `
*NUEVO PEDIDO — TELEPHONE SHOP* 🛍️✨
• *ID Pedido:* #${orderId}
-----------------------------------------
• *Cliente:* ${clientName.trim()}
• *Teléfono:* ${clientPhone.trim()}
• *Modalidad:* ${deliveryType === 'local' ? 'Retiro en el local (Pakova - Conce Coiffure, Pilar)' : 'Envío a domicilio (+ Gs. 15.000)'}
${deliveryType === 'envio' && clientAddress.trim() ? `• *Dirección de Entrega:* ${clientAddress.trim()}\n` : ''}
*PRODUCTOS SELECCIONADOS:*
${itemsSummary}

-----------------------------------------
• *Subtotal:* ${formatPrice(confirmedSubtotal)}
${confirmedDeliveryCost > 0 ? `• *Envío:* ${formatPrice(confirmedDeliveryCost)}\n` : ''}• *TOTAL FINAL:* ${formatPrice(confirmedTotal)}
${clientNotes.trim() ? `• *Notas:* ${clientNotes.trim()}\n` : ''}-----------------------------------------
_Hola! Acabo de registrar el pedido #${orderId} en la web de Telephone Shop y quiero coordinar el pago/entrega._
`.trim();

      const url = createWhatsAppUrl(whatsappMessage, shopWhatsapp);
      setConfirmedWhatsAppUrl(url);
      window.open(url, '_blank');
    } catch (err) {
      console.error('Error al registrar pedido:', err);
      alert(err instanceof Error ? err.message : 'Hubo un inconveniente al registrar el pedido, por favor intente nuevamente.');
    } finally {
      setIsSubmitting(false);
      if (isSupabaseConfigured) {
        setTurnstileToken('');
        setTurnstileResetKey((current) => current + 1);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#08090B] text-[#F5F5F5] flex flex-col selection:bg-[#E32636] selection:text-white">
      
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#08090B]/95 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-6 lg:px-12 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <Link
            href="/"
            className="shrink-0 flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold text-[#A6A8AD] hover:text-white transition-colors group"
          >
            <ArrowLeft className="icon-sm transition-transform group-hover:-translate-x-1" />
            <span className="hidden min-[360px]:inline">Volver a Pakova</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#E32636]" />
            <span className="text-sm font-bold tracking-wider text-white uppercase">
              Telephone Shop
            </span>
          </div>

          <button
            onClick={() => setIsCartOpen(true)}
            className="relative min-h-11 shrink-0 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#E32636]/15 hover:bg-[#E32636]/30 border border-[#E32636]/40 text-white text-xs font-semibold flex items-center gap-1.5 sm:gap-2 transition-all active:scale-95"
          >
            <ShoppingBag className="icon-sm text-[#E32636]" />
            <span>Carrito</span>
            {cartCount > 0 && (
              <span className="icon-md rounded-full bg-[#E32636] text-white text-[10px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Hero Header Banner */}
      <section className="relative w-full py-9 sm:py-12 lg:py-16 px-4 sm:px-6 border-b border-white/[0.08] overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30"
          style={{
            backgroundImage: `url('/images/photo-shop.jpg')`,
            backgroundPosition: 'center 20%',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/90 to-transparent" />

        <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center text-center">
          <div className="mb-4 h-20 sm:h-24 flex items-center justify-center">
            <div className="p-3 rounded-2xl bg-[#E32636] shadow-2xl border border-white/10">
              <img
                src="/logos/logo-telephoneshop.png"
                alt="Telephone Shop"
                className="h-14 sm:h-16 w-auto object-contain"
              />
            </div>
          </div>

          <span className="text-[11px] font-bold uppercase tracking-widest text-[#E32636] mb-2 px-3 py-1 rounded-full bg-[#E32636]/10 border border-[#E32636]/20">
            E-Commerce Exclusivo
          </span>

          <h1 className="text-xl sm:text-4xl font-black text-white tracking-tight uppercase mb-2">
            Todo lo que buscas, en un solo lugar
          </h1>

          <p className="text-xs sm:text-sm text-[#A6A8AD] max-w-lg leading-relaxed mb-6">
            Perfumería importada 100% original, indumentaria streetwear seleccionada y accesorios de vanguardia.
          </p>

          {/* Search bar */}
          <div className="w-full max-w-md relative">
            <Search className="icon-sm text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por marca o producto (ej: Chanel, Sauvage, Gorra, Cuero)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-11 pl-10 pr-4 py-2.5 rounded-xl bg-[#111318]/90 border border-white/10 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#E32636]"
            />
          </div>
        </div>
      </section>

      {/* Main E-Commerce Content */}
      {!isSettingsLoaded ? (
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
          <div className="rounded-2xl border border-white/[0.08] bg-[#111318] p-8 text-center text-sm text-gray-400">
            Cargando Telephone Shop...
          </div>
        </main>
      ) : !sectionEnabled ? (
        <SectionInProgressView
          section="tienda"
          message={disabledMessage}
          whatsappNumber={shopWhatsapp}
        />
      ) : (
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
        
        {/* Categories Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6 border-b border-white/[0.06] scrollbar-none">
          <Filter className="w-3.5 h-3.5 text-gray-500 mr-1 shrink-0" />
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === cat.id
                  ? 'bg-[#E32636] text-white shadow-md'
                  : 'bg-[#111318] text-gray-400 hover:text-white border border-white/[0.06]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-16">
            <ShoppingBag className="w-12 h-12 text-gray-600 mx-auto mb-3 stroke-[1.5]" />
            <h3 className="text-sm font-bold text-white mb-1">
              {catalogError ? 'Catálogo no disponible' : 'No se encontraron productos'}
            </h3>
            <p className="text-xs text-gray-400">
              {catalogError || 'Intenta buscar con otra palabra clave o selecciona otra categoría.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
            {filteredProducts.map((prod) => {
              const variants = getProductVariants(prod);
              const available = isProductAvailable(prod);
              const { price: displayPrice, hasRange } = getProductDisplayPrice(prod);
              const defaultVariant = getDefaultVariant(prod);
              const itemKey = getCartItemKey(prod.id, defaultVariant?.id);
              const isAdded = addedCartKey === itemKey;
              const hasMultipleVariants = variants.length > 1;

              return (
                <div
                  key={prod.id}
                  onClick={() => setDetailProduct(prod)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setDetailProduct(prod);
                    }
                  }}
                  className={`group cursor-pointer rounded-2xl bg-[#111318] border overflow-hidden flex flex-col justify-between transition-all duration-300 hover:shadow-xl text-left ${
                    available
                      ? 'border-white/[0.08] hover:border-[#E32636]/50'
                      : 'border-white/[0.05] opacity-85 hover:border-white/20'
                  }`}
                >
                  {/* Product Image */}
                  <div className="relative aspect-square overflow-hidden bg-black/40">
                    <img
                      src={prod.image}
                      alt={prod.name}
                      className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
                        !available ? 'opacity-50 grayscale-[45%]' : ''
                      }`}
                    />
                    <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#08090B]/85 text-gray-200 border border-white/10">
                        {prod.brand}
                      </span>
                      {variants.length === 0 && prod.volumeMl && (
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#20BFFF] text-[#08090B] font-mono">
                          {prod.volumeMl}
                        </span>
                      )}
                      {prod.featured && (
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#E32636] text-white flex items-center gap-1 shadow-sm">
                          <Star className="w-2.5 h-2.5 fill-current" /> Destacado
                        </span>
                      )}
                    </div>

                    {!available ? (
                      <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                        <span className="px-3 py-1 rounded-full bg-red-950/90 text-red-300 border border-red-500/40 text-[11px] font-extrabold uppercase tracking-wider shadow-lg">
                          Agotado
                        </span>
                      </div>
                    ) : (
                      <span className="absolute bottom-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity px-2.5 py-1 rounded-md bg-black/80 text-white text-[10px] font-semibold border border-white/15">
                        Ver detalles
                      </span>
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="p-3 sm:p-4 flex flex-col flex-1 justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-white group-hover:text-[#E32636] transition-colors line-clamp-1">
                        {prod.name}
                      </h4>
                      <p className="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                        {prod.description}
                      </p>

                      {variants.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {variants.map((variant) => (
                            <span
                              key={variant.id}
                              className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                                prod.inStock && variant.inStock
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

                    <div className="mt-3 sm:mt-4 pt-3 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] uppercase text-gray-500 block font-semibold">
                          {hasRange ? 'Desde' : 'Precio'}
                        </span>
                        <span className="text-sm sm:text-base font-extrabold text-white">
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
                            setDetailProduct(prod);
                          } else {
                            handleAddToCart(prod, defaultVariant);
                          }
                        }}
                        className={`min-h-11 w-full sm:w-auto justify-center px-2 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 ${
                          !available
                            ? 'bg-white/5 text-gray-500 border border-white/10 cursor-not-allowed'
                            : isAdded
                            ? 'bg-emerald-500 text-white'
                            : 'bg-[#E32636] hover:bg-[#d02030] text-white shadow-md shadow-[#E32636]/20'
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
                            <span>Comprar</span>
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

      </main>
      )}

      {/* Cart Drawer (WhatsApp Checkout Flow) */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="absolute inset-y-0 right-0 w-full max-w-md">
            <div className="h-full w-full bg-[#0f141c] border-l border-white/[0.08] shadow-2xl flex flex-col justify-between">
              
              {/* Drawer Header */}
              <div className="px-4 sm:px-6 py-4 border-b border-white/[0.08] flex items-center justify-between bg-black/40">
                <div className="flex items-center gap-2.5">
                  <div className="icon-lg rounded-lg bg-[#E32636]/15 border border-[#E32636]/30 flex items-center justify-center text-[#E32636]">
                    <ShoppingBag className="icon-sm" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">Carrito de Compras</h3>
                    <p className="text-[11px] text-gray-400">{cartCount} producto(s) en tu orden</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="min-h-11 min-w-11 p-2 text-gray-400 hover:text-white rounded-lg hover:bg-white/5"
                >
                  <X className="icon-md" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="p-4 sm:p-6 pb-4 overflow-y-auto flex-1 space-y-6">
                {cartItems.length === 0 ? (
                  <div className="text-center py-16">
                    <ShoppingBag className="w-14 h-14 text-gray-600 mx-auto mb-3 stroke-[1.2]" />
                    <h4 className="text-sm font-semibold text-white mb-1">Tu carrito está vacío</h4>
                    <p className="text-xs text-gray-400 max-w-xs mx-auto mb-6">
                      Explorá nuestro catálogo y sumá tus fragancias o prendas favoritas.
                    </p>
                    <button
                      onClick={() => setIsCartOpen(false)}
                      className="px-5 py-2.5 rounded-xl bg-[#E32636] text-white font-bold text-xs uppercase tracking-wider"
                    >
                      Continuar Comprando
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Items List */}
                    <div className="space-y-3">
                      {cartItems.map((item) => {
                        const itemKey = getCartItemKey(item.product.id, item.selectedVariantId);
                        const unitPrice = getCartItemUnitPrice(item);
                        const variantLabel = getCartItemDisplayLabel(item);
                        return (
                        <div
                          key={itemKey}
                          className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between gap-3"
                        >
                          <img
                            src={item.product.image}
                            alt={item.product.name}
                            className="w-12 h-12 rounded-lg object-cover border border-white/10 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <h5 className="font-semibold text-xs text-white truncate">
                              {item.product.name}
                            </h5>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {variantLabel && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#20BFFF]/15 text-[#20BFFF] font-mono font-bold">
                                  {variantLabel}
                                </span>
                              )}
                              <span className="text-[11px] text-gray-400">
                                {formatPrice(unitPrice)} c/u
                              </span>
                            </div>

                            <div className="flex items-center gap-2 mt-1.5">
                              <button
                                onClick={() => handleUpdateQuantity(itemKey, item.quantity - 1)}
                                className="min-h-11 min-w-11 p-2 rounded bg-white/5 hover:bg-white/10 text-gray-300"
                              >
                                <Minus className="icon-sm" />
                              </button>
                              <span className="text-xs font-bold px-1.5">{item.quantity}</span>
                              <button
                                onClick={() => handleUpdateQuantity(itemKey, item.quantity + 1)}
                                className="min-h-11 min-w-11 p-2 rounded bg-white/5 hover:bg-white/10 text-gray-300"
                              >
                                <Plus className="icon-sm" />
                              </button>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="font-bold text-xs text-white block">
                              {formatPrice(unitPrice * item.quantity)}
                            </span>
                            <button
                              onClick={() => handleUpdateQuantity(itemKey, 0)}
                              className="min-h-11 min-w-11 p-2 text-gray-500 hover:text-[#E32636] transition-colors mt-2"
                              title="Eliminar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        );
                      })}
                    </div>

                    {/* Checkout Details Form */}
                    <div className="pt-4 border-t border-white/[0.08] space-y-4">
                      <div>
                        <span className="text-xs font-bold text-white uppercase tracking-wider block mb-2">
                          Forma de Entrega:
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setDeliveryType('local')}
                            className={`min-h-11 p-3 rounded-xl border text-left transition-all ${
                              deliveryType === 'local'
                                ? 'bg-[#E32636]/15 border-[#E32636] text-white'
                                : 'bg-[#08090B]/60 border-white/[0.06] text-gray-400'
                            }`}
                          >
                            <span className="text-xs font-bold block">Retiro en Pakova</span>
                            <span className="text-[10px] text-gray-400">Sin costo (Inmediato)</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeliveryType('envio')}
                            className={`min-h-11 p-3 rounded-xl border text-left transition-all ${
                              deliveryType === 'envio'
                                ? 'bg-[#E32636]/15 border-[#E32636] text-white'
                                : 'bg-[#08090B]/60 border-white/[0.06] text-gray-400'
                            }`}
                          >
                            <span className="text-xs font-bold block">Envío Moto / Correo</span>
                            <span className="text-[10px] text-gray-400">+{formatPrice(15000)}</span>
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-300 mb-1">
                          Tu Nombre Completo *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ej: Marcelo Fernández"
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          className="w-full min-h-11 px-3 py-2 rounded-xl bg-[#08090B] border border-white/10 text-white text-xs focus:outline-none focus:border-[#E32636]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-300 mb-1">
                          Teléfono WhatsApp *
                        </label>
                        <input
                          type="tel"
                          required
                          placeholder="Ej: +54 9 11 9876-5432"
                          value={clientPhone}
                          onChange={(e) => setClientPhone(e.target.value)}
                          className="w-full min-h-11 px-3 py-2 rounded-xl bg-[#08090B] border border-white/10 text-white text-xs focus:outline-none focus:border-[#E32636]"
                        />
                      </div>

                      {deliveryType === 'envio' && (
                        <div>
                          <label className="block text-xs font-semibold text-gray-300 mb-1">
                            Dirección de Entrega *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Calle, Número, Piso/Depto, Localidad"
                            value={clientAddress}
                            onChange={(e) => setClientAddress(e.target.value)}
                            className="w-full min-h-11 px-3 py-2 rounded-xl bg-[#08090B] border border-white/10 text-white text-xs focus:outline-none focus:border-[#E32636]"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-gray-300 mb-1">
                          Notas o aclaraciones (Opcional)
                        </label>
                        <input
                          type="text"
                          placeholder="Ej: Si es perfume, para regalo"
                          value={clientNotes}
                          onChange={(e) => setClientNotes(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#08090B] border border-white/10 text-white text-xs focus:outline-none focus:border-[#E32636]"
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Drawer Footer with WHATSAPP ORDER BUTTON */}
              {cartItems.length > 0 && (
                <div className="p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/[0.08] bg-black/40 space-y-3">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-gray-400">
                      <span>Subtotal</span>
                      <span>{formatPrice(subtotal)}</span>
                    </div>
                    {deliveryType === 'envio' && (
                      <div className="flex justify-between text-gray-400">
                        <span>Envío (Pilar)</span>
                        <span>{formatPrice(deliveryCost)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-extrabold text-white pt-2 border-t border-white/[0.06]">
                      <span>Total</span>
                      <span className="text-[#E32636]">{formatPrice(total)}</span>
                    </div>
                  </div>

                  {confirmedOrderId && (
                    <div className="p-3 rounded-xl bg-[#E32636]/10 border border-[#E32636]/30 text-left">
                      <div className="flex items-center gap-2 text-[#E32636] font-bold text-xs uppercase mb-1">
                        <Check className="icon-sm" />
                        <span>¡Pedido #{confirmedOrderId} guardado!</span>
                      </div>
                      <p className="text-[10px] text-gray-300">
                        Los datos se registraron en el sistema y se abrió WhatsApp para la coordinación del pago y entrega.
                      </p>
                    </div>
                  )}

                  {isSupabaseConfigured && !confirmedOrderId && (
                    <TurnstileField
                      key={turnstileResetKey}
                      action="tienda"
                      onTokenChange={handleTurnstileTokenChange}
                    />
                  )}

                  <button
                    type="button"
                    onClick={handleCheckoutSubmit}
                    disabled={isSubmitting || (isSupabaseConfigured && !turnstileToken && !confirmedWhatsAppUrl)}
                    className="w-full py-3.5 px-4 rounded-xl bg-[#E32636] hover:bg-[#d02030] disabled:opacity-50 text-white font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#E32636]/20 active:scale-95 cursor-pointer"
                  >
                    <Phone className="icon-sm stroke-[2.2]" />
                    <span>
                      {isSubmitting
                        ? 'Registrando pedido...'
                        : confirmedOrderId
                        ? 'Reabrir chat de WhatsApp'
                        : 'Finalizar Pedido por WhatsApp'}
                    </span>
                    <ArrowRight className="icon-sm" />
                  </button>

                  <p className="text-[10px] text-gray-500 text-center">
                    Se abrirá WhatsApp con el detalle completo de tus productos y datos para coordinar el pago.
                  </p>
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={detailProduct}
        isOpen={Boolean(detailProduct)}
        onClose={() => setDetailProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Compact Footer */}
      <footer className="w-full bg-[#08090B] border-t border-white/[0.08] py-6 px-6 text-center text-xs text-gray-500">
        <p>Telephone Shop · Exclusivo en Complejo Pakova. © {new Date().getFullYear()}</p>
      </footer>

    </div>
  );
}

