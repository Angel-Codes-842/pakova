'use client';

import React, { useState } from 'react';
import { Menu, X, Instagram } from 'lucide-react';

interface NavbarProps {
  onOpenAbout: () => void;
  onOpenContact: () => void;
  onSelectService: (service: 'carwash' | 'tienda' | 'barberia') => void;
  cartCount?: number;
  onOpenCart?: () => void;
  onOpenProfile?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenAbout,
  onOpenContact,
  onSelectService,
  cartCount = 0,
  onOpenCart,
  onOpenProfile,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [clickCount, setClickCount] = useState(0);
  const clickTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const longPressTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  const triggerAdminBackdoor = () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([40, 60, 40]);
    }
    window.dispatchEvent(new Event('pakova_secret_admin_trigger'));
  };

  const handleBrandClick = () => {
    setClickCount((prev) => {
      const next = prev + 1;
      if (next >= 3) {
        triggerAdminBackdoor();
        return 0;
      }
      return next;
    });

    if (clickTimerRef.current) clearTimeout(clickTimerRef.current);
    clickTimerRef.current = setTimeout(() => {
      setClickCount(0);
    }, 1200);

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startLongPress = () => {
    cancelLongPress();
    longPressTimerRef.current = setTimeout(() => {
      triggerAdminBackdoor();
    }, 1600); // 1.6 segundos manteniendo presionado
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-[#08090B] border-b border-white/[0.07] px-6 lg:px-12 py-3.5 transition-colors">
      <div className="max-w-[1600px] mx-auto flex items-center justify-between">
        
        {/* Left: Solely the text 'Pakova' (Clean, modern white typography, NO emblems, NO icons) */}
        <div className="flex items-center">
          <button
            onClick={handleBrandClick}
            onTouchStart={startLongPress}
            onTouchEnd={cancelLongPress}
            onTouchCancel={cancelLongPress}
            onMouseDown={startLongPress}
            onMouseUp={cancelLongPress}
            onMouseLeave={cancelLongPress}
            className="text-left focus:outline-none group select-none cursor-pointer"
            title="Pakova"
          >
            <span className="text-2xl sm:text-[26px] font-black tracking-tight text-[#F5F5F5] group-hover:text-white transition-colors">
              Pakova
            </span>
          </button>
        </div>

        {/* Center: Minimalist navigation links */}
        <nav className="hidden md:flex items-center gap-9 text-xs uppercase tracking-wider font-semibold text-[#A6A8AD]">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="text-[#F5F5F5] hover:text-white transition-colors py-1 relative after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-full after:h-[2px] after:bg-white"
          >
            Inicio
          </button>

          <div className="relative group py-1">
            <button className="hover:text-white transition-colors flex items-center gap-1.5 focus:outline-none">
              <span>Servicios</span>
              <span className="text-[10px] opacity-60">▾</span>
            </button>
            <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-52 rounded-xl bg-[#111318] border border-white/10 p-2 shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
              <a
                href="/carwash"
                className="w-full text-left px-3 py-2 text-xs font-medium rounded-lg hover:bg-white/5 text-gray-300 hover:text-[#20BFFF] transition-colors flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#20BFFF]"></span>
                Pakova Car Wash
              </a>
              <a
                href="/tienda"
                className="w-full text-left px-3 py-2 text-xs font-medium rounded-lg hover:bg-white/5 text-gray-300 hover:text-[#E32636] transition-colors flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#E32636]"></span>
                Telephone Shop
              </a>
              <a
                href="/barberia"
                className="w-full text-left px-3 py-2 text-xs font-medium rounded-lg hover:bg-white/5 text-gray-300 hover:text-[#F5C542] transition-colors flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#F5C542]"></span>
                Pakova Barber
              </a>
            </div>
          </div>

          <button
            onClick={onOpenAbout}
            className="hover:text-white transition-colors py-1"
          >
            Sobre nosotros
          </button>
          
          <button
            onClick={onOpenContact}
            className="hover:text-white transition-colors py-1"
          >
            Contacto
          </button>
        </nav>

        {/* Right: Official Social Media Links & Utility Actions */}
        <div className="flex items-center gap-5 sm:gap-6 text-sm text-[#A6A8AD]">
          
          {/* Social media icons with official destinations */}
          <div className="hidden sm:flex items-center gap-3.5 pr-2">
            <span className="text-[11px] uppercase tracking-wider font-medium text-gray-500 mr-0.5">
              Redes
            </span>
            <a
              href="https://www.instagram.com/pakova_barber/"
              target="_blank"
              rel="noreferrer"
              className="text-gray-400 hover:text-white transition-colors"
              title="Instagram @pakova_barber"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a
              href="https://www.tiktok.com/@pakova.car.wash"
              target="_blank"
              rel="noreferrer"
              className="text-gray-400 hover:text-white transition-colors font-mono font-bold text-xs"
              title="TikTok @pakova.car.wash"
            >
              ♪
            </a>
            <a
              href="https://www.instagram.com/telephone_.shop/"
              target="_blank"
              rel="noreferrer"
              className="text-gray-400 hover:text-white transition-colors"
              title="Instagram @telephone_.shop"
            >
              <Instagram className="w-4 h-4" />
            </a>
          </div>

          {/* Discreet Actions for Client Turnos & Cart */}
          <div className="flex items-center gap-2 border-l border-white/10 pl-4">
            {onOpenProfile && (
              <button
                onClick={onOpenProfile}
                className="px-2.5 py-1 rounded text-[11px] font-medium tracking-wide text-gray-300 hover:text-white hover:bg-white/5 border border-white/10 transition-colors"
              >
                Mis Turnos
              </button>
            )}

            {onOpenCart && (
              <button
                onClick={onOpenCart}
                className="relative p-1.5 rounded text-gray-300 hover:text-white hover:bg-white/5 border border-white/10 transition-colors"
                title="Carrito"
              >
                <span className="text-xs">🛒</span>
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-white text-black text-[9px] font-bold rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </button>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1 md:hidden text-gray-300 hover:text-white"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden pt-4 pb-3 border-t border-white/10 mt-3 flex flex-col gap-2.5 text-xs">
          <button
            onClick={() => {
              window.scrollTo({ top: 0, behavior: 'smooth' });
              setMobileMenuOpen(false);
            }}
            className="text-left px-3 py-2 rounded-lg text-white font-medium hover:bg-white/5"
          >
            Inicio
          </button>
          <div className="pl-3 border-l border-white/10 space-y-1 my-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500 block px-2">Negocios:</span>
            <a
              href="/carwash"
              className="w-full text-left px-2 py-1.5 text-gray-300 hover:text-[#20BFFF] hover:bg-white/5 rounded block"
            >
              Pakova Car Wash
            </a>
            <a
              href="/tienda"
              className="w-full text-left px-2 py-1.5 text-gray-300 hover:text-[#E32636] hover:bg-white/5 rounded block"
            >
              Telephone Shop
            </a>
            <a
              href="/barberia"
              className="w-full text-left px-2 py-1.5 text-gray-300 hover:text-[#F5C542] hover:bg-white/5 rounded block"
            >
              Pakova Barber
            </a>
          </div>
          <button
            onClick={() => {
              onOpenAbout();
              setMobileMenuOpen(false);
            }}
            className="text-left px-3 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/5"
          >
            Sobre nosotros
          </button>
          <button
            onClick={() => {
              onOpenContact();
              setMobileMenuOpen(false);
            }}
            className="text-left px-3 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/5"
          >
            Contacto
          </button>

          <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[10px] text-gray-500 px-2 select-none">
            <span>Pilar, Ñeembucú · Paraguay</span>
            <span
              onClick={() => {
                setMobileMenuOpen(false);
                triggerAdminBackdoor();
              }}
              className="w-4 h-4 rounded-full bg-white/[0.03] active:bg-[#20BFFF]/30 inline-flex items-center justify-center cursor-default"
              title=""
            >
              ·
            </span>
          </div>
        </div>
      )}
    </header>
  );
};
