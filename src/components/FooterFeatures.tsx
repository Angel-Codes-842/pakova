'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Clock, MapPin, Instagram } from 'lucide-react';

export const FooterFeatures: React.FC = () => {
  return (
    <footer className="w-full bg-[#08090B] border-t border-white/[0.08] text-[#A6A8AD] py-6 px-6 lg:px-12 select-none">
      <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row items-center justify-between gap-6 lg:gap-8">
        
        {/* 3 Trust Pillars with Discrete Linear Icons */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-12 flex-1 w-full lg:w-auto">
          
          {/* Pillar 1 */}
          <div className="flex items-center gap-3.5">
            <div className="w-8 h-8 rounded-lg bg-[#111318] border border-white/10 flex items-center justify-center text-[#F5F5F5] shrink-0">
              <ShieldCheck className="w-4 h-4 stroke-[1.5]" />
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
            <div className="w-8 h-8 rounded-lg bg-[#111318] border border-white/10 flex items-center justify-center text-[#F5F5F5] shrink-0">
              <Clock className="w-4 h-4 stroke-[1.5]" />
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

          {/* Pillar 3 */}
          <div className="flex items-center gap-3.5 md:border-l md:border-white/[0.08] md:pl-8">
            <div className="w-8 h-8 rounded-lg bg-[#111318] border border-white/10 flex items-center justify-center text-[#F5F5F5] shrink-0">
              <MapPin className="w-4 h-4 stroke-[1.5]" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-[#F5F5F5] tracking-wide">
                Todo en un solo lugar
              </h4>
              <p className="text-[11px] text-[#A6A8AD] mt-0.5">
                Barbería, tienda y carwash.
              </p>
            </div>
          </div>

        </div>

        {/* Right side: Official Social Media Links specifically mapped to each business */}
        <div className="flex items-center gap-6 text-xs text-[#A6A8AD] shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-white/[0.06] w-full lg:w-auto justify-between lg:justify-end">
          <span className="text-gray-500 text-[11px] uppercase tracking-wider hidden sm:inline">
            Redes Oficiales:
          </span>

          <div className="flex items-center gap-4">
            {/* TikTok: Pakova Car Wash */}
            <a
              href="https://www.tiktok.com/@pakova.car.wash"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#20BFFF] transition-colors flex items-center gap-1.5"
              title="TikTok Oficial: Pakova Car Wash"
            >
              <span className="font-mono font-bold text-xs">♪</span>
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

            {/* Admin Back-Office Link */}
            <Link
              href="/admin"
              className="text-[11px] text-gray-500 hover:text-white transition-colors ml-2 pl-2 border-l border-white/10"
              title="Panel de Administración y Base de Datos"
            >
              Gestión ↗
            </Link>
          </div>
        </div>

      </div>
    </footer>
  );
};
