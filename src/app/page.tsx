'use client';

import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { HeroTriptych } from '@/components/HeroTriptych';
import { FooterFeatures } from '@/components/FooterFeatures';
import { BarberBookingModal } from '@/components/BarberBookingModal';
import { CarwashBookingModal } from '@/components/CarwashBookingModal';
import { ShopCatalogModal } from '@/components/ShopCatalogModal';
import { CartDrawer } from '@/components/CartDrawer';
import { UnifiedProfileModal } from '@/components/UnifiedProfileModal';
import { AboutModal } from '@/components/AboutModal';
import { BookingAppointment, CartItem, Product, ProductVariant } from '@/types';
import { getCartItemKey, getDefaultVariant, getProductVariants } from '@/utils/shop';

const DEMO_BOOKING_IDS = new Set(['PAK-CW-2041', 'PAK-B-1089']);

export default function HomePage() {
  // Modal states
  const [isBarberOpen, setIsBarberOpen] = useState(false);
  const [isCarwashOpen, setIsCarwashOpen] = useState(false);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [aboutModalState, setAboutModalState] = useState<{ isOpen: boolean; type: 'about' | 'contact' }>({
    isOpen: false,
    type: 'about',
  });

  // Cart state
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // Bookings state (unified client appointments)
  const [bookings, setBookings] = useState<BookingAppointment[]>([]);

  // Load from LocalStorage on mount
  useEffect(() => {
    try {
      const storedBookings = localStorage.getItem('pakova_bookings');
      if (storedBookings) {
        const parsedBookings: unknown = JSON.parse(storedBookings);
        const cleanedBookings = Array.isArray(parsedBookings)
          ? parsedBookings.filter(
              (booking): booking is BookingAppointment =>
                typeof booking === 'object' &&
                booking !== null &&
                'id' in booking &&
                typeof booking.id === 'string' &&
                !DEMO_BOOKING_IDS.has(booking.id),
            )
          : [];
        setBookings(cleanedBookings);
        if (!Array.isArray(parsedBookings) || cleanedBookings.length !== parsedBookings.length) {
          localStorage.setItem('pakova_bookings', JSON.stringify(cleanedBookings));
        }
      }

      const storedCart = localStorage.getItem('pakova_cart');
      if (storedCart) {
        setCartItems(JSON.parse(storedCart));
      }
    } catch (e) {
      console.warn('LocalStorage not available');
    }
  }, []);

  // Save cart to LocalStorage
  const saveCart = (items: CartItem[]) => {
    setCartItems(items);
    try {
      localStorage.setItem('pakova_cart', JSON.stringify(items));
    } catch (e) {}
  };

  // Add product to cart
  const handleAddToCart = (product: Product, variant?: ProductVariant, quantity = 1) => {
    const resolvedVariant = variant ?? getDefaultVariant(product);
    const hasVariants = getProductVariants(product).length > 0;
    if (!product.inStock) return;
    if (hasVariants && (!resolvedVariant || !resolvedVariant.inStock)) return;

    const safeQty = Math.max(1, Math.min(99, Math.round(quantity)));
    const variantId = resolvedVariant?.id;
    const itemKey = getCartItemKey(product.id, variantId);
    const existingIndex = cartItems.findIndex(
      (item) => getCartItemKey(item.product.id, item.selectedVariantId) === itemKey,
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
  };

  // Update item quantity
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

  // Clear cart
  const handleClearCart = () => {
    saveCart([]);
  };

  // Handle new confirmed appointment
  const handleBookingConfirmed = (newBooking: BookingAppointment) => {
    const updated = [newBooking, ...bookings];
    setBookings(updated);
    try {
      localStorage.setItem('pakova_bookings', JSON.stringify(updated));
    } catch (e) {}
  };

  // Quick Service Selector
  const handleSelectService = (service: 'carwash' | 'tienda' | 'barberia') => {
    if (service === 'carwash') setIsCarwashOpen(true);
    if (service === 'tienda') setIsShopOpen(true);
    if (service === 'barberia') setIsBarberOpen(true);
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <main className="min-h-screen flex flex-col bg-[#08090B] text-[#F5F5F5] selection:bg-[#20BFFF] selection:text-black">
      <h1 className="sr-only">
        Pakova — Car Wash, Barbería y Telephone Shop en Pilar, Ñeembucú, Paraguay
      </h1>
      {/* Navigation */}
      <Navbar
        cartCount={totalCartCount}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onSelectService={handleSelectService}
        onOpenAbout={() => setAboutModalState({ isOpen: true, type: 'about' })}
        onOpenContact={() => setAboutModalState({ isOpen: true, type: 'contact' })}
      />

      {/* Hero Triptych Panels (Pakova Car Wash, Telephone Shop, Pakova Barber) */}
      <HeroTriptych />

      {/* Footer & Feature Bar */}
      <FooterFeatures />

      {/* Modals & Drawers */}
      <BarberBookingModal
        isOpen={isBarberOpen}
        onClose={() => setIsBarberOpen(false)}
        onBookingConfirmed={handleBookingConfirmed}
      />

      <CarwashBookingModal
        isOpen={isCarwashOpen}
        onClose={() => setIsCarwashOpen(false)}
        onBookingConfirmed={handleBookingConfirmed}
      />

      <ShopCatalogModal
        isOpen={isShopOpen}
        onClose={() => setIsShopOpen(false)}
        onAddToCart={handleAddToCart}
        onOpenCart={() => {
          setIsShopOpen(false);
          setIsCartOpen(true);
        }}
        cartCount={totalCartCount}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onClearCart={handleClearCart}
      />

      <UnifiedProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        bookings={bookings}
        onOpenBarber={() => setIsBarberOpen(true)}
        onOpenCarwash={() => setIsCarwashOpen(true)}
      />

      <AboutModal
        isOpen={aboutModalState.isOpen}
        onClose={() => setAboutModalState((prev) => ({ ...prev, isOpen: false }))}
        type={aboutModalState.type}
      />
    </main>
  );
}
