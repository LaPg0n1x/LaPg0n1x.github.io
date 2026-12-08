import {Heart, Minus, Plus, Star} from 'lucide-react';
import type {Dish} from '../types/food';
import {formatPrice} from '../utils/format';
import {DishMedia} from './DishMedia';

interface DishCardProps {
  dish: Dish;
  restaurantName: string;
  isFavorite: boolean;
  cartQuantity: number;
  onToggleFavorite: (dishId: string) => void;
  onOpenDetails: (dish: Dish) => void;
  onQuickAdd: (dish: Dish) => void;
  onUpdateDefaultQuantity: (dish: Dish, delta: number) => void;
}

export function DishCard({
  dish,
  restaurantName,
  isFavorite,
  cartQuantity,
  onToggleFavorite,
  onOpenDetails,
  onQuickAdd,
  onUpdateDefaultQuantity,
}: DishCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E6E1D8] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* 4:3 Image / Illustration Slot */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2EFEA]">
        <button
          type="button"
          onClick={() => onOpenDetails(dish)}
          aria-label={`Настроить и подробнее о блюде ${dish.name}`}
          className="block h-full w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#EA580C]"
        >
          <DishMedia
            name={dish.name}
            image={dish.image}
            illustration={dish.illustration}
            className="h-full w-full"
          />
        </button>

        {dish.tag && (
          <span className="pointer-events-none absolute left-3 top-3 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#18181B] shadow-sm">
            {dish.tag}
          </span>
        )}

        <button
          type="button"
          onClick={() => onToggleFavorite(dish.id)}
          aria-label={isFavorite ? `Убрать ${dish.name} из избранного` : `Добавить ${dish.name} в избранное`}
          aria-pressed={isFavorite}
          className="absolute right-2.5 top-2.5 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-white/95 text-[#18181B] shadow-sm transition-colors hover:bg-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
        >
          <Heart
            className={`h-4 w-4 transition-colors ${
              isFavorite ? 'fill-[#EA580C] text-[#EA580C]' : 'text-[#57534E]'
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          {/* Clean Unboxed Metadata */}
          <div className="flex items-center gap-1.5 text-xs text-[#64605B] truncate">
            <span className="font-medium text-[#57534E] truncate">{restaurantName}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums shrink-0">{dish.prepMinutes} мин</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums shrink-0">{dish.weightLabel}</span>
          </div>

          <button
            type="button"
            onClick={() => onOpenDetails(dish)}
            className="mt-2 block text-left text-base font-bold leading-snug text-[#18181B] transition-colors group-hover:text-[#EA580C] cursor-pointer focus-visible:outline-none focus-visible:underline"
          >
            {dish.name}
          </button>

          <p className="mt-1.5 text-sm leading-relaxed text-[#64605B] line-clamp-2">
            {dish.description}
          </p>
        </div>

        {/* Price & Action Footer */}
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#F2EFEA] pt-4">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-base font-bold text-[#18181B] tabular-nums">
              {formatPrice(dish.price)}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#64605B] tabular-nums">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              {dish.rating.toFixed(1)}
            </span>
          </div>

          {cartQuantity === 0 ? (
            <button
              type="button"
              onClick={() => onQuickAdd(dish)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#F2EFEA] px-3.5 py-2 text-xs font-semibold text-[#18181B] transition-colors hover:bg-[#EA580C] hover:text-white active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>В корзину</span>
            </button>
          ) : (
            <div
              className="inline-flex min-h-[40px] items-center rounded-xl bg-[#18181B] text-white"
              role="group"
              aria-label={`Количество ${dish.name}`}
            >
              <button
                type="button"
                onClick={() => onUpdateDefaultQuantity(dish, -1)}
                aria-label="Уменьшить количество"
                className="flex h-10 w-10 items-center justify-center rounded-l-xl hover:bg-[#27272A] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="min-w-[24px] text-center font-mono text-xs font-semibold tabular-nums">
                {cartQuantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdateDefaultQuantity(dish, 1)}
                aria-label="Увеличить количество"
                className="flex h-10 w-10 items-center justify-center rounded-r-xl hover:bg-[#27272A] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
