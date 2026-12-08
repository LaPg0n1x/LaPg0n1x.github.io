import {Bike, CheckCircle2, ChefHat, Clock, MapPin, PackageCheck, RotateCcw} from 'lucide-react';
import type {Order, OrderStage} from '../types/food';
import {formatPrice} from '../utils/format';

interface OrdersViewProps {
  orders: Order[];
  onAdvanceStage: (orderId: string) => void;
  onRepeatOrder: (order: Order) => void;
  onBrowseMenu: () => void;
}

const STAGES: {id: OrderStage; label: string; caption: string; Icon: typeof Clock}[] = [
  {id: 'accepted', label: 'Принят', caption: 'Передали заказ на кухню', Icon: Clock},
  {id: 'cooking', label: 'Готовится', caption: 'Шеф собирает ваши блюда', Icon: ChefHat},
  {id: 'courier', label: 'В пути', caption: 'Курьер уже едет к вам', Icon: Bike},
  {id: 'delivered', label: 'Доставлен', caption: 'Приятного аппетита', Icon: PackageCheck},
];

const PAYMENT_LABEL: Record<Order['paymentMethod'], string> = {
  card: 'Картой онлайн',
  mbank: 'МБанк QR',
  sbp: 'СБП / QR',
  cash: 'При получении',
};

export function OrdersView({
  orders,
  onAdvanceStage,
  onRepeatOrder,
  onBrowseMenu,
}: OrdersViewProps) {
  if (orders.length === 0) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-3xl border border-[#E6E1D8] bg-white p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2EFEA] text-[#64605B]">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-[#18181B]">Активных заказов пока нет</h2>
          <p className="mt-2 text-sm text-[#64605B]">
            Как только вы оформите заказ в корзине, здесь появится трекер готовности и маршрут курьера.
          </p>
          <button
            type="button"
            onClick={onBrowseMenu}
            className="mt-6 min-h-[44px] rounded-xl bg-[#EA580C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
          >
            Выбрать блюда
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold tracking-tight text-[#18181B]">
          Мои заказы и отслеживание
        </h2>
        <p className="mt-1 text-sm text-[#64605B]">
          Статус обновляется автоматически — или переключите этап вручную для проверки
        </p>
      </div>

      <div className="space-y-6">
        {orders.map((order) => {
          const currentIndex = STAGES.findIndex((s) => s.id === order.stage);
          const isDelivered = order.stage === 'delivered';

          return (
            <article
              key={order.id}
              className="overflow-hidden rounded-3xl border border-[#E6E1D8] bg-white p-6 sm:p-8"
            >
              {/* Order Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F2EFEA] pb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64605B]">
                    <span className="font-mono font-semibold text-[#18181B]">{order.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{order.createdAt}</span>
                    <span aria-hidden="true">·</span>
                    <span>{PAYMENT_LABEL[order.paymentMethod]}</span>
                  </div>
                  <h3 className="mt-1.5 text-lg font-extrabold text-[#18181B]">
                    {isDelivered
                      ? 'Заказ доставлен'
                      : `${STAGES[currentIndex]?.label} · ориентировочно ${order.etaMinutes} мин`}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#57534E]">
                    <MapPin className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                    <span>
                      {order.address}
                      {order.apartment ? `, ${order.apartment}` : ''}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {!isDelivered && (
                    <button
                      type="button"
                      onClick={() => onAdvanceStage(order.id)}
                      className="min-h-[40px] rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3.5 py-2 text-xs font-semibold text-[#18181B] hover:border-[#EA580C] hover:text-[#EA580C] cursor-pointer"
                    >
                      Следующий этап
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onRepeatOrder(order)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#18181B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#27272A] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Повторить заказ</span>
                  </button>
                </div>
              </div>

              {/* 4-Stage Progress Stepper */}
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {STAGES.map((stage, idx) => {
                  const completed = idx <= currentIndex;
                  const active = idx === currentIndex;
                  const StageIcon = stage.Icon;

                  return (
                    <div
                      key={stage.id}
                      className={`rounded-2xl border p-3.5 transition-colors ${
                        active
                          ? 'border-[#EA580C] bg-orange-50/60'
                          : completed
                            ? 'border-[#BBF7D0] bg-emerald-50/40'
                            : 'border-[#F2EFEA] bg-[#FAF9F7]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <StageIcon
                          className={`h-4 w-4 ${
                            active
                              ? 'text-[#EA580C]'
                              : completed
                                ? 'text-[#15803D]'
                                : 'text-[#9C968E]'
                          }`}
                          aria-hidden="true"
                        />
                        {completed && (
                          <CheckCircle2
                            className={`h-4 w-4 ${active ? 'text-[#EA580C]' : 'text-[#15803D]'}`}
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div
                        className={`mt-2.5 text-sm font-bold ${
                          completed ? 'text-[#18181B]' : 'text-[#9C968E]'
                        }`}
                      >
                        {stage.label}
                      </div>
                      <div className="mt-0.5 text-xs text-[#64605B]">{stage.caption}</div>
                    </div>
                  );
                })}
              </div>

              {/* Courier + Itemized Summary */}
              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#F2EFEA] pt-5 md:grid-cols-12">
                <div className="rounded-2xl bg-[#FAF9F7] p-4 md:col-span-5">
                  <div className="text-xs font-medium text-[#64605B]">
                    {order.mode === 'pickup' ? 'Пункт выдачи' : 'Ваш курьер'}
                  </div>
                  <div className="mt-1 text-sm font-bold text-[#18181B]">
                    {order.mode === 'pickup' ? 'Стойка выдачи Подача' : order.courierName}
                  </div>
                  <div className="mt-0.5 text-xs text-[#64605B]">
                    {order.mode === 'pickup'
                      ? 'Назовите номер заказа при получении'
                      : `${order.courierTransport} · Термосумка`}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#FAF9F7] p-4 md:col-span-7">
                  <div className="space-y-1.5 text-xs">
                    {order.items.map((item) => (
                      <div key={item.cartKey} className="flex justify-between gap-2 text-[#57534E]">
                        <span className="truncate">
                          {item.quantity} × {item.name} ({item.variantLabel})
                        </span>
                        <span className="font-mono font-medium text-[#18181B] tabular-nums shrink-0">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#E6E1D8] pt-2.5 text-sm font-bold text-[#18181B]">
                    <span>Итого оплачено</span>
                    <span className="font-mono tabular-nums">{formatPrice(order.total)}</span>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
