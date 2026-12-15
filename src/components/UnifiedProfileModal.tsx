'use client';

import React, { useState } from 'react';
import { X, Calendar, Car, Scissors, ShoppingBag, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { BookingAppointment } from '@/types';
import { formatPrice } from '@/utils/whatsapp';

interface UnifiedProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookings: BookingAppointment[];
  onOpenBarber: () => void;
  onOpenCarwash: () => void;
}

export const UnifiedProfileModal: React.FC<UnifiedProfileModalProps> = ({
  isOpen,
  onClose,
  bookings,
  onOpenBarber,
  onOpenCarwash,
}) => {
  const [activeTab, setActiveTab] = useState<'todos' | 'barberia' | 'carwash'>('todos');

  if (!isOpen) return null;

  const filteredBookings = activeTab === 'todos'
    ? bookings
    : bookings.filter((b) => b.serviceType === activeTab);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-[#0f141c] border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between bg-black/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-rose-500 to-amber-500 p-[1.5px]">
              <div className="w-full h-full bg-[#0b0f14] rounded-[10px] flex items-center justify-center text-white">
                <Calendar className="icon-md text-gray-200" />
              </div>
            </div>
            <div>
              <h3 className="text-lg font-bold text-white font-display">Mis Turnos y Servicios</h3>
              <p className="text-xs text-gray-400">Panel unificado para el cliente Pakova</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors"
          >
            <X className="icon-md" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="px-6 py-3 border-b border-white/5 flex items-center gap-2 bg-white/[0.01]">
          <button
            onClick={() => setActiveTab('todos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'todos'
                ? 'bg-white/20 text-white'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            Todos ({bookings.length})
          </button>
          <button
            onClick={() => setActiveTab('barberia')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'barberia'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Scissors className="w-3.5 h-3.5 text-amber-400" />
            <span>Barbería</span>
          </button>
          <button
            onClick={() => setActiveTab('carwash')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'carwash'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Car className="w-3.5 h-3.5 text-cyan-400" />
            <span>Car Wash</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {filteredBookings.length === 0 ? (
            <div className="text-center py-12 flex flex-col items-center">
              <Calendar className="w-14 h-14 text-gray-600 mb-3" />
              <h4 className="text-sm font-semibold text-white mb-1">No tienes turnos agendados por el momento</h4>
              <p className="text-xs text-gray-400 max-w-sm mb-6">
                Puedes reservar un lavado para tu auto o agendar un corte en la barbería con un solo clic.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    onClose();
                    onOpenBarber();
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-bold hover:bg-amber-400 hover:text-black transition-all"
                >
                  Agendar Barbería
                </button>
                <button
                  onClick={() => {
                    onClose();
                    onOpenCarwash();
                  }}
                  className="px-4 py-2 rounded-xl bg-cyan-400/20 border border-cyan-400/40 text-cyan-300 text-xs font-bold hover:bg-cyan-400 hover:text-black transition-all"
                >
                  Reservar Car Wash
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBookings.map((b) => {
                const isBarber = b.serviceType === 'barberia';
                return (
                  <div
                    key={b.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      isBarber
                        ? 'bg-amber-950/10 border-amber-500/30'
                        : 'bg-cyan-950/10 border-cyan-500/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            isBarber
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                              : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                          }`}
                        >
                          {isBarber ? <Scissors className="icon-md -rotate-45" /> : <Car className="icon-md" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-gray-300">
                              {b.id}
                            </span>
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                isBarber ? 'bg-amber-500/20 text-amber-300' : 'bg-cyan-500/20 text-cyan-300'
                              }`}
                            >
                              {isBarber ? 'Barbería' : 'Car Wash'}
                            </span>
                          </div>
                          <h4 className="font-bold text-sm text-white mt-1">{b.serviceName}</h4>
                          {b.staffName && (
                            <p className="text-xs text-gray-400 mt-0.5">Profesional: {b.staffName}</p>
                          )}
                          {b.vehicleDetails?.model && (
                            <p className="text-xs text-gray-400 mt-0.5">
                              Vehículo: {b.vehicleDetails.model} ({b.vehicleDetails.plate})
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-sm font-extrabold text-white block">
                          {formatPrice(b.price)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 mt-1 font-semibold">
                          <CheckCircle2 className="icon-sm" /> Confirmado
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-gray-400">
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-gray-400" />
                        <span>
                          {b.serviceType === 'carwash' && b.time === 'A coordinar'
                            ? `${b.date} · Horario a coordinar`
                            : `${b.date} a las ${b.time} hs`}
                        </span>
                      </div>
                      <span className="text-gray-500">Cliente: {b.clientName}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-white/10 bg-black/40 flex justify-between items-center text-xs text-gray-400">
          <span>¿Necesitas reprogramar? Comunícate por WhatsApp con tu código de turno.</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold transition-all"
          >
            Cerrar
          </button>
        </div>

      </div>
    </div>
  );
};

