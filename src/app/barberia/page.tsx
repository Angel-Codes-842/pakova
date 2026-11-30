'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  Scissors,
  User,
  Clock,
  Sparkles,
  Phone,
  CheckCircle2,
  ArrowRight,
  Star,
} from 'lucide-react';
import { BARBER_SERVICES, BARBER_STAFF } from '@/data/mockData';
import { BarberService, BarberStaff } from '@/types';
import { createWhatsAppUrl, formatPrice } from '@/utils/whatsapp';
import {
  getStoredBarberServices,
  getStoredBarberStaff,
  saveBarberAppointment,
} from '@/lib/adminStore';

export default function BarberiaPage() {
  const [services, setServices] = useState<BarberService[]>(BARBER_SERVICES);
  const [staffList, setStaffList] = useState<BarberStaff[]>(BARBER_STAFF);

  const [selectedService, setSelectedService] = useState<BarberService>(BARBER_SERVICES[0]);
  const [selectedStaff, setSelectedStaff] = useState<BarberStaff | null>(BARBER_STAFF[0]);

  useEffect(() => {
    const loadedServices = getStoredBarberServices();
    const loadedStaff = getStoredBarberStaff();
    if (loadedServices && loadedServices.length > 0) {
      setServices(loadedServices);
      setSelectedService(loadedServices[0]);
    }
    if (loadedStaff && loadedStaff.length > 0) {
      setStaffList(loadedStaff);
      setSelectedStaff(loadedStaff[0]);
    }
  }, []);
  const [selectedDate, setSelectedDate] = useState<string>(
    'Hoy, ' + new Date().toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' })
  );
  const [selectedTime, setSelectedTime] = useState<string>('16:00');
  
  // Client details
  const [clientName, setClientName] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string>('');
  const [styleNotes, setStyleNotes] = useState<string>('');

  const dates = [
    { label: 'Hoy', value: 'Hoy, ' + new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) },
    { label: 'MaÃ±ana', value: 'MaÃ±ana, 28 Oct' },
    { label: 'Jueves', value: 'Jueves, 29 Oct' },
    { label: 'Viernes', value: 'Viernes, 30 Oct' },
    { label: 'SÃ¡bado', value: 'SÃ¡bado, 31 Oct' },
  ];

  const times = ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:15', '18:30', '19:45'];

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedId, setConfirmedId] = useState<string | null>(null);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !clientPhone.trim()) {
      alert('Por favor ingresa tu Nombre y TelÃ©fono antes de confirmar por WhatsApp.');
      return;
    }

    setIsSubmitting(true);
    const appointmentId = `PAK-B-${Math.floor(1000 + Math.random() * 9000)}`;
    const today = new Date().toISOString().split('T')[0];

    try {
      saveBarberAppointment({
        id: appointmentId,
        client_name: clientName.trim(),
        client_phone: clientPhone.trim(),
        service_id: selectedService.id,
        staff_id: selectedStaff?.id || 'staff-1',
        appointment_date: today,
        appointment_time: selectedTime,
        price: selectedService.price,
        status: 'pendiente',
        notes: `${selectedDate} | Barbero: ${selectedStaff?.name || 'Cualquiera'} | ${styleNotes.trim() || 'Sin notas'}`,
        created_at: new Date().toISOString(),
      });

      setConfirmedId(appointmentId);

      const whatsappMessage = `
*NUEVO TURNO â€” PAKOVA BARBER* ðŸ’ˆâœ‚ï¸
â€¢ *ID Turno:* #${appointmentId}
-----------------------------------------
â€¢ *Cliente:* ${clientName.trim()}
â€¢ *TelÃ©fono:* ${clientPhone.trim()}
â€¢ *Servicio:* ${selectedService.name} (${selectedService.durationMinutes} min)
â€¢ *Barbero:* ${selectedStaff ? selectedStaff.name : 'Primer barbero disponible'}

â€¢ *Fecha:* ${selectedDate}
â€¢ *Horario:* ${selectedTime} hs

â€¢ *PRECIO:* ${formatPrice(selectedService.price)}
${styleNotes.trim() ? `â€¢ *Estilo / Notas:* ${styleNotes.trim()}\n` : ''}-----------------------------------------
_Hola! Acabo de registrar el turno #${appointmentId} en la web de Pakova Barber y quiero confirmar el sillÃ³n._
`.trim();

      const url = createWhatsAppUrl(whatsappMessage);
      window.open(url, '_blank');
    } catch (err) {
      console.error('Error al registrar turno de barberÃ­a:', err);
      alert('Hubo un inconveniente al registrar el turno, por favor intente nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#08090B] text-[#F5F5F5] flex flex-col selection:bg-[#F5C542] selection:text-black">
      
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#08090B]/95 backdrop-blur-md border-b border-white/[0.08] px-6 lg:px-12 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs font-semibold text-[#A6A8AD] hover:text-white transition-colors group"
          >
            <ArrowLeft className="icon-sm transition-transform group-hover:-translate-x-1" />
            <span>Volver a Pakova</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#F5C542]" />
            <span className="text-sm font-bold tracking-wider text-white uppercase">
              Pakova Barber
            </span>
          </div>

          <a
            href="https://www.instagram.com/pakova_barber/"
            target="_blank"
            rel="noreferrer"
            className="text-xs text-gray-400 hover:text-[#F5C542] transition-colors hidden sm:block"
          >
            Instagram Oficial â†—
          </a>
        </div>
      </header>

      {/* Hero Header Banner */}
      <section className="relative w-full py-12 lg:py-16 px-6 border-b border-white/[0.08] overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30"
          style={{
            backgroundImage: `url('/images/photo-barber.jpg')`,
            backgroundPosition: 'center 20%',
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
            Turnero de BarberÃ­a & Grooming
          </span>

          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight uppercase mb-2">
            Estilo, precisiÃ³n y confianza
          </h1>

          <p className="text-xs sm:text-sm text-[#A6A8AD] max-w-lg leading-relaxed">
            Sillones de cuero premium, toallas calientes y los mejores barberos. ReservÃ¡ tu turno y recibÃ­ la confirmaciÃ³n directa por WhatsApp.
          </p>
        </div>
      </section>

      {/* Main Booking Form */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12">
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
                  ElegÃ­ tu Servicio
                </h2>
              </div>

              <div className="space-y-3">
                {services.map((srv) => {
                  const isSelected = selectedService.id === srv.id;
                  return (
                    <div
                      key={srv.id}
                      onClick={() => setSelectedService(srv)}
                      className={`p-4 sm:p-5 rounded-xl border transition-all cursor-pointer ${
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
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Select Staff / Barber */}
            <section className="bg-[#111318] p-5 sm:p-6 rounded-2xl border border-white/[0.08]">
              <div className="flex items-center gap-2 mb-4">
                <span className="icon-md rounded-lg bg-[#F5C542]/10 border border-[#F5C542]/30 text-[#F5C542] text-xs font-bold flex items-center justify-center">
                  2
                </span>
                <h2 className="text-sm sm:text-base font-bold text-white uppercase tracking-wider">
                  SeleccionÃ¡ tu Barbero
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {staffList.map((staff) => {
                  const isSelected = selectedStaff?.id === staff.id;
                  return (
                    <div
                      key={staff.id}
                      onClick={() => setSelectedStaff(staff)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col items-center text-center ${
                        isSelected
                          ? 'bg-[#282110] border-[#F5C542] shadow-md'
                          : 'bg-[#08090B]/60 border-white/[0.06] hover:border-white/20'
                      }`}
                    >
                      <img
                        src={staff.avatar}
                        alt={staff.name}
                        className="w-16 h-16 rounded-full object-cover border-2 border-white/10 mb-2.5"
                      />
                      <h4 className="font-bold text-xs sm:text-sm text-white">{staff.name}</h4>
                      <p className="text-[10px] text-gray-400 mt-0.5 leading-snug">{staff.role}</p>
                      <span className="text-[10px] font-semibold text-[#F5C542] mt-2 flex items-center gap-1">
                        <Star className="icon-sm fill-current" /> {staff.rating}
                      </span>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setSelectedStaff(null)}
                className={`w-full mt-3 p-3 rounded-xl border text-center text-xs font-semibold transition-all ${
                  selectedStaff === null
                    ? 'bg-[#282110] border-[#F5C542] text-[#F5C542]'
                    : 'bg-[#08090B]/40 border-white/[0.06] text-gray-400 hover:text-white'
                }`}
              >
                Cualquier barbero disponible (Turno mÃ¡s rÃ¡pido)
              </button>
            </section>

            {/* Step 3: Date & Time Picker */}
            <section className="bg-[#111318] p-5 sm:p-6 rounded-2xl border border-white/[0.08]">
              <div className="flex items-center gap-2 mb-4">
                <span className="icon-md rounded-lg bg-[#F5C542]/10 border border-[#F5C542]/30 text-[#F5C542] text-xs font-bold flex items-center justify-center">
                  3
                </span>
                <h2 className="text-sm sm:text-base font-bold text-white uppercase tracking-wider">
                  DÃ­a y Horario
                </h2>
              </div>

              {/* Day Selection */}
              <div className="mb-4">
                <span className="text-xs font-semibold text-gray-300 block mb-2">Selecciona el dÃ­a:</span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {dates.map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setSelectedDate(d.value)}
                      className={`p-2.5 rounded-xl text-xs font-medium border text-center transition-all ${
                        selectedDate === d.value
                          ? 'bg-[#F5C542] text-[#08090B] border-[#F5C542] font-bold shadow-md'
                          : 'bg-[#08090B]/60 border-white/[0.06] text-gray-300 hover:border-white/20'
                      }`}
                    >
                      {d.value}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time Selection */}
              <div>
                <span className="text-xs font-semibold text-gray-300 block mb-2">Horarios disponibles:</span>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {times.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setSelectedTime(t)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-medium border text-center transition-all ${
                        selectedTime === t
                          ? 'bg-[#F5C542] text-[#08090B] border-[#F5C542] font-bold shadow-md'
                          : 'bg-[#08090B]/60 border-white/[0.06] text-gray-300 hover:border-white/20'
                      }`}
                    >
                      {t} hs
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Step 4: Customer Details */}
            <section className="bg-[#111318] p-5 sm:p-6 rounded-2xl border border-white/[0.08]">
              <div className="flex items-center gap-2 mb-4">
                <span className="icon-md rounded-lg bg-[#F5C542]/10 border border-[#F5C542]/30 text-[#F5C542] text-xs font-bold flex items-center justify-center">
                  4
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
                    placeholder="Ej: Lucas MartÃ­nez"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#08090B] border border-white/10 text-white text-xs focus:outline-none focus:border-[#F5C542]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    TelÃ©fono / WhatsApp *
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
                  <span className="text-gray-400">Servicio:</span>
                  <span className="font-semibold text-white text-right">
                    {selectedService.name}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-white/[0.05]">
                  <span className="text-gray-400">Barbero:</span>
                  <span className="font-semibold text-white text-right">
                    {selectedStaff ? selectedStaff.name : 'Primer disponible'}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-white/[0.05]">
                  <span className="text-gray-400">Fecha y Hora:</span>
                  <span className="font-semibold text-[#F5C542] text-right">
                    {selectedDate} a las {selectedTime} hs
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-white/[0.05]">
                  <span className="text-gray-400">DuraciÃ³n estimada:</span>
                  <span className="text-gray-300 text-right">{selectedService.durationMinutes} minutos</span>
                </div>

                <div className="flex justify-between items-baseline pt-3">
                  <span className="text-sm font-bold text-gray-300">Total a Pagar en Local:</span>
                  <span className="text-xl font-extrabold text-[#F5C542]">
                    {formatPrice(selectedService.price)}
                  </span>
                </div>
              </div>

              {/* CONFIRMED ALERT */}
              {confirmedId && (
                <div className="mb-4 p-4 rounded-xl bg-[#F5C542]/10 border border-[#F5C542]/30 text-left">
                  <div className="flex items-center gap-2 text-[#F5C542] font-bold text-xs uppercase mb-1">
                    <CheckCircle2 className="icon-sm" />
                    <span>Â¡Turno #{confirmedId} registrado!</span>
                  </div>
                  <p className="text-[11px] text-gray-300 leading-relaxed">
                    Guardado en base de datos. Se abriÃ³ WhatsApp para que el barbero te confirme el sillÃ³n.
                  </p>
                </div>
              )}

              {/* WHATSAPP CTA BUTTON */}
              <button
                type="button"
                onClick={handleBookingSubmit}
                disabled={isSubmitting}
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
                Se abrirÃ¡ un chat directo de WhatsApp con los datos del turno para que el barbero te confirme el sillÃ³n.
              </p>

              <div className="mt-6 pt-5 border-t border-white/[0.08] space-y-2 text-[11px] text-gray-400">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#F5C542] shrink-0" />
                  <span>AbonÃ¡s al terminar tu corte (Efectivo o Transferencia).</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#F5C542] shrink-0" />
                  <span>Incluye cafÃ© de especialidad o bebida de cortesÃ­a.</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Compact Footer */}
      <footer className="w-full bg-[#08090B] border-t border-white/[0.08] py-6 px-6 text-center text-xs text-gray-500">
        <p>Pakova Barber Â· Estilo, precisiÃ³n y confianza. Â© {new Date().getFullYear()}</p>
      </footer>

    </div>
  );
}

