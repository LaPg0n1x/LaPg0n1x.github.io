import {useEffect, useState} from 'react';
import {Check, Minus, Plus, X} from 'lucide-react';
import type {Dish} from '../types/food';
import {formatPrice} from '../utils/format';
import {DishMedia} from './DishMedia';

interface DishModalProps {
  dish: Dish | null;
  restaurantName: string;
  onClose: () => void;
  onAddConfigured: (payload: {
    dish: Dish;
    variantId: string;
    variantLabel: string;
    addonIds: string[];
    addonLabels: string[];
    note: string;
    unitPrice: number;
    quantity: number;
  }) => void;
}

export function DishModal({dish, restaurantName, onClose, onAddConfigured}: DishModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (dish) {
      setSelectedVariantId(dish.variants[0]?.id ?? 'std');
      setSelectedAddonIds([]);
      setNote('');
      setQuantity(1);
    }
  }, [dish]);

  useEffect(() => {
    if (!dish) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [dish, onClose]);

  if (!dish) return null;

  const activeVariant =
    dish.variants.find((v) => v.id === selectedVariantId) ?? dish.variants[0];
  const activeAddons = dish.addons.filter((a) => selectedAddonIds.includes(a.id));
  const addonsSum = activeAddons.reduce((sum, a) => sum + a.price, 0);
  const unitPrice = dish.price + (activeVariant?.priceDelta ?? 0) + addonsSum;
  const totalPrice = unitPrice * quantity;

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = () => {
    onAddConfigured({
      dish,
      variantId: activeVariant?.id ?? 'std',
      variantLabel: activeVariant?.label ?? 'Стандарт',
      addonIds: activeAddons.map((a) => a.id),
      addonLabels: activeAddons.map((a) => a.label),
      note: note.trim(),
      unitPrice,
      quantity,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="mx-auto my-2.5 h-1 w-10 rounded-full bg-[#D4CEC3] sm:hidden" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть окно блюда"
          className="absolute right-4 top-4 z-10 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-white/95 text-[#18181B] shadow-sm hover:bg-[#F2EFEA] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="aspect-[16/10] w-full bg-[#F2EFEA]">
            <DishMedia
              name={dish.name}
              image={dish.image}
              illustration={dish.illustration}
              className="h-full w-full"
            />
          </div>

          <div className="space-y-6 p-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64605B]">
                <span className="font-semibold text-[#EA580C]">{restaurantName}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{dish.weightLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{dish.calories} ккал</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{dish.prepMinutes} мин</span>
              </div>

              <h2
                id="dish-modal-title"
                className="mt-2 text-2xl font-extrabold tracking-tight text-[#18181B]"
              >
                {dish.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                {dish.description}
              </p>
            </div>

            {/* Variants */}
            {dish.variants.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-[#18181B]">Размер и основа</h3>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {dish.variants.map((variant) => {
                    const selected = variant.id === activeVariant?.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariantId(variant.id)}
                        className={`flex min-h-[46px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#EA580C] bg-orange-50/70 font-semibold text-[#18181B]'
                            : 'border-[#E6E1D8] bg-white text-[#57534E] hover:border-[#D4CEC3]'
                        }`}
                      >
                        <span>{variant.label}</span>
                        <span className="font-mono text-xs tabular-nums text-[#64605B]">
                          {variant.priceDelta > 0 ? `+${formatPrice(variant.priceDelta)}` : 'В базе'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Addons */}
            {dish.addons.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-[#18181B]">Добавки по желанию</h3>
                <div className="mt-2.5 divide-y divide-[#F2EFEA] rounded-2xl border border-[#E6E1D8]">
                  {dish.addons.map((addon) => {
                    const checked = selectedAddonIds.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() => toggleAddon(addon.id)}
                        className="flex min-h-[48px] w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors hover:bg-[#FAF9F7] cursor-pointer"
                      >
                        <span className="flex items-center gap-3">
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors ${
                              checked
                                ? 'border-[#EA580C] bg-[#EA580C] text-white'
                                : 'border-[#D4CEC3] bg-white'
                            }`}
                          >
                            {checked && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                          </span>
                          <span className={checked ? 'font-semibold text-[#18181B]' : 'text-[#57534E]'}>
                            {addon.label}
                          </span>
                        </span>
                        <span className="font-mono text-xs tabular-nums text-[#64605B]">
                          {addon.price > 0 ? `+${formatPrice(addon.price)}` : 'Бесплатно'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Kitchen Note */}
            <div>
              <label htmlFor="dish-note" className="block text-sm font-bold text-[#18181B]">
                Комментарий для кухни
              </label>
              <input
                id="dish-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Например: соус отдельно, не добавлять кунжут"
                className="mt-2 w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#9C968E] focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Sticky Footer Action */}
        <div className="flex items-center justify-between gap-4 border-t border-[#E6E1D8] bg-white px-6 py-4">
          <div className="flex items-center rounded-xl border border-[#E6E1D8] bg-[#FAF9F7]">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Уменьшить порции"
              className="flex h-11 w-11 items-center justify-center text-[#18181B] hover:bg-[#F2EFEA] rounded-l-xl cursor-pointer"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-[32px] text-center font-mono text-sm font-bold tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              aria-label="Увеличить порции"
              className="flex h-11 w-11 items-center justify-center text-[#18181B] hover:bg-[#F2EFEA] rounded-r-xl cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#C2410C] active:scale-[0.98] cursor-pointer"
          >
            <span>Добавить в корзину</span>
            <span className="font-mono tabular-nums">· {formatPrice(totalPrice)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
