import {ArrowRight, Heart, MapPin, SlidersHorizontal, Star} from 'lucide-react';
import type {Dish, Restaurant} from '../types/food';
import {formatPrice, pluralizeItems} from '../utils/format';

interface RestaurantGridProps {
  restaurants: Restaurant[];
  dishes: Dish[];
  favoriteRestaurantIds: string[];
  onToggleFavoriteRestaurant: (id: string) => void;
  onSelectRestaurant: (restaurantId: string) => void;
  onOpenAdmin: () => void;
}

export function RestaurantGrid({
  restaurants,
  dishes,
  favoriteRestaurantIds,
  onToggleFavoriteRestaurant,
  onSelectRestaurant,
  onOpenAdmin,
}: RestaurantGridProps) {
  const dishCountMap = dishes.reduce<Record<string, number>>((acc, d) => {
    acc[d.restaurantId] = (acc[d.restaurantId] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#18181B]">
            Рестораны Бишкека
          </h2>
          <p className="mt-1 text-sm text-[#64605B]">
            Выберите ресторан, чтобы открыть его меню, или управляйте списком в панели администратора
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAdmin}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E6E1D8] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] transition-colors hover:border-[#EA580C] hover:text-[#EA580C] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Настроить в админке</span>
        </button>
      </div>

      {restaurants.length === 0 ? (
        <div className="rounded-3xl border border-[#E6E1D8] bg-white p-10 text-center">
          <p className="text-base font-bold text-[#18181B]">Список ресторанов пуст</p>
          <p className="mt-1 text-sm text-[#64605B]">
            Добавьте первый ресторан Бишкека в панели администратора.
          </p>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="mt-5 min-h-[42px] rounded-xl bg-[#EA580C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
          >
            Открыть админ-панель
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {restaurants.map((rest) => {
            const isFav = favoriteRestaurantIds.includes(rest.id);
            const count = dishCountMap[rest.id] ?? 0;
            return (
              <article
                key={rest.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#E6E1D8] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F2EFEA]">
                  <img
                    src={rest.highlightDishImage}
                    alt={rest.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                  <button
                    type="button"
                    onClick={() => onToggleFavoriteRestaurant(rest.id)}
                    aria-label={isFav ? `Убрать ${rest.name} из избранного` : `Добавить ${rest.name} в избранное`}
                    aria-pressed={isFav}
                    className="absolute right-3 top-3 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-white/95 shadow-sm hover:bg-white cursor-pointer"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        isFav ? 'fill-[#EA580C] text-[#EA580C]' : 'text-[#57534E]'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#64605B]">
                      <span className="font-semibold text-[#EA580C]">{rest.city}</span>
                      <span aria-hidden="true">·</span>
                      <span>{rest.cuisine}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {rest.deliveryMin}–{rest.deliveryMax} мин
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <h3 className="text-lg font-bold text-[#18181B]">{rest.name}</h3>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#18181B] tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                        {rest.rating.toFixed(1)}
                      </span>
                    </div>

                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#64605B]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#9C968E]" aria-hidden="true" />
                      <span className="truncate">{rest.address}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums shrink-0">от {formatPrice(rest.minOrder)}</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectRestaurant(rest.id)}
                    className="mt-5 inline-flex min-h-[42px] w-full items-center justify-between rounded-xl bg-[#F2EFEA] px-4 py-2 text-sm font-semibold text-[#18181B] transition-colors hover:bg-[#18181B] hover:text-white cursor-pointer"
                  >
                    <span>Открыть меню ({pluralizeItems(count)})</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
