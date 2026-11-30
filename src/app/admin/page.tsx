'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Car,
  Scissors,
  ShoppingBag,
  Users,
  Settings,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Search,
  Filter,
  Phone,
  RefreshCw,
  Calendar,
  Clock,
  Sparkles,
  Package,
  UserPlus,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  DollarSign,
  TrendingUp,
  LogOut,
  Lock,
  User,
} from 'lucide-react';
import {
  getAdminSession,
  logoutAdmin,
  getStoredCredentials,
  updateStoredCredentials,
  AdminSession,
} from '@/lib/auth';
import { AdminLoginView } from '@/components/AdminLoginView';
import {
  getStoredProducts,
  saveProduct,
  deleteProduct,
  getStoredCarwashServices,
  saveCarwashService,
  deleteCarwashService,
  getStoredCarwashAppointments,
  saveCarwashAppointment,
  updateCarwashStatusLocal,
  deleteCarwashAppointmentLocal,
  getStoredBarberServices,
  saveBarberService,
  deleteBarberService,
  getStoredBarberStaff,
  saveBarberStaff,
  deleteBarberStaff,
  getStoredBarberAppointments,
  saveBarberAppointment,
  updateBarberStatusLocal,
  deleteBarberAppointmentLocal,
  getStoredShopOrders,
  saveShopOrder,
  updateShopOrderStatusLocal,
  deleteShopOrderLocal,
  getBusinessSettings,
  saveBusinessSettings,
  getUnifiedClients,
  resetAllDataToDefault,
  BusinessSettings,
  UnifiedClient,
} from '@/lib/adminStore';
import {
  CarwashAppointmentRecord,
  BarberAppointmentRecord,
  ShopOrderRecord,
} from '@/lib/supabase';
import { Product, CarwashService, BarberService, BarberStaff } from '@/types';
import { formatPrice } from '@/utils/whatsapp';

