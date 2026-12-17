'use client';

import React, { useCallback, useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Phone,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { BARBER_STAFF } from '@/data/mockData';
import { BarberService, BarberStaff, BookedServiceDetail } from '@/types';
import { createWhatsAppUrl, formatPrice, PAKOVA_WHATSAPP_NUMBER } from '@/utils/whatsapp';
import {
  DEFAULT_SETTINGS,
  getStoredBarberServices,
  getStoredBarberStaff,
  saveBarberAppointment,
  saveClientBookingToProfile,
  type BusinessSettings,
} from '@/lib/adminStore';
import { loadBusinessSettings } from '@/lib/businessSettings';
import {
  getActiveBarberServices,
  getActiveBarberStaff,
  getBarberBookingSettings,
  isSupabaseConfigured,
} from '@/lib/supabase';
import { submitPublicForm } from '@/lib/publicSubmissions';
import { getBarberOccupiedSlots } from '@/lib/barberAvailability';
import { TurnstileField } from '@/components/TurnstileField';
import { SectionInProgressView } from '@/components/SectionInProgressView';
import {
  getBarberTimeSlots,
  getUpcomingBarberDates,
  isBarberSlotInPast,
  isBarberSlotOccupied,
  type BarberOccupiedSlot,
} from '@/utils/booking';

export default function BarberiaPage() {
  const [services, setServices] = useState<BarberService[]>([]);
  const [isServicesLoading, setIsServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState(false);
  const [staffList, setStaffList] = useState<BarberStaff[]>(BARBER_STAFF);
  const [selectedServices, setSelectedServices] = useState<BarberService[]>([]);
  const [barber, setBarber] = useState<BarberStaff>(BARBER_STAFF[0]);
  const activeService = selectedServices[0] ?? null;
  const selectedServicePrice = selectedServices.reduce((total, service) => total + service.price, 0);
  const selectedServiceDuration = selectedServices.reduce((total, service) => total + service.durationMinutes, 0);
  const [allowStaffSelection, setAllowStaffSelection] = useState(false);
  const [barberWhatsapp, setBarberWhatsapp] = useState(PAKOVA_WHATSAPP_NUMBER);
  const [sectionEnabled, setSectionEnabled] = useState(true);
  const [disabledMessage, setDisabledMessage] = useState(DEFAULT_SETTINGS.barberDisabledMessage);
  const [isSettingsLoaded, setIsSettingsLoaded] = useState(false);
  const canChooseBarber = allowStaffSelection && staffList.length > 1;

  useEffect(() => {
    let active = true;
    const syncSettings = () => {
      void loadBusinessSettings()
        .then((settings: BusinessSettings) => {
          if (!active) return;
          if (settings.whatsappNumber) {
            setBarberWhatsapp(settings.whatsappNumber);
          }
          setSectionEnabled(settings.barberEnabled);
          setDisabledMessage(settings.barberDisabledMessage);
        })
        .finally(() => {
          if (active) setIsSettingsLoaded(true);
        });
    };
    syncSettings();
    window.addEventListener('pakova_storage_update', syncSettings);
    return () => {
      active = false;
      window.removeEventListener('pakova_storage_update', syncSettings);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadServices = async () => {
      try {
        const loadedServices = isSupabaseConfigured
          ? await getActiveBarberServices()
          : getStoredBarberServices();
        if (!active) return;
        setServices(loadedServices);
        setSelectedServices((current) => {
          const retained = current
            .map((selected) => loadedServices.find((service) => service.id === selected.id))
            .filter((service): service is BarberService => service !== undefined);
          return retained.length > 0 ? retained : loadedServices.slice(0, 1);
        });
        setServicesError(false);
      } catch (error) {
        console.error('Error al cargar los servicios de barbería:', error);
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
    const loadedStaff = getStoredBarberStaff();
    if (loadedStaff && loadedStaff.length > 0) {
      setStaffList(loadedStaff);
      setBarber(loadedStaff[0]);
    }
    if (isSupabaseConfigured) {
      void getActiveBarberStaff()
        .then((activeStaff) => {
          if (activeStaff.length > 0) {
            setStaffList(activeStaff);
            setBarber(activeStaff[0]);
          }
        })
        .catch((error) => console.error('Error al cargar barberos:', error));
      void getBarberBookingSettings()
        .then((settings) => setAllowStaffSelection(settings.allow_client_staff_selection))
        .catch((error) => console.error('Error al cargar ajustes de barbería:', error));
    }
  }, []);
  const dates = React.useMemo(() => getUpcomingBarberDates(5), []);
  const times = React.useMemo(() => getBarberTimeSlots(), []);

  const [selectedDateIso, setSelectedDateIso] = useState<string>(() => dates[0]?.isoDate || '');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [occupiedSlots, setOccupiedSlots] = useState<BarberOccupiedSlot[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState<boolean>(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);

  // Client details
  const [clientName, setClientName] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string>('');
  const [styleNotes, setStyleNotes] = useState<string>('');

  const selectedDateLabel =
    dates.find((d) => d.isoDate === selectedDateIso)?.label ?? selectedDateIso;

  const isSlotUnavailable = useCallback(
    (time: string) =>
      isBarberSlotInPast(selectedDateIso, time) ||
      isBarberSlotOccupied(time, selectedServiceDuration, occupiedSlots),
    [occupiedSlots, selectedDateIso, selectedServiceDuration],
  );

  const loadAvailability = useCallback(async () => {
    if (!selectedDateIso || !barber?.id) return;
    setIsLoadingSlots(true);
    setAvailabilityError(null);
    try {
      const slots = await getBarberOccupiedSlots(selectedDateIso, barber.id);
      setOccupiedSlots(slots);
    } catch (error) {
      console.error('Error al consultar disponibilidad de barbería:', error);
      setOccupiedSlots([]);
      setAvailabilityError('No se pudo verificar los horarios ocupados. Actualizá la página.');
    } finally {
      setIsLoadingSlots(false);
    }
  }, [barber?.id, selectedDateIso]);

  useEffect(() => {
    void loadAvailability();
  }, [loadAvailability]);

  useEffect(() => {
    if (selectedTime && !isSlotUnavailable(selectedTime)) return;
    const firstAvailable = times.find((t) => !isSlotUnavailable(t)) ?? '';
    setSelectedTime(firstAvailable);
  }, [isSlotUnavailable, selectedTime, times]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedId, setConfirmedId] = useState<string | null>(null);
  const [confirmedWhatsAppUrl, setConfirmedWhatsAppUrl] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const handleTurnstileTokenChange = useCallback((token: string) => setTurnstileToken(token), []);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmedWhatsAppUrl) {
      window.open(confirmedWhatsAppUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (selectedServices.length === 0) return;
    if (!selectedTime || isSlotUnavailable(selectedTime)) {
      alert('Elegí un horario disponible antes de confirmar.');
      return;
    }
    if (!clientName.trim() || !clientPhone.trim()) {
      alert('Por favor ingresa tu Nombre y Teléfono antes de confirmar por WhatsApp.');
      return;
    }
    if (isSupabaseConfigured && !turnstileToken) {
      alert('Completa la verificación de seguridad antes de continuar.');
      return;
    }

    setIsSubmitting(true);
    const appointmentId = `PAK-B-${Math.floor(1000 + Math.random() * 9000)}`;

    let confirmedPrice = selectedServicePrice;
    let confirmedServices: BookedServiceDetail[] = selectedServices.map((service) => ({
      serviceId: service.id,
      name: service.name,
      price: service.price,
      durationMinutes: service.durationMinutes,
    }));
    try {
      const appointment = {
        id: appointmentId,
        client_name: clientName.trim(),
        client_phone: clientPhone.trim(),
        service_id: activeService.id,
        service_ids: selectedServices.map((service) => service.id),
        service_details: confirmedServices,
        staff_id: barber.id,
        appointment_date: selectedDateIso,
        appointment_time: selectedTime,
        price: selectedServicePrice,
        status: 'pendiente' as const,
        notes: `${selectedDateLabel} | Barbero: ${barber.name} | ${styleNotes.trim() || 'Sin notas'}`,
      };
      if (isSupabaseConfigured) {
        const saved = await submitPublicForm<{
          price: number;
          included_services: BookedServiceDetail[];
        }>(
          'barberia',
          appointment,
          turnstileToken,
        );
        if (
          !saved ||
          typeof saved.price !== 'number' ||
          !Array.isArray(saved.included_services) ||
          saved.included_services.length !== selectedServices.length
        ) {
          throw new Error('El servidor no devolvió los servicios y el precio confirmados.');
        }
        confirmedPrice = saved.price;
        confirmedServices = saved.included_services;
      } else if (process.env.NODE_ENV === 'production') {
        throw new Error('Las reservas no están disponibles porque falta configurar Supabase.');
      } else {
        saveBarberAppointment({ ...appointment, created_at: new Date().toISOString() });
      }

      setConfirmedId(appointmentId);
      saveClientBookingToProfile({
        id: appointmentId,
        serviceType: 'barberia',
        serviceName: confirmedServices.map((service) => service.name).join(', '),
        staffName: barber.name,
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        date: selectedDateLabel,
        time: selectedTime,
        price: confirmedPrice,
        status: 'confirmado',
      });
      void loadAvailability();

      const whatsappMessage = `
*NUEVO TURNO — PAKOVA BARBER* 💈✂️
• *ID Turno:* #${appointmentId}
-----------------------------------------
• *Cliente:* ${clientName.trim()}
• *Teléfono:* ${clientPhone.trim()}
• *Servicios:*
${confirmedServices.map((service) => `  - ${service.name} (${service.durationMinutes} min)`).join('\n')}
• *Barbero:* ${barber.name}

• *Fecha:* ${selectedDateLabel} (${selectedDateIso})
• *Horario:* ${selectedTime} hs

• *PRECIO:* ${formatPrice(confirmedPrice)}
${styleNotes.trim() ? `• *Estilo / Notas:* ${styleNotes.trim()}\n` : ''}-----------------------------------------
_Hola! Acabo de registrar el turno #${appointmentId} en la web de Pakova Barber y quiero confirmar el sillón._
`.trim();

      const url = createWhatsAppUrl(whatsappMessage, barberWhatsapp);
      setConfirmedWhatsAppUrl(url);
      window.open(url, '_blank');
    } catch (err) {
      console.error('Error al registrar turno de barbería:', err);
      void loadAvailability();
      alert(err instanceof Error ? err.message : 'Hubo un inconveniente al registrar el turno, por favor intente nuevamente.');
    } finally {
      setIsSubmitting(false);
      if (isSupabaseConfigured) {
        setTurnstileToken('');
        setTurnstileResetKey((current) => current + 1);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#08090B] text-[#F5F5F5] flex flex-col selection:bg-[#F5C542] selection:text-black">
      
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
            <span className="w-2 h-2 rounded-full bg-[#F5C542]" />
            <span className="truncate text-[11px] sm:text-sm font-bold tracking-wider text-white uppercase">
              Pakova Barber
            </span>
          </div>

          <a
            href="https://www.instagram.com/pakova_barber/"
            target="_blank"
            rel="noreferrer"
            className="text-xs text-gray-400 hover:text-[#F5C542] transition-colors hidden sm:block"
          >
            Instagram Oficial ↗
          </a>
        </div>
      </header>

      {/* Hero Header Banner */}
      <section className="relative w-full py-9 sm:py-12 lg:py-16 px-4 sm:px-6 border-b border-white/[0.08] overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30"
          style={{
            backgroundImage: `url('/images/photo-barber.jpg')`,
            backgroundPosition: 'center 35%',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/90 to-transparent" />

        <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center text-center">
          <div className="mb-4 h-24 sm:h-28 flex items-center justify-center">
            <img
              src="/logos/logo-barber.png"
              alt="Pakova Barber"
              className="max-h-full max-w-full object-contain drop-shadow-2xl"
            />
          </div>

          <span className="text-[11px] font-bold uppercase tracking-widest text-[#F5C542] mb-2 px-3 py-1 rounded-full bg-[#F5C542]/10 border border-[#F5C542]/20">
            Turnero de Barbería & Grooming
          </span>

          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight uppercase mb-2">
            Estilo, precisión y confianza
          </h1>

          <p className="text-xs sm:text-sm text-[#A6A8AD] max-w-lg leading-relaxed">
            Sillones de cuero premium, toallas calientes y los mejores barberos. Reservá tu turno y recibí la confirmación directa por WhatsApp.
          </p>
        </div>
      </section>

      {/* Main Booking Form */}
      {!isSettingsLoaded ? (
        <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12">
          <div className="rounded-2xl border border-white/[0.08] bg-[#111318] p-8 text-center text-sm text-gray-400">
            Cargando Pakova Barber...
          </div>
        </main>
      ) : !sectionEnabled ? (
        <SectionInProgressView
          section="barberia"
          message={disabledMessage}
          whatsappNumber={barberWhatsapp}
        />
      ) : (
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12">
        {isServicesLoading ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#111318] p-8 text-center text-sm text-gray-400">
            Cargando servicios de barbería...
          </div>
        ) : servicesError ? (
          <div role="alert" className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center text-sm text-red-300">
            No se pudieron cargar los servicios. Intenta actualizar la página.
          </div>
        ) : services.length === 0 ? (
          <div role="status" className="rounded-2xl border border-white/[0.08] bg-[#111318] p-8 text-center">
            <h2 className="text-base font-bold text-white">Por ahora no hay servicios disponibles</h2>
            <p className="mt-2 text-sm text-gray-400">Estamos actualizando el catálogo de barbería. Vuelve pronto.</p>
          </div>
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Form Steps (7-8 cols) */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-8">
            
            {/* Step 1: Select Service */}
            <section className="bg-[#111318] p-5 sm:p-6 rounded-2xl border border-white/[0.08]">
              <div className="flex items-center gap-2 mb-4">
                <span className="icon-md rounded-lg bg-[#F5C542]/10 border border-[#F5C542]/30 text-[#F5C542] text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <h2 className="text-sm sm:text-base font-bold text-white uppercase tracking-wider">
                  Elegí tus Servicios
                </h2>
              </div>
              <p className="text-xs text-gray-400 mb-4">
                Podés combinar hasta 10 servicios en un mismo turno.
              </p>

              <div className="space-y-3">
                {services.map((srv) => {
                  const isSelected = selectedServices.some((service) => service.id === srv.id);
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
                          ? 'bg-[#282110] border-[#F5C542] shadow-md'
                          : 'bg-[#08090B]/60 border-white/[0.06] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-sm sm:text-base text-white">{srv.name}</h3>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-gray-300">
                            ~{srv.durationMinutes} min
                          </span>
                        </div>
                        <span className="text-base sm:text-lg font-extrabold text-[#F5C542]">
                          {formatPrice(srv.price)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 leading-relaxed">
                        {srv.description}
                      </p>
                    </button>
                  );
                })}
              </div>
              {selectedServices.length === 0 && (
                <p role="status" className="text-xs text-amber-300 mt-3">
                  Seleccioná al menos un servicio para continuar.
                </p>
              )}
            </section>

            {canChooseBarber && (
              <section className="bg-[#111318] p-5 sm:p-6 rounded-2xl border border-white/[0.08]">
                <div className="flex items-center gap-2 mb-4">
                  <span className="icon-md rounded-lg bg-[#F5C542]/10 border border-[#F5C542]/30 text-[#F5C542] text-xs font-bold flex items-center justify-center">
                    2
                  </span>
                  <h2 className="text-sm sm:text-base font-bold text-white uppercase tracking-wider">
                    Seleccioná tu Barbero
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {staffList.map((staff) => (
                    <button
                      key={staff.id}
                      type="button"
                      onClick={() => setBarber(staff)}
                      aria-pressed={barber.id === staff.id}
                      className={`p-4 rounded-xl border transition-all flex items-center gap-3 text-left ${
                        barber.id === staff.id
                          ? 'bg-[#282110] border-[#F5C542] shadow-md'
                          : 'bg-[#08090B]/60 border-white/[0.06] hover:border-white/20'
                      }`}
                    >
                      <span>
                        <span className="block font-bold text-sm text-white">{staff.name}</span>
                        <span className="block text-[10px] text-gray-400 mt-0.5">{staff.role}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Date & Time Picker */}
            <section className="bg-[#111318] p-5 sm:p-6 rounded-2xl border border-white/[0.08]">
              <div className="flex items-center gap-2 mb-4">
                <span className="icon-md rounded-lg bg-[#F5C542]/10 border border-[#F5C542]/30 text-[#F5C542] text-xs font-bold flex items-center justify-center">
                  {canChooseBarber ? 3 : 2}
                </span>
                <h2 className="text-sm sm:text-base font-bold text-white uppercase tracking-wider">
                  Día y Horario
                </h2>
              </div>

              {/* Day Selection */}
              <div className="mb-4">
                <span className="text-xs font-semibold text-gray-300 block mb-2">Selecciona el día:</span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {dates.map((d) => (
                    <button
                      key={d.isoDate}
                      type="button"
                      onClick={() => setSelectedDateIso(d.isoDate)}
                      className={`min-h-11 p-2.5 rounded-xl text-xs font-medium border text-center transition-all ${
                        selectedDateIso === d.isoDate
                          ? 'bg-[#F5C542] text-[#08090B] border-[#F5C542] font-bold shadow-md'
                          : 'bg-[#08090B]/60 border-white/[0.06] text-gray-300 hover:border-white/20'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time Selection */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-gray-300">
                    Horarios {isLoadingSlots ? '(actualizando...)' : 'disponibles'}:
                  </span>
                  <div className="flex items-center gap-3 text-[10px] text-gray-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-white/30" /> Disponible
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#F5C542]" /> Elegido
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-red-400/70" /> Ocupado
                    </span>
                  </div>
                </div>
                {availabilityError && (
                  <p role="alert" className="text-xs text-red-300 mb-2">
                    {availabilityError}
                  </p>
                )}
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {times.map((t) => {
                    const isPast = isBarberSlotInPast(selectedDateIso, t);
                    const isBooked = isBarberSlotOccupied(t, selectedServiceDuration, occupiedSlots);
                    const disabled = isPast || isBooked;
                    return (
                      <button
                        key={t}
                        type="button"
                        disabled={disabled}
                        onClick={() => setSelectedTime(t)}
                        className={`min-h-11 py-2 px-2.5 rounded-xl text-xs font-medium border text-center transition-all flex flex-col items-center justify-center ${
                          isBooked
                            ? 'bg-red-950/20 border-red-500/20 text-gray-500 cursor-not-allowed'
                            : isPast
                            ? 'bg-white/[0.02] border-white/[0.04] text-gray-600 cursor-not-allowed'
                            : selectedTime === t
                            ? 'bg-[#F5C542] text-[#08090B] border-[#F5C542] font-bold shadow-md'
                            : 'bg-[#08090B]/60 border-white/[0.06] text-gray-300 hover:border-white/20'
                        }`}
                      >
                        <span className={disabled ? 'line-through' : ''}>{t} hs</span>
                        {isBooked && (
                          <span className="text-[9px] font-bold uppercase tracking-wider text-red-400">
                            Ocupado
                          </span>
                        )}
                        {!isBooked && isPast && (
                          <span className="text-[9px] font-semibold uppercase text-gray-600">
                            Pasado
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {!isLoadingSlots && !selectedTime && (
                  <p role="status" className="text-xs text-amber-300 mt-2">
                    No quedan horarios disponibles para este día. Seleccioná otro día para continuar.
                  </p>
                )}
              </div>
            </section>

            {/* Customer Details */}
            <section className="bg-[#111318] p-5 sm:p-6 rounded-2xl border border-white/[0.08]">
              <div className="flex items-center gap-2 mb-4">
                <span className="icon-md rounded-lg bg-[#F5C542]/10 border border-[#F5C542]/30 text-[#F5C542] text-xs font-bold flex items-center justify-center">
                  {canChooseBarber ? 4 : 3}
                </span>
                <h2 className="text-sm sm:text-base font-bold text-white uppercase tracking-wider">
                  Tus Datos de Contacto
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Nombre Completo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Lucas Martínez"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#08090B] border border-white/10 text-white text-xs focus:outline-none focus:border-[#F5C542]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="Ej: +54 9 11 4444-8888"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#08090B] border border-white/10 text-white text-xs focus:outline-none focus:border-[#F5C542]"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Preferencia de estilo o indicaciones (Opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ej: Mid fade con navaja / Perfilado de barba largo / Pelo largo arriba"
                  value={styleNotes}
                  onChange={(e) => setStyleNotes(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#08090B] border border-white/10 text-white text-xs focus:outline-none focus:border-[#F5C542]"
                />
              </div>
            </section>

          </div>

          {/* Right Column: Sticky Summary & WhatsApp Action (4-5 cols) */}
          <div className="lg:col-span-5 xl:col-span-4 sticky top-20">
            <div className="bg-[#111318] rounded-2xl border border-white/[0.08] p-6 shadow-2xl">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 pb-3 border-b border-white/[0.08]">
                Resumen del Turno
              </h3>

              <div className="space-y-3 text-xs mb-6">
                <div className="flex justify-between py-1 border-b border-white/[0.05]">
                  <span className="text-gray-400">Servicios:</span>
                  <span className="font-semibold text-white text-right">
                    {selectedServices.map((service) => service.name).join(', ') || 'Sin seleccionar'}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-white/[0.05]">
                  <span className="text-gray-400">Barbero:</span>
                  <span className="font-semibold text-white text-right">
                    {barber.name}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-white/[0.05]">
                  <span className="text-gray-400">Fecha y Hora:</span>
                  <span className="font-semibold text-[#F5C542] text-right">
                    {selectedDateLabel} {selectedTime ? `a las ${selectedTime} hs` : '(Sin horario)'}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-white/[0.05]">
                  <span className="text-gray-400">Duración estimada:</span>
                  <span className="text-gray-300 text-right">{selectedServiceDuration} minutos</span>
                </div>

                <div className="flex justify-between items-baseline pt-3">
                  <span className="text-sm font-bold text-gray-300">Total a Pagar en Local:</span>
                  <span className="text-xl font-extrabold text-[#F5C542]">
                    {formatPrice(selectedServicePrice)}
                  </span>
                </div>
              </div>

              {/* CONFIRMED ALERT */}
              {confirmedId && (
                <div className="mb-4 p-4 rounded-xl bg-[#F5C542]/10 border border-[#F5C542]/30 text-left">
                  <div className="flex items-center gap-2 text-[#F5C542] font-bold text-xs uppercase mb-1">
                    <CheckCircle2 className="icon-sm" />
                    <span>¡Turno #{confirmedId} registrado!</span>
                  </div>
                  <p className="text-[11px] text-gray-300 leading-relaxed">
                    Guardado en base de datos. Se abrió WhatsApp para que el barbero te confirme el sillón.
                  </p>
                </div>
              )}

              {isSupabaseConfigured && !confirmedId && (
                <div className="mb-4">
                  <TurnstileField
                    key={turnstileResetKey}
                    action="barberia"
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
                  ((!selectedTime || selectedServices.length === 0) && !confirmedWhatsAppUrl) ||
                  (isSupabaseConfigured && !turnstileToken && !confirmedWhatsAppUrl)
                }
                className="w-full py-4 px-6 rounded-xl bg-[#F5C542] hover:bg-[#e0b236] disabled:opacity-50 text-[#08090B] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2.5 transition-all shadow-xl active:scale-95 cursor-pointer"
              >
                <Phone className="icon-sm stroke-[2.2]" />
                <span>
                  {isSubmitting
                    ? 'Guardando turno...'
                    : confirmedId
                    ? 'Reabrir chat de WhatsApp'
                    : 'Confirmar Turno por WhatsApp'}
                </span>
                <ArrowRight className="icon-sm" />
              </button>

              <p className="text-[11px] text-gray-500 text-center mt-3 leading-relaxed">
                Se abrirá un chat directo de WhatsApp con los datos del turno para que el barbero te confirme el sillón.
              </p>

              <div className="mt-6 pt-5 border-t border-white/[0.08] space-y-2 text-[11px] text-gray-400">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#F5C542] shrink-0" />
                  <span>Abonás al terminar tu corte (Efectivo o Transferencia).</span>
                </div>
              </div>
            </div>
          </div>

        </div>
        )}
      </main>
      )}

      {/* Compact Footer */}
      <footer className="w-full bg-[#08090B] border-t border-white/[0.08] py-6 px-6 text-center text-xs text-gray-500">
        <p>Pakova Barber · Estilo, precisión y confianza. © {new Date().getFullYear()}</p>
      </footer>

    </div>
  );
}

