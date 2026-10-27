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
import { PWAInstallBanner } from '@/components/PWAInstallBanner';
import { BookingAppointment, CartItem, Product } from '@/types';
import { STORE_PRODUCTS } from '@/data/mockData';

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
        setBookings(JSON.parse(storedBookings));
      } else {
        // Initial sample booking to showcase the unified experience
        const initialBookings: BookingAppointment[] = [
          {
            id: 'PAK-CW-2041',
            serviceType: 'carwash',
            serviceName: 'Lavado General Premium (Auto / Sedán)',
            vehicleDetails: { type: 'Auto', model: 'VW Golf GTI', plate: 'AF 342 CD' },
            clientName: 'Cliente Ejemplo',
            clientPhone: '+54 9 11 5555-1234',
            date: 'Hoy, 27 Oct',
            time: '14:30',
            price: 8000,
            status: 'confirmado',
          },
          {
            id: 'PAK-B-1089',
            serviceType: 'barberia',
            serviceName: 'Corte Moderno / Fade',
            staffName: 'Lucas "Blade"',
            clientName: 'Cliente Ejemplo',
            clientPhone: '+54 9 11 5555-1234',
            date: 'Hoy, 27 Oct',
            time: '15:15',
            price: 6000,
            status: 'confirmado',
          },
        ];
        setBookings(initialBookings);
        localStorage.setItem('pakova_bookings', JSON.stringify(initialBookings));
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
  const handleAddToCart = (product: Product) => {
    const existingIndex = cartItems.findIndex((item) => item.product.id === product.id);
    let updated: CartItem[];
    if (existingIndex > -1) {
      updated = [...cartItems];
      updated[existingIndex].quantity += 1;
    } else {
      updated = [...cartItems, { product, quantity: 1 }];
    }
    saveCart(updated);
  };

  // Update item quantity
  const handleUpdateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      const updated = cartItems.filter((i) => i.product.id !== productId);
      saveCart(updated);
    } else {
      const updated = cartItems.map((i) =>
        i.product.id === productId ? { ...i, quantity } : i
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

      {/* PWA Floating Install Prompt */}
      <PWAInstallBanner />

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
