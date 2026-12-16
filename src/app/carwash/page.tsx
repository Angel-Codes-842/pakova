'use client';

import React, { useCallback, useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  Car,
  ShieldCheck,
  Droplets,
  Sparkles,
  Phone,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';
import { VEHICLE_TYPES } from '@/data/mockData';
import { BookedServiceDetail, CarwashExtra, CarwashService, VehicleType } from '@/types';
import { createWhatsAppUrl, formatPrice, PAKOVA_CARWASH_WHATSAPP_NUMBER } from '@/utils/whatsapp';
import {
  getStoredCarwashExtras,
  getStoredCarwashServices,
  saveCarwashAppointment,
} from '@/lib/adminStore';
import { loadBusinessSettings } from '@/lib/businessSettings';
import {
  getActiveCarwashExtras,
  getActiveCarwashServices,
  isSupabaseConfigured,
} from '@/lib/supabase';
import { submitPublicForm } from '@/lib/publicSubmissions';
import { TurnstileField } from '@/components/TurnstileField';

export default function CarwashPage() {
  const [services, setServices] = useState<CarwashService[]>([]);
  const [extras, setExtras] = useState<CarwashExtra[]>([]);
  const [isServicesLoading, setIsServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState(false);
  const [isExtrasLoading, setIsExtrasLoading] = useState(true);
  const [extrasError, setExtrasError] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>(VEHICLE_TYPES[0]);
  const [selectedServices, setSelectedServices] = useState<CarwashService[]>([]);
  const [carwashWhatsapp, setCarwashWhatsapp] = useState(PAKOVA_CARWASH_WHATSAPP_NUMBER);
  const activeService = selectedServices[0] ?? null;

  useEffect(() => {
    void loadBusinessSettings().then((settings) => {
      if (settings.carwashWhatsappNumber) {
        setCarwashWhatsapp(settings.carwashWhatsappNumber);
      }
    });
  }, []);

  useEffect(() => {
    let active = true;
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
        console.error('Error al cargar los servicios de Car Wash:', error);
        if (active) setServicesError(true);
      } finally {
        if (active) setIsServicesLoading(false);
      }
    };
    const refreshServices = () => void loadServices();
    void loadServices();
    window.addEventListener('focus', refreshServices);
    window.addEventListener('storage', refreshServices);
    window.addEventListener('pakova_storage_update', refreshServices);
    return () => {
      active = false;
      window.removeEventListener('focus', refreshServices);
      window.removeEventListener('storage', refreshServices);
      window.removeEventListener('pakova_storage_update', refreshServices);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadExtras = async () => {
      if (active) setIsExtrasLoading(true);
      try {
        const loaded = isSupabaseConfigured
          ? await getActiveCarwashExtras()
          : getStoredCarwashExtras();
        if (active) {
          setExtras(loaded);
          setExtrasError(false);
        }
      } catch (error) {
        console.error('Error al cargar los adicionales de Car Wash:', error);
        if (active) {
          setExtras([]);
          setExtrasError(true);
        }
      } finally {
        if (active) setIsExtrasLoading(false);
      }
    };
    const refreshExtras = () => void loadExtras();
    refreshExtras();
    window.addEventListener('focus', refreshExtras);
    window.addEventListener('storage', refreshExtras);
    window.addEventListener('pakova_storage_update', refreshExtras);
    return () => {
      active = false;
      window.removeEventListener('focus', refreshExtras);
      window.removeEventListener('storage', refreshExtras);
      window.removeEventListener('pakova_storage_update', refreshExtras);
    };
  }, []);
  useEffect(() => {
    if (!extras.some((extra) => extra.id === 'engine')) setIncludeEngine(false);
    if (!extras.some((extra) => extra.id === 'scent')) setIncludeScent(false);
  }, [extras]);
  const [selectedDate, setSelectedDate] = useState<string>('Hoy, ' + new Date().toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }));
  
  // Client & Vehicle form
  const [clientName, setClientName] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string>('');
  const [vehicleModel, setVehicleModel] = useState<string>('');
  const [vehiclePlate, setVehiclePlate] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Add-on extras
  const [includeEngine, setIncludeEngine] = useState<boolean>(false);
  const [includeScent, setIncludeScent] = useState<boolean>(false);

  const dates = [
    { label: 'Hoy', value: 'Hoy, ' + new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) },
    { label: 'Mañana', value: 'Mañana, 28 Oct' },
    { label: 'Jueves', value: 'Jueves, 29 Oct' },
    { label: 'Viernes', value: 'Viernes, 30 Oct' },
    { label: 'Sábado', value: 'Sábado, 31 Oct' },
  ];

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedId, setConfirmedId] = useState<string | null>(null);
  const [confirmedWhatsAppUrl, setConfirmedWhatsAppUrl] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const handleTurnstileTokenChange = useCallback((token: string) => setTurnstileToken(token), []);

  const selectedServicesPrice = selectedServices.reduce(
    (total, service) => total + Math.round(service.basePrice * selectedVehicle.surchargeMultiplier),
    0,
  );
  const selectedServicesDuration = selectedServices.reduce(
    (total, service) => total + service.durationMinutes,
    0,
  );
  const engineExtra = extras.find((extra) => extra.id === 'engine');
  const scentExtra = extras.find((extra) => extra.id === 'scent');
  const selectedExtras = extras.filter((extra) =>
    (extra.id === 'engine' && includeEngine) || (extra.id === 'scent' && includeScent)
  );
  const enginePrice = includeEngine && engineExtra ? engineExtra.price : 0;
  const scentPrice = includeScent && scentExtra ? scentExtra.price : 0;
  const totalPrice = selectedServicesPrice + enginePrice + scentPrice;

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmedWhatsAppUrl) {
      window.open(confirmedWhatsAppUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (selectedServices.length === 0) return;
    if (!clientName.trim() || !clientPhone.trim()) {
      alert('Por favor completa tu nombre y teléfono para confirmar la reserva.');
      return;
    }
    if (isSupabaseConfigured && !turnstileToken) {
      alert('Completa la verificación de seguridad antes de continuar.');
      return;
    }

    setIsSubmitting(true);
    const appointmentId = `PAK-CW-${Math.floor(1000 + Math.random() * 9000)}`;

    // Convert date string to ISO date YYYY-MM-DD
    const today = new Date();
    const isoDate = today.toISOString().split('T')[0];

    let confirmedTotalPrice = totalPrice;
    let confirmedExtras = selectedExtras;
    let confirmedServices: BookedServiceDetail[] = selectedServices.map((service) => ({
      serviceId: service.id,
      name: service.name,
      price: Math.round(service.basePrice * selectedVehicle.surchargeMultiplier),
      durationMinutes: service.durationMinutes,
    }));
    try {
      const appointment = {
        id: appointmentId,
        client_name: clientName.trim(),
        client_phone: clientPhone.trim(),
        vehicle_type_id: selectedVehicle.id,
        vehicle_model: vehicleModel.trim() || selectedVehicle.name,
        vehicle_plate: vehiclePlate ? vehiclePlate.trim().toUpperCase() : 'A CONFIRMAR',
        service_id: activeService.id,
        service_ids: selectedServices.map((service) => service.id),
        service_details: confirmedServices,
        include_engine: includeEngine,
        include_scent: includeScent,
        appointment_date: isoDate,
        appointment_time: 'A coordinar',
        total_price: totalPrice,
        status: 'pendiente' as const,
        notes: `${selectedDate} | ${notes.trim() || 'Sin notas especiales'}`,
      };
      if (isSupabaseConfigured) {
        const saved = await submitPublicForm<{
          total_price: number;
          included_extras: CarwashExtra[];
          included_services: BookedServiceDetail[];
        }>(
          'carwash',
          appointment,
          turnstileToken,
        );
        if (
          !saved ||
          typeof saved.total_price !== 'number' ||
          !Array.isArray(saved.included_extras) ||
          !Array.isArray(saved.included_services) ||
          saved.included_services.length !== selectedServices.length ||
          saved.included_extras.some((extra) =>
            typeof extra?.name !== 'string' || typeof extra.price !== 'number'
          )
        ) {
          throw new Error('El servidor no devolvió el precio y los adicionales confirmados.');
        }
        confirmedTotalPrice = saved.total_price;
        confirmedExtras = saved.included_extras;
        confirmedServices = saved.included_services;
      } else if (process.env.NODE_ENV === 'production') {
        throw new Error('Las reservas no están disponibles porque falta configurar Supabase.');
      } else {
        saveCarwashAppointment({ ...appointment, created_at: new Date().toISOString() });
      }

      setConfirmedId(appointmentId);

      // WhatsApp message with exact Booking ID
      const whatsappMessage = `
*NUEVA RESERVA — PAKOVA CAR WASH* 🚗✨
• *ID Turno:* #${appointmentId}
-----------------------------------------
• *Cliente:* ${clientName.trim()}
• *Teléfono:* ${clientPhone.trim()}
• *Vehículo:* ${vehicleModel.trim() || selectedVehicle.name} (${selectedVehicle.name})
• *Patente:* ${vehiclePlate ? vehiclePlate.trim().toUpperCase() : 'A confirmar'}

• *Servicios:*
${confirmedServices.map((service) => `  - ${service.name} (${formatPrice(service.price)})`).join('\n')}
${confirmedExtras.map((extra) => `• *Extra:* ${extra.name} (+ ${formatPrice(extra.price)})\n`).join('')}• *Fecha:* ${selectedDate}
• *Horario:* A coordinar por WhatsApp

• *TOTAL ESTIMADO:* ${formatPrice(confirmedTotalPrice)}
${notes.trim() ? `• *Notas:* ${notes.trim()}\n` : ''}-----------------------------------------
_Hola! Acabo de registrar el turno #${appointmentId} en la web de Pakova Car Wash y quiero confirmarlo._
`.trim();

      const url = createWhatsAppUrl(whatsappMessage, carwashWhatsapp);
      setConfirmedWhatsAppUrl(url);
      window.open(url, '_blank');
    } catch (err) {
      console.error('Error al registrar reserva:', err);
      alert('Hubo un inconveniente al registrar el turno, por favor intente nuevamente.');
    } finally {
      setIsSubmitting(false);
      if (isSupabaseConfigured) {
        setTurnstileToken('');
        setTurnstileResetKey((current) => current + 1);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#08090B] text-[#F5F5F5] flex flex-col selection:bg-[#20BFFF] selection:text-black">
      
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#08090B]/95 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-6 lg:px-12 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
          <Link
            href="/"
            className="shrink-0 flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold text-[#A6A8AD] hover:text-white transition-colors group"
          >
            <ArrowLeft className="icon-sm transition-transform group-hover:-translate-x-1" />
            <span>Volver a Pakova</span>
          </Link>

          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <span className="w-2 h-2 rounded-full bg-[#20BFFF]" />
            <span className="truncate text-[11px] sm:text-sm font-bold tracking-wider text-white uppercase">
              Pakova Car Wash
            </span>
          </div>

          <a
            href="https://www.tiktok.com/@pakova.car.wash"
            target="_blank"
            rel="noreferrer"
            className="text-xs text-gray-400 hover:text-[#20BFFF] transition-colors hidden sm:block"
          >
            TikTok Oficial ↗
          </a>
        </div>
      </header>

      {/* Hero Header Banner */}
      <section className="relative w-full py-9 sm:py-12 lg:py-16 px-4 sm:px-6 border-b border-white/[0.08] overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30"
          style={{
            backgroundImage: `url('/images/photo-carwash.jpg')`,
            backgroundPosition: 'center 90%',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/90 to-transparent" />

        <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center text-center">
          <div className="mb-4 h-24 sm:h-28 flex items-center justify-center">
            <img
              src="/logos/logo-carwash.png"
              alt="Pakova Car Wash"
              className="max-h-full max-w-full object-contain drop-shadow-2xl"
            />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#20BFFF] mb-2 px-3 py-1 rounded-full bg-[#20BFFF]/10 border border-[#20BFFF]/20">
            Reserva de Lavado & Detailing Online
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight uppercase mb-2">
            Tu vehículo, como nuevo
          </h1>
          <p className="text-xs sm:text-sm text-[#A6A8AD] max-w-lg leading-relaxed">
            Elegí el tipo de vehículo, seleccioná el tratamiento que necesita y confirmá tu turno directamente por WhatsApp.
          </p>
        </div>
      </section>

      {/* Main Form Section */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12">
        {isServicesLoading ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#111318] p-8 text-center text-sm text-gray-400">
            Cargando servicios de Car Wash...
          </div>
        ) : servicesError ? (
          <div role="alert" className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center text-sm text-red-300">
            No se pudieron cargar los servicios. Intenta actualizar la página.
          </div>
        ) : services.length === 0 ? (
          <div role="status" className="rounded-2xl border border-white/[0.08] bg-[#111318] p-8 text-center">
            <h2 className="text-base font-bold text-white">Por ahora no hay servicios disponibles</h2>
            <p className="mt-2 text-sm text-gray-400">Estamos actualizando el catálogo de Car Wash. Vuelve pronto.</p>
          </div>
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Interactive Stepper Form (8 cols) */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-8">
            
            {/* Step 1: Select Vehicle Type */}
            <section className="bg-[#111318] p-5 sm:p-6 rounded-2xl border border-white/[0.08]">
              <div className="flex items-center gap-2 mb-4">
                <span className="icon-md rounded-lg bg-[#20BFFF]/10 border border-[#20BFFF]/30 text-[#20BFFF] text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <h2 className="text-sm sm:text-base font-bold text-white uppercase tracking-wider">
                  Tipo de Vehículo
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {VEHICLE_TYPES.map((v) => {
                  const isSelected = selectedVehicle.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVehicle(v)}
                      className={`p-4 rounded-xl border text-left transition-all flex items-center gap-3.5 ${
                        isSelected
                          ? 'bg-[#182635] border-[#20BFFF] shadow-md'
                          : 'bg-[#08090B]/60 border-white/[0.06] hover:border-white/20'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-[#20BFFF] text-[#08090B]'
                            : 'bg-white/5 text-gray-400'
                        }`}
                      >
                        <Car className="icon-md stroke-[1.8]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-white truncate">{v.name}</div>
                        <div className="text-[11px] text-gray-400 mt-0.5">
                          {v.surchargeMultiplier === 1
                            ? 'Tarifa estándar'
                            : v.surchargeMultiplier > 1
                            ? `+${Math.round((v.surchargeMultiplier - 1) * 100)}% por porte`
                            : '-30% porte reducido'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Select Wash Package */}
            <section className="bg-[#111318] p-5 sm:p-6 rounded-2xl border border-white/[0.08]">
              <div className="flex items-center gap-2 mb-4">
                <span className="icon-md rounded-lg bg-[#20BFFF]/10 border border-[#20BFFF]/30 text-[#20BFFF] text-xs font-bold flex items-center justify-center">
                  2
                </span>
                <h2 className="text-sm sm:text-base font-bold text-white uppercase tracking-wider">
                  Elegí los Servicios o Tratamientos
                </h2>
              </div>
              <p className="text-xs text-gray-400 mb-4">
                Podés combinar hasta 10 tratamientos en una misma reserva.
              </p>

              <div className="space-y-3">
                {services.map((srv) => {
                  const isSelected = selectedServices.some((service) => service.id === srv.id);
                  const price = Math.round(srv.basePrice * selectedVehicle.surchargeMultiplier);

                  return (
                    <button
                      key={srv.id}
                      type="button"
                      disabled={!isSelected && selectedServices.length >= 10}
                      onClick={() => setSelectedServices((current) =>
                        isSelected
                          ? current.filter((service) => service.id !== srv.id)
                          : [...current, srv]
                      )}
                      aria-pressed={isSelected}
                      className={`w-full text-left p-4 sm:p-5 rounded-xl border transition-all ${
                        isSelected
                          ? 'bg-[#182635] border-[#20BFFF] shadow-md'
                          : 'bg-[#08090B]/60 border-white/[0.06] hover:border-white/20'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div className="flex min-w-0 items-start sm:items-center gap-2">
                          <h3 className="min-w-0 font-bold text-sm sm:text-base text-white">{srv.name}</h3>
                          <span className="shrink-0 whitespace-nowrap text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-gray-300">
                            ~{srv.durationMinutes} min
                          </span>
                        </div>
                        <span className="self-start sm:self-auto whitespace-nowrap text-base sm:text-lg font-extrabold text-[#20BFFF]">
                          {formatPrice(price)}
                        </span>
                      </div>

                      <p className="text-xs text-gray-300 mb-3 leading-relaxed">
                        {srv.description}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t border-white/[0.06]">
                        {srv.features.map((feat, i) => (
                          <div key={i} className="flex items-center gap-1.5 text-[11px] text-gray-400">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#20BFFF] shrink-0" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
              {selectedServices.length === 0 && (
                <p role="status" className="text-xs text-amber-300 mt-3">
                  Seleccioná al menos un servicio o tratamiento para continuar.
                </p>
              )}

              {/* Optional Extras */}
              <div className="mt-5 pt-4 border-t border-white/[0.06] space-y-2.5">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-gray-400 block mb-2">
                  Adicionales Opcionales:
                </span>
                {isExtrasLoading ? (
                  <p className="text-xs text-gray-500">Cargando adicionales...</p>
                ) : extrasError ? (
                  <p role="alert" className="text-xs text-amber-300">
                    No se pudieron cargar los adicionales. Puedes continuar sin seleccionarlos.
                  </p>
                ) : extras.length === 0 ? (
                  <p className="text-xs text-gray-500">No hay adicionales disponibles.</p>
                ) : extras.map((extra) => (
                  <label
                    key={extra.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#08090B]/40 border border-white/[0.05] cursor-pointer hover:border-white/10"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <input
                        type="checkbox"
                        checked={extra.id === 'engine' ? includeEngine : includeScent}
                        onChange={(event) => {
                          if (extra.id === 'engine') setIncludeEngine(event.target.checked);
                          else setIncludeScent(event.target.checked);
                        }}
                        className="icon-sm rounded text-[#20BFFF] focus:ring-0 bg-black border-white/20 cursor-pointer"
                      />
                      <div>
                        <span className="text-xs font-semibold text-white block">{extra.name}</span>
                        <span className="text-[11px] text-gray-400">{extra.description}</span>
                      </div>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-xs font-bold text-white">
                      + {formatPrice(extra.price)}
                    </span>
                  </label>
                ))}
              </div>
            </section>

            {/* Step 3: Date Picker */}
            <section className="bg-[#111318] p-5 sm:p-6 rounded-2xl border border-white/[0.08]">
              <div className="flex items-center gap-2 mb-4">
                <span className="icon-md rounded-lg bg-[#20BFFF]/10 border border-[#20BFFF]/30 text-[#20BFFF] text-xs font-bold flex items-center justify-center">
                  3
                </span>
                <h2 className="text-sm sm:text-base font-bold text-white uppercase tracking-wider">
                  Día del Turno
                </h2>
              </div>

              {/* Day Selection */}
              <div className="mb-4">
                <span className="text-xs font-semibold text-gray-300 block mb-2">Selecciona el día:</span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {dates.map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setSelectedDate(d.value)}
                      className={`min-h-11 p-2.5 rounded-xl text-xs font-medium border text-center transition-all ${
                        selectedDate === d.value
                          ? 'bg-[#20BFFF] text-[#08090B] border-[#20BFFF] font-bold shadow-md'
                          : 'bg-[#08090B]/60 border-white/[0.06] text-gray-300 hover:border-white/20'
                      }`}
                    >
                      {d.value}
                    </button>
                  ))}
                </div>
              </div>

            </section>

            {/* Step 4: Client & Vehicle Details */}
            <section className="bg-[#111318] p-5 sm:p-6 rounded-2xl border border-white/[0.08]">
              <div className="flex items-center gap-2 mb-4">
                <span className="icon-md rounded-lg bg-[#20BFFF]/10 border border-[#20BFFF]/30 text-[#20BFFF] text-xs font-bold flex items-center justify-center">
                  4
                </span>
                <h2 className="text-sm sm:text-base font-bold text-white uppercase tracking-wider">
                  Datos del Vehículo y de Contacto
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Tu Nombre y Apellido *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Nicolás Gómez"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#08090B] border border-white/10 text-white text-xs focus:outline-none focus:border-[#20BFFF]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="Ej: +54 9 11 1234-5678"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#08090B] border border-white/10 text-white text-xs focus:outline-none focus:border-[#20BFFF]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Marca y Modelo del Vehículo
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: VW Golf GTI / Toyota Hilux"
                    value={vehicleModel}
                    onChange={(e) => setVehicleModel(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#08090B] border border-white/10 text-white text-xs focus:outline-none focus:border-[#20BFFF]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Patente / Matrícula
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: AF 123 CD"
                    value={vehiclePlate}
                    onChange={(e) => setVehiclePlate(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#08090B] border border-white/10 text-white text-xs focus:outline-none focus:border-[#20BFFF] uppercase font-mono"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Observaciones o indicaciones especiales (Opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ej: Mancha difícil en asiento trasero / Cuidado con llantas pulidas"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#08090B] border border-white/10 text-white text-xs focus:outline-none focus:border-[#20BFFF]"
                />
              </div>
            </section>

          </div>

          {/* Right Column: Sticky Summary & WhatsApp Action (4 cols) */}
          <div className="lg:col-span-5 xl:col-span-4 sticky top-20">
            <div className="bg-[#111318] rounded-2xl border border-white/[0.08] p-6 shadow-2xl">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 pb-3 border-b border-white/[0.08]">
                Resumen de la Reserva
              </h3>

              <div className="space-y-3 text-xs mb-6">
                <div className="flex justify-between py-1 border-b border-white/[0.05]">
                  <span className="text-gray-400">Vehículo:</span>
                  <span className="font-semibold text-white text-right">
                    {selectedVehicle.name}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-white/[0.05]">
                  <span className="text-gray-400">Servicios:</span>
                  <span className="font-semibold text-white text-right">
                    {selectedServices.map((service) => service.name).join(', ') || 'Sin seleccionar'}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-white/[0.05]">
                  <span className="text-gray-400">Duración estimada:</span>
                  <span className="font-semibold text-white text-right">{selectedServicesDuration} minutos</span>
                </div>

                <div className="flex justify-between py-1 border-b border-white/[0.05]">
                  <span className="text-gray-400">Fecha y Turno:</span>
                  <span className="font-semibold text-[#20BFFF] text-right">
                    {selectedDate} · Horario a coordinar
                  </span>
                </div>

                {vehicleModel && (
                  <div className="flex justify-between py-1 border-b border-white/[0.05]">
                    <span className="text-gray-400">Auto / Patente:</span>
                    <span className="font-medium text-white text-right">
                      {vehicleModel} {vehiclePlate ? `(${vehiclePlate.toUpperCase()})` : ''}
                    </span>
                  </div>
                )}

                {selectedExtras.map((extra) => (
                  <div key={extra.id} className="flex justify-between py-1 border-b border-white/[0.05]">
                    <span className="text-gray-400">+ {extra.name}:</span>
                    <span className="font-semibold text-white">{formatPrice(extra.price)}</span>
                  </div>
                ))}

                <div className="flex justify-between items-baseline pt-3">
                  <span className="text-sm font-bold text-gray-300">Total a Pagar:</span>
                  <span className="text-xl font-extrabold text-[#20BFFF]">
                    {formatPrice(totalPrice)}
                  </span>
                </div>
              </div>

              {/* CONFIRMED ALERT */}
              {confirmedId && (
                <div className="mb-4 p-4 rounded-xl bg-[#20BFFF]/10 border border-[#20BFFF]/30 text-left">
                  <div className="flex items-center gap-2 text-[#20BFFF] font-bold text-xs uppercase mb-1">
                    <CheckCircle2 className="icon-sm" />
                    <span>¡Turno #{confirmedId} registrado!</span>
                  </div>
                  <p className="text-[11px] text-gray-300 leading-relaxed">
                    Los datos se guardaron en la base de datos y se abrió WhatsApp para la confirmación directa.
                  </p>
                </div>
              )}

              {isSupabaseConfigured && !confirmedId && (
                <div className="mb-4">
                  <TurnstileField
                    key={turnstileResetKey}
                    action="carwash"
                    onTokenChange={handleTurnstileTokenChange}
                  />
                </div>
              )}

              {/* WHATSAPP CTA BUTTON */}
              <button
                type="button"
                onClick={handleBookingSubmit}
                disabled={
                  isSubmitting ||
                  (selectedServices.length === 0 && !confirmedWhatsAppUrl) ||
                  (isSupabaseConfigured && !turnstileToken && !confirmedWhatsAppUrl)
                }
                className="w-full py-4 px-6 rounded-xl bg-[#20BFFF] hover:bg-[#1bb0ec] disabled:opacity-50 text-[#08090B] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2.5 transition-all shadow-xl active:scale-95 cursor-pointer"
              >
                <Phone className="icon-sm stroke-[2.2]" />
                <span>
                  {isSubmitting
                    ? 'Guardando reserva...'
                    : confirmedId
                    ? 'Reabrir chat de WhatsApp'
                    : 'Confirmar Reserva por WhatsApp'}
                </span>
                <ArrowRight className="icon-sm" />
              </button>

              <p className="text-[11px] text-gray-500 text-center mt-3 leading-relaxed">
                Al hacer clic se abrirá un chat directo de WhatsApp con los datos cargados para coordinar la entrega.
              </p>

              <div className="mt-6 pt-5 border-t border-white/[0.08] space-y-2 text-[11px] text-gray-400">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#20BFFF] shrink-0" />
                  <span>Pago presencial en el local (Efectivo / Transferencia).</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#20BFFF] shrink-0" />
                  <span>Llegá 5 minutos antes para el chequeo del vehículo.</span>
                </div>
              </div>
            </div>
          </div>

        </div>
        )}
      </main>

      {/* Compact Footer */}
      <footer className="w-full bg-[#08090B] border-t border-white/[0.08] py-6 px-6 text-center text-xs text-gray-500">
        <p>Pakova Car Wash · Tu vehículo, como nuevo. © {new Date().getFullYear()}</p>
      </footer>

    </div>
  );
}

