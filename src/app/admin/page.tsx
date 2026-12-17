'use client';

import React, { useState, useEffect, useCallback } from 'react';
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
  User,
} from 'lucide-react';
import {
  getAdminSession,
  logoutAdmin,
  AdminSession,
} from '@/lib/auth';
import { AdminLoginView } from '@/components/AdminLoginView';
import { BarberBookingSettings } from '@/components/BarberBookingSettings';
import {
  getStoredProducts,
  saveProduct,
  deleteProduct,
  getStoredCarwashServices,
  saveCarwashService,
  deleteCarwashService,
  getStoredCarwashExtras,
  saveStoredCarwashExtra,
  getStoredCarwashAppointments,
  getStoredBarberServices,
  saveBarberService,
  deleteBarberService,
  getStoredBarberStaff,
  saveBarberStaff,
  deleteBarberStaff,
  getStoredBarberAppointments,
  getStoredShopOrders,
  getBusinessSettings,
  saveBusinessSettings,
  getUnifiedClients,
  buildUnifiedClients,
  resetAllDataToDefault,
  BusinessSettings,
  UnifiedClient,
} from '@/lib/adminStore';
import {
  CarwashAppointmentRecord,
  BarberAppointmentRecord,
  ShopOrderRecord,
  isSupabaseConfigured,
  supabase,
  getCarwashAppointments,
  createCarwashAppointment,
  updateCarwashStatus,
  deleteCarwashAppointment,
  getBarberAppointments,
  createBarberAppointment,
  updateBarberStatus,
  deleteBarberAppointment,
  getShopOrders,
  updateShopOrderStatus,
  deleteShopOrder,
  getActiveCarwashServices,
  getCarwashExtras,
  saveCarwashExtraToSupabase,
  saveCarwashServiceToSupabase,
  deactivateCarwashServiceInSupabase,
  getActiveBarberServices,
  saveBarberServiceToSupabase,
  deactivateBarberServiceInSupabase,
  getActiveBarberStaff,
  saveBarberStaffToSupabase,
  deleteBarberStaffFromSupabase,
  getShopProducts,
  saveShopProductToSupabase,
  deleteShopProductFromSupabase,
  getPublicBusinessSettings,
  saveBusinessSettingsToSupabase,
} from '@/lib/supabase';
import { Product, CarwashExtra, CarwashService, BarberService, BarberStaff } from '@/types';
import { formatPrice } from '@/utils/whatsapp';
import { AdminProductModal } from '@/components/AdminProductModal';
import {
  getCategoryLabel,
  getProductDisplayPrice,
  getProductSpecs,
  getProductVariants,
  isProductAvailable,
} from '@/utils/shop';

