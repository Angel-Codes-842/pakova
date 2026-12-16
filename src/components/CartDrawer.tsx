'use client';

import React, { useEffect, useState } from 'react';
import { X, Trash2, ShoppingBag, Plus, Minus, ArrowRight, CheckCircle2, Phone } from 'lucide-react';
import { CartItem } from '@/types';
import { createWhatsAppUrl, formatPrice, PAKOVA_WHATSAPP_NUMBER } from '@/utils/whatsapp';
import { loadBusinessSettings } from '@/lib/businessSettings';
import {
  getCartItemDisplayLabel,
  getCartItemKey,
  getCartItemUnitPrice,
} from '@/utils/shop';

const DELIVERY_COST = 15000;

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (itemKey: string, quantity: number) => void;
  onClearCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onClearCart,
}) => {
  const [deliveryType, setDeliveryType] = useState<'local' | 'envio'>('local');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [address, setAddress] = useState('');
  const [isOrdered, setIsOrdered] = useState(false);
  const [shopWhatsapp, setShopWhatsapp] = useState<string>(PAKOVA_WHATSAPP_NUMBER);

  useEffect(() => {
    if (!isOpen) return;
    void loadBusinessSettings().then((settings) => {
      if (settings.whatsappNumber) {
        setShopWhatsapp(settings.whatsappNumber);
      }
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + getCartItemUnitPrice(item) * item.quantity, 0);
  const deliveryCost = deliveryType === 'envio' ? DELIVERY_COST : 0;
  const total = subtotal + deliveryCost;

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !clientPhone) return;
    setIsOrdered(true);
  };

  const handleFinish = () => {
    onClearCart();
    setIsOrdered(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/70 backdrop-blur-sm animate-fadeIn">
      <div className="absolute inset-y-0 right-0 w-full max-w-md">
        <div className="h-full w-full bg-[#0f141c] border-l border-white/10 shadow-2xl flex flex-col justify-between">
          
          {/* Header */}
          <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-white/10 flex items-center justify-between bg-black/30">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400">
                <ShoppingBag className="icon-md" />
              </div>
              <h3 className="font-bold text-base text-white">Carrito de Compras</h3>
            </div>
            <button
              onClick={onClose}
              className="min-h-11 min-w-11 p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors"
            >
              <X className="icon-md" />
            </button>
          </div>

          {/* Body */}
          <div className="p-4 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] overflow-y-auto flex-1">
            {isOrdered ? (
              <div className="text-center py-10">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mx-auto mb-4 animate-bounce">
                  <CheckCircle2 className="icon-lg" />
                </div>
                <h4 className="text-xl font-bold text-white mb-2">¡Pedido Realizado!</h4>
                <p className="text-xs text-gray-400 mb-6">
                  Hemos preparado tu pedido. Puedes retirarlo en el mostrador de Pakova o te lo enviamos según lo solicitado.
                </p>
                <div className="p-4 rounded-xl bg-black/40 border border-white/10 text-left text-xs space-y-2 mb-6">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Cliente:</span>
                    <span className="font-bold text-white">{clientName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Modalidad:</span>
                    <span className="text-rose-300 font-semibold">
                      {deliveryType === 'local' ? 'Retiro en Pakova' : 'Envío a domicilio'}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-white/5">
                    <span className="text-gray-400">Total:</span>
                    <span className="text-base font-extrabold text-white">{formatPrice(total)}</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <a
                    href={createWhatsAppUrl(
                      `Hola Telephone Shop! Hice un pedido de ${items.length} productos por ${formatPrice(total)} a nombre de ${clientName}.`,
                      shopWhatsapp,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-lg"
                  >
                    <Phone className="icon-sm" />
                    <span>Confirmar por WhatsApp</span>
                  </a>
                  <button
                    onClick={handleFinish}
                    className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs transition-all"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-16 flex flex-col items-center">
                <ShoppingBag className="w-16 h-16 text-gray-600 mb-4 stroke-[1.2]" />
                <h4 className="text-base font-semibold text-white mb-1">Tu carrito está vacío</h4>
                <p className="text-xs text-gray-400 max-w-xs mb-6">
                  Explorá nuestro catálogo de perfumes importados, prendas de diseño y productos para el cuidado de tu vehículo y estilo.
                </p>
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-rose-500 text-white font-bold text-xs uppercase tracking-wider hover:bg-rose-600 transition-all shadow-md shadow-rose-500/20"
                >
                  Ver Catálogo
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Items List */}
                <div className="space-y-3">
                  {items.map((item) => {
                    const itemKey = getCartItemKey(item.product.id, item.selectedVariantId);
                    const unitPrice = getCartItemUnitPrice(item);
                    const variantLabel = getCartItemDisplayLabel(item);
                    return (
                    <div
                      key={itemKey}
                      className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-between gap-3"
                    >
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        className="w-14 h-14 rounded-xl object-cover border border-white/10 shrink-0"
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

                        <div className="flex items-center gap-2 mt-2">
                          <button
                            onClick={() => onUpdateQuantity(itemKey, item.quantity - 1)}
                            className="min-h-11 min-w-11 p-2 rounded-md bg-white/5 hover:bg-white/10 text-gray-300"
                          >
                            <Minus className="icon-sm" />
                          </button>
                          <span className="text-xs font-bold px-2">{item.quantity}</span>
                          <button
                            onClick={() => onUpdateQuantity(itemKey, item.quantity + 1)}
                            className="min-h-11 min-w-11 p-2 rounded-md bg-white/5 hover:bg-white/10 text-gray-300"
                          >
                            <Plus className="icon-sm" />
                          </button>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="font-bold text-xs text-white block">
                          {formatPrice(unitPrice * item.quantity)}
                        </span>
                        <button
                          onClick={() => onUpdateQuantity(itemKey, 0)}
                          className="min-h-11 min-w-11 p-2 text-gray-500 hover:text-rose-400 transition-colors mt-2"
                        >
                          <Trash2 className="icon-sm" />
                        </button>
                      </div>
                    </div>
                    );
                  })}
                </div>

                {/* Checkout form */}
                <form onSubmit={handleCheckout} className="space-y-4 pt-4 border-t border-white/10">
                  <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                    Modalidad de Entrega:
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliveryType('local')}
                      className={`min-h-11 p-3 rounded-xl border text-xs font-semibold text-left transition-all ${
                        deliveryType === 'local'
                          ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                          : 'bg-white/[0.02] border-white/10 text-gray-400'
                      }`}
                    >
                      <div className="font-bold">Retiro en Pakova</div>
                      <div className="text-[10px] text-gray-400 mt-0.5">Gratis (Inmediato)</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryType('envio')}
                      className={`min-h-11 p-3 rounded-xl border text-xs font-semibold text-left transition-all ${
                        deliveryType === 'envio'
                          ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                          : 'bg-white/[0.02] border-white/10 text-gray-400'
                      }`}
                    >
                      <div className="font-bold">Envío Moto / Correo</div>
                      <div className="text-[10px] text-gray-400 mt-0.5">+{formatPrice(DELIVERY_COST)}</div>
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Tu Nombre *</label>
                    <input
                      type="text"
                      required
                      placeholder="Nombre y Apellido"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-white text-xs focus:outline-none focus:border-rose-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Teléfono WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+54 9 11 ..."
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-white text-xs focus:outline-none focus:border-rose-400"
                    />
                  </div>

                  {deliveryType === 'envio' && (
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 mb-1">Dirección de Entrega *</label>
                      <input
                        type="text"
                        required
                        placeholder="Calle, Número, Piso/Depto, Localidad"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-white text-xs focus:outline-none focus:border-rose-400"
                      />
                    </div>
                  )}

                  <div className="pt-3 border-t border-white/10 space-y-1.5 text-xs">
                    <div className="flex justify-between text-gray-400">
                      <span>Subtotal</span>
                      <span>{formatPrice(subtotal)}</span>
                    </div>
                    {deliveryType === 'envio' && (
                      <div className="flex justify-between text-gray-400">
                        <span>Costo de Envío</span>
                        <span>{formatPrice(deliveryCost)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-extrabold text-white pt-2 border-t border-white/5">
                      <span>Total</span>
                      <span className="text-rose-400">{formatPrice(total)}</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 text-white font-bold text-xs uppercase tracking-wider hover:brightness-110 transition-all shadow-lg shadow-rose-600/30 flex items-center justify-center gap-2"
                  >
                    <span>Finalizar Pedido</span>
                    <ArrowRight className="icon-sm" />
                  </button>
                </form>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

