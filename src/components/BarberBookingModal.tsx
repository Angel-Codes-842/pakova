'use client';

import React, { useState } from 'react';
import { X, Calendar as CalendarIcon, Clock, Scissors, User, CheckCircle2, ChevronRight, Phone } from 'lucide-react';
import { BARBER_SERVICES, BARBER_STAFF } from '@/data/mockData';
import { BarberService, BarberStaff, BookingAppointment } from '@/types';

interface BarberBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBookingConfirmed: (booking: BookingAppointment) => void;
}

export const BarberBookingModal: React.FC<BarberBookingModalProps> = ({
  isOpen,
  onClose,
  onBookingConfirmed,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedService, setSelectedService] = useState<BarberService>(BARBER_SERVICES[0]);
  const [selectedStaff, setSelectedStaff] = useState<BarberStaff | null>(BARBER_STAFF[0]);
  const [selectedDate, setSelectedDate] = useState<string>('Hoy, ' + new Date().toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }));
  const [selectedTime, setSelectedTime] = useState<string>('15:00');
  const [clientName, setClientName] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string>('');
  const [confirmedBooking, setConfirmedBooking] = useState<BookingAppointment | null>(null);

  if (!isOpen) return null;

  const dates = [
    { label: 'Hoy', value: 'Hoy, 27 Oct' },
    { label: 'MaÃ±ana', value: 'MaÃ±ana, 28 Oct' },
    { label: 'Jueves', value: 'Jueves, 29 Oct' },
    { label: 'Viernes', value: 'Viernes, 30 Oct' },
    { label: 'SÃ¡bado', value: 'SÃ¡bado, 31 Oct' },
  ];

  const times = ['10:00', '11:00', '12:30', '14:00', '15:00', '16:00', '17:30', '19:00', '20:00'];

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !clientPhone) return;

    const newBooking: BookingAppointment = {
      id: 'PAK-B-' + Math.floor(1000 + Math.random() * 9000),
      serviceType: 'barberia',
      serviceName: selectedService.name,
      staffName: selectedStaff ? selectedStaff.name : 'Cualquiera disponible',
      clientName,
      clientPhone,
      date: selectedDate,
      time: selectedTime,
      price: selectedService.price,
      status: 'confirmado',
    };

    setConfirmedBooking(newBooking);
    onBookingConfirmed(newBooking);
  };

  const handleReset = () => {
    setConfirmedBooking(null);
    setStep(1);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-[#0b0e14] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-black/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-amber-400">
              <Scissors className="icon-sm -rotate-45" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Pakova Barber</h3>
              <p className="text-xs text-gray-400">Agendamiento de turno online</p>
            </div>
          </div>
          <button
            onClick={handleReset}
            className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
          >
            <X className="icon-md" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {confirmedBooking ? (
            /* Confirmation View */
            <div className="flex flex-col items-center text-center py-6">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mb-4 animate-bounce">
                <CheckCircle2 className="icon-lg" />
              </div>
              <h4 className="text-2xl font-bold text-white mb-2">Â¡Turno Agendado con Ã‰xito!</h4>
              <p className="text-sm text-gray-400 max-w-md mb-6">
                Te esperamos en <strong className="text-white">Pakova Barber</strong>. Te hemos reservado el sillÃ³n y preparado tu lugar exclusivo.
              </p>

              <div className="w-full max-w-md p-4 rounded-2xl bg-black/40 border border-white/10 text-left space-y-2 text-xs mb-6">
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-gray-400">CÃ³digo de Turno:</span>
                  <span className="font-mono font-bold text-amber-400">{confirmedBooking.id}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-gray-400">Servicio:</span>
                  <span className="font-semibold text-white">{confirmedBooking.serviceName}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-gray-400">Barbero:</span>
                  <span className="font-semibold text-white">{confirmedBooking.staffName}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-gray-400">Fecha y Hora:</span>
                  <span className="font-semibold text-amber-300">{confirmedBooking.date} - {confirmedBooking.time} hs</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-gray-400">Total a abonar en el local:</span>
                  <span className="font-bold text-white text-sm">${confirmedBooking.price.toLocaleString('es-AR')}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
                <a
                  href={`https://wa.me/5491112345678?text=Hola%20Pakova!%20Acabo%20de%20agendar%20mi%20turno%20${confirmedBooking.id}%20para%20${confirmedBooking.serviceName}%20el%20${confirmedBooking.date}%20a%20las%20${confirmedBooking.time}%20hs.`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-900/30"
                >
                  <Phone className="icon-sm" />
                  <span>Enviar por WhatsApp</span>
                </a>
                <button
                  onClick={handleReset}
                  className="flex-1 py-3 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs transition-all"
                >
                  Cerrar
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Stepper Progress */}
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/5 text-xs">
                <button
                  onClick={() => setStep(1)}
                  className={`font-semibold ${step >= 1 ? 'text-amber-400' : 'text-gray-500'}`}
                >
                  1. Servicio
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
                <button
                  onClick={() => setStep(2)}
                  className={`font-semibold ${step >= 2 ? 'text-amber-400' : 'text-gray-500'}`}
                >
                  2. Profesional
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
                <button
                  onClick={() => setStep(3)}
                  className={`font-semibold ${step >= 3 ? 'text-amber-400' : 'text-gray-500'}`}
                >
                  3. Horario
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
                <button
                  onClick={() => setStep(4)}
                  className={`font-semibold ${step >= 4 ? 'text-amber-400' : 'text-gray-500'}`}
                >
                  4. Tus Datos
                </button>
              </div>

              {/* Step 1: Select Service */}
              {step === 1 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-gray-200">Elige tu servicio de barberÃ­a:</h4>
                  <div className="space-y-2.5">
                    {BARBER_SERVICES.map((srv) => (
                      <div
                        key={srv.id}
                        onClick={() => setSelectedService(srv)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                          selectedService.id === srv.id
                            ? 'bg-amber-500/10 border-amber-500/80 shadow-[0_0_15px_rgba(229,169,60,0.2)]'
                            : 'bg-white/[0.02] border-white/5 hover:border-white/20'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <h5 className="font-bold text-sm text-white">{srv.name}</h5>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-gray-300">
                              {srv.durationMinutes} min
                            </span>
                          </div>
                          <p className="text-xs text-gray-400 mt-1 max-w-md">{srv.description}</p>
                        </div>
                        <div className="text-right shrink-0 ml-4">
                          <span className="text-base font-extrabold text-amber-400">
                            ${srv.price.toLocaleString('es-AR')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="pt-4 flex justify-end">
                    <button
                      onClick={() => setStep(2)}
                      className="px-6 py-2.5 rounded-xl bg-amber-400 text-black font-bold text-xs uppercase tracking-wider hover:bg-amber-300 transition-all shadow-md shadow-amber-500/20"
                    >
                      Continuar a Barbero
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Select Staff */}
              {step === 2 && (
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold text-gray-200">Elige tu barbero de confianza:</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {BARBER_STAFF.map((staff) => (
                      <div
                        key={staff.id}
                        onClick={() => setSelectedStaff(staff)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col items-center text-center ${
                          selectedStaff?.id === staff.id
                            ? 'bg-amber-500/10 border-amber-500/80 shadow-[0_0_15px_rgba(229,169,60,0.2)]'
                            : 'bg-white/[0.02] border-white/5 hover:border-white/20'
                        }`}
                      >
                        <img
                          src={staff.avatar}
                          alt={staff.name}
                          className="w-16 h-16 rounded-full object-cover border-2 border-amber-500/40 mb-3"
                        />
                        <h5 className="font-bold text-sm text-white">{staff.name}</h5>
                        <p className="text-[11px] text-gray-400 mt-0.5">{staff.role}</p>
                        <span className="text-[10px] text-amber-400 mt-2 font-semibold">â˜… {staff.rating} (Excelente)</span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-4 flex justify-between">
                    <button
                      onClick={() => setStep(1)}
                      className="px-4 py-2 text-xs text-gray-400 hover:text-white"
                    >
                      AtrÃ¡s
                    </button>
                    <button
                      onClick={() => setStep(3)}
                      className="px-6 py-2.5 rounded-xl bg-amber-400 text-black font-bold text-xs uppercase tracking-wider hover:bg-amber-300 transition-all shadow-md shadow-amber-500/20"
                    >
                      Continuar a Fecha & Hora
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Select Date & Time */}
              {step === 3 && (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-200 mb-2.5">1. Selecciona el DÃ­a:</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {dates.map((d) => (
                        <button
                          key={d.value}
                          type="button"
                          onClick={() => setSelectedDate(d.value)}
                          className={`p-2.5 rounded-xl text-xs font-semibold border transition-all text-center ${
                            selectedDate === d.value
                              ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/30 font-bold'
                              : 'bg-white/[0.02] border-white/10 text-gray-300 hover:border-white/30'
                          }`}
                        >
                          {d.value}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-gray-200 mb-2.5">2. Selecciona el Horario Disponible:</h4>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {times.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setSelectedTime(t)}
                          className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all text-center ${
                            selectedTime === t
                              ? 'bg-amber-500 text-black border-amber-400 font-bold shadow-md shadow-amber-500/30'
                              : 'bg-white/[0.02] border-white/10 text-gray-300 hover:border-white/30'
                          }`}
                        >
                          {t} hs
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 flex justify-between">
                    <button
                      onClick={() => setStep(2)}
                      className="px-4 py-2 text-xs text-gray-400 hover:text-white"
                    >
                      AtrÃ¡s
                    </button>
                    <button
                      onClick={() => setStep(4)}
                      className="px-6 py-2.5 rounded-xl bg-amber-400 text-black font-bold text-xs uppercase tracking-wider hover:bg-amber-300 transition-all shadow-md shadow-amber-500/20"
                    >
                      Continuar a Tus Datos
                    </button>
                  </div>
                </div>
              )}

              {/* Step 4: Contact details & confirmation */}
              {step === 4 && (
                <form onSubmit={handleConfirm} className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
                    Resumen: <strong>{selectedService.name}</strong> con <strong>{selectedStaff?.name}</strong> el <strong>{selectedDate} a las {selectedTime} hs</strong> (${selectedService.price.toLocaleString('es-AR')})
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Nombre Completo *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ej: Carlos Silva"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white text-sm focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">TelÃ©fono / WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      placeholder="Ej: +54 9 11 9876-5432"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white text-sm focus:outline-none focus:border-amber-400"
                    />
                    <p className="text-[11px] text-gray-500 mt-1">Te contactaremos para recordarte el turno 2 horas antes.</p>
                  </div>

                  <div className="pt-4 flex justify-between items-center">
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="px-4 py-2 text-xs text-gray-400 hover:text-white"
                    >
                      AtrÃ¡s
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-[#e5a93c] text-black font-bold text-xs uppercase tracking-wider hover:bg-[#d4982a] transition-all"
                    >
                      Confirmar Reserva de Turno
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

