'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Car, Clock, Phone, Scissors, ShoppingBag, Wrench } from 'lucide-react';
import { createWhatsAppUrl } from '@/utils/whatsapp';

interface SectionInProgressViewProps {
  section: 'carwash' | 'tienda' | 'barberia';
  message: string;
  whatsappNumber: string;
  compact?: boolean;
  onClose?: () => void;
}

const SECTION_CONFIG = {
  carwash: {
    title: 'Pakova Car Wash',
    badge: 'Sección en proceso',
    accentText: 'text-[#20BFFF]',
    accentBg: 'bg-[#20BFFF]/15',
    accentBorder: 'border-[#20BFFF]/30',
    buttonBg: 'bg-[#20BFFF] hover:bg-[#1bb0ec] text-[#08090B]',
    whatsappText: 'Hola Pakova Car Wash! Quisiera consultar cuándo estará habilitada la sección.',
    Icon: Car,
  },
  tienda: {
    title: 'Telephone Shop',
    badge: 'Sección en proceso',
    accentText: 'text-[#E32636]',
    accentBg: 'bg-[#E32636]/15',
    accentBorder: 'border-[#E32636]/30',
    buttonBg: 'bg-[#E32636] hover:bg-[#d02030] text-white',
    whatsappText: 'Hola Telephone Shop! Quisiera consultar por sus productos disponibles.',
    Icon: ShoppingBag,
  },
  barberia: {
    title: 'Pakova Barber',
    badge: 'Sección en proceso',
    accentText: 'text-[#F5C542]',
    accentBg: 'bg-[#F5C542]/15',
    accentBorder: 'border-[#F5C542]/30',
    buttonBg: 'bg-[#F5C542] hover:bg-[#e0b236] text-[#08090B]',
    whatsappText: 'Hola Pakova Barber! Quisiera consultar por turnos disponibles.',
    Icon: Scissors,
  },
};

export const SectionInProgressView: React.FC<SectionInProgressViewProps> = ({
  section,
  message,
  whatsappNumber,
  compact = false,
  onClose,
}) => {
  const config = SECTION_CONFIG[section];
  const SectionIcon = config.Icon;

  return (
    <div className={compact ? 'py-8 px-4' : 'flex-1 flex items-center justify-center px-4 py-12 sm:py-20'}>
      <div className="w-full max-w-xl rounded-3xl bg-[#111318] border border-white/10 p-6 sm:p-10 text-center shadow-2xl space-y-6">
        <div className="flex justify-center">
          <div
            className={`w-16 h-16 rounded-2xl ${config.accentBg} border ${config.accentBorder} flex items-center justify-center ${config.accentText} relative`}
          >
            <SectionIcon className={`w-8 h-8 ${section === 'barberia' ? '-rotate-45' : ''}`} />
            <span className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#08090B] border border-white/15 flex items-center justify-center text-white">
              <Wrench className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest ${config.accentBg} border ${config.accentBorder} ${config.accentText}`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{config.badge}</span>
          </span>

          <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight">
            {config.title}
          </h2>

          <p className="text-xs sm:text-sm text-gray-300 leading-relaxed max-w-md mx-auto whitespace-pre-line">
            {message}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <a
            href={createWhatsAppUrl(config.whatsappText, whatsappNumber)}
            target="_blank"
            rel="noreferrer"
            className={`w-full sm:w-auto px-5 py-3 rounded-xl font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg active:scale-95 ${config.buttonBg}`}
          >
            <Phone className="icon-sm" />
            <span>Consultar por WhatsApp</span>
          </a>

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 font-semibold text-xs flex items-center justify-center gap-2 transition-all"
            >
              <ArrowLeft className="icon-sm" />
              <span>Volver</span>
            </button>
          ) : (
            <Link
              href="/"
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 font-semibold text-xs flex items-center justify-center gap-2 transition-all"
            >
              <ArrowLeft className="icon-sm" />
              <span>Volver a Pakova</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
