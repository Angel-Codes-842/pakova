'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Car,
  Scissors,
  ShoppingBag,
  RefreshCw,
  Phone,
  CheckCircle2,
  AlertCircle,
  Database,
  ExternalLink,
  ChevronDown,
  Search,
  Filter,
} from 'lucide-react';
import {
  isSupabaseConfigured,
  getCarwashAppointments,
  getBarberAppointments,
  getShopOrders,
  updateCarwashStatus,
  updateBarberStatus,
  updateShopOrderStatus,
  CarwashAppointmentRecord,
  BarberAppointmentRecord,
  ShopOrderRecord,
} from '@/lib/supabase';
import { formatPrice } from '@/utils/whatsapp';

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<'carwash' | 'barber' | 'tienda' | 'config'>('carwash');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Data states
  const [carwashData, setCarwashData] = useState<CarwashAppointmentRecord[]>([]);
  const [barberData, setBarberData] = useState<BarberAppointmentRecord[]>([]);
  const [shopData, setShopData] = useState<ShopOrderRecord[]>([]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [cw, bb, sh] = await Promise.all([
        getCarwashAppointments(),
        getBarberAppointments(),
        getShopOrders(),
      ]);
      setCarwashData(cw);
      setBarberData(bb);
      setShopData(sh);
    } catch (err) {
      console.error('Error cargando datos de Supabase:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Update handlers
  const handleCarwashStatusChange = async (id: string, newStatus: CarwashAppointmentRecord['status']) => {
    await updateCarwashStatus(id, newStatus);
    setCarwashData((prev) => prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item)));
  };

  const handleBarberStatusChange = async (id: string, newStatus: BarberAppointmentRecord['status']) => {
    await updateBarberStatus(id, newStatus);
    setBarberData((prev) => prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item)));
  };

  const handleShopStatusChange = async (id: string, newStatus: ShopOrderRecord['status']) => {
    await updateShopOrderStatus(id, newStatus);
    setShopData((prev) => prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item)));
  };

  // Metrics
  const totalRevenue =
    carwashData.reduce((acc, c) => acc + (c.status !== 'cancelado' ? Number(c.total_price) : 0), 0) +
    barberData.reduce((acc, b) => acc + (b.status !== 'cancelado' ? Number(b.price) : 0), 0) +
    shopData.reduce((acc, s) => acc + (s.status !== 'cancelado' ? Number(s.total) : 0), 0);

  const pendingCount =
    carwashData.filter((c) => c.status === 'pendiente').length +
    barberData.filter((b) => b.status === 'pendiente').length +
    shopData.filter((s) => s.status === 'pendiente').length;

  return (
    <div className="min-h-screen bg-[#08090B] text-[#F5F5F5] flex flex-col selection:bg-[#20BFFF] selection:text-black">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-[#08090B]/95 backdrop-blur-md border-b border-white/[0.08] px-6 lg:px-12 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2 text-xs font-semibold text-[#A6A8AD] hover:text-white transition-colors group"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
              <span>Volver a Pakova</span>
            </Link>
            <span className="text-white/20">|</span>
            <div className="flex items-center gap-2">
              <span className="text-base font-black tracking-wider text-white uppercase">
                Pakova Back-Office
              </span>
            </div>
          </div>

          {/* Connection Status Indicator */}
          <div className="flex items-center gap-3">
            {isSupabaseConfigured ? (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Supabase Conectado</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span>Modo Local / Demo</span>
              </div>
            )}

            <button
              onClick={loadAllData}
              disabled={loading}
              className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-gray-300 hover:text-white transition-all disabled:opacity-50"
              title="Recargar datos"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-12 py-8 space-y-8">
        
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08] relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs uppercase tracking-wider text-gray-400 font-bold">
                Turnos Car Wash
              </span>
              <Car className="w-4 h-4 text-[#20BFFF]" />
            </div>
            <div className="text-2xl font-black text-white">{carwashData.length}</div>
            <div className="text-[11px] text-gray-500 mt-1">
              {carwashData.filter((c) => c.status === 'confirmado').length} confirmados
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08] relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs uppercase tracking-wider text-gray-400 font-bold">
                Turnos Barbería
              </span>
              <Scissors className="w-4 h-4 text-[#F5C542]" />
            </div>
            <div className="text-2xl font-black text-white">{barberData.length}</div>
            <div className="text-[11px] text-gray-500 mt-1">
              {barberData.filter((b) => b.status === 'confirmado').length} confirmados
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08] relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs uppercase tracking-wider text-gray-400 font-bold">
                Pedidos Tienda
              </span>
              <ShoppingBag className="w-4 h-4 text-[#E32636]" />
            </div>
            <div className="text-2xl font-black text-white">{shopData.length}</div>
            <div className="text-[11px] text-gray-500 mt-1">
              {shopData.filter((s) => s.delivery_type === 'envio').length} con entrega a domicilio
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08] relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs uppercase tracking-wider text-gray-400 font-bold">
                Facturación Estimada
              </span>
              <span className="text-xs text-emerald-400 font-bold">Total</span>
            </div>
            <div className="text-2xl font-black text-white">{formatPrice(totalRevenue)}</div>
            <div className="text-[11px] text-amber-400 mt-1">
              {pendingCount} registros pendientes de atención
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4 flex-wrap gap-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setActiveTab('carwash')}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 ${
                activeTab === 'carwash'
                  ? 'bg-[#20BFFF] text-[#08090B]'
                  : 'bg-white/[0.04] text-gray-400 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              <Car className="w-3.5 h-3.5" />
              <span>Pakova Car Wash ({carwashData.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('barber')}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 ${
                activeTab === 'barber'
                  ? 'bg-[#F5C542] text-[#08090B]'
                  : 'bg-white/[0.04] text-gray-400 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Pakova Barber ({barberData.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('tienda')}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 ${
                activeTab === 'tienda'
                  ? 'bg-[#E32636] text-white'
                  : 'bg-white/[0.04] text-gray-400 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Telephone Shop ({shopData.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('config')}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 ${
                activeTab === 'config'
                  ? 'bg-white text-black'
                  : 'bg-white/[0.04] text-gray-400 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Configuración Supabase</span>
            </button>
          </div>

          {activeTab !== 'config' && (
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por cliente o teléfono..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#111318] border border-white/10 text-white text-xs placeholder:text-gray-500 focus:outline-none focus:border-[#20BFFF]"
              />
            </div>
          )}
        </div>

        {/* TAB 1: CAR WASH */}
        {activeTab === 'carwash' && (
          <div className="space-y-4">
            {carwashData
              .filter(
                (item) =>
                  item.client_name.toLowerCase().includes(search.toLowerCase()) ||
                  item.client_phone.includes(search) ||
                  item.vehicle_model.toLowerCase().includes(search.toLowerCase()) ||
                  item.id.toLowerCase().includes(search.toLowerCase())
              )
              .map((apt) => (
                <div
                  key={apt.id}
                  className="p-5 sm:p-6 rounded-2xl bg-[#111318] border border-white/[0.08] hover:border-white/20 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                >
                  <div className="space-y-3 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#20BFFF] px-2.5 py-1 rounded-lg bg-[#20BFFF]/10 border border-[#20BFFF]/30">
                        #{apt.id}
                      </span>
                      <span className="text-xs text-gray-400 font-medium">
                        Fecha: <strong className="text-white">{apt.appointment_date}</strong> a las{' '}
                        <strong className="text-white">{apt.appointment_time} hs</strong>
                      </span>
                      <span className="text-xs text-gray-400">·</span>
                      <span className="text-xs text-gray-400 uppercase font-semibold">
                        Vehículo: {apt.vehicle_type_id}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                      <div>
                        <div className="text-gray-500 font-medium">Cliente & Teléfono:</div>
                        <div className="font-bold text-white text-sm">{apt.client_name}</div>
                        <div className="text-gray-400">{apt.client_phone}</div>
                      </div>

                      <div>
                        <div className="text-gray-500 font-medium">Auto & Patente:</div>
                        <div className="font-bold text-white text-sm">{apt.vehicle_model}</div>
                        <div className="text-gray-400 font-mono">{apt.vehicle_plate}</div>
                      </div>

                      <div>
                        <div className="text-gray-500 font-medium">Servicio & Total:</div>
                        <div className="font-bold text-[#20BFFF] text-sm">
                          {formatPrice(Number(apt.total_price))}
                        </div>
                        <div className="text-gray-400">
                          {apt.include_engine && '• Con Motor'} {apt.include_scent && '• Con Aroma'}
                        </div>
                      </div>
                    </div>

                    {apt.notes && (
                      <p className="text-xs text-gray-400 bg-black/30 p-2.5 rounded-xl border border-white/[0.04]">
                        Notas: {apt.notes}
                      </p>
                    )}
                  </div>

                  {/* Actions & Status Dropdown */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 min-w-[200px]">
                    <div className="w-full">
                      <label className="text-[10px] uppercase font-bold text-gray-500 mb-1 block">
                        Estado del Turno
                      </label>
                      <select
                        value={apt.status}
                        onChange={(e) =>
                          handleCarwashStatusChange(apt.id, e.target.value as CarwashAppointmentRecord['status'])
                        }
                        className={`w-full px-3 py-2 rounded-xl text-xs font-bold border uppercase tracking-wider focus:outline-none ${
                          apt.status === 'confirmado'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : apt.status === 'en_lavado'
                            ? 'bg-sky-500/10 text-sky-400 border-sky-500/30'
                            : apt.status === 'listo'
                            ? 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                            : apt.status === 'completado'
                            ? 'bg-gray-500/10 text-gray-400 border-gray-500/30'
                            : apt.status === 'cancelado'
                            ? 'bg-red-500/10 text-red-400 border-red-500/30'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        <option value="pendiente" className="bg-[#111318] text-white">Pendiente</option>
                        <option value="confirmado" className="bg-[#111318] text-white">Confirmado</option>
                        <option value="en_lavado" className="bg-[#111318] text-white">En Lavado</option>
                        <option value="listo" className="bg-[#111318] text-white">Listo para retirar</option>
                        <option value="completado" className="bg-[#111318] text-white">Completado</option>
                        <option value="cancelado" className="bg-[#111318] text-white">Cancelado</option>
                      </select>
                    </div>

                    <a
                      href={`https://wa.me/${apt.client_phone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                        `Hola ${apt.client_name}, te escribimos de Pakova Car Wash acerca de tu reserva #${apt.id}...`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-[#20BFFF] hover:text-[#08090B] text-gray-300 font-semibold text-xs flex items-center justify-center gap-2 transition-all border border-white/10"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>WhatsApp Cliente</span>
                    </a>
                  </div>
                </div>
              ))}

            {carwashData.length === 0 && (
              <div className="text-center py-12 text-gray-500 text-sm">
                No hay turnos registrados en Pakova Car Wash.
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PAKOVA BARBER */}
        {activeTab === 'barber' && (
          <div className="space-y-4">
            {barberData
              .filter(
                (item) =>
                  item.client_name.toLowerCase().includes(search.toLowerCase()) ||
                  item.client_phone.includes(search) ||
                  item.id.toLowerCase().includes(search.toLowerCase())
              )
              .map((apt) => (
                <div
                  key={apt.id}
                  className="p-5 sm:p-6 rounded-2xl bg-[#111318] border border-white/[0.08] hover:border-white/20 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                >
                  <div className="space-y-3 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#F5C542] px-2.5 py-1 rounded-lg bg-[#F5C542]/10 border border-[#F5C542]/30">
                        #{apt.id}
                      </span>
                      <span className="text-xs text-gray-400 font-medium">
                        Fecha: <strong className="text-white">{apt.appointment_date}</strong> a las{' '}
                        <strong className="text-white">{apt.appointment_time} hs</strong>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                      <div>
                        <div className="text-gray-500 font-medium">Cliente & Teléfono:</div>
                        <div className="font-bold text-white text-sm">{apt.client_name}</div>
                        <div className="text-gray-400">{apt.client_phone}</div>
                      </div>

                      <div>
                        <div className="text-gray-500 font-medium">Barbero Solicitado:</div>
                        <div className="font-bold text-white text-sm">{apt.staff_id || 'No especificado'}</div>
                        <div className="text-gray-400">Servicio ID: {apt.service_id}</div>
                      </div>

                      <div>
                        <div className="text-gray-500 font-medium">Total a Cobrar:</div>
                        <div className="font-bold text-[#F5C542] text-sm">
                          {formatPrice(Number(apt.price))}
                        </div>
                      </div>
                    </div>

                    {apt.notes && (
                      <p className="text-xs text-gray-400 bg-black/30 p-2.5 rounded-xl border border-white/[0.04]">
                        Notas: {apt.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 min-w-[200px]">
                    <div className="w-full">
                      <label className="text-[10px] uppercase font-bold text-gray-500 mb-1 block">
                        Estado del Turno
                      </label>
                      <select
                        value={apt.status}
                        onChange={(e) =>
                          handleBarberStatusChange(apt.id, e.target.value as BarberAppointmentRecord['status'])
                        }
                        className={`w-full px-3 py-2 rounded-xl text-xs font-bold border uppercase tracking-wider focus:outline-none ${
                          apt.status === 'confirmado'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : apt.status === 'en_atencion'
                            ? 'bg-sky-500/10 text-sky-400 border-sky-500/30'
                            : apt.status === 'completado'
                            ? 'bg-gray-500/10 text-gray-400 border-gray-500/30'
                            : apt.status === 'cancelado'
                            ? 'bg-red-500/10 text-red-400 border-red-500/30'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        <option value="pendiente" className="bg-[#111318] text-white">Pendiente</option>
                        <option value="confirmado" className="bg-[#111318] text-white">Confirmado</option>
                        <option value="en_atencion" className="bg-[#111318] text-white">En Atención</option>
                        <option value="completado" className="bg-[#111318] text-white">Completado</option>
                        <option value="cancelado" className="bg-[#111318] text-white">Cancelado</option>
                      </select>
                    </div>

                    <a
                      href={`https://wa.me/${apt.client_phone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                        `Hola ${apt.client_name}, te escribimos de Pakova Barber acerca de tu turno #${apt.id}...`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-[#F5C542] hover:text-[#08090B] text-gray-300 font-semibold text-xs flex items-center justify-center gap-2 transition-all border border-white/10"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>WhatsApp Cliente</span>
                    </a>
                  </div>
                </div>
              ))}

            {barberData.length === 0 && (
              <div className="text-center py-12 text-gray-500 text-sm">
                No hay turnos registrados en Pakova Barber.
              </div>
            )}
          </div>
        )}

        {/* TAB 3: TELEPHONE SHOP */}
        {activeTab === 'tienda' && (
          <div className="space-y-4">
            {shopData
              .filter(
                (item) =>
                  item.client_name.toLowerCase().includes(search.toLowerCase()) ||
                  item.client_phone.includes(search) ||
                  item.id.toLowerCase().includes(search.toLowerCase())
              )
              .map((ord) => (
                <div
                  key={ord.id}
                  className="p-5 sm:p-6 rounded-2xl bg-[#111318] border border-white/[0.08] hover:border-white/20 transition-all flex flex-col lg:flex-row lg:items-start justify-between gap-6"
                >
                  <div className="space-y-3 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#E32636] px-2.5 py-1 rounded-lg bg-[#E32636]/10 border border-[#E32636]/30">
                        #{ord.id}
                      </span>
                      <span className="text-xs text-gray-400 font-medium">
                        Modalidad:{' '}
                        <strong className="text-white uppercase">
                          {ord.delivery_type === 'local' ? 'Retiro en Local' : 'Envío a Domicilio'}
                        </strong>
                      </span>
                      <span className="text-xs text-gray-400">·</span>
                      <span className="text-xs text-emerald-400 font-bold">
                        Total: {formatPrice(Number(ord.total))}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="text-gray-500 font-medium">Cliente & Teléfono:</div>
                        <div className="font-bold text-white text-sm">{ord.client_name}</div>
                        <div className="text-gray-400">{ord.client_phone}</div>
                      </div>

                      {ord.delivery_type === 'envio' && (
                        <div>
                          <div className="text-gray-500 font-medium">Dirección de Entrega:</div>
                          <div className="text-white text-xs font-semibold">{ord.delivery_address || 'No especificada'}</div>
                          <div className="text-gray-400">Costo de envío: {formatPrice(Number(ord.delivery_cost))}</div>
                        </div>
                      )}
                    </div>

                    {/* Order Items */}
                    {ord.items && ord.items.length > 0 && (
                      <div className="bg-black/40 rounded-xl p-3 border border-white/[0.04] space-y-1.5">
                        <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                          Productos en el Pedido:
                        </div>
                        {ord.items.map((it, idx) => (
                          <div key={idx} className="flex justify-between items-center text-xs text-gray-300">
                            <span>
                              {it.quantity}x {it.product_name}
                            </span>
                            <span className="font-mono font-semibold text-white">
                              {formatPrice(Number(it.subtotal))}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {ord.notes && (
                      <p className="text-xs text-gray-400 bg-black/30 p-2.5 rounded-xl border border-white/[0.04]">
                        Notas: {ord.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 min-w-[200px]">
                    <div className="w-full">
                      <label className="text-[10px] uppercase font-bold text-gray-500 mb-1 block">
                        Estado del Pedido
                      </label>
                      <select
                        value={ord.status}
                        onChange={(e) =>
                          handleShopStatusChange(ord.id, e.target.value as ShopOrderRecord['status'])
                        }
                        className={`w-full px-3 py-2 rounded-xl text-xs font-bold border uppercase tracking-wider focus:outline-none ${
                          ord.status === 'confirmado'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : ord.status === 'preparando'
                            ? 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                            : ord.status === 'entregado'
                            ? 'bg-gray-500/10 text-gray-400 border-gray-500/30'
                            : ord.status === 'cancelado'
                            ? 'bg-red-500/10 text-red-400 border-red-500/30'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        <option value="pendiente" className="bg-[#111318] text-white">Pendiente</option>
                        <option value="confirmado" className="bg-[#111318] text-white">Confirmado</option>
                        <option value="preparando" className="bg-[#111318] text-white">En Preparación</option>
                        <option value="entregado" className="bg-[#111318] text-white">Entregado</option>
                        <option value="cancelado" className="bg-[#111318] text-white">Cancelado</option>
                      </select>
                    </div>

                    <a
                      href={`https://wa.me/${ord.client_phone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                        `Hola ${ord.client_name}, te escribimos de Telephone Shop acerca de tu pedido #${ord.id}...`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-[#E32636] hover:text-white text-gray-300 font-semibold text-xs flex items-center justify-center gap-2 transition-all border border-white/10"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>WhatsApp Cliente</span>
                    </a>
                  </div>
                </div>
              ))}

            {shopData.length === 0 && (
              <div className="text-center py-12 text-gray-500 text-sm">
                No hay pedidos registrados en Telephone Shop.
              </div>
            )}
          </div>
        )}

        {/* TAB 4: CONFIGURACIÓN SUPABASE */}
        {activeTab === 'config' && (
          <div className="space-y-6 max-w-4xl">
            <div className="p-6 rounded-2xl bg-[#111318] border border-white/[0.08] space-y-4">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-[#20BFFF]" />
                <h2 className="text-base font-bold text-white uppercase tracking-wider">
                  Estado de la Base de Datos Supabase
                </h2>
              </div>

              <div className="p-4 rounded-xl bg-black/40 border border-white/[0.06] space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Estado de Conexión:</span>
                  <span
                    className={`font-bold ${
                      isSupabaseConfigured ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {isSupabaseConfigured
                      ? '✓ Conectado a Supabase en la nube'
                      : '⚠ Modo Local / Demo activo (Sin credenciales en .env.local)'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Archivo de esquema SQL:</span>
                  <span className="font-mono text-gray-200">supabase/schema.sql</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Variables en .env.local:</span>
                  <span className="font-mono text-gray-200">NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY</span>
                </div>
              </div>

              <h3 className="text-sm font-bold text-white uppercase tracking-wide pt-2">
                Paso a paso para conectar tu Supabase:
              </h3>

              <ol className="list-decimal list-inside space-y-3 text-xs text-gray-300 leading-relaxed">
                <li>
                  Creá un proyecto gratuito en{' '}
                  <a
                    href="https://supabase.com"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#20BFFF] hover:underline inline-flex items-center gap-1"
                  >
                    Supabase.com <ExternalLink className="w-3 h-3" />
                  </a>
                  .
                </li>
                <li>
                  Entrá al <strong>SQL Editor</strong> de Supabase, abrí el archivo{' '}
                  <code className="text-[#20BFFF] bg-black/50 px-1.5 py-0.5 rounded">supabase/schema.sql</code>{' '}
                  de este proyecto y ejecutalo (clic en <em>Run</em>). Esto creará todas las tablas,
                  políticas de seguridad y datos de muestra de Pakova Car Wash, Barbería y Shop.
                </li>
                <li>
                  En Supabase, andá a <strong>Project Settings → API</strong> y copiá la <strong>Project URL</strong>{' '}
                  y la <strong>anon public API key</strong>.
                </li>
                <li>
                  Pegá esos valores en tu archivo <code className="text-[#20BFFF] bg-black/50 px-1.5 py-0.5 rounded">.env.local</code>:
                  <pre className="mt-2 p-3 rounded-xl bg-black font-mono text-[11px] text-gray-300 overflow-x-auto">
{`NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anon-aqui`}
                  </pre>
                </li>
                <li>
                  ¡Listo! A partir de ese momento, todas las reservas y pedidos de los clientes se guardarán en tu base de datos PostgreSQL en tiempo real.
                </li>
              </ol>
            </div>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="w-full bg-[#08090B] border-t border-white/[0.08] py-6 px-6 text-center text-xs text-gray-500">
        <p>Pakova Admin Center · Gestión Unificada de Servicios. © {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
}
