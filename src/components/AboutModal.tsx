'use client';

import React, { useEffect, useState } from 'react';
import { X, MapPin, Clock, Phone, CheckCircle } from 'lucide-react';
import { createWhatsAppUrl, formatWhatsAppDisplay } from '@/utils/whatsapp';
import { DEFAULT_SETTINGS, type BusinessSettings } from '@/lib/adminStore';
import { loadBusinessSettings } from '@/lib/businessSettings';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'about' | 'contact';
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose, type }) => {
  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const refresh = () => {
      void loadBusinessSettings().then((loaded) => {
        if (active) setSettings(loaded);
      });
    };
    refresh();
    window.addEventListener('pakova_storage_update', refresh);
    return () => {
      active = false;
      window.removeEventListener('pakova_storage_update', refresh);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-[#0f141c] border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between bg-black/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-rose-500 to-amber-500 p-[1.5px]">
              <div className="w-full h-full bg-[#0b0f14] rounded-[10px] flex items-center justify-center font-black text-white">
                {type === 'about' ? 'P' : '@'}
              </div>
            </div>
            <div>
              <h3 className="text-lg font-bold text-white font-display">
                {type === 'about' ? settings.aboutHeaderTitle : 'Contacto y Ubicación'}
              </h3>
              <p className="text-xs text-gray-400">
                {type === 'about'
                  ? settings.aboutHeaderSubtitle
                  : settings.openingHours}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors"
          >
            <X className="icon-md" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-sm text-gray-300 leading-relaxed">
          {type === 'about' ? (
            <>
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                <h4 className="font-bold text-white text-base mb-2">{settings.aboutIntroTitle}</h4>
                <p className="text-xs text-gray-300 leading-relaxed whitespace-pre-line">
                  {settings.aboutIntroBody}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-cyan-950/20 border border-cyan-500/30">
                  <span className="text-cyan-400 font-bold text-xs block mb-1">
                    {settings.aboutCarwashTitle}
                  </span>
                  <p className="text-[11px] text-gray-400">
                    {settings.aboutCarwashDescription}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-500/30">
                  <span className="text-rose-400 font-bold text-xs block mb-1">
                    {settings.aboutShopTitle}
                  </span>
                  <p className="text-[11px] text-gray-400">
                    {settings.aboutShopDescription}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/30">
                  <span className="text-amber-400 font-bold text-xs block mb-1">
                    {settings.aboutBarberTitle}
                  </span>
                  <p className="text-[11px] text-gray-400">
                    {settings.aboutBarberDescription}
                  </p>
                </div>
              </div>

              {settings.aboutHighlights.length > 0 && (
                <div className="space-y-2 text-xs">
                  {settings.aboutHighlights.map((highlight, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-gray-300">
                      <CheckCircle className="icon-sm text-emerald-400 shrink-0" />
                      <span>{highlight}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="space-y-4">
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-white/5">
                  <MapPin className="icon-md text-cyan-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-white text-xs">Dirección y Predio</h5>
                    <p className="text-xs text-gray-400 mt-0.5">{settings.address}</p>
                    <span className="text-[11px] text-gray-500">Estacionamiento exclusivo para clientes.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-white/5">
                  <Clock className="icon-md text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-white text-xs">Horarios de Atención</h5>
                    <p className="text-xs text-gray-400 mt-0.5">{settings.openingHours}</p>
                    <span className="text-[11px] text-gray-500">Domingos y feriados: Cerrado.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-white/5">
                  <Phone className="icon-md text-emerald-400 shrink-0 mt-0.5" />
                  <div className="space-y-1.5">
                    <h5 className="font-bold text-white text-xs">Atención Telefónica & WhatsApp</h5>
                    <p className="text-xs text-gray-300">
                      <span className="text-gray-400">Barbería & Tienda:</span>{' '}
                      <strong className="text-white font-mono">
                        {formatWhatsAppDisplay(settings.whatsappNumber)}
                      </strong>
                    </p>
                    <p className="text-xs text-gray-300">
                      <span className="text-cyan-400 font-semibold">Car Wash:</span>{' '}
                      <strong className="text-white font-mono">
                        {formatWhatsAppDisplay(settings.carwashWhatsappNumber)}
                      </strong>
                    </p>
                    <span className="text-[11px] text-gray-500 block">
                      Respuestas en menos de 10 minutos en horario comercial.
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={createWhatsAppUrl(
                    'Hola Pakova! Quisiera hacer una consulta.',
                    settings.whatsappNumber,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30 hover:border-emerald-400 flex items-center justify-between transition-all"
                >
                  <div>
                    <span className="font-bold text-white text-xs block">Barbería & Tienda</span>
                    <span className="text-[11px] text-gray-400 font-mono">
                      {formatWhatsAppDisplay(settings.whatsappNumber)}
                    </span>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-emerald-500 text-black font-bold text-xs">
                    Chat
                  </span>
                </a>

                <a
                  href={createWhatsAppUrl(
                    'Hola Pakova Car Wash! Quisiera hacer una consulta.',
                    settings.carwashWhatsappNumber,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3.5 rounded-xl bg-cyan-950/20 border border-cyan-500/30 hover:border-cyan-400 flex items-center justify-between transition-all"
                >
                  <div>
                    <span className="font-bold text-white text-xs block">Pakova Car Wash</span>
                    <span className="text-[11px] text-gray-400 font-mono">
                      {formatWhatsAppDisplay(settings.carwashWhatsappNumber)}
                    </span>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-[#20BFFF] text-black font-bold text-xs">
                    Chat
                  </span>
                </a>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-white/10 bg-black/40 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs transition-all"
          >
            Entendido
          </button>
        </div>

      </div>
    </div>
  );
};