export default function AdminDashboardPage() {
  // Authentication State
  const [session, setSession] = useState<AdminSession | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Navigation
  const [activeSection, setActiveSection] = useState<
    'resumen' | 'carwash' | 'tienda' | 'barber' | 'clientes' | 'ajustes'
  >('resumen');
  const [subTabCarwash, setSubTabCarwash] = useState<'turnos' | 'servicios'>('turnos');
  const [subTabTienda, setSubTabTienda] = useState<'pedidos' | 'productos'>('pedidos');
  const [subTabBarber, setSubTabBarber] = useState<'turnos' | 'barberos' | 'servicios'>('turnos');

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('todos');

  // Notification Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // State data
  const [products, setProducts] = useState<Product[]>([]);
  const [cwServices, setCwServices] = useState<CarwashService[]>([]);
  const [cwAppointments, setCwAppointments] = useState<CarwashAppointmentRecord[]>([]);
  const [barberServices, setBarberServices] = useState<BarberService[]>([]);
  const [barberStaff, setBarberStaff] = useState<BarberStaff[]>([]);
  const [barberAppointments, setBarberAppointments] = useState<BarberAppointmentRecord[]>([]);
  const [shopOrders, setShopOrders] = useState<ShopOrderRecord[]>([]);
  const [settings, setSettings] = useState<BusinessSettings>(getBusinessSettings());
  const [clients, setClients] = useState<UnifiedClient[]>([]);

  // Password & PIN change form state
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminPin, setNewAdminPin] = useState('');

  // Load all data
  const reloadData = () => {
    setProducts(getStoredProducts());
    setCwServices(getStoredCarwashServices());
    setCwAppointments(getStoredCarwashAppointments());
    setBarberServices(getStoredBarberServices());
    setBarberStaff(getStoredBarberStaff());
    setBarberAppointments(getStoredBarberAppointments());
    setShopOrders(getStoredShopOrders());
    setSettings(getBusinessSettings());
    setClients(getUnifiedClients());
  };

  useEffect(() => {
    setSession(getAdminSession());
    setCheckingAuth(false);
    reloadData();

    const handleStorageUpdate = () => reloadData();
    const handleAuthChange = () => setSession(getAdminSession());

    window.addEventListener('pakova_storage_update', handleStorageUpdate);
    window.addEventListener('pakova_auth_change', handleAuthChange);

    return () => {
      window.removeEventListener('pakova_storage_update', handleStorageUpdate);
      window.removeEventListener('pakova_auth_change', handleAuthChange);
    };
  }, []);

  // ===========================================================================
  // MODALS STATE
  // ===========================================================================
  // Modal: Producto Tienda
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Modal: Turno Car Wash Manual
  const [isCwModalOpen, setIsCwModalOpen] = useState(false);

  // Modal: Servicio Car Wash
  const [isCwServiceModalOpen, setIsCwServiceModalOpen] = useState(false);
  const [editingCwService, setEditingCwService] = useState<CarwashService | null>(null);

  // Modal: Turno BarberÃ­a Manual
  const [isBarberModalOpen, setIsBarberModalOpen] = useState(false);

  // Modal: Barbero Staff
  const [isBarberStaffModalOpen, setIsBarberStaffModalOpen] = useState(false);
  const [editingBarberStaff, setEditingBarberStaff] = useState<BarberStaff | null>(null);

  // Modal: Servicio BarberÃ­a
  const [isBarberServiceModalOpen, setIsBarberServiceModalOpen] = useState(false);
  const [editingBarberService, setEditingBarberService] = useState<BarberService | null>(null);

  // ===========================================================================
  // KPI CALCULATIONS
  // ===========================================================================
  const totalRevenueCarwash = cwAppointments
    .filter((a) => a.status !== 'cancelado')
    .reduce((acc, a) => acc + Number(a.total_price), 0);

  const totalRevenueBarber = barberAppointments
    .filter((b) => b.status !== 'cancelado')
    .reduce((acc, b) => acc + Number(b.price), 0);

  const totalRevenueShop = shopOrders
    .filter((s) => s.status !== 'cancelado')
    .reduce((acc, s) => acc + Number(s.total), 0);

  const globalRevenue = totalRevenueCarwash + totalRevenueBarber + totalRevenueShop;

  const totalPending =
    cwAppointments.filter((a) => a.status === 'pendiente').length +
    barberAppointments.filter((b) => b.status === 'pendiente').length +
    shopOrders.filter((s) => s.status === 'pendiente').length;

  // Guard de autenticaciÃ³n
  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#08090B] flex items-center justify-center">
        <div className="icon-lg border-2 border-[#20BFFF] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) {
    const isPinVerified = typeof window !== 'undefined' && window.location.search.includes('pin=ok');
    return (
      <AdminLoginView
        initialStep={isPinVerified ? 'credentials' : 'pin'}
        onLoginSuccess={() => setSession(getAdminSession())}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#08090B] text-[#F5F5F5] flex flex-col font-sans selection:bg-[#20BFFF] selection:text-black">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl bg-[#111318] border border-white/20 text-white text-xs font-semibold shadow-2xl flex items-center gap-2.5 animate-bounce">
          <CheckCircle2 className="icon-sm text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TOP NAVBAR */}
      <header className="sticky top-0 z-40 bg-[#08090B]/95 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-8 py-3.5">
        <div className="max-w-[1700px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-2 text-xs font-semibold text-[#A6A8AD] hover:text-white transition-colors group"
            >
              <ArrowLeft className="icon-sm transition-transform group-hover:-translate-x-1" />
              <span className="hidden sm:inline">Sitio Pakova</span>
            </Link>
            <span className="text-white/20">|</span>
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#20BFFF]" />
              <span className="text-sm font-black tracking-wider text-white uppercase">
                Panel de AdministraciÃ³n Pakova
              </span>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-white/[0.06] text-gray-400 border border-white/10 hidden md:inline">
                Control Total
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-gray-300">
              <User className="w-3.5 h-3.5 text-[#20BFFF]" />
              <span className="font-semibold text-white">{session.user.name}</span>
            </div>

            <button
              onClick={() => {
                reloadData();
                showToast('Datos sincronizados');
              }}
              className="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs text-gray-300 hover:text-white flex items-center gap-2 transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Actualizar</span>
            </button>

            <button
              onClick={() => {
                logoutAdmin();
                setSession(null);
                showToast('SesiÃ³n cerrada');
              }}
              className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-xs text-red-400 font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Cerrar SesiÃ³n"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cerrar SesiÃ³n</span>
            </button>
          </div>
        </div>
      </header>

      {/* DASHBOARD LAYOUT: SIDEBAR + MAIN CONTENT */}
      <div className="flex-1 max-w-[1700px] w-full mx-auto flex flex-col md:flex-row">
        
        {/* SIDEBAR NAVIGATION */}
        <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-white/[0.08] bg-[#08090B] p-4 shrink-0 space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 px-3 py-2">
            MÃ³dulos de GestiÃ³n
          </div>

          <button
            onClick={() => setActiveSection('resumen')}
            className={`w-full px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-3 transition-all text-left ${
              activeSection === 'resumen'
                ? 'bg-white text-black shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <TrendingUp className="icon-sm" />
            <span>Resumen Global</span>
          </button>

          <button
            onClick={() => setActiveSection('carwash')}
            className={`w-full px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-between gap-3 transition-all text-left ${
              activeSection === 'carwash'
                ? 'bg-[#20BFFF] text-[#08090B] shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <div className="flex items-center gap-3">
              <Car className="icon-sm" />
              <span>Car Wash</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-black/20 font-mono">
              {cwAppointments.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSection('tienda')}
            className={`w-full px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-between gap-3 transition-all text-left ${
              activeSection === 'tienda'
                ? 'bg-[#E32636] text-white shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <div className="flex items-center gap-3">
              <ShoppingBag className="icon-sm" />
              <span>Telephone Shop</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-black/20 font-mono">
              {shopOrders.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSection('barber')}
            className={`w-full px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-between gap-3 transition-all text-left ${
              activeSection === 'barber'
                ? 'bg-[#F5C542] text-[#08090B] shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <div className="flex items-center gap-3">
              <Scissors className="icon-sm" />
              <span>Pakova Barber</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-black/20 font-mono">
              {barberAppointments.length}
            </span>
          </button>

          <div className="pt-3 border-t border-white/[0.06] my-2" />

          <button
            onClick={() => setActiveSection('clientes')}
            className={`w-full px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-between gap-3 transition-all text-left ${
              activeSection === 'clientes'
                ? 'bg-white/20 text-white'
                : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <div className="flex items-center gap-3">
              <Users className="icon-sm" />
              <span>Clientes Unificados</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-black/20 font-mono">
              {clients.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSection('ajustes')}
            className={`w-full px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-3 transition-all text-left ${
              activeSection === 'ajustes'
                ? 'bg-white/20 text-white'
                : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <Settings className="icon-sm" />
            <span>Ajustes & WhatsApp</span>
          </button>
        </aside>

        {/* MAIN BODY AREA */}
        <main className="flex-1 p-4 sm:p-8 space-y-6 overflow-y-auto">

          {/* ================================================================= */}
          {/* SECTION 1: RESUMEN GLOBAL */}
          {/* ================================================================= */}
          {activeSection === 'resumen' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">
                  Resumen Global de Operaciones
                </h1>
                <p className="text-xs text-gray-400">
                  MÃ©tricas consolidadas de los 3 negocios de Pakova en tiempo real.
                </p>
              </div>

              {/* 4 Big KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Total FacturaciÃ³n
                    </span>
                    <DollarSign className="icon-sm text-emerald-400" />
                  </div>
                  <div className="text-2xl font-black text-white">{formatPrice(globalRevenue)}</div>
                  <div className="text-[10px] text-gray-500 mt-1">Estimado acumulado sin cancelados</div>
                </div>

                <div className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Car Wash Turnos
                    </span>
                    <Car className="icon-sm text-[#20BFFF]" />
                  </div>
                  <div className="text-2xl font-black text-[#20BFFF]">{cwAppointments.length}</div>
                  <div className="text-[10px] text-gray-400 mt-1">
                    {formatPrice(totalRevenueCarwash)} en lavados
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Telephone Shop Ventas
                    </span>
                    <ShoppingBag className="icon-sm text-[#E32636]" />
                  </div>
                  <div className="text-2xl font-black text-[#E32636]">{shopOrders.length}</div>
                  <div className="text-[10px] text-gray-400 mt-1">
                    {formatPrice(totalRevenueShop)} en productos
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Pakova Barber Cortes
                    </span>
                    <Scissors className="icon-sm text-[#F5C542]" />
                  </div>
                  <div className="text-2xl font-black text-[#F5C542]">{barberAppointments.length}</div>
                  <div className="text-[10px] text-gray-400 mt-1">
                    {formatPrice(totalRevenueBarber)} en sillÃ³n
                  </div>
                </div>
              </div>

              {/* Pending Action Banner */}
              {totalPending > 0 && (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="icon-md text-amber-400 shrink-0" />
                    <p className="text-xs text-amber-200">
                      TenÃ©s <strong>{totalPending} pedidos o turnos pendientes</strong> que requieren
                      confirmaciÃ³n o atenciÃ³n.
                    </p>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-3 py-1 rounded-lg bg-amber-400 text-black shrink-0">
                    AtenciÃ³n Requerida
                  </span>
                </div>
              )}

              {/* Quick Actions Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-2xl bg-[#111318] border border-[#20BFFF]/20 space-y-3">
                  <div className="flex items-center gap-2 text-[#20BFFF] font-bold text-xs uppercase">
                    <Car className="icon-sm" />
                    <span>Pakova Car Wash</span>
                  </div>
                  <p className="text-xs text-gray-400">
                    GestionÃ¡ la agenda de lavado, agregÃ¡ turnos manuales y ajustÃ¡ precios de los servicios.
                  </p>
                  <button
                    onClick={() => {
                      setActiveSection('carwash');
                      setSubTabCarwash('turnos');
                    }}
                    className="w-full py-2.5 rounded-xl bg-[#20BFFF]/10 hover:bg-[#20BFFF] text-[#20BFFF] hover:text-[#08090B] font-bold text-xs uppercase tracking-wider transition-all"
                  >
                    Ver Agenda Car Wash â†’
                  </button>
                </div>

                <div className="p-5 rounded-2xl bg-[#111318] border border-[#E32636]/20 space-y-3">
                  <div className="flex items-center gap-2 text-[#E32636] font-bold text-xs uppercase">
                    <ShoppingBag className="icon-sm" />
                    <span>Telephone Shop</span>
                  </div>
                  <p className="text-xs text-gray-400">
                    AdministrÃ¡ los pedidos de perfumes, ropa y accesorios, o agregÃ¡ nuevos productos al catÃ¡logo.
                  </p>
                  <button
                    onClick={() => {
                      setActiveSection('tienda');
                      setSubTabTienda('productos');
                    }}
                    className="w-full py-2.5 rounded-xl bg-[#E32636]/10 hover:bg-[#E32636] text-[#E32636] hover:text-white font-bold text-xs uppercase tracking-wider transition-all"
                  >
                    Gestionar CatÃ¡logo â†’
                  </button>
                </div>

                <div className="p-5 rounded-2xl bg-[#111318] border border-[#F5C542]/20 space-y-3">
                  <div className="flex items-center gap-2 text-[#F5C542] font-bold text-xs uppercase">
                    <Scissors className="icon-sm" />
                    <span>Pakova Barber</span>
                  </div>
                  <p className="text-xs text-gray-400">
                    CoordinÃ¡ los sillones de corte y barba, gestionÃ¡ el equipo de barberos y sus tarifas.
                  </p>
                  <button
                    onClick={() => {
                      setActiveSection('barber');
                      setSubTabBarber('turnos');
                    }}
                    className="w-full py-2.5 rounded-xl bg-[#F5C542]/10 hover:bg-[#F5C542] text-[#F5C542] hover:text-[#08090B] font-bold text-xs uppercase tracking-wider transition-all"
                  >
                    Ver Turnos BarberÃ­a â†’
                  </button>
                </div>
              </div>

              {/* Recent Orders and Appointments Preview */}
              <div className="p-6 rounded-2xl bg-[#111318] border border-white/[0.08] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Ãšltima Actividad Registrada
                  </h3>
                  <span className="text-[11px] text-gray-500">Ãšltimos movimientos en Pakova</span>
                </div>

                <div className="space-y-2">
                  {cwAppointments.slice(0, 2).map((a) => (
                    <div
                      key={a.id}
                      className="p-3 rounded-xl bg-black/40 border border-white/[0.04] flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-2 h-2 rounded-full bg-[#20BFFF]" />
                        <span className="font-mono text-[#20BFFF] font-bold">{a.id}</span>
                        <span className="text-white font-semibold">{a.client_name}</span>
                        <span className="text-gray-500">Â· Car Wash ({a.vehicle_model})</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-white">{formatPrice(Number(a.total_price))}</span>
                        <span className="px-2 py-0.5 rounded-md uppercase text-[10px] font-bold bg-[#20BFFF]/10 text-[#20BFFF]">
                          {a.status}
                        </span>
                      </div>
                    </div>
                  ))}

                  {shopOrders.slice(0, 2).map((o) => (
                    <div
                      key={o.id}
                      className="p-3 rounded-xl bg-black/40 border border-white/[0.04] flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-2 h-2 rounded-full bg-[#E32636]" />
                        <span className="font-mono text-[#E32636] font-bold">{o.id}</span>
                        <span className="text-white font-semibold">{o.client_name}</span>
                        <span className="text-gray-500">Â· Telephone Shop ({o.delivery_type})</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-white">{formatPrice(Number(o.total))}</span>
                        <span className="px-2 py-0.5 rounded-md uppercase text-[10px] font-bold bg-[#E32636]/10 text-[#E32636]">
                          {o.status}
                        </span>
                      </div>
                    </div>
                  ))}

                  {barberAppointments.slice(0, 2).map((b) => (
                    <div
                      key={b.id}
                      className="p-3 rounded-xl bg-black/40 border border-white/[0.04] flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-2 h-2 rounded-full bg-[#F5C542]" />
                        <span className="font-mono text-[#F5C542] font-bold">{b.id}</span>
                        <span className="text-white font-semibold">{b.client_name}</span>
                        <span className="text-gray-500">Â· Pakova Barber</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-white">{formatPrice(Number(b.price))}</span>
                        <span className="px-2 py-0.5 rounded-md uppercase text-[10px] font-bold bg-[#F5C542]/10 text-[#F5C542]">
                          {b.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* ================================================================= */}
          {/* SECTION 2: PAKOVA CAR WASH */}
          {/* ================================================================= */}
          {activeSection === 'carwash' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight flex items-center gap-3">
                    <span className="icon-sm rounded-full bg-[#20BFFF]" />
                    Pakova Car Wash â€” GestiÃ³n
                  </h1>
                  <p className="text-xs text-gray-400">
                    AdministrÃ¡ los turnos agendados, creÃ¡ turnos manuales y gestionÃ¡ tarifas.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex rounded-xl bg-[#111318] p-1 border border-white/10">
                    <button
                      onClick={() => setSubTabCarwash('turnos')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                        subTabCarwash === 'turnos'
                          ? 'bg-[#20BFFF] text-[#08090B]'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Turnos ({cwAppointments.length})
                    </button>
                    <button
                      onClick={() => setSubTabCarwash('servicios')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                        subTabCarwash === 'servicios'
                          ? 'bg-[#20BFFF] text-[#08090B]'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Servicios & Tarifas ({cwServices.length})
                    </button>
                  </div>

                  {subTabCarwash === 'turnos' ? (
                    <button
                      onClick={() => setIsCwModalOpen(true)}
                      className="px-4 py-2 rounded-xl bg-[#20BFFF] hover:bg-[#1bb0ec] text-[#08090B] font-bold text-xs uppercase flex items-center gap-2 transition-all cursor-pointer"
                    >
                      <Plus className="icon-sm" />
                      <span>Nuevo Turno Manual</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setEditingCwService(null);
                        setIsCwServiceModalOpen(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#20BFFF] hover:bg-[#1bb0ec] text-[#08090B] font-bold text-xs uppercase flex items-center gap-2 transition-all cursor-pointer"
                    >
                      <Plus className="icon-sm" />
                      <span>Agregar Servicio</span>
                    </button>
                  )}
                </div>
              </div>

              {/* SUBTAB: TURNOS CAR WASH */}
              {subTabCarwash === 'turnos' && (
                <div className="space-y-4">
                  {/* Search and status filter */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Buscar por cliente, patente o modelo..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#111318] border border-white/10 text-white text-xs placeholder:text-gray-500 focus:outline-none focus:border-[#20BFFF]"
                      />
                    </div>
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-[#111318] border border-white/10 text-xs text-white uppercase focus:outline-none"
                    >
                      <option value="todos">Todos los estados</option>
                      <option value="pendiente">Pendientes</option>
                      <option value="confirmado">Confirmados</option>
                      <option value="en_lavado">En Lavado</option>
                      <option value="listo">Listos</option>
                      <option value="completado">Completados</option>
                      <option value="cancelado">Cancelados</option>
                    </select>
                  </div>

                  {/* List of appointments */}
                  <div className="space-y-3">
                    {cwAppointments
                      .filter((a) => {
                        const matchesSearch =
                          a.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          a.vehicle_plate.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          a.vehicle_model.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          a.id.toLowerCase().includes(searchTerm.toLowerCase());
                        const matchesStatus = filterStatus === 'todos' || a.status === filterStatus;
                        return matchesSearch && matchesStatus;
                      })
                      .map((apt) => (
                        <div
                          key={apt.id}
                          className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08] hover:border-white/20 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                        >
                          <div className="space-y-2.5 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#20BFFF] px-2.5 py-1 rounded-lg bg-[#20BFFF]/10 border border-[#20BFFF]/30">
                                #{apt.id}
                              </span>
                              <span className="text-xs text-gray-300 font-semibold">
                                {apt.appointment_date} Â· {apt.appointment_time} hs
                              </span>
                              <span className="text-gray-500 text-xs">|</span>
                              <span className="text-xs font-bold uppercase text-white">
                                {apt.vehicle_model}
                              </span>
                              <span className="text-xs font-mono px-2 py-0.5 rounded bg-black/40 text-gray-300 border border-white/10">
                                {apt.vehicle_plate}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                              <div>
                                <span className="text-gray-500">Cliente: </span>
                                <strong className="text-white">{apt.client_name}</strong>
                                <div className="text-gray-400">{apt.client_phone}</div>
                              </div>
                              <div>
                                <span className="text-gray-500">Adicionales: </span>
                                <span className="text-gray-300">
                                  {apt.include_engine ? 'â€¢ Motor a Vapor ' : ''}
                                  {apt.include_scent ? 'â€¢ Aromatizante' : ''}
                                  {!apt.include_engine && !apt.include_scent ? 'Sin extras' : ''}
                                </span>
                              </div>
                              <div>
                                <span className="text-gray-500">Total: </span>
                                <strong className="text-[#20BFFF] font-mono text-sm">
                                  {formatPrice(Number(apt.total_price))}
                                </strong>
                              </div>
                            </div>

                            {apt.notes && (
                              <p className="text-[11px] text-gray-400 bg-black/30 p-2 rounded-lg border border-white/[0.04]">
                                Notas: {apt.notes}
                              </p>
                            )}
                          </div>

                          {/* Status and Action Buttons */}
                          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch lg:items-end gap-2.5 min-w-[200px]">
                            <select
                              value={apt.status}
                              onChange={(e) => {
                                updateCarwashStatusLocal(
                                  apt.id,
                                  e.target.value as CarwashAppointmentRecord['status']
                                );
                                showToast(`Turno #${apt.id} actualizado a ${e.target.value}`);
                              }}
                              className={`w-full px-3 py-1.5 rounded-xl text-xs font-bold border uppercase tracking-wider focus:outline-none ${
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

                            <div className="flex items-center gap-2">
                              <a
                                href={`https://wa.me/${apt.client_phone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                                  `Hola ${apt.client_name}, te escribimos de Pakova Car Wash acerca de tu turno #${apt.id}...`
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                className="flex-1 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-[#20BFFF] hover:text-black text-gray-300 font-semibold text-xs flex items-center justify-center gap-1.5 border border-white/10 transition-all"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                <span>WhatsApp</span>
                              </a>
                              <button
                                onClick={() => {
                                  if (confirm(`Â¿Eliminar turno #${apt.id}?`)) {
                                    deleteCarwashAppointmentLocal(apt.id);
                                    showToast('Turno eliminado');
                                  }
                                }}
                                className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all"
                                title="Eliminar turno"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}

                    {cwAppointments.length === 0 && (
                      <div className="text-center py-12 text-gray-500 text-xs">
                        No hay turnos registrados en Car Wash.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SUBTAB: SERVICIOS CAR WASH */}
              {subTabCarwash === 'servicios' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cwServices.map((srv) => (
                    <div
                      key={srv.id}
                      className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08] space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs text-[#20BFFF] font-bold">
                            #{srv.id}
                          </span>
                          <span className="text-xs text-gray-400">
                            â± {srv.durationMinutes} minutos
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-white uppercase">{srv.name}</h3>
                        <p className="text-xs text-gray-400 leading-relaxed">{srv.description}</p>
                        <div className="text-lg font-black text-[#20BFFF] font-mono">
                          {formatPrice(srv.basePrice)}{' '}
                          <span className="text-xs text-gray-500 font-normal">base auto</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-3 border-t border-white/[0.06]">
                        <button
                          onClick={() => {
                            setEditingCwService(srv);
                            setIsCwServiceModalOpen(true);
                          }}
                          className="flex-1 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all border border-white/10"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Editar Servicio & Precio</span>
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Â¿Eliminar servicio "${srv.name}"?`)) {
                              deleteCarwashService(srv.id);
                              showToast('Servicio eliminado');
                            }
                          }}
                          className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all"
                          title="Eliminar servicio"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* SECTION 3: TELEPHONE SHOP */}
          {/* ================================================================= */}
          {activeSection === 'tienda' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight flex items-center gap-3">
                    <span className="icon-sm rounded-full bg-[#E32636]" />
                    Telephone Shop â€” CatÃ¡logo & Pedidos
                  </h1>
                  <p className="text-xs text-gray-400">
                    GestionÃ¡ Ã³rdenes entrantes y administrÃ¡ los productos del e-commerce.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex rounded-xl bg-[#111318] p-1 border border-white/10">
                    <button
                      onClick={() => setSubTabTienda('pedidos')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                        subTabTienda === 'pedidos'
                          ? 'bg-[#E32636] text-white'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Pedidos ({shopOrders.length})
                    </button>
                    <button
                      onClick={() => setSubTabTienda('productos')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                        subTabTienda === 'productos'
                          ? 'bg-[#E32636] text-white'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      CatÃ¡logo de Productos ({products.length})
                    </button>
                  </div>

                  {subTabTienda === 'productos' && (
                    <button
                      onClick={() => {
                        setEditingProduct(null);
                        setIsProductModalOpen(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#E32636] hover:bg-[#d02030] text-white font-bold text-xs uppercase flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-[#E32636]/20"
                    >
                      <Plus className="icon-sm" />
                      <span>Agregar Producto</span>
                    </button>
                  )}
                </div>
              </div>

              {/* SUBTAB: PEDIDOS DE TIENDA */}
              {subTabTienda === 'pedidos' && (
                <div className="space-y-4">
                  {/* Search and filters */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Buscar por cliente, telÃ©fono o ID de pedido..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#111318] border border-white/10 text-white text-xs placeholder:text-gray-500 focus:outline-none focus:border-[#E32636]"
                      />
                    </div>
                  </div>

                  {/* Orders list */}
                  <div className="space-y-4">
                    {shopOrders
                      .filter(
                        (o) =>
                          o.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          o.client_phone.includes(searchTerm) ||
                          o.id.toLowerCase().includes(searchTerm.toLowerCase())
                      )
                      .map((ord) => (
                        <div
                          key={ord.id}
                          className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08] hover:border-white/20 transition-all flex flex-col lg:flex-row lg:items-start justify-between gap-6"
                        >
                          <div className="space-y-3 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#E32636] px-2.5 py-1 rounded-lg bg-[#E32636]/10 border border-[#E32636]/30">
                                #{ord.id}
                              </span>
                              <span className="text-xs font-bold uppercase text-white">
                                Modalidad: {ord.delivery_type === 'local' ? 'Retiro en Local' : 'EnvÃ­o a Domicilio'}
                              </span>
                              <span className="text-gray-500 text-xs">|</span>
                              <span className="text-xs font-bold text-emerald-400 font-mono">
                                Total: {formatPrice(Number(ord.total))}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              <div>
                                <span className="text-gray-500">Cliente: </span>
                                <strong className="text-white">{ord.client_name}</strong>
                                <div className="text-gray-400">{ord.client_phone}</div>
                              </div>
                              {ord.delivery_type === 'envio' && (
                                <div>
                                  <span className="text-gray-500">DirecciÃ³n: </span>
                                  <span className="text-gray-200">{ord.delivery_address}</span>
                                </div>
                              )}
                            </div>

                            {/* Items in order */}
                            {ord.items && ord.items.length > 0 && (
                              <div className="p-3 rounded-xl bg-black/40 border border-white/[0.04] space-y-1">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                                  Productos ({ord.items.length}):
                                </div>
                                {ord.items.map((it, idx) => (
                                  <div key={idx} className="flex justify-between text-xs text-gray-300">
                                    <span>
                                      {it.quantity}x {it.product_name}
                                    </span>
                                    <span className="font-mono text-white">
                                      {formatPrice(Number(it.subtotal))}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {ord.notes && (
                              <p className="text-[11px] text-gray-400 bg-black/30 p-2 rounded-lg border border-white/[0.04]">
                                Notas: {ord.notes}
                              </p>
                            )}
                          </div>

                          {/* Status and Action Buttons */}
                          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch lg:items-end gap-2.5 min-w-[200px]">
                            <select
                              value={ord.status}
                              onChange={(e) => {
                                updateShopOrderStatusLocal(
                                  ord.id,
                                  e.target.value as ShopOrderRecord['status']
                                );
                                showToast(`Pedido #${ord.id} actualizado a ${e.target.value}`);
                              }}
                              className={`w-full px-3 py-1.5 rounded-xl text-xs font-bold border uppercase tracking-wider focus:outline-none ${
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
                              <option value="preparando" className="bg-[#111318] text-white">En PreparaciÃ³n</option>
                              <option value="entregado" className="bg-[#111318] text-white">Entregado</option>
                              <option value="cancelado" className="bg-[#111318] text-white">Cancelado</option>
                            </select>

                            <div className="flex items-center gap-2 w-full">
                              <a
                                href={`https://wa.me/${ord.client_phone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                                  `Hola ${ord.client_name}, te escribimos de Telephone Shop acerca de tu pedido #${ord.id}...`
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                className="flex-1 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-[#E32636] hover:text-white text-gray-300 font-semibold text-xs flex items-center justify-center gap-1.5 border border-white/10 transition-all"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                <span>WhatsApp</span>
                              </a>
                              <button
                                onClick={() => {
                                  if (confirm(`Â¿Eliminar pedido #${ord.id}?`)) {
                                    deleteShopOrderLocal(ord.id);
                                    showToast('Pedido eliminado');
                                  }
                                }}
                                className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all"
                                title="Eliminar pedido"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}

                    {shopOrders.length === 0 && (
                      <div className="text-center py-12 text-gray-500 text-xs">
                        No hay pedidos registrados en Telephone Shop.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SUBTAB: CATÃLOGO DE PRODUCTOS (CRUD) */}
              {subTabTienda === 'productos' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {products.map((prod) => (
                      <div
                        key={prod.id}
                        className="rounded-2xl bg-[#111318] border border-white/[0.08] overflow-hidden flex flex-col justify-between hover:border-white/20 transition-all"
                      >
                        <div className="relative aspect-[4/3] bg-black/50 overflow-hidden">
                          <img
                            src={prod.image}
                            alt={prod.name}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2 left-2 flex flex-col gap-1 items-start">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-black/80 text-white backdrop-blur-sm border border-white/10">
                              {prod.category === 'decants' ? 'Decant' : prod.category}
                            </span>
                            {prod.volumeMl && (
                              <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-[#20BFFF] text-black font-mono">
                                {prod.volumeMl}
                              </span>
                            )}
                            {prod.featured && (
                              <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-[#E32636] text-white">
                                Destacado
                              </span>
                            )}
                          </div>
                          {!prod.inStock && (
                            <div className="absolute inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center">
                              <span className="px-3 py-1 rounded-full bg-red-500/20 text-red-400 border border-red-500/40 text-xs font-bold uppercase">
                                Agotado
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                              {prod.brand}
                            </span>
                            <h4 className="text-xs font-bold text-white line-clamp-2 leading-tight">
                              {prod.name}
                            </h4>
                            <p className="text-[11px] text-gray-400 line-clamp-2">
                              {prod.description}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
                            <span className="text-base font-black text-white font-mono">
                              {formatPrice(prod.price)}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => {
                                  setEditingProduct(prod);
                                  setIsProductModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-gray-300 hover:text-white transition-all"
                                title="Editar producto"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  if (confirm(`Â¿Eliminar producto "${prod.name}"?`)) {
                                    deleteProduct(prod.id);
                                    showToast('Producto eliminado del catÃ¡logo');
                                  }
                                }}
                                className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-all"
                                title="Eliminar producto"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* SECTION 4: PAKOVA BARBER */}
          {/* ================================================================= */}
          {activeSection === 'barber' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight flex items-center gap-3">
                    <span className="icon-sm rounded-full bg-[#F5C542]" />
                    Pakova Barber â€” GestiÃ³n de Sillones & Staff
                  </h1>
                  <p className="text-xs text-gray-400">
                    ControlÃ¡ turnos, administrÃ¡ al equipo de barberos y actualizÃ¡ precios de corte.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex rounded-xl bg-[#111318] p-1 border border-white/10">
                    <button
                      onClick={() => setSubTabBarber('turnos')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                        subTabBarber === 'turnos'
                          ? 'bg-[#F5C542] text-[#08090B]'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Turnos ({barberAppointments.length})
                    </button>
                    <button
                      onClick={() => setSubTabBarber('barberos')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                        subTabBarber === 'barberos'
                          ? 'bg-[#F5C542] text-[#08090B]'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Barberos ({barberStaff.length})
                    </button>
                    <button
                      onClick={() => setSubTabBarber('servicios')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                        subTabBarber === 'servicios'
                          ? 'bg-[#F5C542] text-[#08090B]'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Servicios ({barberServices.length})
                    </button>
                  </div>

                  {subTabBarber === 'turnos' ? (
                    <button
                      onClick={() => setIsBarberModalOpen(true)}
                      className="px-4 py-2 rounded-xl bg-[#F5C542] hover:bg-[#e0b236] text-[#08090B] font-bold text-xs uppercase flex items-center gap-2 transition-all cursor-pointer"
                    >
                      <Plus className="icon-sm" />
                      <span>Nuevo Turno Manual</span>
                    </button>
                  ) : subTabBarber === 'barberos' ? (
                    <button
                      onClick={() => {
                        setEditingBarberStaff(null);
                        setIsBarberStaffModalOpen(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#F5C542] hover:bg-[#e0b236] text-[#08090B] font-bold text-xs uppercase flex items-center gap-2 transition-all cursor-pointer"
                    >
                      <UserPlus className="icon-sm" />
                      <span>Agregar Barbero</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setEditingBarberService(null);
                        setIsBarberServiceModalOpen(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#F5C542] hover:bg-[#e0b236] text-[#08090B] font-bold text-xs uppercase flex items-center gap-2 transition-all cursor-pointer"
                    >
                      <Plus className="icon-sm" />
                      <span>Nuevo Servicio</span>
                    </button>
                  )}
                </div>
              </div>

              {/* SUBTAB: TURNOS BARBERÃA */}
              {subTabBarber === 'turnos' && (
                <div className="space-y-4">
                  <div className="space-y-3">
                    {barberAppointments.map((apt) => (
                      <div
                        key={apt.id}
                        className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08] hover:border-white/20 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                      >
                        <div className="space-y-2 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#F5C542] px-2.5 py-1 rounded-lg bg-[#F5C542]/10 border border-[#F5C542]/30">
                              #{apt.id}
                            </span>
                            <span className="text-xs text-gray-300 font-semibold">
                              {apt.appointment_date} Â· {apt.appointment_time} hs
                            </span>
                            <span className="text-gray-500 text-xs">|</span>
                            <span className="text-xs text-[#F5C542] font-semibold">
                              Barbero: {apt.staff_id || 'No asignado'}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            <div>
                              <span className="text-gray-500">Cliente: </span>
                              <strong className="text-white">{apt.client_name}</strong>
                              <div className="text-gray-400">{apt.client_phone}</div>
                            </div>
                            <div>
                              <span className="text-gray-500">Total: </span>
                              <strong className="text-[#F5C542] font-mono text-sm">
                                {formatPrice(Number(apt.price))}
                              </strong>
                            </div>
                          </div>

                          {apt.notes && (
                            <p className="text-[11px] text-gray-400 bg-black/30 p-2 rounded-lg border border-white/[0.04]">
                              Notas: {apt.notes}
                            </p>
                          )}
                        </div>

                        {/* Status selector and actions */}
                        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch lg:items-end gap-2.5 min-w-[200px]">
                          <select
                            value={apt.status}
                            onChange={(e) => {
                              updateBarberStatusLocal(
                                apt.id,
                                e.target.value as BarberAppointmentRecord['status']
                              );
                              showToast(`Turno #${apt.id} actualizado a ${e.target.value}`);
                            }}
                            className={`w-full px-3 py-1.5 rounded-xl text-xs font-bold border uppercase tracking-wider focus:outline-none ${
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
                            <option value="en_atencion" className="bg-[#111318] text-white">En AtenciÃ³n</option>
                            <option value="completado" className="bg-[#111318] text-white">Completado</option>
                            <option value="cancelado" className="bg-[#111318] text-white">Cancelado</option>
                          </select>

                          <div className="flex items-center gap-2">
                            <a
                              href={`https://wa.me/${apt.client_phone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                                `Hola ${apt.client_name}, te escribimos de Pakova Barber acerca de tu turno #${apt.id}...`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              className="flex-1 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-[#F5C542] hover:text-black text-gray-300 font-semibold text-xs flex items-center justify-center gap-1.5 border border-white/10 transition-all"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                            <button
                              onClick={() => {
                                if (confirm(`Â¿Eliminar turno #${apt.id}?`)) {
                                  deleteBarberAppointmentLocal(apt.id);
                                  showToast('Turno eliminado');
                                }
                              }}
                              className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all"
                              title="Eliminar turno"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SUBTAB: BARBEROS / STAFF */}
              {subTabBarber === 'barberos' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {barberStaff.map((st) => (
                    <div
                      key={st.id}
                      className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08] flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={st.avatar}
                          alt={st.name}
                          className="w-12 h-12 rounded-full object-cover border border-white/10"
                        />
                        <div>
                          <h4 className="text-sm font-bold text-white">{st.name}</h4>
                          <p className="text-[11px] text-gray-400">{st.role}</p>
                          <span className="text-[10px] text-[#F5C542] font-bold">â˜… {st.rating}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditingBarberStaff(st);
                            setIsBarberStaffModalOpen(true);
                          }}
                          className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-gray-300 hover:text-white transition-all"
                          title="Editar barbero"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Â¿Eliminar barbero "${st.name}"?`)) {
                              deleteBarberStaff(st.id);
                              showToast('Barbero eliminado');
                            }
                          }}
                          className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-all"
                          title="Eliminar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* SUBTAB: SERVICIOS BARBERÃA */}
              {subTabBarber === 'servicios' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {barberServices.map((bs) => (
                    <div
                      key={bs.id}
                      className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08] space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-white/[0.06] text-gray-300">
                            {bs.category}
                          </span>
                          <span className="text-xs text-gray-400">â± {bs.durationMinutes} min</span>
                        </div>
                        <h4 className="text-sm font-bold text-white uppercase">{bs.name}</h4>
                        <p className="text-xs text-gray-400">{bs.description}</p>
                        <div className="text-lg font-black text-[#F5C542] font-mono">
                          {formatPrice(bs.price)}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-3 border-t border-white/[0.06]">
                        <button
                          onClick={() => {
                            setEditingBarberService(bs);
                            setIsBarberServiceModalOpen(true);
                          }}
                          className="flex-1 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all border border-white/10"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Editar Precio & DuraciÃ³n</span>
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Â¿Eliminar servicio "${bs.name}"?`)) {
                              deleteBarberService(bs.id);
                              showToast('Servicio eliminado');
                            }
                          }}
                          className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* SECTION 5: CLIENTES UNIFICADOS */}
          {/* ================================================================= */}
          {activeSection === 'clientes' && (
            <div className="space-y-6">
              <div className="border-b border-white/[0.08] pb-4">
                <h1 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight flex items-center gap-3">
                  <Users className="icon-md text-white" />
                  Directorio Unificado de Clientes Pakova
                </h1>
                <p className="text-xs text-gray-400">
                  Base de clientes consolidada a partir de reservas de lavado, barberÃ­a y compras en la tienda.
                </p>
              </div>

              <div className="space-y-3">
                {clients.map((cli, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <h4 className="text-base font-bold text-white">{cli.name}</h4>
                        <div className="flex items-center gap-1">
                          {cli.servicesUsed.map((s, i) => (
                            <span
                              key={i}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                s === 'Car Wash'
                                  ? 'bg-[#20BFFF]/10 text-[#20BFFF]'
                                  : s === 'Telephone Shop'
                                  ? 'bg-[#E32636]/10 text-[#E32636]'
                                  : 'bg-[#F5C542]/10 text-[#F5C542]'
                              }`}
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-gray-400">
                        <span>TelÃ©fono: <strong className="text-white">{cli.phone}</strong></span>
                        <span>Â·</span>
                        <span>Turnos: <strong className="text-white">{cli.totalAppointments}</strong></span>
                        <span>Â·</span>
                        <span>Pedidos: <strong className="text-white">{cli.totalOrders}</strong></span>
                        <span>Â·</span>
                        <span>Consumo Total: <strong className="text-emerald-400 font-mono">{formatPrice(cli.totalSpent)}</strong></span>
                      </div>
                    </div>

                    <a
                      href={`https://wa.me/${cli.phone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                        `Hola ${cli.name}, te escribimos de Pakova...`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-[#25D366] hover:text-black text-gray-300 font-bold text-xs uppercase flex items-center justify-center gap-2 border border-white/10 transition-all shrink-0"
                    >
                      <Phone className="icon-sm text-[#25D366] group-hover:text-black" />
                      <span>Contactar por WhatsApp</span>
                    </a>
                  </div>
                ))}

                {clients.length === 0 && (
                  <div className="text-center py-12 text-gray-500 text-xs">
                    AÃºn no hay clientes registrados en el sistema.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* SECTION 6: AJUSTES GENERALES */}
          {/* ================================================================= */}
          {activeSection === 'ajustes' && (
            <div className="space-y-6 max-w-3xl">
              <div className="border-b border-white/[0.08] pb-4">
                <h1 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight flex items-center gap-3">
                  <Settings className="icon-md text-white" />
                  Ajustes Generales del Negocio
                </h1>
                <p className="text-xs text-gray-400">
                  ConfigurÃ¡ el nÃºmero oficial de WhatsApp que recibe las reservas y los datos del local.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveBusinessSettings(settings);
                  showToast('Ajustes guardados con Ã©xito');
                }}
                className="p-6 rounded-2xl bg-[#111318] border border-white/[0.08] space-y-4 text-xs"
              >
                <div>
                  <label className="font-bold text-gray-300 uppercase block mb-1.5">
                    NÃºmero de WhatsApp Oficial (con cÃ³digo de paÃ­s sin signos)
                  </label>
                  <input
                    type="text"
                    value={settings.whatsappNumber}
                    onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                    placeholder="Ej: 5491112345678"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none focus:border-[#20BFFF]"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">
                    A este nÃºmero llegarÃ¡n todos los mensajes de reservas de Car Wash, turnos de BarberÃ­a y pedidos de la Tienda.
                  </p>
                </div>

                <div>
                  <label className="font-bold text-gray-300 uppercase block mb-1.5">
                    DirecciÃ³n Comercial del Complejo
                  </label>
                  <input
                    type="text"
                    value={settings.address}
                    onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                  />
                </div>

                <div>
                  <label className="font-bold text-gray-300 uppercase block mb-1.5">
                    Horarios de AtenciÃ³n
                  </label>
                  <input
                    type="text"
                    value={settings.openingHours}
                    onChange={(e) => setSettings({ ...settings, openingHours: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                  />
                </div>

                <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between">
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-xl bg-white text-black font-extrabold uppercase text-xs hover:bg-gray-200 transition-all cursor-pointer"
                  >
                    Guardar Ajustes
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (
                        confirm(
                          'Â¿Restablecer todos los datos a la configuraciÃ³n inicial demo? (Se restaurarÃ¡n los turnos, servicios y productos de prueba)'
                        )
                      ) {
                        resetAllDataToDefault();
                        reloadData();
                        showToast('Datos demo restaurados');
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold border border-red-500/20 transition-all cursor-pointer"
                  >
                    Restablecer Datos Demo
                  </button>
                </div>
              </form>

              {/* Password & PIN Change Security Card */}
              <div className="p-6 rounded-2xl bg-[#111318] border border-white/[0.08] space-y-4 text-xs">
                <div className="flex items-center gap-2">
                  <Lock className="icon-sm text-[#20BFFF]" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Seguridad: Cambiar Claves de Administrador
                  </h3>
                </div>
                <p className="text-gray-400">
                  ModificÃ¡ tu contraseÃ±a o cÃ³digo PIN para acceder a este panel desde celular o computadora.
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newAdminPassword && !newAdminPin) {
                      alert('Ingresa una nueva contraseÃ±a o un nuevo PIN.');
                      return;
                    }
                    updateStoredCredentials(newAdminPassword || undefined, newAdminPin || undefined);
                    setNewAdminPassword('');
                    setNewAdminPin('');
                    showToast('Claves de administrador actualizadas con Ã©xito');
                  }}
                  className="space-y-3 pt-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-gray-300 block mb-1">
                        Nueva ContraseÃ±a
                      </label>
                      <input
                        type="password"
                        placeholder="Dejar vacÃ­o para no cambiar"
                        value={newAdminPassword}
                        onChange={(e) => setNewAdminPassword(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none focus:border-[#20BFFF]"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-gray-300 block mb-1">
                        Nuevo CÃ³digo PIN (ej: 2026)
                      </label>
                      <input
                        type="text"
                        placeholder="Dejar vacÃ­o para no cambiar"
                        value={newAdminPin}
                        onChange={(e) => setNewAdminPin(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none focus:border-[#20BFFF]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/20 text-white font-bold uppercase transition-all"
                  >
                    Actualizar Claves
                  </button>
                </form>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* ===================================================================== */}
      {/* MODAL: AGREGAR / EDITAR PRODUCTO (TELEPHONE SHOP) */}
      {/* ===================================================================== */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#111318] border border-white/20 rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                {editingProduct ? 'Editar Producto' : 'Nuevo Producto en CatÃ¡logo'}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="icon-md" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const newProd: Product = {
                  id: editingProduct ? editingProduct.id : `prod-${Date.now()}`,
                  name: (form.elements.namedItem('name') as HTMLInputElement).value,
                  brand: (form.elements.namedItem('brand') as HTMLInputElement).value,
                  category: (form.elements.namedItem('category') as HTMLSelectElement).value as any,
                  volumeMl: (form.elements.namedItem('volumeMl') as HTMLInputElement).value || undefined,
                  price: Number((form.elements.namedItem('price') as HTMLInputElement).value),
                  image: (form.elements.namedItem('image') as HTMLInputElement).value,
                  description: (form.elements.namedItem('description') as HTMLTextAreaElement).value,
                  inStock: (form.elements.namedItem('inStock') as HTMLInputElement).checked,
                  featured: (form.elements.namedItem('featured') as HTMLInputElement).checked,
                };
                saveProduct(newProd);
                setIsProductModalOpen(false);
                showToast(`Producto ${newProd.name} guardado con Ã©xito`);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">Nombre</label>
                <input
                  name="name"
                  required
                  defaultValue={editingProduct?.name || ''}
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#E32636]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Marca</label>
                  <input
                    name="brand"
                    required
                    defaultValue={editingProduct?.brand || ''}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#E32636]"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">CategorÃ­a</label>
                  <select
                    name="category"
                    defaultValue={editingProduct?.category || 'decants'}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none"
                  >
                    <option value="decants">Decants (Muestras / Fraccionado)</option>
                    <option value="perfumes">Perfumes Sellados (Frasco completo)</option>
                    <option value="ropa">Ropa / Streetwear</option>
                    <option value="accesorios">Accesorios & Billeteras</option>
                    <option value="cuidado">Grooming & Auto Care</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Volumen / Medida (opcional)</label>
                  <input
                    name="volumeMl"
                    placeholder="Ej: 5ml, 10ml, 100ml"
                    defaultValue={editingProduct?.volumeMl || ''}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#E32636]"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Precio (Gs.)</label>
                  <input
                    name="price"
                    type="number"
                    required
                    defaultValue={editingProduct?.price || 95000}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none focus:border-[#E32636]"
                  />
                </div>
              </div>

              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">URL de Imagen</label>
                <input
                  name="image"
                  required
                  defaultValue={
                    editingProduct?.image ||
                    'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&q=80&w=700'
                  }
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#E32636]"
                />
              </div>

              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">DescripciÃ³n</label>
                <textarea
                  name="description"
                  rows={3}
                  defaultValue={editingProduct?.description || ''}
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#E32636]"
                />
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-gray-300">
                  <input
                    type="checkbox"
                    name="inStock"
                    defaultChecked={editingProduct ? editingProduct.inStock : true}
                    className="rounded bg-black border-white/20 text-[#E32636]"
                  />
                  <span>En Stock / Disponible</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-gray-300">
                  <input
                    type="checkbox"
                    name="featured"
                    defaultChecked={editingProduct ? editingProduct.featured : false}
                    className="rounded bg-black border-white/20 text-[#E32636]"
                  />
                  <span>Producto Destacado</span>
                </label>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/[0.04] text-gray-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#E32636] hover:bg-[#d02030] text-white font-bold uppercase"
                >
                  Guardar Producto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: TURNO MANUAL CAR WASH */}
      {/* ===================================================================== */}
      {isCwModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#111318] border border-white/20 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Nuevo Turno Manual â€” Car Wash
              </h3>
              <button onClick={() => setIsCwModalOpen(false)} className="text-gray-400 hover:text-white">
                <X className="icon-md" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const id = `PAK-CW-${Math.floor(1000 + Math.random() * 9000)}`;
                const newApt: CarwashAppointmentRecord = {
                  id,
                  client_name: (form.elements.namedItem('clientName') as HTMLInputElement).value,
                  client_phone: (form.elements.namedItem('clientPhone') as HTMLInputElement).value,
                  vehicle_type_id: (form.elements.namedItem('vehicleType') as HTMLSelectElement).value,
                  vehicle_model: (form.elements.namedItem('vehicleModel') as HTMLInputElement).value,
                  vehicle_plate: (form.elements.namedItem('vehiclePlate') as HTMLInputElement).value.toUpperCase(),
                  service_id: (form.elements.namedItem('serviceId') as HTMLSelectElement).value,
                  include_engine: (form.elements.namedItem('engine') as HTMLInputElement).checked,
                  include_scent: (form.elements.namedItem('scent') as HTMLInputElement).checked,
                  appointment_date: (form.elements.namedItem('date') as HTMLInputElement).value,
                  appointment_time: (form.elements.namedItem('time') as HTMLInputElement).value,
                  total_price: Number((form.elements.namedItem('price') as HTMLInputElement).value),
                  status: 'confirmado',
                  notes: 'Turno cargado manualmente desde administraciÃ³n.',
                  created_at: new Date().toISOString(),
                };
                saveCarwashAppointment(newApt);
                setIsCwModalOpen(false);
                showToast(`Turno #${id} creado exitosamente`);
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Nombre Cliente</label>
                  <input
                    name="clientName"
                    required
                    placeholder="Ej: Lucas PÃ©rez"
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">TelÃ©fono</label>
                  <input
                    name="clientPhone"
                    required
                    placeholder="Ej: 54911..."
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Tipo</label>
                  <select
                    name="vehicleType"
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none"
                  >
                    <option value="auto">Auto</option>
                    <option value="suv">SUV</option>
                    <option value="camioneta">Camioneta</option>
                    <option value="moto">Moto</option>
                  </select>
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Modelo</label>
                  <input
                    name="vehicleModel"
                    required
                    placeholder="Ej: VW Gol Trend"
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Patente</label>
                  <input
                    name="vehiclePlate"
                    required
                    placeholder="Ej: AB 123 CD"
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">Servicio</label>
                <select
                  name="serviceId"
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none"
                >
                  {cwServices.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({formatPrice(s.basePrice)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Fecha</label>
                  <input
                    type="date"
                    name="date"
                    required
                    defaultValue={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Horario</label>
                  <input
                    name="time"
                    required
                    defaultValue="14:00"
                    placeholder="14:00"
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Total ($)</label>
                  <input
                    name="price"
                    type="number"
                    required
                    defaultValue={8000}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-gray-300">
                  <input type="checkbox" name="engine" className="rounded text-[#20BFFF]" />
                  <span>Incluir Motor a Vapor</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-gray-300">
                  <input type="checkbox" name="scent" className="rounded text-[#20BFFF]" />
                  <span>Incluir Aromatizante</span>
                </label>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCwModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/[0.04] text-gray-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#20BFFF] hover:bg-[#1bb0ec] text-[#08090B] font-bold uppercase"
                >
                  Registrar Turno
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: EDITAR / CREAR SERVICIO CAR WASH */}
      {/* ===================================================================== */}
      {isCwServiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111318] border border-white/20 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                {editingCwService ? 'Editar Servicio Car Wash' : 'Nuevo Servicio Car Wash'}
              </h3>
              <button
                onClick={() => setIsCwServiceModalOpen(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="icon-md" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const newSrv: CarwashService = {
                  id: editingCwService ? editingCwService.id : `cw-${Date.now()}`,
                  name: (form.elements.namedItem('name') as HTMLInputElement).value,
                  description: (form.elements.namedItem('description') as HTMLTextAreaElement).value,
                  basePrice: Number((form.elements.namedItem('price') as HTMLInputElement).value),
                  durationMinutes: Number((form.elements.namedItem('duration') as HTMLInputElement).value),
                  features: editingCwService ? editingCwService.features : ['Lavado completo a mano', 'Aspirado integral'],
                };
                saveCarwashService(newSrv);
                setIsCwServiceModalOpen(false);
                showToast(`Servicio "${newSrv.name}" guardado con Ã©xito`);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">Nombre</label>
                <input
                  name="name"
                  required
                  defaultValue={editingCwService?.name || ''}
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                />
              </div>

              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">DescripciÃ³n</label>
                <textarea
                  name="description"
                  rows={3}
                  required
                  defaultValue={editingCwService?.description || ''}
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Precio Base ($)</label>
                  <input
                    type="number"
                    name="price"
                    required
                    defaultValue={editingCwService?.basePrice || 10000}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none focus:border-[#20BFFF]"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">DuraciÃ³n (min)</label>
                  <input
                    type="number"
                    name="duration"
                    required
                    defaultValue={editingCwService?.durationMinutes || 45}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none focus:border-[#20BFFF]"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCwServiceModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/[0.04] text-gray-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#20BFFF] hover:bg-[#1bb0ec] text-[#08090B] font-bold uppercase"
                >
                  Guardar Servicio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: TURNO MANUAL BARBERÃA */}
      {/* ===================================================================== */}
      {isBarberModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111318] border border-white/20 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Nuevo Turno Manual â€” BarberÃ­a
              </h3>
              <button onClick={() => setIsBarberModalOpen(false)} className="text-gray-400 hover:text-white">
                <X className="icon-md" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const id = `PAK-B-${Math.floor(1000 + Math.random() * 9000)}`;
                const newApt: BarberAppointmentRecord = {
                  id,
                  client_name: (form.elements.namedItem('clientName') as HTMLInputElement).value,
                  client_phone: (form.elements.namedItem('clientPhone') as HTMLInputElement).value,
                  service_id: (form.elements.namedItem('serviceId') as HTMLSelectElement).value,
                  staff_id: (form.elements.namedItem('staffId') as HTMLSelectElement).value,
                  appointment_date: (form.elements.namedItem('date') as HTMLInputElement).value,
                  appointment_time: (form.elements.namedItem('time') as HTMLInputElement).value,
                  price: Number((form.elements.namedItem('price') as HTMLInputElement).value),
                  status: 'confirmado',
                  notes: 'Turno cargado manualmente desde administraciÃ³n.',
                  created_at: new Date().toISOString(),
                };
                saveBarberAppointment(newApt);
                setIsBarberModalOpen(false);
                showToast(`Turno #${id} creado exitosamente`);
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Nombre Cliente</label>
                  <input
                    name="clientName"
                    required
                    placeholder="Ej: Marcos Silva"
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#F5C542]"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">TelÃ©fono</label>
                  <input
                    name="clientPhone"
                    required
                    placeholder="Ej: 54911..."
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#F5C542]"
                  />
                </div>
              </div>

              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">Servicio</label>
                <select
                  name="serviceId"
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none"
                >
                  {barberServices.map((bs) => (
                    <option key={bs.id} value={bs.id}>
                      {bs.name} ({formatPrice(bs.price)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">Barbero Asignado</label>
                <select
                  name="staffId"
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none"
                >
                  {barberStaff.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} â€” {st.role}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Fecha</label>
                  <input
                    type="date"
                    name="date"
                    required
                    defaultValue={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Horario</label>
                  <input
                    name="time"
                    required
                    defaultValue="16:00"
                    placeholder="16:00"
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Total ($)</label>
                  <input
                    name="price"
                    type="number"
                    required
                    defaultValue={6000}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsBarberModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/[0.04] text-gray-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#F5C542] hover:bg-[#e0b236] text-[#08090B] font-bold uppercase"
                >
                  Registrar Turno
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: STAFF / BARBERO */}
      {/* ===================================================================== */}
      {isBarberStaffModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111318] border border-white/20 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                {editingBarberStaff ? 'Editar Barbero' : 'Agregar Nuevo Barbero'}
              </h3>
              <button
                onClick={() => setIsBarberStaffModalOpen(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="icon-md" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const newStaff: BarberStaff = {
                  id: editingBarberStaff ? editingBarberStaff.id : `staff-${Date.now()}`,
                  name: (form.elements.namedItem('name') as HTMLInputElement).value,
                  role: (form.elements.namedItem('role') as HTMLInputElement).value,
                  avatar: (form.elements.namedItem('avatar') as HTMLInputElement).value,
                  rating: Number((form.elements.namedItem('rating') as HTMLInputElement).value),
                };
                saveBarberStaff(newStaff);
                setIsBarberStaffModalOpen(false);
                showToast(`Barbero "${newStaff.name}" guardado`);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">Nombre</label>
                <input
                  name="name"
                  required
                  defaultValue={editingBarberStaff?.name || ''}
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#F5C542]"
                />
              </div>

              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">Especialidad / Rol</label>
                <input
                  name="role"
                  required
                  placeholder="Ej: Master Barber / Especialista en Fades"
                  defaultValue={editingBarberStaff?.role || ''}
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#F5C542]"
                />
              </div>

              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">URL de Foto / Avatar</label>
                <input
                  name="avatar"
                  required
                  defaultValue={
                    editingBarberStaff?.avatar ||
                    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300'
                  }
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">Rating (1.0 - 5.0)</label>
                <input
                  type="number"
                  step="0.1"
                  max="5"
                  min="1"
                  name="rating"
                  required
                  defaultValue={editingBarberStaff?.rating || 5.0}
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsBarberStaffModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/[0.04] text-gray-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#F5C542] hover:bg-[#e0b236] text-[#08090B] font-bold uppercase"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: EDITAR / CREAR SERVICIO BARBERÃA */}
      {/* ===================================================================== */}
      {isBarberServiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111318] border border-white/20 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                {editingBarberService ? 'Editar Servicio BarberÃ­a' : 'Nuevo Servicio BarberÃ­a'}
              </h3>
              <button
                onClick={() => setIsBarberServiceModalOpen(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="icon-md" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const newSrv: BarberService = {
                  id: editingBarberService ? editingBarberService.id : `b-${Date.now()}`,
                  name: (form.elements.namedItem('name') as HTMLInputElement).value,
                  description: (form.elements.namedItem('description') as HTMLTextAreaElement).value,
                  price: Number((form.elements.namedItem('price') as HTMLInputElement).value),
                  durationMinutes: Number((form.elements.namedItem('duration') as HTMLInputElement).value),
                  category: (form.elements.namedItem('category') as HTMLSelectElement).value as any,
                };
                saveBarberService(newSrv);
                setIsBarberServiceModalOpen(false);
                showToast(`Servicio "${newSrv.name}" guardado con Ã©xito`);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">Nombre</label>
                <input
                  name="name"
                  required
                  defaultValue={editingBarberService?.name || ''}
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#F5C542]"
                />
              </div>

              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">CategorÃ­a</label>
                <select
                  name="category"
                  defaultValue={editingBarberService?.category || 'corte'}
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none"
                >
                  <option value="corte">Corte</option>
                  <option value="barba">Barba</option>
                  <option value="combo">Combo VIP</option>
                  <option value="especial">Especial / Tratamiento</option>
                </select>
              </div>

              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">DescripciÃ³n</label>
                <textarea
                  name="description"
                  rows={2}
                  required
                  defaultValue={editingBarberService?.description || ''}
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Precio ($)</label>
                  <input
                    type="number"
                    name="price"
                    required
                    defaultValue={editingBarberService?.price || 6000}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">DuraciÃ³n (min)</label>
                  <input
                    type="number"
                    name="duration"
                    required
                    defaultValue={editingBarberService?.durationMinutes || 40}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsBarberServiceModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/[0.04] text-gray-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#F5C542] hover:bg-[#e0b236] text-[#08090B] font-bold uppercase"
                >
                  Guardar Servicio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

