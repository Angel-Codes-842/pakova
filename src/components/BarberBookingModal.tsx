'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { X, Scissors, CheckCircle2, ChevronRight, Phone } from 'lucide-react';
import { BARBER_SERVICES, BARBER_STAFF } from '@/data/mockData';
import { BarberService, BarberStaff, BookingAppointment } from '@/types';
import { createWhatsAppUrl, formatPrice, PAKOVA_WHATSAPP_NUMBER } from '@/utils/whatsapp';
import { DEFAULT_SETTINGS, getStoredBarberServices } from '@/lib/adminStore';
import { loadBusinessSettings } from '@/lib/businessSettings';
import { SectionInProgressView } from '@/components/SectionInProgressView';
import { getBarberOccupiedSlots } from '@/lib/barberAvailability';
import {
  getBarberTimeSlots,
  getUpcomingBarberDates,
  isBarberSlotInPast,
  isBarberSlotOccupied,
  type BarberOccupiedSlot,
} from '@/utils/booking';
import {
  getActiveBarberServices,
  getActiveBarberStaff,
  getBarberBookingSettings,
  isSupabaseConfigured,
} from '@/lib/supabase';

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
  const [services, setServices] = useState<BarberService[]>([]);
  const [isServicesLoading, setIsServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState(false);
  const [selectedServices, setSelectedServices] = useState<BarberService[]>([BARBER_SERVICES[0]]);
  const [staffList, setStaffList] = useState<BarberStaff[]>(BARBER_STAFF);
  const [selectedStaff, setSelectedStaff] = useState<BarberStaff>(BARBER_STAFF[0]);
  const [allowStaffSelection, setAllowStaffSelection] = useState(false);
  const dates = useMemo(() => getUpcomingBarberDates(5), []);
  const times = useMemo(() => getBarberTimeSlots(), []);

  const [selectedDateIso, setSelectedDateIso] = useState<string>(() => dates[0]?.isoDate || '');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [occupiedSlots, setOccupiedSlots] = useState<BarberOccupiedSlot[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState<boolean>(false);
  const [clientName, setClientName] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string>('');
  const [confirmedBooking, setConfirmedBooking] = useState<BookingAppointment | null>(null);
  const [barberWhatsapp, setBarberWhatsapp] = useState<string>(PAKOVA_WHATSAPP_NUMBER);
  const [sectionEnabled, setSectionEnabled] = useState(true);
  const [disabledMessage, setDisabledMessage] = useState(DEFAULT_SETTINGS.barberDisabledMessage);

  useEffect(() => {
    if (!isOpen) return;
    void loadBusinessSettings().then((settings) => {
      if (settings.whatsappNumber) {
        setBarberWhatsapp(settings.whatsappNumber);
      }
      setSectionEnabled(settings.barberEnabled);
      setDisabledMessage(settings.barberDisabledMessage);
    });
  }, [isOpen]);

  const selectedDateLabel =
    dates.find((d) => d.isoDate === selectedDateIso)?.label ?? selectedDateIso;

  const selectedServicesPrice = selectedServices.reduce((total, service) => total + service.price, 0);
  const selectedServicesDuration = selectedServices.reduce(
    (total, service) => total + service.durationMinutes,
    0,
  );

  const isSlotUnavailable = useCallback(
    (time: string) =>
      isBarberSlotInPast(selectedDateIso, time) ||
      isBarberSlotOccupied(time, selectedServicesDuration, occupiedSlots),
    [occupiedSlots, selectedDateIso, selectedServicesDuration],
  );

  const showStaffSelection = allowStaffSelection && staffList.length > 1;
  const dateStep = showStaffSelection ? 3 : 2;
  const detailsStep = showStaffSelection ? 4 : 3;

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setIsServicesLoading(true);
    const loadServices = async () => {
      try {
        const loaded = isSupabaseConfigured
          ? await getActiveBarberServices()
          : getStoredBarberServices();
        if (!active) return;
        setServices(loaded);
        setSelectedServices((current) => {
          const retained = current
            .map((selected) => loaded.find((service) => service.id === selected.id))
            .filter((service): service is BarberService => service !== undefined);
          return retained.length > 0 ? retained : loaded.slice(0, 1);
        });
        setServicesError(false);
      } catch (error) {
        console.error('Error al cargar servicios de barbería:', error);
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

  useEffect(() => {
    if (!isOpen || !isSupabaseConfigured) return;

    void getActiveBarberStaff()
      .then((activeStaff) => {
        if (activeStaff.length > 0) {
          setStaffList(activeStaff);
          setSelectedStaff(activeStaff[0]);
        }
      })
      .catch((error) => console.error('Error al cargar barberos:', error));
    void getBarberBookingSettings()
      .then((settings) => setAllowStaffSelection(settings.allow_client_staff_selection))
      .catch((error) => console.error('Error al cargar ajustes de barbería:', error));
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !selectedDateIso || !selectedStaff?.id) return;
    let active = true;
    setIsLoadingSlots(true);
    void getBarberOccupiedSlots(selectedDateIso, selectedStaff.id)
      .then((slots) => {
        if (active) setOccupiedSlots(slots);
      })
      .catch((error) => {
        console.error('Error al cargar disponibilidad en modal:', error);
        if (active) setOccupiedSlots([]);
      })
      .finally(() => {
        if (active) setIsLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, selectedDateIso, selectedStaff?.id]);

  useEffect(() => {
    if (selectedTime && !isSlotUnavailable(selectedTime)) return;
    const firstAvailable = times.find((t) => !isSlotUnavailable(t)) ?? '';
    setSelectedTime(firstAvailable);
  }, [isSlotUnavailable, selectedTime, times]);

  if (!isOpen) return null;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedServices.length === 0 || !selectedTime || !clientName || !clientPhone) return;

    const newBooking: BookingAppointment = {
      id: 'PAK-B-' + Math.floor(1000 + Math.random() * 9000),
      serviceType: 'barberia',
      serviceName: selectedServices.map((service) => service.name).join(', '),
      staffName: selectedStaff.name,
      clientName,
      clientPhone,
      date: selectedDateLabel,
      time: selectedTime,
      price: selectedServicesPrice,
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
          {!sectionEnabled ? (
            <SectionInProgressView
              section="barberia"
              message={disabledMessage}
              whatsappNumber={barberWhatsapp}
              compact
              onClose={handleReset}
            />
          ) : confirmedBooking ? (
            /* Confirmation View */
            <div className="flex flex-col items-center text-center py-6">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mb-4 animate-bounce">
                <CheckCircle2 className="icon-lg" />
              </div>
              <h4 className="text-2xl font-bold text-white mb-2">¡Turno Agendado con Éxito!</h4>
              <p className="text-sm text-gray-400 max-w-md mb-6">
                Te esperamos en <strong className="text-white">Pakova Barber</strong>. Te hemos reservado el sillón y preparado tu lugar exclusivo.
              </p>

              <div className="w-full max-w-md p-4 rounded-2xl bg-black/40 border border-white/10 text-left space-y-2 text-xs mb-6">
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-gray-400">Código de Turno:</span>
                  <span className="font-mono font-bold text-amber-400">{confirmedBooking.id}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-gray-400">Servicios:</span>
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
                  <span className="font-bold text-white text-sm">{formatPrice(confirmedBooking.price)}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
                <a
                  href={createWhatsAppUrl(
                    `Hola Pakova! Acabo de agendar mi turno ${confirmedBooking.id} para ${confirmedBooking.serviceName} el ${confirmedBooking.date} a las ${confirmedBooking.time} hs.`,
                    barberWhatsapp,
                  )}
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
          ) : isServicesLoading ? (
            <p className="py-12 text-center text-sm text-gray-400">Cargando servicios de barbería...</p>
          ) : servicesError ? (
            <p role="alert" className="py-12 text-center text-sm text-red-300">No se pudieron cargar los servicios. Intenta actualizar.</p>
          ) : services.length === 0 ? (
            <div role="status" className="py-12 text-center">
              <h4 className="text-base font-bold text-white">Por ahora no hay servicios disponibles</h4>
              <p className="mt-2 text-sm text-gray-400">Vuelve pronto para reservar en Pakova Barber.</p>
            </div>
          ) : (
            <>
              {/* Stepper Progress */}
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/5 text-xs">
                <button
                  onClick={() => setStep(1)}
                  className={`font-semibold ${step >= 1 ? 'text-amber-400' : 'text-gray-500'}`}
                >
                  1. Servicios
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
                {showStaffSelection && (
                  <>
                    <button
                      onClick={() => setStep(2)}
                      className={`font-semibold ${step >= 2 ? 'text-amber-400' : 'text-gray-500'}`}
                    >
                      2. Barbero
                    </button>
                    <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
                  </>
                )}
                <button
                  onClick={() => setStep(dateStep)}
                  className={`font-semibold ${step >= dateStep ? 'text-amber-400' : 'text-gray-500'}`}
                >
                  {showStaffSelection ? '3' : '2'}. Horario
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
                <button
                  onClick={() => setStep(detailsStep)}
                  className={`font-semibold ${step >= detailsStep ? 'text-amber-400' : 'text-gray-500'}`}
                >
                  {showStaffSelection ? '4' : '3'}. Tus Datos
                </button>
              </div>

              {/* Step 1: Select Service */}
              {step === 1 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-gray-200">Elegí hasta 10 servicios de barbería:</h4>
                  <div className="space-y-2.5">
                    {services.map((srv) => (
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
                        className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                          selectedServices.some((service) => service.id === srv.id)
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
                            {formatPrice(srv.price)}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="pt-4 flex justify-end">
                    <button
                      onClick={() => selectedServices.length > 0 && setStep(2)}
                      disabled={selectedServices.length === 0}
                      className="px-6 py-2.5 rounded-xl bg-amber-400 text-black font-bold text-xs uppercase tracking-wider hover:bg-amber-300 transition-all shadow-md shadow-amber-500/20"
                    >
                      Continuar con {selectedServices.length} servicio(s)
                    </button>
                  </div>
                </div>
              )}

              {showStaffSelection && step === 2 && (
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold text-gray-200">Elige tu barbero:</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {staffList.map((staff) => (
                      <button
                        key={staff.id}
                        type="button"
                        onClick={() => setSelectedStaff(staff)}
                        aria-pressed={selectedStaff.id === staff.id}
                        className={`p-4 rounded-2xl border transition-all flex items-center gap-3 text-left ${
                          selectedStaff.id === staff.id
                            ? 'bg-amber-500/10 border-amber-500/80'
                            : 'bg-white/[0.02] border-white/5 hover:border-white/20'
                        }`}
                      >
                        <span>
                          <span className="block font-bold text-sm text-white">{staff.name}</span>
                          <span className="block text-[11px] text-gray-400">{staff.role}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="pt-4 flex justify-between">
                    <button
                      onClick={() => setStep(1)}
                      className="px-4 py-2 text-xs text-gray-400 hover:text-white"
                    >
                      Atrás
                    </button>
                    <button
                      onClick={() => setStep(3)}
                      className="px-6 py-2.5 rounded-xl bg-amber-400 text-black font-bold text-xs uppercase tracking-wider"
                    >
                      Continuar a Fecha & Hora
                    </button>
                  </div>
                </div>
              )}

              {/* Date & Time */}
              {step === dateStep && (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-200 mb-2.5">1. Selecciona el Día:</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {dates.map((d) => (
                        <button
                          key={d.isoDate}
                          type="button"
                          onClick={() => setSelectedDateIso(d.isoDate)}
                          className={`p-2.5 rounded-xl text-xs font-semibold border transition-all text-center ${
                            selectedDateIso === d.isoDate
                              ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/30 font-bold'
                              : 'bg-white/[0.02] border-white/10 text-gray-300 hover:border-white/30'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-gray-200 mb-2.5">
                      2. Selecciona el Horario {isLoadingSlots ? '(verificando...)' : 'Disponible'}:
                    </h4>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {times.map((t) => {
                        const isPast = isBarberSlotInPast(selectedDateIso, t);
                        const isBooked = isBarberSlotOccupied(t, selectedServicesDuration, occupiedSlots);
                        const disabled = isPast || isBooked;
                        return (
                          <button
                            key={t}
                            type="button"
                            disabled={disabled}
                            onClick={() => setSelectedTime(t)}
                            className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all text-center flex flex-col items-center justify-center ${
                              isBooked
                                ? 'bg-red-950/20 border-red-500/20 text-gray-500 cursor-not-allowed'
                                : isPast
                                ? 'bg-white/[0.02] border-white/5 text-gray-600 cursor-not-allowed'
                                : selectedTime === t
                                ? 'bg-amber-500 text-black border-amber-400 font-bold shadow-md shadow-amber-500/30'
                                : 'bg-white/[0.02] border-white/10 text-gray-300 hover:border-white/30'
                            }`}
                          >
                            <span className={disabled ? 'line-through' : ''}>{t} hs</span>
                            {isBooked && (
                              <span className="text-[9px] font-bold uppercase text-red-400">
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
                  </div>

                  <div className="pt-4 flex justify-between">
                    <button
                      onClick={() => setStep(showStaffSelection ? 2 : 1)}
                      className="px-4 py-2 text-xs text-gray-400 hover:text-white"
                    >
                      Atrás
                    </button>
                    <button
                      disabled={!selectedTime}
                      onClick={() => setStep(detailsStep)}
                      className="px-6 py-2.5 rounded-xl bg-amber-400 disabled:opacity-50 text-black font-bold text-xs uppercase tracking-wider hover:bg-amber-300 transition-all shadow-md shadow-amber-500/20"
                    >
                      Continuar a Tus Datos
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Contact details & confirmation */}
              {step === detailsStep && (
                <form onSubmit={handleConfirm} className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
                    Resumen: <strong>{selectedServices.map((service) => service.name).join(', ')}</strong> con <strong>{selectedStaff.name}</strong> el <strong>{selectedDateLabel} a las {selectedTime} hs</strong> · {selectedServicesDuration} min · {formatPrice(selectedServicesPrice)}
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
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Teléfono / WhatsApp *</label>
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
                      onClick={() => setStep(dateStep)}
                      className="px-4 py-2 text-xs text-gray-400 hover:text-white"
                    >
                      Atrás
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

