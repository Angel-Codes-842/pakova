'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Sparkles, Trash2, X } from 'lucide-react';
import type { Product, ProductSpec, ProductVariant } from '@/types';
import { formatPrice } from '@/utils/whatsapp';

interface AdminProductModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  onClose: () => void;
  onSave: (product: Product) => Promise<void>;
}

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&q=80&w=700';

const QUICK_ML_PRESETS = ['5ml', '10ml', '30ml', '50ml', '100ml'];

const OLFACTORY_TEMPLATE_LABELS = [
  'Familia Olfativa',
  'Concentración',
  'Notas de Salida',
  'Notas de Corazón',
  'Notas de Fondo',
];

function createVariantId(): string {
  return `var-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const AdminProductModal: React.FC<AdminProductModalProps> = ({
  isOpen,
  editingProduct,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<Product['category']>('perfumes');
  const [volumeMl, setVolumeMl] = useState('');
  const [price, setPrice] = useState('95000');
  const [image, setImage] = useState(DEFAULT_IMAGE);
  const [description, setDescription] = useState('');
  const [inStock, setInStock] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [specs, setSpecs] = useState<ProductSpec[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setName(editingProduct?.name || '');
    setBrand(editingProduct?.brand || '');
    const initialCategory =
      editingProduct?.category === 'decants' ? 'perfumes' : editingProduct?.category || 'perfumes';
    setCategory(initialCategory);
    setVolumeMl(editingProduct?.volumeMl || '');
    setPrice(String(editingProduct?.price ?? 95000));
    setImage(editingProduct?.image || DEFAULT_IMAGE);
    setDescription(editingProduct?.description || '');
    setInStock(editingProduct ? editingProduct.inStock : true);
    setFeatured(editingProduct?.featured ?? false);
    setVariants(editingProduct?.variants ? editingProduct.variants.map((v) => ({ ...v })) : []);
    setSpecs(editingProduct?.specs ? editingProduct.specs.map((s) => ({ ...s })) : []);
    setFormError(null);
    setIsSaving(false);
  }, [isOpen, editingProduct]);

  if (!isOpen) return null;

  const hasVariants = variants.length > 0;
  const availableVariants = variants.filter((variant) => variant.inStock);
  const derivedPricePool = availableVariants.length > 0 ? availableVariants : variants;
  const derivedMinPrice = hasVariants
    ? Math.min(...derivedPricePool.map((variant) => Number(variant.price) || 0))
    : Number(price) || 0;

  const handleAddVariant = (presetLabel = '') => {
    if (
      presetLabel &&
      variants.some((variant) => variant.label.trim().toLowerCase() === presetLabel.toLowerCase())
    ) {
      return;
    }
    const basePrice = Number(price);
    setVariants((prev) => [
      ...prev,
      {
        id: createVariantId(),
        label: presetLabel,
        price: Number.isFinite(basePrice) && basePrice > 0 ? basePrice : 95000,
        inStock: true,
      },
    ]);
  };

  const handleUpdateVariant = (index: number, patch: Partial<ProductVariant>) => {
    setVariants((prev) =>
      prev.map((variant, idx) => (idx === index ? { ...variant, ...patch } : variant)),
    );
  };

  const handleRemoveVariant = (index: number) => {
    setVariants((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleAddSpec = (label = '') => {
    setSpecs((prev) => [...prev, { label, value: '' }]);
  };

  const handleLoadOlfactoryTemplate = () => {
    setSpecs((prev) => {
      const existing = new Set(prev.map((spec) => spec.label.trim().toLowerCase()));
      const additions = OLFACTORY_TEMPLATE_LABELS.filter(
        (label) => !existing.has(label.toLowerCase()),
      ).map((label) => ({ label, value: '' }));
      return [...prev, ...additions];
    });
  };

  const handleUpdateSpec = (index: number, patch: Partial<ProductSpec>) => {
    setSpecs((prev) => prev.map((spec, idx) => (idx === index ? { ...spec, ...patch } : spec)));
  };

  const handleRemoveSpec = (index: number) => {
    setSpecs((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim() || !brand.trim() || !image.trim() || !description.trim()) {
      setFormError('Completá nombre, marca, imagen y descripción del producto.');
      return;
    }

    const cleanedVariants: ProductVariant[] = [];
    const seenLabels = new Set<string>();
    for (const variant of variants) {
      const trimmedLabel = variant.label.trim();
      if (!trimmedLabel) {
        setFormError('Cada presentación debe tener su medida o ml (ej: 10ml).');
        return;
      }
      const key = trimmedLabel.toLowerCase();
      if (seenLabels.has(key)) {
        setFormError(`La presentación "${trimmedLabel}" está duplicada.`);
        return;
      }
      seenLabels.add(key);
      if (!Number.isFinite(variant.price) || variant.price < 0) {
        setFormError(`Ingresá un precio válido para "${trimmedLabel}".`);
        return;
      }
      cleanedVariants.push({
        id: variant.id,
        label: trimmedLabel,
        price: Math.round(variant.price),
        inStock: Boolean(variant.inStock),
      });
    }

    const cleanedSpecs: ProductSpec[] = [];
    for (const spec of specs) {
      const specLabel = spec.label.trim();
      const specValue = spec.value.trim();
      if (!specLabel && !specValue) continue;
      if (!specLabel || !specValue) {
        setFormError('Cada especificación debe tener etiqueta y valor (o eliminala si no la usás).');
        return;
      }
      cleanedSpecs.push({ label: specLabel, value: specValue });
    }

    const numericPrice = Number(price);
    if (cleanedVariants.length === 0 && (!Number.isFinite(numericPrice) || numericPrice < 0)) {
      setFormError('Ingresá un precio válido en Guaraníes.');
      return;
    }

    const finalHasVariants = cleanedVariants.length > 0;
    const finalInStockVariants = cleanedVariants.filter((v) => v.inStock);
    const finalPricePool = finalInStockVariants.length > 0 ? finalInStockVariants : cleanedVariants;
    const finalPrice = finalHasVariants
      ? Math.min(...finalPricePool.map((v) => v.price))
      : Math.round(numericPrice);
    const finalVolumeMl = finalHasVariants
      ? cleanedVariants.map((v) => v.label).join(' / ').slice(0, 40)
      : volumeMl.trim() || undefined;
    const finalInStock = finalHasVariants ? finalInStockVariants.length > 0 : inStock;

    const newProduct: Product = {
      id: editingProduct ? editingProduct.id : `prod-${Date.now()}`,
      name: name.trim(),
      brand: brand.trim(),
      category,
      volumeMl: finalVolumeMl,
      price: finalPrice,
      image: image.trim(),
      description: description.trim(),
      inStock: finalInStock,
      featured,
      variants: finalHasVariants ? cleanedVariants : undefined,
      specs: cleanedSpecs.length > 0 ? cleanedSpecs : undefined,
    };

    setIsSaving(true);
    try {
      await onSave(newProduct);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'No se pudo guardar el producto.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#111318] border border-white/20 rounded-2xl p-5 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            {editingProduct ? 'Editar Producto' : 'Nuevo Producto en Catálogo'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-white"
            aria-label="Cerrar modal"
          >
            <X className="icon-md" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="text-gray-400 uppercase font-semibold block mb-1">Nombre *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Bleu de Chanel Eau de Parfum"
              className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#E32636]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-gray-400 uppercase font-semibold block mb-1">Marca *</label>
              <input
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Ej: Chanel"
                className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#E32636]"
              />
            </div>
            <div>
              <label className="text-gray-400 uppercase font-semibold block mb-1">Categoría *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Product['category'])}
                className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none"
              >
                <option value="perfumes">Perfumes & Decants (Sellados / Fraccionado)</option>
                <option value="ropa">Ropa / Streetwear</option>
                <option value="accesorios">Accesorios & Billeteras</option>
                <option value="cuidado">Grooming & Auto Care</option>
              </select>
            </div>
          </div>

          {/* Presentaciones / Variantes por ml */}
          <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-white font-bold uppercase tracking-wider block">
                  Presentaciones por ml (Precio y Stock)
                </span>
                <span className="text-[11px] text-gray-400">
                  Cargá opciones como 5ml, 10ml o 100ml con su precio y disponibilidad individual.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleAddVariant('')}
                className="shrink-0 px-3 py-1.5 rounded-lg bg-[#E32636]/20 hover:bg-[#E32636] text-[#E32636] hover:text-white border border-[#E32636]/40 font-bold flex items-center gap-1.5 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar presentación</span>
              </button>
            </div>

            {/* Quick ML Preset Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] text-gray-500 uppercase font-semibold mr-1">
                Atajos ml:
              </span>
              {QUICK_ML_PRESETS.map((preset) => {
                const alreadyAdded = variants.some(
                  (v) => v.label.trim().toLowerCase() === preset.toLowerCase(),
                );
                return (
                  <button
                    key={preset}
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => handleAddVariant(preset)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold border transition-all ${
                      alreadyAdded
                        ? 'bg-white/[0.02] border-white/5 text-gray-600 cursor-not-allowed'
                        : 'bg-[#20BFFF]/10 hover:bg-[#20BFFF]/20 border-[#20BFFF]/30 text-[#20BFFF]'
                    }`}
                  >
                    + {preset}
                  </button>
                );
              })}
            </div>

            {hasVariants ? (
              <div className="space-y-2">
                {variants.map((variant, index) => (
                  <div
                    key={variant.id}
                    className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[#111318] border border-white/10"
                  >
                    <div className="col-span-4 sm:col-span-3">
                      <label className="text-[10px] text-gray-500 uppercase block mb-0.5">
                        Medida / ml
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ej: 10ml"
                        value={variant.label}
                        onChange={(e) => handleUpdateVariant(index, { label: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/10 text-white font-mono focus:outline-none focus:border-[#20BFFF]"
                      />
                    </div>
                    <div className="col-span-5 sm:col-span-4">
                      <label className="text-[10px] text-gray-500 uppercase block mb-0.5">
                        Precio (Gs.)
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={variant.price}
                        onChange={(e) =>
                          handleUpdateVariant(index, { price: Number(e.target.value) })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/10 text-white font-mono focus:outline-none focus:border-[#E32636]"
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-4 flex items-end justify-end gap-1.5 h-full pt-4">
                      <button
                        type="button"
                        onClick={() => handleUpdateVariant(index, { inStock: !variant.inStock })}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all ${
                          variant.inStock
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                            : 'bg-red-500/15 border-red-500/40 text-red-400'
                        }`}
                      >
                        {variant.inStock ? 'En stock' : 'Agotado'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveVariant(index)}
                        title="Quitar presentación"
                        className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="text-[11px] text-gray-400 flex items-center justify-between pt-1">
                  <span>
                    Resumen: {availableVariants.length} de {variants.length} en stock
                  </span>
                  <span className="font-mono font-bold text-white">
                    Precio base mostrado: {formatPrice(derivedMinPrice)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">
                    Volumen / Medida (opcional)
                  </label>
                  <input
                    placeholder="Ej: 100ml, Talle M, 30ml"
                    value={volumeMl}
                    onChange={(e) => setVolumeMl(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#E32636]"
                  />
                </div>
                <div>
                  <label className="text-gray-400 uppercase font-semibold block mb-1">
                    Precio (Gs.) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white font-mono focus:outline-none focus:border-[#E32636]"
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="text-gray-400 uppercase font-semibold block mb-1">
              URL de Imagen *
            </label>
            <input
              required
              value={image}
              onChange={(e) => setImage(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#E32636]"
            />
          </div>

          <div>
            <label className="text-gray-400 uppercase font-semibold block mb-1">
              Descripción completa *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describí el aroma, materiales, origen o detalles que el cliente verá al abrir el producto."
              className="w-full px-3 py-2 rounded-xl bg-black border border-white/10 text-white focus:outline-none focus:border-[#E32636]"
            />
          </div>

          {/* Notas olfativas / Especificaciones técnicas */}
          <div className="p-3.5 rounded-xl bg-black/50 border border-white/10 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#E32636]" />
                <span className="text-white font-bold uppercase tracking-wider">
                  Notas olfativas / Especificaciones
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleLoadOlfactoryTemplate}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 text-[11px] font-semibold"
                >
                  Plantilla olfativa
                </button>
                <button
                  type="button"
                  onClick={() => handleAddSpec('')}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-white border border-white/10 text-[11px] font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Agregar dato</span>
                </button>
              </div>
            </div>

            {specs.length === 0 ? (
              <p className="text-[11px] text-gray-500">
                Opcional: agregá notas de salida, corazón, fondo, concentración o material del producto.
              </p>
            ) : (
              <div className="space-y-2">
                {specs.map((spec, index) => (
                  <div key={index} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Etiqueta (ej: Notas de Salida)"
                      value={spec.label}
                      onChange={(e) => handleUpdateSpec(index, { label: e.target.value })}
                      className="col-span-5 px-2.5 py-1.5 rounded-lg bg-[#111318] border border-white/10 text-white focus:outline-none focus:border-[#E32636]"
                    />
                    <input
                      type="text"
                      placeholder="Detalle (ej: Bergamota, Pomelo)"
                      value={spec.value}
                      onChange={(e) => handleUpdateSpec(index, { value: e.target.value })}
                      className="col-span-6 px-2.5 py-1.5 rounded-lg bg-[#111318] border border-white/10 text-white focus:outline-none focus:border-[#E32636]"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveSpec(index)}
                      title="Eliminar dato"
                      className="col-span-1 p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            {!hasVariants && (
              <label className="flex items-center gap-2 cursor-pointer text-gray-300">
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={(e) => setInStock(e.target.checked)}
                  className="rounded bg-black border-white/20 text-[#E32636]"
                />
                <span>En Stock / Disponible</span>
              </label>
            )}

            <label className="flex items-center gap-2 cursor-pointer text-gray-300">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="rounded bg-black border-white/20 text-[#E32636]"
              />
              <span>Producto Destacado</span>
            </label>
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-semibold">
              {formError}
            </div>
          )}

          <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/[0.04] text-gray-400 hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-[#E32636] hover:bg-[#d02030] disabled:opacity-50 text-white font-bold uppercase"
            >
              {isSaving ? 'Guardando...' : 'Guardar Producto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