export default function AdminDashboardPage() {
  // Authentication State
  const [session, setSession] = useState<AdminSession | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Navigation
  const [activeSection, setActiveSection] = useState<
    'resumen' | 'carwash' | 'tienda' | 'barber' | 'clientes' | 'ajustes'
  >('resumen');
  const [subTabCarwash, setSubTabCarwash] = useState<'turnos' | 'servicios' | 'extras'>('turnos');
  const [subTabTienda, setSubTabTienda] = useState<'pedidos' | 'productos'>('pedidos');
  const [subTabBarber, setSubTabBarber] = useState<'turnos' | 'barberos' | 'servicios'>('turnos');

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('todos');

  // Notification and confirmation dialogs
  const [toastMessage, setToastMessage] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [pendingConfirmation, setPendingConfirmation] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void | Promise<void>;
  } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ message, type });
    window.setTimeout(() => setToastMessage(null), 3500);
  }, []);

  const requestConfirmation = useCallback((
    title: string,
    description: string,
    onConfirm: () => void | Promise<void>,
    confirmLabel = 'Eliminar',
  ) => {
    setPendingConfirmation({ title, description, confirmLabel, onConfirm });
  }, []);

  // State data
  const [products, setProducts] = useState<Product[]>([]);
  const [cwServices, setCwServices] = useState<CarwashService[]>([]);
  const [cwExtras, setCwExtras] = useState<CarwashExtra[]>([]);
  const [savingExtraId, setSavingExtraId] = useState<CarwashExtra['id'] | null>(null);
  const [cwAppointments, setCwAppointments] = useState<CarwashAppointmentRecord[]>([]);
  const [barberServices, setBarberServices] = useState<BarberService[]>([]);
  const [barberStaff, setBarberStaff] = useState<BarberStaff[]>([]);
  const [barberAppointments, setBarberAppointments] = useState<BarberAppointmentRecord[]>([]);
  const [shopOrders, setShopOrders] = useState<ShopOrderRecord[]>([]);
  const [settings, setSettings] = useState<BusinessSettings>(getBusinessSettings());
  const [clients, setClients] = useState<UnifiedClient[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataLoadWarnings, setDataLoadWarnings] = useState<string[]>([]);
  const [togglingSection, setTogglingSection] = useState<'carwash' | 'tienda' | 'barber' | null>(null);

  const handleToggleSection = useCallback(
    async (section: 'carwash' | 'tienda' | 'barber', nextEnabled: boolean) => {
      const updatedSettings: BusinessSettings = {
        ...settings,
        ...(section === 'carwash' ? { carwashEnabled: nextEnabled } : {}),
        ...(section === 'tienda' ? { shopEnabled: nextEnabled } : {}),
        ...(section === 'barber' ? { barberEnabled: nextEnabled } : {}),
      };
      const sectionNames = {
        carwash: 'Car Wash',
        tienda: 'Telephone Shop',
        barber: 'Pakova Barber',
      };
      setTogglingSection(section);
      try {
        if (isSupabaseConfigured) {
          await saveBusinessSettingsToSupabase(updatedSettings);
        }
        saveBusinessSettings(updatedSettings);
        setSettings(updatedSettings);
        showToast(
          `${sectionNames[section]} ${nextEnabled ? 'habilitada para clientes' : 'puesta en modo "En proceso"'}`,
        );
      } catch (error) {
        console.error('Error al cambiar estado de la sección:', error);
        showToast(
          error instanceof Error ? error.message : 'No se pudo actualizar la visibilidad de la sección.',
          'error',
        );
      } finally {
        setTogglingSection(null);
      }
    },
    [settings, showToast],
  );

  // Load all data
  const reloadData = useCallback(() => {
    setSettings(getBusinessSettings());

    if (isSupabaseConfigured) {
      setIsLoadingData(true);
      setDataLoadWarnings([]);
      void Promise.allSettled([
        getActiveCarwashServices(),
        getCarwashExtras(),
        getActiveBarberServices(),
        getCarwashAppointments(),
        getBarberAppointments(),
        getShopOrders(),
        getActiveBarberStaff(),
        getShopProducts(),
        getPublicBusinessSettings(),
      ])
        .then((results) => {
          const [
            cwServicesRes,
            cwExtrasRes,
            barberServicesRes,
            cwAppointmentsRes,
            barberAppointmentsRes,
            shopOrdersRes,
            staffRes,
            shopProductsRes,
            publicSettingsRes,
          ] = results;

          const warnings: string[] = [];
          const recordFailure = (label: string, reason: unknown) => {
            console.error(`Error al cargar ${label} desde Supabase:`, reason);
            warnings.push(label);
          };

          if (cwServicesRes.status === 'fulfilled') setCwServices(cwServicesRes.value);
          else recordFailure('servicios de Car Wash', cwServicesRes.reason);

          if (cwExtrasRes.status === 'fulfilled') setCwExtras(cwExtrasRes.value);
          else recordFailure('adicionales de Car Wash', cwExtrasRes.reason);

          if (barberServicesRes.status === 'fulfilled') setBarberServices(barberServicesRes.value);
          else recordFailure('servicios de Barbería', barberServicesRes.reason);

          const nextCwAppointments =
            cwAppointmentsRes.status === 'fulfilled' ? cwAppointmentsRes.value : [];
          if (cwAppointmentsRes.status === 'fulfilled') setCwAppointments(cwAppointmentsRes.value);
          else recordFailure('turnos de Car Wash', cwAppointmentsRes.reason);

          const nextBarberAppointments =
            barberAppointmentsRes.status === 'fulfilled' ? barberAppointmentsRes.value : [];
          if (barberAppointmentsRes.status === 'fulfilled') {
            setBarberAppointments(barberAppointmentsRes.value);
          } else {
            recordFailure('turnos de Barbería', barberAppointmentsRes.reason);
          }

          const nextShopOrders = shopOrdersRes.status === 'fulfilled' ? shopOrdersRes.value : [];
          if (shopOrdersRes.status === 'fulfilled') setShopOrders(shopOrdersRes.value);
          else recordFailure('pedidos de Tienda', shopOrdersRes.reason);

          if (staffRes.status === 'fulfilled') setBarberStaff(staffRes.value);
          else recordFailure('barberos', staffRes.reason);

          if (shopProductsRes.status === 'fulfilled') setProducts(shopProductsRes.value);
          else recordFailure('productos de Tienda', shopProductsRes.reason);

          if (publicSettingsRes.status === 'fulfilled') setSettings(publicSettingsRes.value);
          else recordFailure('ajustes del negocio', publicSettingsRes.reason);

          setClients(
            buildUnifiedClients(nextCwAppointments, nextBarberAppointments, nextShopOrders),
          );
          setDataLoadWarnings(warnings);

          if (warnings.length > 0) {
            showToast(`No se pudieron cargar: ${warnings.join(', ')}`, 'error');
          }
        })
        .finally(() => {
          setIsLoadingData(false);
        });
    } else {
      setProducts(getStoredProducts());
      setCwAppointments(getStoredCarwashAppointments());
      setBarberStaff(getStoredBarberStaff());
      setCwServices(getStoredCarwashServices());
      setCwExtras(getStoredCarwashExtras());
      setBarberServices(getStoredBarberServices());
      setBarberAppointments(getStoredBarberAppointments());
      setShopOrders(getStoredShopOrders());
      setClients(getUnifiedClients());
    }
  }, [showToast]);

  useEffect(() => {
    const handleStorageUpdate = () => reloadData();
    window.addEventListener('pakova_storage_update', handleStorageUpdate);
    let active = true;
    let authSubscription: { unsubscribe: () => void } | null = null;

    const refreshAdminSession = () => {
      void getAdminSession()
        .then((adminSession) => {
          if (!active) return;
          setSession(adminSession);
          if (adminSession) {
            reloadData();
          } else {
            setCwAppointments([]);
            setBarberAppointments([]);
            setShopOrders([]);
          }
        })
        .catch((error) => {
          console.error('Error al verificar la sesión de administrador:', error);
          if (active) setSession(null);
        })
        .finally(() => {
          if (active) setCheckingAuth(false);
        });
    };

    refreshAdminSession();
    if (supabase) {
      const { data } = supabase.auth.onAuthStateChange(() => {
        window.setTimeout(refreshAdminSession, 0);
      });
      authSubscription = data.subscription;
    }

    return () => {
      active = false;
      window.removeEventListener('pakova_storage_update', handleStorageUpdate);
      authSubscription?.unsubscribe();
    };
  }, [reloadData]);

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

  // Modal: Turno Barbería Manual
  const [isBarberModalOpen, setIsBarberModalOpen] = useState(false);

  // Modal: Barbero Staff
  const [isBarberStaffModalOpen, setIsBarberStaffModalOpen] = useState(false);
  const [editingBarberStaff, setEditingBarberStaff] = useState<BarberStaff | null>(null);

  // Modal: Servicio Barbería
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

  // Guard de autenticación
  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#08090B] flex items-center justify-center">
        <div className="icon-lg border-2 border-[#20BFFF] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) {
    return (
      <AdminLoginView
        onLoginSuccess={setSession}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#08090B] text-[#F5F5F5] flex flex-col font-sans selection:bg-[#20BFFF] selection:text-black">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role={toastMessage.type === 'error' ? 'alert' : 'status'}
          className={`fixed bottom-6 right-6 z-[70] max-w-[calc(100vw-2rem)] px-5 py-3 rounded-xl bg-[#111318] text-white text-xs font-semibold shadow-2xl flex items-center gap-2.5 ${
            toastMessage.type === 'error' ? 'border border-red-500/40' : 'border border-emerald-500/30'
          }`}
        >
          {toastMessage.type === 'error'
            ? <AlertCircle className="icon-sm shrink-0 text-red-400" />
            : <CheckCircle2 className="icon-sm shrink-0 text-emerald-400" />}
          <span>{toastMessage.message}</span>
        </div>
      )}

      {pendingConfirmation && (
        <div
          className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="presentation"
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="admin-confirmation-title"
            aria-describedby="admin-confirmation-description"
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111318] p-6 shadow-2xl"
          >
            <div className="flex items-start gap-4">
              <span className="w-11 h-11 shrink-0 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-red-400" />
              </span>
              <div>
                <h2 id="admin-confirmation-title" className="text-base font-bold text-white">
                  {pendingConfirmation.title}
                </h2>
                <p id="admin-confirmation-description" className="mt-2 text-sm leading-relaxed text-gray-400">
                  {pendingConfirmation.description}
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPendingConfirmation(null)}
                className="px-4 py-2.5 rounded-xl border border-white/10 bg-white/[0.04] text-sm font-semibold text-gray-300 hover:bg-white/[0.08] hover:text-white transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const confirmation = pendingConfirmation;
                  setPendingConfirmation(null);
                  void confirmation.onConfirm();
                }}
                className="px-4 py-2.5 rounded-xl bg-red-500 text-white text-sm font-bold hover:bg-red-400 transition-colors"
              >
                {pendingConfirmation.confirmLabel}
              </button>
            </div>
          </section>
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
                Panel de Administración Pakova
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
                void logoutAdmin()
                  .then(() => {
                    setSession(null);
                    showToast('Sesión cerrada');
                  })
                  .catch((error) => {
                    console.error('Error al cerrar sesión:', error);
                    showToast('No se pudo cerrar la sesión');
                  });
              }}
              className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-xs text-red-400 font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Cerrar Sesión"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cerrar Sesión</span>
            </button>
          </div>
        </div>
      </header>

      {/* DASHBOARD LAYOUT: SIDEBAR + MAIN CONTENT */}
      <div className="flex-1 max-w-[1700px] w-full mx-auto flex flex-col md:flex-row">
        
        {/* SIDEBAR NAVIGATION */}
        <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-white/[0.08] bg-[#08090B] p-2 sm:p-4 shrink-0 flex md:block gap-1 md:space-y-1 overflow-x-auto md:overflow-visible scrollbar-none">
          <div className="hidden md:block text-[10px] font-bold uppercase tracking-wider text-gray-500 px-3 py-2">
            Módulos de Gestión
          </div>

          <button
            onClick={() => setActiveSection('resumen')}
            className={`w-auto md:w-full shrink-0 px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 md:gap-3 transition-all text-left whitespace-nowrap ${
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
            className={`w-auto md:w-full shrink-0 px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-between gap-2 md:gap-3 transition-all text-left whitespace-nowrap ${
              activeSection === 'carwash'
                ? 'bg-[#20BFFF] text-[#08090B] shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <div className="flex items-center gap-2 md:gap-3">
              <Car className="icon-sm" />
              <span>Car Wash</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-black/20 font-mono">
              {cwAppointments.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSection('tienda')}
            className={`w-auto md:w-full shrink-0 px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-between gap-2 md:gap-3 transition-all text-left whitespace-nowrap ${
              activeSection === 'tienda'
                ? 'bg-[#E32636] text-white shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <div className="flex items-center gap-2 md:gap-3">
              <ShoppingBag className="icon-sm" />
              <span>Telephone Shop</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-black/20 font-mono">
              {shopOrders.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSection('barber')}
            className={`w-auto md:w-full shrink-0 px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-between gap-2 md:gap-3 transition-all text-left whitespace-nowrap ${
              activeSection === 'barber'
                ? 'bg-[#F5C542] text-[#08090B] shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <div className="flex items-center gap-2 md:gap-3">
              <Scissors className="icon-sm" />
              <span>Pakova Barber</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-black/20 font-mono">
              {barberAppointments.length}
            </span>
          </button>

          <div className="hidden md:block pt-3 border-t border-white/[0.06] my-2" />

          <button
            onClick={() => setActiveSection('clientes')}
            className={`w-auto md:w-full shrink-0 px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-between gap-2 md:gap-3 transition-all text-left whitespace-nowrap ${
              activeSection === 'clientes'
                ? 'bg-white/20 text-white'
                : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <div className="flex items-center gap-2 md:gap-3">
              <Users className="icon-sm" />
              <span>Clientes Unificados</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-black/20 font-mono">
              {clients.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSection('ajustes')}
            className={`w-auto md:w-full shrink-0 px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 md:gap-3 transition-all text-left whitespace-nowrap ${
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
          {dataLoadWarnings.length > 0 && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start justify-between gap-4 text-xs text-amber-200"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="icon-sm text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-amber-300">
                    Algunos datos de Supabase no pudieron cargarse: {dataLoadWarnings.join(', ')}.
                  </strong>
                  <span className="text-[11px] text-amber-200/80">
                    Verificá que las migraciones SQL de supabase/migrations estén aplicadas en tu proyecto.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => reloadData()}
                className="px-3 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 font-bold shrink-0"
              >
                Reintentar
              </button>
            </div>
          )}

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
                  Métricas consolidadas de los 3 negocios de Pakova en tiempo real.
                </p>
              </div>

              {/* 4 Big KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Total Facturación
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
                    {formatPrice(totalRevenueBarber)} en sillón
                  </div>
                </div>
              </div>

              {/* Pending Action Banner */}
              {totalPending > 0 && (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="icon-md text-amber-400 shrink-0" />
                    <p className="text-xs text-amber-200">
                      Tenés <strong>{totalPending} pedidos o turnos pendientes</strong> que requieren
                      confirmación o atención.
                    </p>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-3 py-1 rounded-lg bg-amber-400 text-black shrink-0">
                    Atención Requerida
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
                    Gestioná la agenda de lavado, agregá turnos manuales y ajustá precios de los servicios.
                  </p>
                  <button
                    onClick={() => {
                      setActiveSection('carwash');
                      setSubTabCarwash('turnos');
                    }}
                    className="w-full py-2.5 rounded-xl bg-[#20BFFF]/10 hover:bg-[#20BFFF] text-[#20BFFF] hover:text-[#08090B] font-bold text-xs uppercase tracking-wider transition-all"
                  >
                    Ver Agenda Car Wash →
                  </button>
                </div>

                <div className="p-5 rounded-2xl bg-[#111318] border border-[#E32636]/20 space-y-3">
                  <div className="flex items-center gap-2 text-[#E32636] font-bold text-xs uppercase">
                    <ShoppingBag className="icon-sm" />
                    <span>Telephone Shop</span>
                  </div>
                  <p className="text-xs text-gray-400">
                    Administrá los pedidos de perfumes, ropa y accesorios, o agregá nuevos productos al catálogo.
                  </p>
                  <button
                    onClick={() => {
                      setActiveSection('tienda');
                      setSubTabTienda('productos');
                    }}
                    className="w-full py-2.5 rounded-xl bg-[#E32636]/10 hover:bg-[#E32636] text-[#E32636] hover:text-white font-bold text-xs uppercase tracking-wider transition-all"
                  >
                    Gestionar Catálogo →
                  </button>
                </div>

                <div className="p-5 rounded-2xl bg-[#111318] border border-[#F5C542]/20 space-y-3">
                  <div className="flex items-center gap-2 text-[#F5C542] font-bold text-xs uppercase">
                    <Scissors className="icon-sm" />
                    <span>Pakova Barber</span>
                  </div>
                  <p className="text-xs text-gray-400">
                    Coordiná los sillones de corte y barba, gestioná el equipo de barberos y sus tarifas.
                  </p>
                  <button
                    onClick={() => {
                      setActiveSection('barber');
                      setSubTabBarber('turnos');
                    }}
                    className="w-full py-2.5 rounded-xl bg-[#F5C542]/10 hover:bg-[#F5C542] text-[#F5C542] hover:text-[#08090B] font-bold text-xs uppercase tracking-wider transition-all"
                  >
                    Ver Turnos Barbería →
                  </button>
                </div>
              </div>

              {/* Recent Orders and Appointments Preview */}
              <div className="p-6 rounded-2xl bg-[#111318] border border-white/[0.08] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Última Actividad Registrada
                  </h3>
                  <span className="text-[11px] text-gray-500">Últimos movimientos en Pakova</span>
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
                        <span className="text-gray-500">· Car Wash ({a.vehicle_model})</span>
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
                        <span className="text-gray-500">· Telephone Shop ({o.delivery_type})</span>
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
                        <span className="text-gray-500">· Pakova Barber</span>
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
                    Pakova Car Wash — Gestión
                  </h1>
                  <p className="text-xs text-gray-400">
                    Administrá los turnos agendados, creá turnos manuales y gestioná tarifas.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={togglingSection === 'carwash'}
                    onClick={() => void handleToggleSection('carwash', !settings.carwashEnabled)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all disabled:opacity-50 ${
                      settings.carwashEnabled
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                        : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                    }`}
                  >
                    {settings.carwashEnabled ? '● Visible para clientes' : '⏸ En proceso (Oculta)'}
                  </button>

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
                    <button
                      onClick={() => setSubTabCarwash('extras')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                        subTabCarwash === 'extras'
                          ? 'bg-[#20BFFF] text-[#08090B]'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Adicionales ({cwExtras.length})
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
                  ) : subTabCarwash === 'servicios' ? (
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
                  ) : (
                    <span className="text-xs text-gray-500">
                      Configura el nombre, precio y disponibilidad de los adicionales.
                    </span>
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
                    {cwAppointments.length === 0 ? (
                      <div className="rounded-2xl border border-white/[0.08] bg-[#111318] p-8 text-center text-xs text-gray-400">
                        {isLoadingData ? 'Cargando turnos de Car Wash...' : 'No hay turnos de Car Wash registrados todavía.'}
                      </div>
                    ) : cwAppointments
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
                                {apt.appointment_date} · {apt.appointment_time === 'A coordinar'
                                  ? 'Horario a coordinar'
                                  : `${apt.appointment_time} hs`}
                              </span>
                              <span className="text-gray-500 text-xs">|</span>
                              <span className="text-xs font-bold uppercase text-white">
                                {apt.vehicle_model}
                              </span>
                              <span className="text-xs font-mono px-2 py-0.5 rounded bg-black/40 text-gray-300 border border-white/10">
                                {apt.vehicle_plate}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                              <div>
                                <span className="text-gray-500">Cliente: </span>
                                <strong className="text-white">{apt.client_name}</strong>
                                <div className="text-gray-400">{apt.client_phone}</div>
                              </div>
                              <div>
                                <span className="text-gray-500">Servicios: </span>
                                <span className="text-gray-300">
                                  {apt.service_details?.length
                                    ? apt.service_details.map((service) => service.name).join(', ')
                                    : cwServices.find((service) => service.id === apt.service_id)?.name || apt.service_id}
                                </span>
                              </div>
                              <div>
                                <span className="text-gray-500">Adicionales: </span>
                                <span className="text-gray-300">
                                  {apt.include_engine
                                    ? `• ${cwExtras.find((extra) => extra.id === 'engine')?.name || 'Motor a Vapor'} `
                                    : ''}
                                  {apt.include_scent
                                    ? `• ${cwExtras.find((extra) => extra.id === 'scent')?.name || 'Aromatizante'}`
                                    : ''}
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
                                const nextStatus = e.target.value as CarwashAppointmentRecord['status'];
                                void updateCarwashStatus(apt.id, nextStatus)
                                  .then(() => {
                                    setCwAppointments((current) =>
                                      current.map((item) => item.id === apt.id ? { ...item, status: nextStatus } : item)
                                    );
                                    showToast(`Turno #${apt.id} actualizado a ${nextStatus}`);
                                  })
                                  .catch((error) => {
                                    console.error('Error al actualizar turno de Car Wash:', error);
                                    showToast('No se pudo actualizar el turno en Supabase.', 'error');
                                  });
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
                                  requestConfirmation(
                                    '¿Eliminar este turno?',
                                    `Se eliminará el turno #${apt.id} de ${apt.client_name}. Esta acción no se puede deshacer.`,
                                    async () => {
                                      try {
                                        await deleteCarwashAppointment(apt.id);
                                        setCwAppointments((current) => current.filter((item) => item.id !== apt.id));
                                        showToast('Turno de Car Wash eliminado');
                                      } catch (error) {
                                        console.error('Error al eliminar turno de Car Wash:', error);
                                        showToast('No se pudo eliminar el turno en Supabase.', 'error');
                                      }
                                    },
                                  );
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

              {/* SUBTAB: SERVICIOS CAR WASH */}
              {subTabCarwash === 'servicios' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cwServices.length === 0 ? (
                    <div className="md:col-span-2 rounded-2xl border border-white/[0.08] bg-[#111318] p-8 text-center">
                      <h3 className="text-sm font-bold text-white">No hay servicios de Car Wash activos</h3>
                      <p className="mt-2 text-xs text-gray-400">Agrega un servicio cuando quieras volver a aceptar reservas.</p>
                    </div>
                  ) : cwServices.map((srv) => (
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
                            ⏱ {srv.durationMinutes} minutos
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-white uppercase">{srv.name}</h3>
                        <p className="text-xs text-gray-400 leading-relaxed">{srv.description}</p>
                        {srv.features.length > 0 && (
                          <ul className="space-y-1 text-[11px] text-gray-300 pt-1">
                            {srv.features.map((feat, idx) => (
                              <li key={idx} className="flex items-center gap-1.5">
                                <span className="text-[#20BFFF]">•</span>
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                        <div className="text-lg font-black text-[#20BFFF] font-mono">
                          {formatPrice(srv.basePrice)}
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
                            requestConfirmation(
                              '¿Eliminar este servicio?',
                              `Se eliminará "${srv.name}" de los servicios de Car Wash.`,
                              async () => {
                                try {
                                  if (isSupabaseConfigured) {
                                    await deactivateCarwashServiceInSupabase(srv.id);
                                    setCwServices((current) => current.filter((service) => service.id !== srv.id));
                                  } else {
                                    setCwServices(deleteCarwashService(srv.id));
                                  }
                                  showToast('Servicio de Car Wash eliminado');
                                } catch (error) {
                                  console.error('Error al eliminar servicio de Car Wash:', error);
                                  showToast('No se pudo eliminar el servicio de Car Wash', 'error');
                                }
                              },
                            );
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

              {/* SUBTAB: ADICIONALES CAR WASH */}
              {subTabCarwash === 'extras' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cwExtras.map((extra) => (
                    <form
                      key={extra.id}
                      onSubmit={async (event) => {
                        event.preventDefault();
                        setSavingExtraId(extra.id);
                        try {
                          if (isSupabaseConfigured) {
                            await saveCarwashExtraToSupabase(extra);
                            setCwExtras(await getCarwashExtras());
                          } else {
                            setCwExtras(saveStoredCarwashExtra(extra));
                          }
                          showToast(`Adicional "${extra.name}" guardado`);
                        } catch (error) {
                          console.error('Error al guardar adicional de Car Wash:', error);
                          showToast('No se pudo guardar el adicional de Car Wash.', 'error');
                        } finally {
                          setSavingExtraId(null);
                        }
                      }}
                      className="md:col-span-2 rounded-2xl bg-[#111318] border border-[#20BFFF]/20 p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-bold text-white">Adicional de Car Wash</h3>
                          <p className="text-[11px] text-gray-500">Identificador: {extra.id}</p>
                        </div>
                        <label className="flex items-center gap-2 text-xs text-gray-300">
                          <input
                            type="checkbox"
                            checked={extra.isActive}
                            onChange={(event) => setCwExtras((current) =>
                              current.map((item) => item.id === extra.id
                                ? { ...item, isActive: event.target.checked }
                                : item)
                            )}
                            className="h-4 w-4 accent-[#20BFFF]"
                          />
                          Disponible
                        </label>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] text-gray-400 block mb-1">Nombre</label>
                          <input
                            required
                            maxLength={120}
                            value={extra.name}
                            onChange={(event) => setCwExtras((current) =>
                              current.map((item) => item.id === extra.id
                                ? { ...item, name: event.target.value }
                                : item)
                            )}
                            className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white text-xs focus:outline-none focus:border-[#20BFFF]"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-gray-400 block mb-1">Precio (Gs.)</label>
                          <input
                            required
                            type="number"
                            min={0}
                            step={1}
                            value={extra.price}
                            onChange={(event) => setCwExtras((current) =>
                              current.map((item) => item.id === extra.id
                                ? { ...item, price: Number(event.target.value) }
                                : item)
                            )}
                            className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white text-xs font-mono focus:outline-none focus:border-[#20BFFF]"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="text-[11px] text-gray-400 block mb-1">Descripción</label>
                          <textarea
                            rows={2}
                            maxLength={500}
                            value={extra.description}
                            onChange={(event) => setCwExtras((current) =>
                              current.map((item) => item.id === extra.id
                                ? { ...item, description: event.target.value }
                                : item)
                            )}
                            className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white text-xs focus:outline-none focus:border-[#20BFFF]"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={savingExtraId === extra.id}
                          className="px-4 py-2 rounded-xl bg-[#20BFFF] text-[#08090B] text-xs font-bold disabled:opacity-50"
                        >
                          {savingExtraId === extra.id ? 'Guardando...' : 'Guardar adicional'}
                        </button>
                      </div>
                    </form>
                  ))}
                  {cwExtras.length === 0 && (
                    <div className="md:col-span-2 rounded-2xl border border-white/[0.08] bg-[#111318] p-8 text-center text-xs text-gray-400">
                      No se pudieron cargar los adicionales. Verifica la migración de Supabase.
                    </div>
                  )}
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
                    Telephone Shop — Catálogo & Pedidos
                  </h1>
                  <p className="text-xs text-gray-400">
                    Gestioná órdenes entrantes y administrá los productos del e-commerce.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={togglingSection === 'tienda'}
                    onClick={() => void handleToggleSection('tienda', !settings.shopEnabled)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all disabled:opacity-50 ${
                      settings.shopEnabled
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                        : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                    }`}
                  >
                    {settings.shopEnabled ? '● Visible para clientes' : '⏸ En proceso (Oculta)'}
                  </button>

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
                      Catálogo de Productos ({products.length})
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
                        placeholder="Buscar por cliente, teléfono o ID de pedido..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#111318] border border-white/10 text-white text-xs placeholder:text-gray-500 focus:outline-none focus:border-[#E32636]"
                      />
                    </div>
                  </div>

                  {/* Orders list */}
                  <div className="space-y-4">
                    {shopOrders.length === 0 ? (
                      <div className="rounded-2xl border border-white/[0.08] bg-[#111318] p-8 text-center text-xs text-gray-400">
                        {isLoadingData ? 'Cargando pedidos de la tienda...' : 'No hay pedidos de Telephone Shop registrados todavía.'}
                      </div>
                    ) : shopOrders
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
                                Modalidad: {ord.delivery_type === 'local' ? 'Retiro en Local' : 'Envío a Domicilio'}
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
                                  <span className="text-gray-500">Dirección: </span>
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
                                const nextStatus = e.target.value as ShopOrderRecord['status'];
                                void updateShopOrderStatus(ord.id, nextStatus)
                                  .then(() => {
                                    setShopOrders((current) =>
                                      current.map((item) => item.id === ord.id ? { ...item, status: nextStatus } : item)
                                    );
                                    showToast(`Pedido #${ord.id} actualizado a ${nextStatus}`);
                                  })
                                  .catch((error) => {
                                    console.error('Error al actualizar pedido:', error);
                                    showToast('No se pudo actualizar el pedido en Supabase.', 'error');
                                  });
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
                              <option value="preparando" className="bg-[#111318] text-white">En Preparación</option>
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
                                  requestConfirmation(
                                    '¿Eliminar este pedido?',
                                    `Se eliminará el pedido #${ord.id} de ${ord.client_name}. Esta acción no se puede deshacer.`,
                                    async () => {
                                      try {
                                        await deleteShopOrder(ord.id);
                                        setShopOrders((current) => current.filter((item) => item.id !== ord.id));
                                        showToast('Pedido eliminado de Telephone Shop');
                                      } catch (error) {
                                        console.error('Error al eliminar pedido:', error);
                                        showToast('No se pudo eliminar el pedido en Supabase.', 'error');
                                      }
                                    },
                                  );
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
                  </div>
                </div>
              )}

              {/* SUBTAB: CATÁLOGO DE PRODUCTOS (CRUD) */}
              {subTabTienda === 'productos' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {products.map((prod) => {
                      const variants = getProductVariants(prod);
                      const specs = getProductSpecs(prod);
                      const available = isProductAvailable(prod);
                      const { price: displayPrice, hasRange } = getProductDisplayPrice(prod);
                      return (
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
                              {getCategoryLabel(prod.category)}
                            </span>
                            {variants.length === 0 && prod.volumeMl && (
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
                          {!available && (
                            <div className="absolute inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center">
                              <span className="px-3 py-1 rounded-full bg-red-500/20 text-red-400 border border-red-500/40 text-xs font-bold uppercase">
                                Agotado
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                                {prod.brand}
                              </span>
                              {specs.length > 0 && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-gray-400 border border-white/10">
                                  {specs.length} espec.
                                </span>
                              )}
                            </div>
                            <h4 className="text-xs font-bold text-white line-clamp-2 leading-tight">
                              {prod.name}
                            </h4>
                            <p className="text-[11px] text-gray-400 line-clamp-2">
                              {prod.description}
                            </p>
                            {variants.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {variants.map((variant) => (
                                  <span
                                    key={variant.id}
                                    className={`text-[10px] px-1.5 py-0.5 rounded border font-mono ${
                                      prod.inStock && variant.inStock
                                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                        : 'bg-red-500/10 border-red-500/30 text-red-400 line-through'
                                    }`}
                                  >
                                    {variant.label} · {formatPrice(variant.price)}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
                            <div>
                              {hasRange && (
                                <span className="text-[9px] uppercase text-gray-500 block font-semibold">
                                  Desde
                                </span>
                              )}
                              <span className="text-base font-black text-white font-mono">
                                {formatPrice(displayPrice)}
                              </span>
                            </div>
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
                                  requestConfirmation(
                                    '¿Eliminar este producto?',
                                    `"${prod.name}" dejará de aparecer en el catálogo de Telephone Shop.`,
                                    async () => {
                                      try {
                                        if (isSupabaseConfigured) {
                                          await deleteShopProductFromSupabase(prod.id);
                                        }
                                        deleteProduct(prod.id);
                                        showToast('Producto eliminado del catálogo');
                                      } catch (error) {
                                        console.error('Error al eliminar producto:', error);
                                        showToast(error instanceof Error ? error.message : 'No se pudo eliminar el producto.', 'error');
                                      }
                                    },
                                  );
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
                      );
                    })}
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
                    Pakova Barber — Gestión de Sillones & Staff
                  </h1>
                  <p className="text-xs text-gray-400">
                    Controlá turnos, administrá al equipo de barberos y actualizá precios de corte.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={togglingSection === 'barber'}
                    onClick={() => void handleToggleSection('barber', !settings.barberEnabled)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all disabled:opacity-50 ${
                      settings.barberEnabled
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                        : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                    }`}
                  >
                    {settings.barberEnabled ? '● Visible para clientes' : '⏸ En proceso (Oculta)'}
                  </button>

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

              {/* SUBTAB: TURNOS BARBERÍA */}
              {subTabBarber === 'turnos' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Buscar por cliente, teléfono o ID de turno..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#111318] border border-white/10 text-white text-xs placeholder:text-gray-500 focus:outline-none focus:border-[#F5C542]"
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
                      <option value="en_atencion">En Atención</option>
                      <option value="completado">Completados</option>
                      <option value="cancelado">Cancelados</option>
                    </select>
                  </div>

                  <div className="space-y-3">
                    {barberAppointments.length === 0 ? (
                      <div className="rounded-2xl border border-white/[0.08] bg-[#111318] p-8 text-center text-xs text-gray-400">
                        {isLoadingData ? 'Cargando turnos de Barbería...' : 'No hay turnos de Barbería registrados todavía.'}
                      </div>
                    ) : barberAppointments
                      .filter((apt) => {
                        const matchesSearch =
                          apt.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          apt.client_phone.includes(searchTerm) ||
                          apt.id.toLowerCase().includes(searchTerm.toLowerCase());
                        const matchesStatus = filterStatus === 'todos' || apt.status === filterStatus;
                        return matchesSearch && matchesStatus;
                      })
                      .map((apt) => (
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
                              {apt.appointment_date} · {apt.appointment_time} hs
                            </span>
                            <span className="text-gray-500 text-xs">|</span>
                            <span className="text-xs text-[#F5C542] font-semibold">
                              Barbero: {barberStaff.find((s) => s.id === apt.staff_id)?.name || apt.staff_id || 'No asignado'}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                            <div>
                              <span className="text-gray-500">Cliente: </span>
                              <strong className="text-white">{apt.client_name}</strong>
                              <div className="text-gray-400">{apt.client_phone}</div>
                            </div>
                            <div>
                              <span className="text-gray-500">Servicios: </span>
                              <span className="text-gray-300">
                                {apt.service_details?.length
                                  ? apt.service_details.map((service) => service.name).join(', ')
                                  : barberServices.find((service) => service.id === apt.service_id)?.name || apt.service_id}
                              </span>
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
                              const nextStatus = e.target.value as BarberAppointmentRecord['status'];
                              void updateBarberStatus(apt.id, nextStatus)
                                .then(() => {
                                  setBarberAppointments((current) =>
                                    current.map((item) => item.id === apt.id ? { ...item, status: nextStatus } : item)
                                  );
                                  showToast(`Turno #${apt.id} actualizado a ${nextStatus}`);
                                })
                                .catch((error) => {
                                  console.error('Error al actualizar turno de barbería:', error);
                                  showToast('No se pudo actualizar el turno en Supabase.', 'error');
                                });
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
                            <option value="en_atencion" className="bg-[#111318] text-white">En Atención</option>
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
                                requestConfirmation(
                                  '¿Eliminar este turno?',
                                  `Se eliminará el turno #${apt.id} de ${apt.client_name}. Esta acción no se puede deshacer.`,
                                  async () => {
                                    try {
                                      await deleteBarberAppointment(apt.id);
                                      setBarberAppointments((current) => current.filter((item) => item.id !== apt.id));
                                      showToast('Turno de barbería eliminado');
                                    } catch (error) {
                                      console.error('Error al eliminar turno de barbería:', error);
                                      showToast('No se pudo eliminar el turno en Supabase.', 'error');
                                    }
                                  },
                                );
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
                  <BarberBookingSettings activeStaffCount={barberStaff.length} />
                  {barberStaff.map((st) => (
                    <div
                      key={st.id}
                      className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08] flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <div>
                          <h4 className="text-sm font-bold text-white">{st.name}</h4>
                          <p className="text-[11px] text-gray-400">{st.role}</p>
                          <span className="text-[10px] text-[#F5C542] font-bold">★ {st.rating}</span>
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
                            if (barberStaff.length <= 1) {
                              showToast('Debe quedar al menos un barbero activo en el equipo.', 'error');
                              return;
                            }
                            requestConfirmation(
                              '¿Eliminar este barbero?',
                              `"${st.name}" será quitado del equipo y ya no podrá asignarse a nuevos turnos.`,
                              async () => {
                                try {
                                  if (isSupabaseConfigured) await deleteBarberStaffFromSupabase(st.id);
                                  deleteBarberStaff(st.id);
                                  showToast(`Barbero "${st.name}" eliminado del equipo`);
                                } catch (error) {
                                  console.error('Error al eliminar barbero:', error);
                                  showToast(error instanceof Error ? error.message : 'No se pudo eliminar el barbero.', 'error');
                                }
                              },
                            );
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

              {/* SUBTAB: SERVICIOS BARBERÍA */}
              {subTabBarber === 'servicios' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {barberServices.length === 0 ? (
                    <div className="md:col-span-2 rounded-2xl border border-white/[0.08] bg-[#111318] p-8 text-center">
                      <h3 className="text-sm font-bold text-white">No hay servicios de barbería activos</h3>
                      <p className="mt-2 text-xs text-gray-400">Agrega un servicio cuando quieras volver a aceptar reservas.</p>
                    </div>
                  ) : barberServices.map((bs) => (
                    <div
                      key={bs.id}
                      className="p-5 rounded-2xl bg-[#111318] border border-white/[0.08] space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-white/[0.06] text-gray-300">
                            {bs.category}
                          </span>
                          <span className="text-xs text-gray-400">⏱ {bs.durationMinutes} min</span>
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
                          <span>Editar Precio & Duración</span>
                        </button>
                        <button
                          onClick={() => {
                            requestConfirmation(
                              '¿Eliminar este servicio?',
                              `"${bs.name}" dejará de estar disponible para nuevas reservas de barbería.`,
                              async () => {
                                try {
                                  if (isSupabaseConfigured) {
                                    await deactivateBarberServiceInSupabase(bs.id);
                                    setBarberServices((current) => current.filter((service) => service.id !== bs.id));
                                  } else {
                                    setBarberServices(deleteBarberService(bs.id));
                                  }
                                  showToast('Servicio de barbería eliminado');
                                } catch (error) {
                                  console.error('Error al eliminar servicio de barbería:', error);
                                  showToast('No se pudo eliminar el servicio de barbería', 'error');
                                }
                              },
                            );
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
                  Base de clientes consolidada a partir de reservas de lavado, barbería y compras en la tienda.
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
                        <span>Teléfono: <strong className="text-white">{cli.phone}</strong></span>
                        <span>·</span>
                        <span>Turnos: <strong className="text-white">{cli.totalAppointments}</strong></span>
                        <span>·</span>
                        <span>Pedidos: <strong className="text-white">{cli.totalOrders}</strong></span>
                        <span>·</span>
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
                    Aún no hay clientes registrados en el sistema.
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
                  Configurá el número oficial de WhatsApp que recibe las reservas y los datos del local.
                </p>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const cleanedSettings: BusinessSettings = {
                    ...settings,
                    aboutHighlights: settings.aboutHighlights
                      .map((item) => item.trim())
                      .filter(Boolean),
                  };
                  try {
                    if (isSupabaseConfigured) {
                      await saveBusinessSettingsToSupabase(cleanedSettings);
                    }
                    saveBusinessSettings(cleanedSettings);
                    setSettings(cleanedSettings);
                    showToast('Ajustes y sección Sobre Nosotros guardados con éxito');
                  } catch (error) {
                    console.error('Error al guardar ajustes:', error);
                    showToast(
                      error instanceof Error ? error.message : 'No se pudieron guardar los ajustes.',
                      'error',
                    );
                  }
                }}
                className="p-6 rounded-2xl bg-[#111318] border border-white/[0.08] space-y-5 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-bold text-gray-300 uppercase block mb-1.5">
                      WhatsApp Barbería & Tienda
                    </label>
                    <input
                      type="text"
                      required
                      value={settings.whatsappNumber}
                      onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                      placeholder="Ej: 595972995266"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none focus:border-[#20BFFF]"
                    />
                    <p className="text-[10px] text-gray-500 mt-1">
                      Recibe turnos de Barbería, pedidos de la Tienda y consultas generales.
                    </p>
                  </div>

                  <div>
                    <label className="font-bold text-cyan-300 uppercase block mb-1.5">
                      WhatsApp Car Wash
                    </label>
                    <input
                      type="text"
                      required
                      value={settings.carwashWhatsappNumber}
                      onChange={(e) =>
                        setSettings({ ...settings, carwashWhatsappNumber: e.target.value })
                      }
                      placeholder="Ej: 595973342111"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-cyan-500/30 text-white font-mono focus:outline-none focus:border-[#20BFFF]"
                    />
                    <p className="text-[10px] text-gray-500 mt-1">
                      Número exclusivo para reservas y consultas de Pakova Car Wash.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-bold text-gray-300 uppercase block mb-1.5">
                      Dirección Comercial del Complejo
                    </label>
                    <input
                      type="text"
                      required
                      value={settings.address}
                      onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-gray-300 uppercase block mb-1.5">
                      Horarios de Atención
                    </label>
                    <input
                      type="text"
                      required
                      value={settings.openingHours}
                      onChange={(e) => setSettings({ ...settings, openingHours: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                    />
                  </div>
                </div>

                {/* VISIBILIDAD DE SECCIONES */}
                <div className="pt-4 border-t border-white/[0.08] space-y-4">
                  <div>
                    <h2 className="text-sm font-black text-white uppercase tracking-wider">
                      Visibilidad de Secciones (Habilitar / En Proceso)
                    </h2>
                    <p className="text-[11px] text-gray-400">
                      Deshabilitá una sección si todavía la estás configurando. Los clientes verán una pantalla de aviso con el mensaje personalizado.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    <div className="p-4 rounded-xl bg-black/40 border border-cyan-500/20 space-y-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-bold text-cyan-300 uppercase">Pakova Car Wash</span>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={settings.carwashEnabled}
                            onChange={(e) =>
                              setSettings({ ...settings, carwashEnabled: e.target.checked })
                            }
                            className="h-4 w-4 accent-[#20BFFF]"
                          />
                          <span className={settings.carwashEnabled ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                            {settings.carwashEnabled ? 'Habilitada' : 'En proceso (deshabilitada)'}
                          </span>
                        </label>
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400 uppercase block mb-1">
                          Mensaje cuando está deshabilitada
                        </label>
                        <input
                          type="text"
                          required
                          value={settings.carwashDisabledMessage}
                          onChange={(e) =>
                            setSettings({ ...settings, carwashDisabledMessage: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-black border border-white/10 text-white"
                        />
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-black/40 border border-rose-500/20 space-y-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-bold text-rose-300 uppercase">Telephone Shop</span>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={settings.shopEnabled}
                            onChange={(e) =>
                              setSettings({ ...settings, shopEnabled: e.target.checked })
                            }
                            className="h-4 w-4 accent-[#E32636]"
                          />
                          <span className={settings.shopEnabled ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                            {settings.shopEnabled ? 'Habilitada' : 'En proceso (deshabilitada)'}
                          </span>
                        </label>
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400 uppercase block mb-1">
                          Mensaje cuando está deshabilitada
                        </label>
                        <input
                          type="text"
                          required
                          value={settings.shopDisabledMessage}
                          onChange={(e) =>
                            setSettings({ ...settings, shopDisabledMessage: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-black border border-white/10 text-white"
                        />
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-black/40 border border-amber-500/20 space-y-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-bold text-amber-300 uppercase">Pakova Barber</span>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={settings.barberEnabled}
                            onChange={(e) =>
                              setSettings({ ...settings, barberEnabled: e.target.checked })
                            }
                            className="h-4 w-4 accent-[#F5C542]"
                          />
                          <span className={settings.barberEnabled ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                            {settings.barberEnabled ? 'Habilitada' : 'En proceso (deshabilitada)'}
                          </span>
                        </label>
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-400 uppercase block mb-1">
                          Mensaje cuando está deshabilitada
                        </label>
                        <input
                          type="text"
                          required
                          value={settings.barberDisabledMessage}
                          onChange={(e) =>
                            setSettings({ ...settings, barberDisabledMessage: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-black border border-white/10 text-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECCIÓN EDITABLE: SOBRE NOSOTROS */}
                <div className="pt-4 border-t border-white/[0.08] space-y-4">
                  <div>
                    <h2 className="text-sm font-black text-white uppercase tracking-wider">
                      Sección &ldquo;Sobre Nosotros&rdquo;
                    </h2>
                    <p className="text-[11px] text-gray-400">
                      Editá el contenido que ven los clientes al abrir &ldquo;Sobre Nosotros&rdquo; desde el menú principal.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-gray-300 uppercase block mb-1">
                        Título del modal
                      </label>
                      <input
                        type="text"
                        required
                        value={settings.aboutHeaderTitle}
                        onChange={(e) =>
                          setSettings({ ...settings, aboutHeaderTitle: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-gray-300 uppercase block mb-1">
                        Subtítulo del modal
                      </label>
                      <input
                        type="text"
                        required
                        value={settings.aboutHeaderSubtitle}
                        onChange={(e) =>
                          setSettings({ ...settings, aboutHeaderSubtitle: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-bold text-gray-300 uppercase block mb-1">
                      Título de presentación
                    </label>
                    <input
                      type="text"
                      required
                      value={settings.aboutIntroTitle}
                      onChange={(e) =>
                        setSettings({ ...settings, aboutIntroTitle: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-gray-300 uppercase block mb-1">
                      Texto principal
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={settings.aboutIntroBody}
                      onChange={(e) =>
                        setSettings({ ...settings, aboutIntroBody: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-black/40 border border-cyan-500/20 space-y-2">
                      <label className="text-[10px] font-bold text-cyan-400 uppercase block">
                        Tarjeta 1 (Car Wash)
                      </label>
                      <input
                        type="text"
                        required
                        value={settings.aboutCarwashTitle}
                        onChange={(e) =>
                          setSettings({ ...settings, aboutCarwashTitle: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/10 text-white"
                      />
                      <textarea
                        rows={3}
                        required
                        value={settings.aboutCarwashDescription}
                        onChange={(e) =>
                          setSettings({ ...settings, aboutCarwashDescription: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/10 text-gray-300"
                      />
                    </div>

                    <div className="p-3 rounded-xl bg-black/40 border border-rose-500/20 space-y-2">
                      <label className="text-[10px] font-bold text-rose-400 uppercase block">
                        Tarjeta 2 (Tienda)
                      </label>
                      <input
                        type="text"
                        required
                        value={settings.aboutShopTitle}
                        onChange={(e) =>
                          setSettings({ ...settings, aboutShopTitle: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/10 text-white"
                      />
                      <textarea
                        rows={3}
                        required
                        value={settings.aboutShopDescription}
                        onChange={(e) =>
                          setSettings({ ...settings, aboutShopDescription: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/10 text-gray-300"
                      />
                    </div>

                    <div className="p-3 rounded-xl bg-black/40 border border-amber-500/20 space-y-2">
                      <label className="text-[10px] font-bold text-amber-400 uppercase block">
                        Tarjeta 3 (Barbería)
                      </label>
                      <input
                        type="text"
                        required
                        value={settings.aboutBarberTitle}
                        onChange={(e) =>
                          setSettings({ ...settings, aboutBarberTitle: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/10 text-white"
                      />
                      <textarea
                        rows={3}
                        required
                        value={settings.aboutBarberDescription}
                        onChange={(e) =>
                          setSettings({ ...settings, aboutBarberDescription: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/10 text-gray-300"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-gray-300 uppercase">
                        Puntos destacados
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setSettings({
                            ...settings,
                            aboutHighlights: [...settings.aboutHighlights, ''],
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-white border border-white/10 text-[11px] font-semibold flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Agregar punto</span>
                      </button>
                    </div>

                    {settings.aboutHighlights.map((highlight, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={highlight}
                          placeholder="Ej: Estacionamiento exclusivo para clientes."
                          onChange={(e) => {
                            const updated = [...settings.aboutHighlights];
                            updated[idx] = e.target.value;
                            setSettings({ ...settings, aboutHighlights: updated });
                          }}
                          className="flex-1 px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = settings.aboutHighlights.filter((_, i) => i !== idx);
                            setSettings({ ...settings, aboutHighlights: updated });
                          }}
                          className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400"
                          title="Quitar punto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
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
                    onClick={() => requestConfirmation(
                      '¿Restablecer los datos de demostración?',
                      'Se restaurarán turnos, servicios y productos de prueba, reemplazando los datos locales actuales. Esta acción no se puede deshacer.',
                      () => {
                        resetAllDataToDefault();
                        reloadData();
                        showToast('Datos demo restaurados');
                      },
                      'Restablecer datos',
                    )}
                    className="px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold border border-red-500/20 transition-all cursor-pointer"
                  >
                    Restablecer Datos Demo
                  </button>
                </div>
              </form>

              {/* Supabase Auth manages administrator credentials and roles */}
              <div className="p-6 rounded-2xl bg-[#111318] border border-white/[0.08] space-y-4 text-xs">
                <div className="flex items-center gap-2">
                  <User className="icon-sm text-[#20BFFF]" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Seguridad de la cuenta
                  </h3>
                </div>
                <p className="text-gray-400">
                  La cuenta <strong className="text-white">{session.user.email}</strong> se autentica con Supabase.
                  Administrá su contraseña desde Supabase Auth y conservá el rol de administrador en
                  <code className="text-[#20BFFF]"> app_metadata.role</code>.
                </p>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* ===================================================================== */}
      {/* MODAL: AGREGAR / EDITAR PRODUCTO (TELEPHONE SHOP) */}
      {/* ===================================================================== */}
      <AdminProductModal
        isOpen={isProductModalOpen}
        editingProduct={editingProduct}
        onClose={() => setIsProductModalOpen(false)}
        onSave={async (newProd) => {
          try {
            if (isSupabaseConfigured) await saveShopProductToSupabase(newProd);
            saveProduct(newProd);
            setIsProductModalOpen(false);
            showToast(`Producto ${newProd.name} guardado con éxito`);
          } catch (error) {
            console.error('Error al guardar producto:', error);
            const message = error instanceof Error ? error.message : 'No se pudo guardar el producto.';
            showToast(message, 'error');
            throw new Error(message);
          }
        }}
      />

      {/* ===================================================================== */}
      {/* MODAL: TURNO MANUAL CAR WASH */}
      {/* ===================================================================== */}
      {isCwModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#111318] border border-white/20 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Nuevo Turno Manual — Car Wash
              </h3>
              <button onClick={() => setIsCwModalOpen(false)} className="text-gray-400 hover:text-white">
                <X className="icon-md" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const id = `PAK-CW-${Math.floor(1000 + Math.random() * 9000)}`;
                const newApt: CarwashAppointmentRecord = {
                  id,
                  client_name: (form.elements.namedItem('clientName') as HTMLInputElement).value,
                  client_phone: (form.elements.namedItem('clientPhone') as HTMLInputElement).value,
                  vehicle_type_id: 'auto',
                  vehicle_model: (form.elements.namedItem('vehicleModel') as HTMLInputElement).value,
                  vehicle_plate: (form.elements.namedItem('vehiclePlate') as HTMLInputElement).value.toUpperCase(),
                  service_id: (form.elements.namedItem('serviceId') as HTMLSelectElement).value,
                  include_engine: (form.elements.namedItem('engine') as HTMLInputElement).checked,
                  include_scent: (form.elements.namedItem('scent') as HTMLInputElement).checked,
                  appointment_date: (form.elements.namedItem('date') as HTMLInputElement).value,
                  appointment_time: (form.elements.namedItem('time') as HTMLInputElement).value,
                  total_price: Number((form.elements.namedItem('price') as HTMLInputElement).value),
                  status: 'confirmado',
                  notes: 'Turno cargado manualmente desde administración.',
                  created_at: new Date().toISOString(),
                };
                try {
                  const { created_at, ...appointment } = newApt;
                  const result = await createCarwashAppointment(appointment);
                  if (!result.success) throw new Error(result.error || 'No se pudo crear el turno.');
                  setIsCwModalOpen(false);
                  reloadData();
                  showToast(`Turno #${id} creado exitosamente`);
                } catch (error) {
                  console.error('Error al crear turno de Car Wash desde administración:', error);
                  showToast(error instanceof Error ? error.message : 'No se pudo crear el turno.', 'error');
                }
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Nombre Cliente</label>
                  <input
                    name="clientName"
                    required
                    placeholder="Ej: Lucas Pérez"
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Teléfono</label>
                  <input
                    name="clientPhone"
                    required
                    placeholder="Ej: 54911..."
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Vehículo / Modelo</label>
                  <input
                    name="vehicleModel"
                    required
                    placeholder="Ej: VW Gol Trend / Toyota Hilux"
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Patente / Chapa</label>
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
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Total (Gs.)</label>
                  <input
                    name="price"
                    type="number"
                    required
                    defaultValue={8000}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                {cwExtras.filter((extra) => extra.isActive).map((extra) => (
                  <label key={extra.id} className="flex items-center gap-2 cursor-pointer text-gray-300">
                    <input
                      type="checkbox"
                      name={extra.id === 'engine' ? 'engine' : 'scent'}
                      className="rounded text-[#20BFFF]"
                    />
                    <span>Incluir {extra.name}</span>
                  </label>
                ))}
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
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const featuresRaw = (form.elements.namedItem('features') as HTMLTextAreaElement).value;
                const parsedFeatures = featuresRaw
                  .split('\n')
                  .map((line) => line.trim())
                  .filter(Boolean);
                const newSrv: CarwashService = {
                  id: editingCwService ? editingCwService.id : `cw-${Date.now()}`,
                  name: (form.elements.namedItem('name') as HTMLInputElement).value,
                  description: (form.elements.namedItem('description') as HTMLTextAreaElement).value,
                  basePrice: Number((form.elements.namedItem('price') as HTMLInputElement).value),
                  durationMinutes: Number((form.elements.namedItem('duration') as HTMLInputElement).value),
                  features: parsedFeatures,
                };
                try {
                  if (isSupabaseConfigured) {
                    await saveCarwashServiceToSupabase(newSrv);
                    setCwServices(await getActiveCarwashServices());
                  } else {
                    setCwServices(saveCarwashService(newSrv));
                  }
                  setIsCwServiceModalOpen(false);
                  showToast(`Servicio "${newSrv.name}" guardado con éxito`);
                } catch (error) {
                  console.error('Error al guardar servicio de Car Wash:', error);
                  showToast('No se pudo guardar el servicio de Car Wash', 'error');
                }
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
                <label className="text-gray-400 uppercase font-semibold block mb-1">Descripción</label>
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
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Precio (Gs.)</label>
                  <input
                    type="number"
                    name="price"
                    required
                    defaultValue={editingCwService?.basePrice || 50000}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none focus:border-[#20BFFF]"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Duración (min)</label>
                  <input
                    type="number"
                    name="duration"
                    required
                    defaultValue={editingCwService?.durationMinutes || 45}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none focus:border-[#20BFFF]"
                  />
                </div>
              </div>

              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1">
                  Detalles incluidos (uno por línea)
                </label>
                <textarea
                  name="features"
                  rows={4}
                  placeholder={'Ej:\nEspuma Snow Foam\nAspirado profundo\nLimpieza de cristales'}
                  defaultValue={editingCwService?.features.join('\n') || ''}
                  className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#20BFFF]"
                />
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
      {/* MODAL: TURNO MANUAL BARBERÍA */}
      {/* ===================================================================== */}
      {isBarberModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111318] border border-white/20 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Nuevo Turno Manual — Barbería
              </h3>
              <button onClick={() => setIsBarberModalOpen(false)} className="text-gray-400 hover:text-white">
                <X className="icon-md" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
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
                  notes: 'Turno cargado manualmente desde administración.',
                  created_at: new Date().toISOString(),
                };
                try {
                  const { created_at, ...appointment } = newApt;
                  const result = await createBarberAppointment(appointment);
                  if (!result.success) throw new Error(result.error || 'No se pudo crear el turno.');
                  setIsBarberModalOpen(false);
                  reloadData();
                  showToast(`Turno #${id} creado exitosamente`);
                } catch (error) {
                  console.error('Error al crear turno de barbería desde administración:', error);
                  showToast(error instanceof Error ? error.message : 'No se pudo crear el turno.', 'error');
                }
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
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Teléfono</label>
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
                      {st.name} — {st.role}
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
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Total (Gs.)</label>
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
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const newStaff: BarberStaff = {
                  id: editingBarberStaff ? editingBarberStaff.id : `staff-${Date.now()}`,
                  name: (form.elements.namedItem('name') as HTMLInputElement).value,
                  role: (form.elements.namedItem('role') as HTMLInputElement).value,
                  rating: Number((form.elements.namedItem('rating') as HTMLInputElement).value),
                };
                try {
                  if (isSupabaseConfigured) await saveBarberStaffToSupabase(newStaff);
                } catch (error) {
                  console.error('Error al guardar barbero:', error);
                  showToast(error instanceof Error ? error.message : 'No se pudo guardar el barbero.', 'error');
                  return;
                }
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
      {/* MODAL: EDITAR / CREAR SERVICIO BARBERÍA */}
      {/* ===================================================================== */}
      {isBarberServiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111318] border border-white/20 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                {editingBarberService ? 'Editar Servicio Barbería' : 'Nuevo Servicio Barbería'}
              </h3>
              <button
                onClick={() => setIsBarberServiceModalOpen(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="icon-md" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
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
                try {
                  if (isSupabaseConfigured) {
                    await saveBarberServiceToSupabase(newSrv);
                    setBarberServices(await getActiveBarberServices());
                  } else {
                    setBarberServices(saveBarberService(newSrv));
                  }
                  setIsBarberServiceModalOpen(false);
                  showToast(`Servicio "${newSrv.name}" guardado con éxito`);
                } catch (error) {
                  console.error('Error al guardar servicio de barbería:', error);
                  showToast('No se pudo guardar el servicio de barbería', 'error');
                }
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
                <label className="text-gray-400 uppercase font-semibold block mb-1">Categoría</label>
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
                <label className="text-gray-400 uppercase font-semibold block mb-1">Descripción</label>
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
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Precio (Gs.)</label>
                  <input
                    type="number"
                    name="price"
                    required
                    defaultValue={editingBarberService?.price || 6000}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">Duración (min)</label>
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

