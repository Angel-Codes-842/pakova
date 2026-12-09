'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Clock, MapPin, Instagram } from 'lucide-react';
import { TikTokIcon } from './TikTokIcon';

export const FooterFeatures: React.FC = () => {
  return (
    <footer className="w-full bg-[#08090B] border-t border-white/[0.08] text-[#A6A8AD] py-6 px-6 lg:px-12 select-none">
      <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row items-start sm:items-center justify-between gap-6 lg:gap-8">
        
        {/* 3 Trust Pillars with Discrete Linear Icons */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-12 flex-1 w-full lg:w-auto">
          
          {/* Pillar 1 */}
          <div className="flex items-center gap-3.5">
            <div className="icon-lg rounded-lg bg-[#111318] border border-white/10 flex items-center justify-center text-[#F5F5F5] shrink-0">
              <ShieldCheck className="icon-sm stroke-[1.5]" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-[#F5F5F5] tracking-wide">
                Productos y servicios de calidad
              </h4>
              <p className="text-[11px] text-[#A6A8AD] mt-0.5">
                Tu satisfacción es nuestra prioridad.
              </p>
            </div>
          </div>

          {/* Pillar 2 */}
          <div className="flex items-center gap-3.5 md:border-l md:border-white/[0.08] md:pl-8">
            <div className="icon-lg rounded-lg bg-[#111318] border border-white/10 flex items-center justify-center text-[#F5F5F5] shrink-0">
              <Clock className="icon-sm stroke-[1.5]" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-[#F5F5F5] tracking-wide">
                Atención personalizada
              </h4>
              <p className="text-[11px] text-[#A6A8AD] mt-0.5">
                Cada cliente es único.
              </p>
            </div>
          </div>

          {/* Pillar 3: Location */}
          <div className="flex items-center gap-3.5 md:border-l md:border-white/[0.08] md:pl-8">
            <div className="icon-lg rounded-lg bg-[#111318] border border-white/10 flex items-center justify-center text-[#F5F5F5] shrink-0">
              <MapPin className="icon-sm stroke-[1.5] text-[#20BFFF]" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-[#F5F5F5] tracking-wide">
                Pilar, Ñeembucú · Paraguay
              </h4>
              <a
                href="https://maps.google.com/?q=Conce+Coiffure+Pilar+Paraguay"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-gray-400 hover:text-[#20BFFF] transition-colors mt-0.5 inline-flex items-center gap-1 group"
                title="Abrir ubicación de Conce Coiffure en Google Maps"
              >
                <span>Conce Coiffure</span>
                <span className="text-[10px] opacity-70 group-hover:translate-x-0.5 transition-transform">↗</span>
              </a>
            </div>
          </div>

        </div>

        {/* Right side: Official Social Media Links specifically mapped to each business */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-6 text-xs text-[#A6A8AD] shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-white/[0.06] w-full lg:w-auto justify-between lg:justify-end">
          <span
            onClick={() => window.dispatchEvent(new Event('pakova_admin_login_trigger'))}
            className="text-gray-500 text-[11px] uppercase tracking-wider hidden sm:inline cursor-default select-none"
            title="Redes Oficiales"
          >
            Redes Oficiales:
          </span>

          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            {/* TikTok: Pakova Car Wash */}
            <a
              href="https://www.tiktok.com/@pakova.car.wash"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#20BFFF] transition-colors flex items-center gap-1.5"
              title="TikTok Oficial: Pakova Car Wash"
            >
              <TikTokIcon className="w-3.5 h-3.5" />
              <span className="text-[11px]">Car Wash</span>
            </a>

            {/* Instagram: Telephone Shop */}
            <a
              href="https://www.instagram.com/telephone_.shop/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#E32636] transition-colors flex items-center gap-1.5"
              title="Instagram Oficial: Telephone Shop"
            >
              <Instagram className="w-3.5 h-3.5" />
              <span className="text-[11px]">Tienda</span>
            </a>

            {/* Instagram: Pakova Barber */}
            <a
              href="https://www.instagram.com/pakova_barber/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#F5C542] transition-colors flex items-center gap-1.5"
              title="Instagram Oficial: Pakova Barber"
            >
              <Instagram className="w-3.5 h-3.5" />
              <span className="text-[11px]">Barber</span>
            </a>

            {/* Secret Stealth Dot (Invisible to users, clicking opens admin trigger) */}
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('pakova_admin_login_trigger'))}
              className="w-2 h-2 rounded-full bg-white/[0.02] hover:bg-white/20 transition-all cursor-default"
              aria-label="Acceso administrativo"
              tabIndex={-1}
            />
          </div>
        </div>

      </div>
    </footer>
  );
};

