'use client';

import React, { useState } from 'react';
import { X, Car, ShieldCheck, CheckCircle2, ChevronRight, Phone, Sparkles, Droplets } from 'lucide-react';
import { CARWASH_SERVICES, VEHICLE_TYPES } from '@/data/mockData';
import { CarwashService, VehicleType, BookingAppointment } from '@/types';
import { createWhatsAppUrl, formatPrice, PAKOVA_CARWASH_WHATSAPP_NUMBER } from '@/utils/whatsapp';
import { getStoredCarwashServices } from '@/lib/adminStore';
import { loadBusinessSettings } from '@/lib/businessSettings';
import { getActiveCarwashServices, isSupabaseConfigured } from '@/lib/supabase';

interface CarwashBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBookingConfirmed: (booking: BookingAppointment) => void;
}

export const CarwashBookingModal: React.FC<CarwashBookingModalProps> = ({
  isOpen,
  onClose,
  onBookingConfirmed,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [services, setServices] = useState<CarwashService[]>([]);
  const [isServicesLoading, setIsServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>(VEHICLE_TYPES[0]);
  const [selectedServices, setSelectedServices] = useState<CarwashService[]>([CARWASH_SERVICES[0]]);
  const [selectedDate, setSelectedDate] = useState<string>('Hoy, ' + new Date().toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }));
  const [clientName, setClientName] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string>('');
  const [vehicleModel, setVehicleModel] = useState<string>('');
  const [vehiclePlate, setVehiclePlate] = useState<string>('');
  const [confirmedBooking, setConfirmedBooking] = useState<BookingAppointment | null>(null);
  const [carwashWhatsapp, setCarwashWhatsapp] = useState(PAKOVA_CARWASH_WHATSAPP_NUMBER);

  React.useEffect(() => {
    if (!isOpen) return;
    void loadBusinessSettings().then((settings) => {
      if (settings.carwashWhatsappNumber) {
        setCarwashWhatsapp(settings.carwashWhatsappNumber);
      }
    });
  }, [isOpen]);

  React.useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setIsServicesLoading(true);
    const loadServices = async () => {
      try {
        const loaded = isSupabaseConfigured
          ? await getActiveCarwashServices()
          : getStoredCarwashServices();
        if (!active) return;
        setServices(loaded);
        setSelectedServices((current) => {
          const retained = current
            .map((selected) => loaded.find((service) => service.id === selected.id))
            .filter((service): service is CarwashService => service !== undefined);
          return retained.length > 0 ? retained : loaded.slice(0, 1);
        });
        setServicesError(false);
      } catch (error) {
        console.error('Error al cargar servicios de Car Wash:', error);
        if (active) setServicesError(true);
      } finally {
        if (active) setIsServicesLoading(false);
      }
    };
    void loadServices();
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const dates = [
    { label: 'Hoy', value: 'Hoy, 27 Oct' },
    { label: 'Mañana', value: 'Mañana, 28 Oct' },
    { label: 'Jueves', value: 'Jueves, 29 Oct' },
    { label: 'Viernes', value: 'Viernes, 30 Oct' },
    { label: 'Sábado', value: 'Sábado, 31 Oct' },
  ];

  const calculatedPrice = selectedServices.reduce(
    (total, service) => total + Math.round(service.basePrice * selectedVehicle.surchargeMultiplier),
    0,
  );

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedServices.length === 0 || !clientName || !clientPhone) return;

    const newBooking: BookingAppointment = {
      id: 'PAK-CW-' + Math.floor(1000 + Math.random() * 9000),
      serviceType: 'carwash',
      serviceName: `${selectedServices.map((service) => service.name).join(', ')} (${selectedVehicle.name})`,
      vehicleDetails: {
        type: selectedVehicle.name,
        model: vehicleModel || 'No especificado',
        plate: vehiclePlate || 'S/D',
      },
      clientName,
      clientPhone,
      date: selectedDate,
      time: 'A coordinar',
      price: calculatedPrice,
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
            <div className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-cyan-400">
              <Car className="icon-sm" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Pakova Car Wash</h3>
              <p className="text-xs text-gray-400">Reserva de lavado y detailing profesional</p>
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
              <div className="w-16 h-16 rounded-full bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 mb-4 animate-bounce">
                <CheckCircle2 className="icon-lg" />
              </div>
              <h4 className="text-2xl font-bold text-white mb-2">¡Lavado Reservado con Éxito!</h4>
              <p className="text-sm text-gray-400 max-w-md mb-6">
                Tu turno en <strong className="text-white">Pakova Car Wash</strong> está asegurado. Dejá tu auto en manos de verdaderos expertos.
              </p>

              <div className="w-full max-w-md p-4 rounded-2xl bg-black/40 border border-white/10 text-left space-y-2 text-xs mb-6">
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-gray-400">Código de Reserva:</span>
                  <span className="font-mono font-bold text-cyan-400">{confirmedBooking.id}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-gray-400">Tratamiento:</span>
                  <span className="font-semibold text-white">{confirmedBooking.serviceName}</span>
                </div>
                {confirmedBooking.vehicleDetails?.model && (
                  <div className="flex justify-between py-1 border-b border-white/5">
                    <span className="text-gray-400">Vehículo:</span>
                    <span className="font-semibold text-white">
                      {confirmedBooking.vehicleDetails.model} ({confirmedBooking.vehicleDetails.plate})
                    </span>
                  </div>
                )}
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-gray-400">Fecha:</span>
                  <span className="font-semibold text-cyan-300">{confirmedBooking.date} · Horario a coordinar</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-gray-400">Total a abonar:</span>
                  <span className="font-bold text-white text-sm">{formatPrice(confirmedBooking.price)}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
                <a
                  href={createWhatsAppUrl(
                    `Hola Pakova Car Wash! Tengo la reserva ${confirmedBooking.id} para ${confirmedBooking.serviceName} el ${confirmedBooking.date}. Quisiera coordinar el horario.`,
                    carwashWhatsapp,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-3 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-cyan-900/30"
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
          ) : isServicesLoading ? (
            <p className="py-12 text-center text-sm text-gray-400">Cargando servicios de Car Wash...</p>
          ) : servicesError ? (
            <p role="alert" className="py-12 text-center text-sm text-red-300">No se pudieron cargar los servicios. Intenta actualizar.</p>
          ) : services.length === 0 ? (
            <div role="status" className="py-12 text-center">
              <h4 className="text-base font-bold text-white">Por ahora no hay servicios disponibles</h4>
              <p className="mt-2 text-sm text-gray-400">Vuelve pronto para reservar en Pakova Car Wash.</p>
            </div>
          ) : (
            <>
              {/* Stepper Progress */}
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/5 text-xs">
                <button
                  onClick={() => setStep(1)}
                  className={`font-semibold ${step >= 1 ? 'text-cyan-400' : 'text-gray-500'}`}
                >
                  1. Vehículo
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
                <button
                  onClick={() => setStep(2)}
                  className={`font-semibold ${step >= 2 ? 'text-cyan-400' : 'text-gray-500'}`}
                >
                  2. Servicios
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
                <button
                  onClick={() => setStep(3)}
                  className={`font-semibold ${step >= 3 ? 'text-cyan-400' : 'text-gray-500'}`}
                >
                  3. Turno
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
                <button
                  onClick={() => setStep(4)}
                  className={`font-semibold ${step >= 4 ? 'text-cyan-400' : 'text-gray-500'}`}
                >
                  4. Datos
                </button>
              </div>

              {/* Step 1: Select Vehicle Type */}
              {step === 1 && (
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold text-gray-200">¿Qué tipo de vehículo vas a ingresar?</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {VEHICLE_TYPES.map((v) => (
                      <div
                        key={v.id}
                        onClick={() => setSelectedVehicle(v)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center gap-4 ${
                          selectedVehicle.id === v.id
                            ? 'bg-cyan-500/10 border-cyan-500/80 shadow-[0_0_15px_rgba(0,180,216,0.2)]'
                            : 'bg-white/[0.02] border-white/5 hover:border-white/20'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-xl bg-cyan-950/60 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                          <Car className="icon-md" />
                        </div>
                        <div>
                          <h5 className="font-bold text-sm text-white">{v.name}</h5>
                          <p className="text-[11px] text-gray-400">
                            {v.surchargeMultiplier === 1
                              ? 'Tarifa Estándar'
                              : v.surchargeMultiplier > 1
                              ? `+${Math.round((v.surchargeMultiplier - 1) * 100)}% por tamaño`
                              : '-30% por tamaño reducido'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="pt-4 flex justify-end">
                    <button
                      onClick={() => setStep(2)}
                      className="px-6 py-2.5 rounded-xl bg-cyan-400 text-black font-bold text-xs uppercase tracking-wider hover:bg-cyan-300 transition-all shadow-md shadow-cyan-500/20"
                    >
                      Continuar a Tratamientos
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Select Carwash Package */}
              {step === 2 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-gray-200">Elige hasta 10 servicios de lavado o detailing:</h4>
                  <div className="space-y-3">
                    {services.map((srv) => {
                      const price = Math.round(srv.basePrice * selectedVehicle.surchargeMultiplier);
                      return (
                        <button
                          key={srv.id}
                          type="button"
                          disabled={
                            !selectedServices.some((service) => service.id === srv.id) &&
                            selectedServices.length >= 10
                          }
                          onClick={() => setSelectedServices((current) =>
                            current.some((service) => service.id === srv.id)
                              ? current.filter((service) => service.id !== srv.id)
                              : [...current, srv]
                          )}
                          aria-pressed={selectedServices.some((service) => service.id === srv.id)}
                          className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            selectedServices.some((service) => service.id === srv.id)
                              ? 'bg-cyan-500/10 border-cyan-500/80 shadow-[0_0_15px_rgba(0,180,216,0.2)]'
                              : 'bg-white/[0.02] border-white/5 hover:border-white/20'
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <h5 className="font-bold text-sm text-white">{srv.name}</h5>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-500/20">
                                ~{srv.durationMinutes} min
                              </span>
                            </div>
                            <p className="text-xs text-gray-400 mt-1 max-w-md">{srv.description}</p>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {srv.features.map((feat, i) => (
                                <span key={i} className="text-[10px] bg-white/5 text-gray-300 px-2 py-0.5 rounded-md">
                                  ✓ {feat}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-lg font-extrabold text-cyan-400">
                              {formatPrice(price)}
                            </span>
                            <span className="block text-[10px] text-gray-500">Precio final p/ {selectedVehicle.name}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {selectedServices.length === 0 && (
                    <p role="status" className="text-xs text-amber-300">
                      Selecciona al menos un servicio o tratamiento para continuar.
                    </p>
                  )}
                  <div className="pt-4 flex justify-between">
                    <button
                      onClick={() => setStep(1)}
                      className="px-4 py-2 text-xs text-gray-400 hover:text-white"
                    >
                      Atrás
                    </button>
                    <button
                      onClick={() => selectedServices.length > 0 && setStep(3)}
                      disabled={selectedServices.length === 0}
                      className="px-6 py-2.5 rounded-xl bg-cyan-400 text-black font-bold text-xs uppercase tracking-wider hover:bg-cyan-300 transition-all shadow-md shadow-cyan-500/20"
                    >
                      Continuar al Día del Lavado
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Date */}
              {step === 3 && (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-200 mb-2.5">1. Selecciona el Día de Lavado:</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {dates.map((d) => (
                        <button
                          key={d.value}
                          type="button"
                          onClick={() => setSelectedDate(d.value)}
                          className={`p-2.5 rounded-xl text-xs font-semibold border transition-all text-center ${
                            selectedDate === d.value
                              ? 'bg-cyan-500 text-black border-cyan-400 shadow-md shadow-cyan-500/30 font-bold'
                              : 'bg-white/[0.02] border-white/10 text-gray-300 hover:border-white/30'
                          }`}
                        >
                          {d.value}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 flex justify-between">
                    <button
                      onClick={() => setStep(2)}
                      className="px-4 py-2 text-xs text-gray-400 hover:text-white"
                    >
                      Atrás
                    </button>
                    <button
                      onClick={() => setStep(4)}
                      className="px-6 py-2.5 rounded-xl bg-cyan-400 text-black font-bold text-xs uppercase tracking-wider hover:bg-cyan-300 transition-all shadow-md shadow-cyan-500/20"
                    >
                      Continuar a Datos del Vehículo
                    </button>
                  </div>
                </div>
              )}

              {/* Step 4: Contact & Vehicle Details */}
              {step === 4 && (
                <form onSubmit={handleConfirm} className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-200">
                    Resumen: <strong>{selectedServices.map((service) => service.name).join(', ')}</strong> para <strong>{selectedVehicle.name}</strong> el <strong>{selectedDate} · horario a coordinar</strong> ({formatPrice(calculatedPrice)})
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 mb-1">Marca y Modelo del Vehículo *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ej: Volkswagen Golf GTI"
                        value={vehicleModel}
                        onChange={(e) => setVehicleModel(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white text-sm focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 mb-1">Patente / Matrícula *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ej: AF 123 CD"
                        value={vehiclePlate}
                        onChange={(e) => setVehiclePlate(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white text-sm focus:outline-none focus:border-cyan-400 uppercase font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 mb-1">Tu Nombre y Apellido *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ej: Juan Pérez"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white text-sm focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 mb-1">Teléfono / WhatsApp *</label>
                      <input
                        type="tel"
                        required
                        placeholder="Ej: +54 9 11 1234-5678"
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white text-sm focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  </div>

                  <div className="pt-4 flex justify-between items-center">
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="px-4 py-2 text-xs text-gray-400 hover:text-white"
                    >
                      Atrás
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-[#00b4d8] text-black font-bold text-xs uppercase tracking-wider hover:bg-[#0096b4] transition-all"
                    >
                      Confirmar Reserva de Lavado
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

