import {useEffect, useState} from 'react';
import {Check, CreditCard, Minus, Plus, ShoppingBag, Tag, Trash2, X} from 'lucide-react';
import type {CartItem, DeliveryMode, PaymentMethod} from '../types/food';
import {formatPrice, pluralizeItems} from '../utils/format';
import {DishMedia} from './DishMedia';

const FREE_DELIVERY_THRESHOLD = 1500;
const BASE_DELIVERY_FEE = 199;

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  deliveryMode: DeliveryMode;
  onChangeMode: (mode: DeliveryMode) => void;
  address: string;
  onChangeAddress: (addr: string) => void;
  onUpdateQuantity: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onClearCart: () => void;
  onPlaceOrder: (payload: {
    address: string;
    apartment: string;
    leaveAtDoor: boolean;
    paymentMethod: PaymentMethod;
    promoCode?: string;
    subtotal: number;
    discount: number;
    deliveryFee: number;
    total: number;
  }) => void;
}

export function CartDrawer({
  isOpen,
  onClose,
  items,
  deliveryMode,
  onChangeMode,
  address,
  onChangeAddress,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onPlaceOrder,
}: CartDrawerProps) {
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoFeedback, setPromoFeedback] = useState<{type: 'ok' | 'err'; text: string} | null>(
    null,
  );
  const [apartment, setApartment] = useState('');
  const [leaveAtDoor, setLeaveAtDoor] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  const pickupDiscount = deliveryMode === 'pickup' ? Math.round(subtotal * 0.1) : 0;
  const promoDiscount =
    appliedPromo === 'VKUS15' ? Math.round(subtotal * 0.15) : 0;
  const discount = pickupDiscount + promoDiscount;

  const isFreeDelivery =
    deliveryMode === 'pickup' ||
    subtotal >= FREE_DELIVERY_THRESHOLD ||
    appliedPromo === 'FREEDEL';
  const deliveryFee = items.length === 0 || isFreeDelivery ? 0 : BASE_DELIVERY_FEE;
  const total = Math.max(0, subtotal - discount + deliveryFee);

  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const freeProgress = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (code === 'VKUS15') {
      setAppliedPromo('VKUS15');
      setPromoFeedback({type: 'ok', text: 'Промокод VKUS15 применён: скидка 15%'});
    } else if (code === 'FREEDEL') {
      setAppliedPromo('FREEDEL');
      setPromoFeedback({type: 'ok', text: 'Промокод FREEDEL применён: бесплатная доставка'});
    } else {
      setPromoFeedback({
        type: 'err',
        text: 'Промокод не найден. Попробуйте VKUS15 или FREEDEL',
      });
    }
  };

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    onPlaceOrder({
      address: deliveryMode === 'pickup' ? 'Пункт выдачи: пр. Чуй, 155, Бишкек' : address,
      apartment: apartment.trim(),
      leaveAtDoor,
      paymentMethod,
      promoCode: appliedPromo ?? undefined,
      subtotal,
      discount,
      deliveryFee,
      total,
    });
    setAppliedPromo(null);
    setPromoInput('');
    setPromoFeedback(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Корзина заказа"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col bg-[#FAF9F7] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#E6E1D8] bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#18181B]">Корзина</h2>
            {totalCount > 0 && (
              <p className="text-xs text-[#64605B] tabular-nums">{pluralizeItems(totalCount)}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#64605B] hover:bg-[#F2EFEA] hover:text-[#18181B] cursor-pointer"
              >
                Очистить
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть корзину"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-[#F2EFEA] text-[#18181B] hover:bg-[#E6E1D8] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Empty State */}
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F2EFEA] text-[#64605B]">
              <ShoppingBag className="h-7 w-7" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#18181B]">В корзине пока пусто</h3>
            <p className="mt-1.5 text-sm text-[#64605B]">
              Добавьте блюда из меню, чтобы оформить доставку за 25–35 минут.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 min-h-[44px] rounded-xl bg-[#18181B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#27272A] cursor-pointer"
            >
              Перейти к меню
            </button>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Free Delivery Progress */}
              {deliveryMode === 'delivery' && (
                <div className="rounded-2xl border border-[#E6E1D8] bg-white p-4">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#18181B]">
                      {isFreeDelivery
                        ? 'Бесплатная доставка активирована'
                        : `До бесплатной доставки ещё ${formatPrice(remainingForFree)}`}
                    </span>
                    <span className="font-mono text-[#64605B] tabular-nums">{freeProgress}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F2EFEA]">
                    <div
                      className={`h-full transition-all duration-300 ${
                        isFreeDelivery ? 'bg-[#15803D]' : 'bg-[#EA580C]'
                      }`}
                      style={{width: `${freeProgress}%`}}
                    />
                  </div>
                </div>
              )}

              {/* Cart Items */}
              <div className="divide-y divide-[#E6E1D8] rounded-2xl border border-[#E6E1D8] bg-white">
                {items.map((item) => (
                  <div key={item.cartKey} className="flex gap-3.5 p-4">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F2EFEA]">
                      <DishMedia
                        name={item.name}
                        image={item.image}
                        illustration={item.illustration}
                        className="h-full w-full"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-[#18181B] leading-snug">
                            {item.name}
                          </h3>
                          <p className="text-xs text-[#64605B]">
                            {item.variantLabel}
                            {item.addonLabels.length > 0 && ` · ${item.addonLabels.join(', ')}`}
                          </p>
                          {item.note && (
                            <p className="mt-0.5 text-xs italic text-[#78716C]">«{item.note}»</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.cartKey)}
                          aria-label={`Удалить ${item.name}`}
                          className="rounded-lg p-1.5 text-[#9C968E] hover:bg-[#F2EFEA] hover:text-[#18181B] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-[#E6E1D8] bg-[#FAF9F7]">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartKey, -1)}
                            aria-label="Уменьшить количество"
                            className="flex h-8 w-8 items-center justify-center text-[#18181B] hover:bg-[#F2EFEA] rounded-l-lg cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="min-w-[24px] text-center font-mono text-xs font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartKey, 1)}
                            aria-label="Увеличить количество"
                            className="flex h-8 w-8 items-center justify-center text-[#18181B] hover:bg-[#F2EFEA] rounded-r-lg cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <span className="font-mono text-sm font-bold text-[#18181B] tabular-nums">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code */}
              <div className="rounded-2xl border border-[#E6E1D8] bg-white p-4">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9C968E]"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Промокод (VKUS15 или FREEDEL)"
                      className="min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] pl-9 pr-3 text-sm text-[#18181B] placeholder:text-[#9C968E] focus:border-[#EA580C] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="min-h-[42px] rounded-xl bg-[#F2EFEA] px-4 text-xs font-semibold text-[#18181B] hover:bg-[#E6E1D8] cursor-pointer whitespace-nowrap"
                  >
                    Применить
                  </button>
                </div>
                {promoFeedback && (
                  <p
                    className={`mt-2 text-xs font-medium ${
                      promoFeedback.type === 'ok' ? 'text-[#15803D]' : 'text-red-600'
                    }`}
                  >
                    {promoFeedback.text}
                  </p>
                )}
              </div>

              {/* Delivery & Payment Details */}
              <div className="space-y-4 rounded-2xl border border-[#E6E1D8] bg-white p-4">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F2EFEA] p-1">
                  <button
                    type="button"
                    onClick={() => onChangeMode('delivery')}
                    className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      deliveryMode === 'delivery'
                        ? 'bg-white text-[#18181B] shadow-sm'
                        : 'text-[#64605B]'
                    }`}
                  >
                    Доставка
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeMode('pickup')}
                    className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      deliveryMode === 'pickup'
                        ? 'bg-white text-[#18181B] shadow-sm'
                        : 'text-[#64605B]'
                    }`}
                  >
                    Самовывоз (-10%)
                  </button>
                </div>

                {deliveryMode === 'delivery' ? (
                  <div className="space-y-2.5">
                    <div>
                      <label htmlFor="cart-address" className="block text-xs font-semibold text-[#57534E]">
                        Адрес доставки
                      </label>
                      <input
                        id="cart-address"
                        type="text"
                        required
                        value={address}
                        onChange={(e) => onChangeAddress(e.target.value)}
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 text-sm text-[#18181B] focus:border-[#EA580C] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-2.5">
                      <input
                        type="text"
                        value={apartment}
                        onChange={(e) => setApartment(e.target.value)}
                        placeholder="Кв / офис, подъезд, домофон"
                        className="min-h-[40px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 text-sm text-[#18181B] placeholder:text-[#9C968E] focus:border-[#EA580C] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setLeaveAtDoor((v) => !v)}
                      className="flex min-h-[38px] w-full items-center justify-between rounded-xl px-1 text-left text-xs font-medium text-[#57534E] cursor-pointer"
                    >
                      <span>Оставить заказ у двери</span>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors ${
                          leaveAtDoor
                            ? 'border-[#EA580C] bg-[#EA580C] text-white'
                            : 'border-[#D4CEC3] bg-white'
                        }`}
                      >
                        {leaveAtDoor && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-[#57534E]">
                    Заказ будет готов через 15–20 минут по адресу:{' '}
                    <span className="font-semibold text-[#18181B]">пр. Чуй, 155, Бишкек</span>.
                    Скидка 10% за самовывоз применена автоматически.
                  </p>
                )}

                {/* Payment Method */}
                <div>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#57534E]">
                    <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                    Способ оплаты
                  </span>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {(
                      [
                        {id: 'card', label: 'Картой'},
                        {id: 'mbank', label: 'МБанк QR'},
                        {id: 'cash', label: 'Курьеру'},
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`min-h-[38px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                          paymentMethod === opt.id
                            ? 'border-[#18181B] bg-[#18181B] text-white'
                            : 'border-[#E6E1D8] bg-[#FAF9F7] text-[#57534E] hover:border-[#D4CEC3]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Summary & Checkout CTA */}
            <div className="border-t border-[#E6E1D8] bg-white px-6 py-4 space-y-3">
              <div className="space-y-1 text-xs text-[#64605B]">
                <div className="flex justify-between">
                  <span>Блюда</span>
                  <span className="font-mono tabular-nums text-[#18181B]">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#15803D]">
                    <span>Скидка</span>
                    <span className="font-mono tabular-nums">−{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>{deliveryMode === 'pickup' ? 'Самовывоз' : 'Доставка'}</span>
                  <span className="font-mono tabular-nums text-[#18181B]">
                    {deliveryFee === 0 ? 'Бесплатно' : formatPrice(deliveryFee)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                className="flex min-h-[48px] w-full items-center justify-between rounded-xl bg-[#EA580C] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#C2410C] active:scale-[0.98] cursor-pointer"
              >
                <span>Оформить заказ</span>
                <span className="font-mono tabular-nums">{formatPrice(total)}</span>
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}
