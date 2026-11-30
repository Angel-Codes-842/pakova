'use client';

import React from 'react';
import { X, MapPin, Clock, Phone, Mail, Award, CheckCircle } from 'lucide-react';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'about' | 'contact';
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose, type }) => {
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
                {type === 'about' ? 'Sobre el Concepto Pakova' : 'Contacto y UbicaciÃ³n'}
              </h3>
              <p className="text-xs text-gray-400">
                {type === 'about' ? 'Tres experiencias de primer nivel en un solo lugar' : 'Te esperamos de Lunes a SÃ¡bados'}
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
                <h4 className="font-bold text-white text-base mb-2">Una experiencia integral para tu estilo y tu tiempo</h4>
                <p className="text-xs text-gray-300 leading-relaxed">
                  Pakova nace con una premisa simple pero revolucionaria: <strong>optimizar el tiempo de una misma persona en un solo lugar premium</strong>. Ya no necesitÃ¡s coordinar dÃ­as separados para lavar el auto, cortarte el pelo y buscar ese perfume importado o prenda que querÃ­as.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-cyan-950/20 border border-cyan-500/30">
                  <span className="text-cyan-400 font-bold text-xs block mb-1">Pakova Car Wash</span>
                  <p className="text-[11px] text-gray-400">
                    Tratamientos de detailing, cerÃ¡micos y lavado integral con insumos importados.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-500/30">
                  <span className="text-rose-400 font-bold text-xs block mb-1">Telephone Shop</span>
                  <p className="text-[11px] text-gray-400">
                    Perfumes de autor 100% originales, streetwear, gorras y accesorios exclusivos.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/30">
                  <span className="text-amber-400 font-bold text-xs block mb-1">Pakova Barber</span>
                  <p className="text-[11px] text-gray-400">
                    Sillones de cuero premium, rituales de afeitado con toallas calientes y bebida de cortesÃ­a.
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2 text-gray-300">
                  <CheckCircle className="icon-sm text-emerald-400 shrink-0" />
                  <span>Ambiente climatizado con barra de cafÃ© de especialidad y bebidas.</span>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <CheckCircle className="icon-sm text-emerald-400 shrink-0" />
                  <span>Sistema de turnos unificado: agendÃ¡ tu corte mientras lavan tu coche.</span>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <CheckCircle className="icon-sm text-emerald-400 shrink-0" />
                  <span>PWA instalable para gestionar todo desde la pantalla de inicio de tu celular.</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-4">
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-white/5">
                  <MapPin className="icon-md text-cyan-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-white text-xs">DirecciÃ³n y Predio</h5>
                    <p className="text-xs text-gray-400 mt-0.5">Av. Principal 1420 (Complejo Pakova)</p>
                    <span className="text-[11px] text-gray-500">Estacionamiento exclusivo para clientes.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-white/5">
                  <Clock className="icon-md text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-white text-xs">Horarios de AtenciÃ³n</h5>
                    <p className="text-xs text-gray-400 mt-0.5">Lunes a SÃ¡bados: 08:30 a 20:30 hs</p>
                    <span className="text-[11px] text-gray-500">Domingos y feriados: Cerrado.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-white/5">
                  <Phone className="icon-md text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-white text-xs">AtenciÃ³n TelefÃ³nica & WhatsApp</h5>
                    <p className="text-xs text-gray-400 mt-0.5">+54 9 11 1234-5678</p>
                    <span className="text-[11px] text-gray-500">Respuestas en menos de 10 minutos en horario comercial.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-white/5">
                  <Mail className="icon-md text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-white text-xs">Correo ElectrÃ³nico</h5>
                    <p className="text-xs text-gray-400 mt-0.5">contacto@pakova.com</p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex items-center justify-between">
                <div>
                  <span className="font-bold text-white text-xs block">Â¿QuerÃ©s hacer una consulta directa?</span>
                  <span className="text-[11px] text-gray-400">Escribinos a nuestro WhatsApp comercial.</span>
                </div>
                <a
                  href="https://wa.me/5491112345678"
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs"
                >
                  Abrir Chat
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

