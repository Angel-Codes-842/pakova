'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { loadBusinessSettings } from '@/lib/businessSettings';
import {
  Calendar,
  ShoppingBag,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Sparkles,
  ShieldCheck,
  Scissors,
  Star,
  Shirt,
  Flame,
  Clock,
} from 'lucide-react';

export const HeroTriptych: React.FC = () => {
  const router = useRouter();
  const [activeHover, setActiveHover] = useState<'carwash' | 'shop' | 'barber' | null>(null);
  const [mobileTab, setMobileTab] = useState<'carwash' | 'shop' | 'barber'>('carwash');
  const [availability, setAvailability] = useState({
    carwash: true,
    shop: true,
    barber: true,
  });

  useEffect(() => {
    let active = true;
    const sync = () => {
      void loadBusinessSettings().then((settings) => {
        if (!active) return;
        setAvailability({
          carwash: settings.carwashEnabled,
          shop: settings.shopEnabled,
          barber: settings.barberEnabled,
        });
      });
    };
    sync();
    window.addEventListener('pakova_storage_update', sync);
    return () => {
      active = false;
      window.removeEventListener('pakova_storage_update', sync);
    };
  }, []);
  const touchStartX = useRef<number | null>(null);
  const mobileTabs = ['carwash', 'shop', 'barber'] as const;
  const mobileTabLabels = {
    carwash: 'Car Wash',
    shop: 'Tienda',
    barber: 'Barbería',
  };
  const changeMobileTab = (direction: -1 | 1) => {
    const currentIndex = mobileTabs.indexOf(mobileTab);
    const nextIndex = (currentIndex + direction + mobileTabs.length) % mobileTabs.length;
    setMobileTab(mobileTabs[nextIndex]);
  };

  return (
    <section className="relative w-full min-h-0 lg:min-h-[calc(100vh-125px)] lg:h-[calc(100vh-125px)] bg-[#08090B] overflow-hidden select-none flex flex-col justify-stretch">
      
      {/* ========================================================================= */}
      {/* DESKTOP VIEW (>= 1024px): 3 Slanted Panels with Dedicated Page Links       */}
      {/* ========================================================================= */}
      <div className="hidden lg:block relative w-full h-full flex-1">
        
        {/* --- LAYER 1: INDIVIDUALLY FRAMED SLANTED PANELS --- */}
        
        {/* PANEL 1: PAKOVA CAR WASH (left: 0, width: 37%) */}
        <div
          onClick={() => router.push('/carwash')}
          onMouseEnter={() => setActiveHover('carwash')}
          onMouseLeave={() => setActiveHover(null)}
          style={{
            left: 0,
            width: '37%',
            clipPath: 'polygon(0 0, 98.6% 0, 71.6% 100%, 0 100%)',
          }}
          className="absolute top-0 bottom-0 cursor-pointer overflow-hidden group z-10"
        >
          {/* Photographic Background */}
          <div
            className={`absolute inset-0 bg-cover transition-transform duration-700 ease-out ${
              activeHover === 'carwash' ? 'scale-105' : 'scale-100'
            }`}
            style={{
              backgroundImage: `url('/images/photo-carwash.jpg')`,
              backgroundPosition: 'center 80%',
            }}
          />
          {/* Dark Vignette */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/80 to-[#08090B]/25" />
          <div
            className={`absolute inset-0 transition-opacity duration-500 ${
              activeHover === 'carwash' ? 'bg-transparent' : 'bg-black/20'
            }`}
          />
        </div>

        {/* PANEL 2: TELEPHONE SHOP (left: 26.5%, width: 44.5%) */}
        <div
          onClick={() => router.push('/tienda')}
          onMouseEnter={() => setActiveHover('shop')}
          onMouseLeave={() => setActiveHover(null)}
          style={{
            left: '26.5%',
            width: '44.5%',
            clipPath: 'polygon(22.5% 0, 100% 0, 75.3% 100%, 0 100%)',
          }}
          className="absolute top-0 bottom-0 cursor-pointer overflow-hidden group z-10"
        >
          {/* Photographic Background */}
          <div
            className={`absolute inset-0 bg-cover transition-transform duration-700 ease-out ${
              activeHover === 'shop' ? 'scale-105' : 'scale-100'
            }`}
            style={{
              backgroundImage: `url('/images/photo-shop.jpg')`,
              backgroundPosition: 'center 15%',
            }}
          />
          {/* Dark Vignette */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/80 to-[#08090B]/25" />
          <div
            className={`absolute inset-0 transition-opacity duration-500 ${
              activeHover === 'shop' ? 'bg-transparent' : 'bg-black/20'
            }`}
          />
        </div>

        {/* PANEL 3: PAKOVA BARBER (left: 60.0%, width: 40.0%) */}
        <div
          onClick={() => router.push('/barberia')}
          onMouseEnter={() => setActiveHover('barber')}
          onMouseLeave={() => setActiveHover(null)}
          style={{
            left: '60.0%',
            width: '40.0%',
            clipPath: 'polygon(27.5% 0, 100% 0, 100% 100%, 0 100%)',
          }}
          className="absolute top-0 bottom-0 cursor-pointer overflow-hidden group z-10"
        >
          {/* Photographic Background */}
          <div
            className={`absolute inset-0 bg-cover transition-transform duration-700 ease-out ${
              activeHover === 'barber' ? 'scale-105' : 'scale-100'
            }`}
            style={{
              backgroundImage: `url('/images/photo-barber.jpg')`,
              backgroundPosition: 'center 30%',
            }}
          />
          {/* Dark Vignette */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/80 to-[#08090B]/25" />
          <div
            className={`absolute inset-0 transition-opacity duration-500 ${
              activeHover === 'barber' ? 'bg-transparent' : 'bg-black/20'
            }`}
          />
        </div>

        {/* --- LAYER 2: VECTOR SLANTED DIVIDER LINES (SVG) --- */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none z-20"
          preserveAspectRatio="none"
          viewBox="0 0 100 100"
        >
          <defs>
            <linearGradient id="dividerCarwash" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#20BFFF" stopOpacity="0.9" />
              <stop offset="40%" stopColor="#20BFFF" stopOpacity="0.5" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.06)" />
            </linearGradient>

            <linearGradient id="dividerBarber" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5C542" stopOpacity="0.9" />
              <stop offset="40%" stopColor="#F5C542" stopOpacity="0.5" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.06)" />
            </linearGradient>
          </defs>

          {/* Slanted Line 1 (Carwash <-> Shop): connects (36.5, 0) to (26.5, 100) */}
          <line
            x1="36.5"
            y1="0"
            x2="26.5"
            y2="100"
            stroke="url(#dividerCarwash)"
            strokeWidth="0.28"
            vectorEffect="non-scaling-stroke"
          />

          {/* Slanted Line 2 (Shop <-> Barber): connects (71.0, 0) to (60.0, 100) */}
          <line
            x1="71.0"
            y1="0"
            x2="60.0"
            y2="100"
            stroke="url(#dividerBarber)"
            strokeWidth="0.28"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* --- LAYER 3: PANEL CONTENT (Navigates to dedicated page) --- */}
        <div className="absolute inset-0 pointer-events-none z-30">
          
          {/* COLUMN 1 CONTENT: PAKOVA CAR WASH (Visual center: ~17.5%) */}
          <div
            className="absolute top-0 bottom-0 left-[1%] w-[25%] flex flex-col justify-end pb-8 sm:pb-12 items-center text-center px-4"
          >
            <div className="w-full max-w-[340px] flex flex-col items-center">
              {/* Official Logo */}
              <Link
                href="/carwash"
                className="mb-3.5 h-24 sm:h-28 flex items-center justify-center transition-transform duration-300 pointer-events-auto cursor-pointer hover:scale-105"
              >
                <img
                  src="/logos/logo-carwash.png"
                  alt="Pakova Car Wash"
                  className="max-h-full max-w-full object-contain drop-shadow-2xl"
                />
              </Link>

              {/* Slogan */}
              <h3 className="text-xs sm:text-sm font-semibold tracking-widest text-[#F5F5F5] uppercase mb-5 leading-tight">
                Tu vehículo, como nuevo
              </h3>

              {/* 3 Featured Services */}
              <div className="grid grid-cols-3 gap-2 w-full mb-6 pointer-events-auto">
                <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/75 border border-white/[0.06] backdrop-blur-sm">
                  <Droplets className="w-3.5 h-3.5 text-[#20BFFF] mb-1 stroke-[1.5]" />
                  <span className="text-[10px] font-medium text-gray-200 tracking-tight text-center leading-tight">
                    Lavado general
                  </span>
                </div>
                <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/75 border border-white/[0.06] backdrop-blur-sm">
                  <Sparkles className="w-3.5 h-3.5 text-[#20BFFF] mb-1 stroke-[1.5]" />
                  <span className="text-[10px] font-medium text-gray-200 tracking-tight text-center leading-tight">
                    Detailing pro
                  </span>
                </div>
                <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/75 border border-white/[0.06] backdrop-blur-sm">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#20BFFF] mb-1 stroke-[1.5]" />
                  <span className="text-[10px] font-medium text-gray-200 tracking-tight text-center leading-tight">
                    Protección
                  </span>
                </div>
              </div>

              {/* Action Button: RESERVAR LAVADO -> links to /carwash */}
              <Link
                href="/carwash"
                className="w-full py-3 px-5 rounded-xl border border-[#20BFFF] bg-[#08090B]/90 text-[#20BFFF] hover:bg-[#20BFFF] hover:text-[#08090B] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-300 shadow-lg pointer-events-auto active:scale-95"
              >
                {availability.carwash ? (
                  <>
                    <Calendar className="icon-sm stroke-[1.8]" />
                    <span>Reservar Lavado</span>
                    <ArrowRight className="icon-sm" />
                  </>
                ) : (
                  <>
                    <Clock className="icon-sm stroke-[1.8]" />
                    <span>En Proceso</span>
                  </>
                )}
              </Link>
            </div>
          </div>

          {/* COLUMN 2 CONTENT: TELEPHONE SHOP (Visual center: ~49.0%) */}
          <div
            className="absolute top-0 bottom-0 left-[36.8%] w-[23%] flex flex-col justify-end pb-8 sm:pb-12 items-center text-center px-4"
          >
            <div className="w-full max-w-[340px] flex flex-col items-center">
              {/* Official Logo */}
              <Link
                href="/tienda"
                className="mb-3.5 h-24 sm:h-28 flex items-center justify-center transition-transform duration-300 pointer-events-auto cursor-pointer hover:scale-105"
              >
                <div className="p-2.5 rounded-2xl bg-[#E32636] shadow-xl flex items-center justify-center border border-white/10">
                  <img
                    src="/logos/logo-telephoneshop.png"
                    alt="Telephone Shop"
                    className="h-14 sm:h-16 w-auto object-contain"
                  />
                </div>
              </Link>

              {/* Slogan */}
              <h3 className="text-xs sm:text-sm font-semibold tracking-widest text-[#F5F5F5] uppercase mb-5 leading-tight">
                Todo lo que buscas, en un solo lugar
              </h3>

              {/* 3 Featured Categories */}
              <div className="grid grid-cols-3 gap-2 w-full mb-6 pointer-events-auto">
                <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/75 border border-white/[0.06] backdrop-blur-sm">
                  <Flame className="w-3.5 h-3.5 text-[#E32636] mb-1 stroke-[1.5]" />
                  <span className="text-[10px] font-medium text-gray-200 tracking-tight text-center leading-tight">
                    Perfumes
                  </span>
                </div>
                <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/75 border border-white/[0.06] backdrop-blur-sm">
                  <Shirt className="w-3.5 h-3.5 text-[#E32636] mb-1 stroke-[1.5]" />
                  <span className="text-[10px] font-medium text-gray-200 tracking-tight text-center leading-tight">
                    Ropa & Caps
                  </span>
                </div>
                <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/75 border border-white/[0.06] backdrop-blur-sm">
                  <ShoppingBag className="w-3.5 h-3.5 text-[#E32636] mb-1 stroke-[1.5]" />
                  <span className="text-[10px] font-medium text-gray-200 tracking-tight text-center leading-tight">
                    Varios
                  </span>
                </div>
              </div>

              {/* Action Button: EXPLORAR TIENDA -> links to /tienda */}
              <Link
                href="/tienda"
                className="w-full py-3 px-5 rounded-xl border border-[#E32636] bg-[#08090B]/90 text-[#E32636] hover:bg-[#E32636] hover:text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-300 shadow-lg pointer-events-auto active:scale-95"
              >
                {availability.shop ? (
                  <>
                    <ShoppingBag className="icon-sm stroke-[1.8]" />
                    <span>Explorar Tienda</span>
                    <ArrowRight className="icon-sm" />
                  </>
                ) : (
                  <>
                    <Clock className="icon-sm stroke-[1.8]" />
                    <span>En Proceso</span>
                  </>
                )}
              </Link>
            </div>
          </div>

          {/* COLUMN 3 CONTENT: PAKOVA BARBER (Visual center: ~82.0%) */}
          <div
            className="absolute top-0 bottom-0 left-[71.5%] w-[27%] flex flex-col justify-end pb-8 sm:pb-12 items-center text-center px-4"
          >
            <div className="w-full max-w-[340px] flex flex-col items-center">
              {/* Official Logo */}
              <Link
                href="/barberia"
                className="mb-3.5 h-24 sm:h-28 flex items-center justify-center transition-transform duration-300 pointer-events-auto cursor-pointer hover:scale-105"
              >
                <img
                  src="/logos/logo-barber.png"
                  alt="Pakova Barber"
                  className="max-h-full max-w-full object-contain drop-shadow-2xl"
                />
              </Link>

              {/* Slogan */}
              <h3 className="text-xs sm:text-sm font-semibold tracking-widest text-[#F5F5F5] uppercase mb-5 leading-tight">
                Estilo, precisión y confianza
              </h3>

              {/* 3 Featured Services */}
              <div className="grid grid-cols-3 gap-2 w-full mb-6 pointer-events-auto">
                <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/75 border border-white/[0.06] backdrop-blur-sm">
                  <Scissors className="w-3.5 h-3.5 text-[#F5C542] mb-1 stroke-[1.5]" />
                  <span className="text-[10px] font-medium text-gray-200 tracking-tight text-center leading-tight">
                    Cortes
                  </span>
                </div>
                <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/75 border border-white/[0.06] backdrop-blur-sm">
                  <Sparkles className="w-3.5 h-3.5 text-[#F5C542] mb-1 stroke-[1.5]" />
                  <span className="text-[10px] font-medium text-gray-200 tracking-tight text-center leading-tight">
                    Barba & Spa
                  </span>
                </div>
                <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/75 border border-white/[0.06] backdrop-blur-sm">
                  <Star className="w-3.5 h-3.5 text-[#F5C542] mb-1 stroke-[1.5]" />
                  <span className="text-[10px] font-medium text-gray-200 tracking-tight text-center leading-tight">
                    Tratamientos
                  </span>
                </div>
              </div>

              {/* Action Button: AGENDAR TURNO -> links to /barberia */}
              <Link
                href="/barberia"
                className="w-full py-3 px-5 rounded-xl border border-[#F5C542] bg-[#08090B]/90 text-[#F5C542] hover:bg-[#F5C542] hover:text-[#08090B] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-300 shadow-lg pointer-events-auto active:scale-95"
              >
                {availability.barber ? (
                  <>
                    <Calendar className="icon-sm stroke-[1.8]" />
                    <span>Agendar Turno</span>
                    <ArrowRight className="icon-sm" />
                  </>
                ) : (
                  <>
                    <Clock className="icon-sm stroke-[1.8]" />
                    <span>En Proceso</span>
                  </>
                )}
              </Link>
            </div>
          </div>

        </div>

      </div>

      {/* ========================================================================= */}
      {/* MOBILE / TABLET VIEW (< 1024px): Responsive Cards with Selector Tabs       */}
      {/* ========================================================================= */}
      <div className="block lg:hidden w-full px-3 sm:px-4 py-3 sm:py-4">
        


        {/* Selected Experience Card */}
        <div
          className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#0d1219] shadow-2xl min-h-[370px] sm:min-h-[440px] flex flex-col justify-end p-4 sm:p-5 touch-pan-y"
          onTouchStart={(event) => {
            touchStartX.current = event.changedTouches[0].clientX;
          }}
          onTouchEnd={(event) => {
            if (touchStartX.current === null) return;
            const swipeDistance = event.changedTouches[0].clientX - touchStartX.current;
            if (Math.abs(swipeDistance) > 50) {
              changeMobileTab(swipeDistance < 0 ? 1 : -1);
            }
            touchStartX.current = null;
          }}
        >
          
          {mobileTab === 'carwash' && (
            <>
              <div
                className="absolute inset-0 bg-cover"
                style={{
                  backgroundImage: `url('/images/photo-carwash.jpg')`,
                  backgroundPosition: 'center 80%',
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/80 to-[#08090B]/30" />
              
              <div className="relative z-10 flex flex-col items-center text-center">
                <img
                  src="/logos/logo-carwash.png"
                  alt="Pakova Car Wash"
                  className="h-24 w-auto object-contain mb-3 drop-shadow-2xl"
                />
                <h3 className="text-sm font-semibold tracking-wider text-[#F5F5F5] uppercase mb-4">
                  Tu vehículo, como nuevo
                </h3>
                <div className="grid grid-cols-3 gap-2 w-full mb-6">
                  <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/80 border border-white/[0.06]">
                    <Droplets className="w-3.5 h-3.5 text-[#20BFFF] mb-1" />
                    <span className="text-[10px] text-gray-200">Lavado general</span>
                  </div>
                  <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/80 border border-white/[0.06]">
                    <Sparkles className="w-3.5 h-3.5 text-[#20BFFF] mb-1" />
                    <span className="text-[10px] text-gray-200">Detailing pro</span>
                  </div>
                  <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/80 border border-white/[0.06]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#20BFFF] mb-1" />
                    <span className="text-[10px] text-gray-200">Protección</span>
                  </div>
                </div>
                <Link
                  href="/carwash"
                  className="w-full py-3.5 rounded-xl border border-[#20BFFF] bg-[#20BFFF] text-[#08090B] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  {availability.carwash ? (
                    <>
                      <Calendar className="icon-sm" />
                      <span>Reservar Lavado</span>
                      <ArrowRight className="icon-sm" />
                    </>
                  ) : (
                    <>
                      <Clock className="icon-sm" />
                      <span>En Proceso</span>
                    </>
                  )}
                </Link>
              </div>
            </>
          )}

          {mobileTab === 'shop' && (
            <>
              <div
                className="absolute inset-0 bg-cover"
                style={{
                  backgroundImage: `url('/images/photo-shop.jpg')`,
                  backgroundPosition: 'center 15%',
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/80 to-[#08090B]/30" />
              
              <div className="relative z-10 flex flex-col items-center text-center">
                <div className="p-2.5 rounded-2xl bg-[#E32636] shadow-xl mb-3 border border-white/10">
                  <img
                    src="/logos/logo-telephoneshop.png"
                    alt="Telephone Shop"
                    className="h-16 w-auto object-contain"
                  />
                </div>
                <h3 className="text-sm font-semibold tracking-wider text-[#F5F5F5] uppercase mb-4">
                  Todo lo que buscas, en un solo lugar
                </h3>
                <div className="grid grid-cols-3 gap-2 w-full mb-6">
                  <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/80 border border-white/[0.06]">
                    <Flame className="w-3.5 h-3.5 text-[#E32636] mb-1" />
                    <span className="text-[10px] text-gray-200">Perfumes</span>
                  </div>
                  <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/80 border border-white/[0.06]">
                    <Shirt className="w-3.5 h-3.5 text-[#E32636] mb-1" />
                    <span className="text-[10px] text-gray-200">Ropa & Caps</span>
                  </div>
                  <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/80 border border-white/[0.06]">
                    <ShoppingBag className="w-3.5 h-3.5 text-[#E32636] mb-1" />
                    <span className="text-[10px] text-gray-200">Varios</span>
                  </div>
                </div>
                <Link
                  href="/tienda"
                  className="w-full py-3.5 rounded-xl border border-[#E32636] bg-[#E32636] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  {availability.shop ? (
                    <>
                      <ShoppingBag className="icon-sm" />
                      <span>Explorar Tienda</span>
                      <ArrowRight className="icon-sm" />
                    </>
                  ) : (
                    <>
                      <Clock className="icon-sm" />
                      <span>En Proceso</span>
                    </>
                  )}
                </Link>
              </div>
            </>
          )}

          {mobileTab === 'barber' && (
            <>
              <div
                className="absolute inset-0 bg-cover"
                style={{
                  backgroundImage: `url('/images/photo-barber.jpg')`,
                  backgroundPosition: 'center 30%',
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/80 to-[#08090B]/30" />
              
              <div className="relative z-10 flex flex-col items-center text-center">
                <img
                  src="/logos/logo-barber.png"
                  alt="Pakova Barber"
                  className="h-24 w-auto object-contain mb-3 drop-shadow-2xl"
                />
                <h3 className="text-sm font-semibold tracking-wider text-[#F5F5F5] uppercase mb-4">
                  Estilo, precisión y confianza
                </h3>
                <div className="grid grid-cols-3 gap-2 w-full mb-6">
                  <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/80 border border-white/[0.06]">
                    <Scissors className="w-3.5 h-3.5 text-[#F5C542] mb-1" />
                    <span className="text-[10px] text-gray-200">Cortes</span>
                  </div>
                  <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/80 border border-white/[0.06]">
                    <Sparkles className="w-3.5 h-3.5 text-[#F5C542] mb-1" />
                    <span className="text-[10px] text-gray-200">Barba & Spa</span>
                  </div>
                  <div className="flex flex-col items-center py-2 px-1 rounded-lg bg-[#111318]/80 border border-white/[0.06]">
                    <Star className="w-3.5 h-3.5 text-[#F5C542] mb-1" />
                    <span className="text-[10px] text-gray-200">Tratamientos</span>
                  </div>
                </div>
                <Link
                  href="/barberia"
                  className="w-full py-3.5 rounded-xl border border-[#F5C542] bg-[#F5C542] text-[#08090B] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  {availability.barber ? (
                    <>
                      <Calendar className="icon-sm" />
                      <span>Agendar Turno</span>
                      <ArrowRight className="icon-sm" />
                    </>
                  ) : (
                    <>
                      <Clock className="icon-sm" />
                      <span>En Proceso</span>
                    </>
                  )}
                </Link>
              </div>
            </>
          )}

        </div>

        <nav className="flex items-center justify-center gap-3 pt-3" aria-label="Carrusel de negocios">
          <button
            type="button"
            onClick={() => changeMobileTab(-1)}
            className="min-h-11 min-w-11 p-2 rounded-full border border-white/10 text-gray-300 hover:bg-white/10 transition-colors"
            aria-label="Negocio anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2" role="group" aria-label="Seleccionar negocio">
            {mobileTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                aria-pressed={mobileTab === tab}
                aria-label={mobileTabLabels[tab]}
                onClick={() => setMobileTab(tab)}
                className={`min-h-11 min-w-11 flex items-center justify-center after:block after:h-2.5 after:rounded-full after:transition-all ${
                  mobileTab === tab ? 'after:w-7 after:bg-white' : 'after:w-2.5 after:bg-white/35 hover:after:bg-white/60'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => changeMobileTab(1)}
            className="min-h-11 min-w-11 p-2 rounded-full border border-white/10 text-gray-300 hover:bg-white/10 transition-colors"
            aria-label="Negocio siguiente"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </nav>

      </div>

    </section>
  );
};

