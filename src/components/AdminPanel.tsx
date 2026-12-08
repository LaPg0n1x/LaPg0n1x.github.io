import {useMemo, useState} from 'react';
import {
  Copy,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Store,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  DRINK_ILLUSTRATION_PRESETS,
  PHOTO_PRESETS,
} from '../data/catalog';
import type {
  CategoryId,
  Dish,
  DishAddon,
  DishVariant,
  DrinkIllustrationKind,
  Restaurant,
} from '../types/food';
import {formatPrice, pluralizeItems} from '../utils/format';
import {DishMedia} from './DishMedia';

type AdminSubTab = 'restaurants' | 'dishes';

interface AdminPanelProps {
  restaurants: Restaurant[];
  dishes: Dish[];
  onSaveRestaurant: (restaurant: Restaurant, isNew: boolean) => void;
  onDeleteRestaurant: (restaurantId: string) => void;
  onSaveDish: (dish: Dish, isNew: boolean) => void;
  onDeleteDish: (dishId: string) => void;
  onResetDefaults: () => void;
}

const DISH_CATEGORIES = CATEGORIES.filter(
  (c): c is {id: Exclude<CategoryId, 'all'>; label: string} => c.id !== 'all',
);

const CATEGORY_LABEL_MAP = Object.fromEntries(
  DISH_CATEGORIES.map((c) => [c.id, c.label]),
) as Record<Exclude<CategoryId, 'all'>, string>;

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function AdminPanel({
  restaurants,
  dishes,
  onSaveRestaurant,
  onDeleteRestaurant,
  onSaveDish,
  onDeleteDish,
  onResetDefaults,
}: AdminPanelProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('restaurants');
  const [search, setSearch] = useState('');
  const [filterRestaurantId, setFilterRestaurantId] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<CategoryId>('all');

  const [confirmDeleteRestId, setConfirmDeleteRestId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Restaurant Form Modal State
  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(null);
  const [isNewRestaurant, setIsNewRestaurant] = useState(false);

  // Dish Form Modal State
  const [editingDish, setEditingDish] = useState<Dish | null>(null);
  const [isNewDish, setIsNewDish] = useState(false);
  const [dishMediaMode, setDishMediaMode] = useState<'photo' | 'illustration'>('photo');

  const restaurantMap = useMemo(
    () => Object.fromEntries(restaurants.map((r) => [r.id, r])),
    [restaurants],
  );

  const dishCountByRestaurant = useMemo(() => {
    return dishes.reduce<Record<string, number>>((acc, dish) => {
      acc[dish.restaurantId] = (acc[dish.restaurantId] ?? 0) + 1;
      return acc;
    }, {});
  }, [dishes]);

  const filteredRestaurants = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return restaurants;
    return restaurants.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.cuisine.toLowerCase().includes(q) ||
        r.address.toLowerCase().includes(q),
    );
  }, [restaurants, search]);

  const filteredDishes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dishes.filter((d) => {
      if (filterRestaurantId !== 'all' && d.restaurantId !== filterRestaurantId) return false;
      if (filterCategory !== 'all' && d.category !== filterCategory) return false;
      if (q) {
        const restName = restaurantMap[d.restaurantId]?.name.toLowerCase() ?? '';
        const matches =
          d.name.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q) ||
          restName.includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [dishes, filterRestaurantId, filterCategory, search, restaurantMap]);

  const openAddRestaurant = () => {
    setIsNewRestaurant(true);
    setEditingRestaurant({
      id: makeId('rest'),
      name: '',
      city: 'Бишкек',
      cuisine: '',
      rating: 4.8,
      reviewsCount: 1,
      deliveryMin: 25,
      deliveryMax: 35,
      minOrder: 500,
      address: '',
      highlightDishImage: PHOTO_PRESETS[0].url,
    });
  };

  const openEditRestaurant = (rest: Restaurant) => {
    setIsNewRestaurant(false);
    setEditingRestaurant({...rest});
  };

  const openAddDish = (preselectedRestaurantId?: string) => {
    const fallbackRestId =
      preselectedRestaurantId && restaurantMap[preselectedRestaurantId]
        ? preselectedRestaurantId
        : filterRestaurantId !== 'all' && restaurantMap[filterRestaurantId]
          ? filterRestaurantId
          : (restaurants[0]?.id ?? '');

    setIsNewDish(true);
    setDishMediaMode('photo');
    setEditingDish({
      id: makeId('dish'),
      restaurantId: fallbackRestId,
      category: 'kyrgyz',
      name: '',
      description: '',
      price: 450,
      weightLabel: '350 г',
      calories: 550,
      prepMinutes: 20,
      rating: 4.9,
      image: PHOTO_PRESETS[0].url,
      tag: '',
      variants: [{id: 'std', label: 'Стандартная порция', priceDelta: 0}],
      addons: [],
    });
  };

  const openEditDish = (dish: Dish) => {
    setIsNewDish(false);
    setDishMediaMode(dish.illustration ? 'illustration' : 'photo');
    setEditingDish({
      ...dish,
      variants: dish.variants.map((v) => ({...v})),
      addons: dish.addons.map((a) => ({...a})),
    });
  };

  const handleDuplicateDish = (dish: Dish) => {
    const copy: Dish = {
      ...dish,
      id: makeId('dish'),
      name: `${dish.name} (копия)`,
      variants: dish.variants.map((v) => ({...v})),
      addons: dish.addons.map((a) => ({...a})),
    };
    onSaveDish(copy, true);
  };

  const handleSubmitRestaurant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRestaurant) return;
    if (!editingRestaurant.name.trim() || !editingRestaurant.address.trim()) return;

    onSaveRestaurant(
      {
        ...editingRestaurant,
        name: editingRestaurant.name.trim(),
        cuisine: editingRestaurant.cuisine.trim() || 'Городская кухня',
        address: editingRestaurant.address.trim(),
        city: 'Бишкек',
        rating: Math.min(5, Math.max(1, Number(editingRestaurant.rating) || 4.8)),
        deliveryMin: Math.max(5, Number(editingRestaurant.deliveryMin) || 20),
        deliveryMax: Math.max(
          Number(editingRestaurant.deliveryMin) || 20,
          Number(editingRestaurant.deliveryMax) || 35,
        ),
        minOrder: Math.max(0, Number(editingRestaurant.minOrder) || 0),
        highlightDishImage:
          editingRestaurant.highlightDishImage.trim() || PHOTO_PRESETS[0].url,
      },
      isNewRestaurant,
    );
    setEditingRestaurant(null);
  };

  const handleSubmitDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDish) return;
    if (!editingDish.name.trim() || !editingDish.restaurantId) return;

    const cleanedVariants: DishVariant[] = editingDish.variants
      .filter((v) => v.label.trim())
      .map((v) => ({
        id: v.id || makeId('var'),
        label: v.label.trim(),
        priceDelta: Number(v.priceDelta) || 0,
      }));

    const cleanedAddons: DishAddon[] = editingDish.addons
      .filter((a) => a.label.trim())
      .map((a) => ({
        id: a.id || makeId('add'),
        label: a.label.trim(),
        price: Math.max(0, Number(a.price) || 0),
      }));

    const prepared: Dish = {
      ...editingDish,
      name: editingDish.name.trim(),
      description:
        editingDish.description.trim() || 'Приготовлено по фирменному рецепту кухни.',
      price: Math.max(1, Number(editingDish.price) || 100),
      weightLabel: editingDish.weightLabel.trim() || '350 г',
      calories: Math.max(0, Number(editingDish.calories) || 0),
      prepMinutes: Math.max(5, Number(editingDish.prepMinutes) || 20),
      rating: Math.min(5, Math.max(1, Number(editingDish.rating) || 4.8)),
      tag: editingDish.tag?.trim() || undefined,
      image: dishMediaMode === 'photo' ? editingDish.image?.trim() || PHOTO_PRESETS[0].url : undefined,
      illustration:
        dishMediaMode === 'illustration'
          ? editingDish.illustration ?? 'maksym'
          : undefined,
      variants:
        cleanedVariants.length > 0
          ? cleanedVariants
          : [{id: 'std', label: 'Стандартная порция', priceDelta: 0}],
      addons: cleanedAddons,
    };

    onSaveDish(prepared, isNewDish);
    setEditingDish(null);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Workspace Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E6E1D8] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold text-[#EA580C]">Панель управления · Бишкек</p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#18181B]">
            Настройка ресторанов и меню
          </h2>
          <p className="mt-1 text-sm text-[#64605B]">
            Добавляйте новые заведения Бишкека, редактируйте блюда, цены, порции и добавки
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E6E1D8] bg-white px-3.5 py-2 text-xs font-semibold text-[#57534E] hover:border-[#D4CEC3] hover:text-[#18181B] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Сбросить каталог</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5">
              <span className="text-xs font-medium text-red-800">Восстановить исходный?</span>
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                Да
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[#18181B] hover:bg-[#F2EFEA] cursor-pointer"
              >
                Отмена
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={openAddRestaurant}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#18181B] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] hover:bg-[#F2EFEA] whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Добавить ресторан</span>
          </button>

          <button
            type="button"
            onClick={() => openAddDish()}
            disabled={restaurants.length === 0}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Добавить блюдо</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation & Filters */}
      <div className="mt-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="inline-flex rounded-xl bg-[#F2EFEA] p-1 self-start" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'restaurants'}
            onClick={() => setSubTab('restaurants')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'restaurants'
                ? 'bg-white text-[#18181B] shadow-sm'
                : 'text-[#64605B] hover:text-[#18181B]'
            }`}
          >
            <Store className="h-4 w-4" aria-hidden="true" />
            <span>Рестораны</span>
            <span className="font-mono text-xs tabular-nums text-[#64605B]">
              ({restaurants.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'dishes'}
            onClick={() => setSubTab('dishes')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'dishes'
                ? 'bg-white text-[#18181B] shadow-sm'
                : 'text-[#64605B] hover:text-[#18181B]'
            }`}
          >
            <Utensils className="h-4 w-4" aria-hidden="true" />
            <span>Меню и блюда</span>
            <span className="font-mono text-xs tabular-nums text-[#64605B]">
              ({dishes.length})
            </span>
          </button>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          {subTab === 'dishes' && (
            <>
              <select
                value={filterRestaurantId}
                onChange={(e) => setFilterRestaurantId(e.target.value)}
                aria-label="Фильтр по ресторану"
                className="min-h-[42px] rounded-xl border border-[#E6E1D8] bg-white px-3 text-sm font-medium text-[#18181B] focus:border-[#EA580C] focus:outline-none cursor-pointer"
              >
                <option value="all">Все рестораны</option>
                {restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>

              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value as CategoryId)}
                aria-label="Фильтр по категории"
                className="min-h-[42px] rounded-xl border border-[#E6E1D8] bg-white px-3 text-sm font-medium text-[#18181B] focus:border-[#EA580C] focus:outline-none cursor-pointer"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </>
          )}

          <div className="relative min-w-[240px]">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9C968E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                subTab === 'restaurants'
                  ? 'Найти ресторан или улицу...'
                  : 'Найти блюдо или ресторан...'
              }
              className="min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-white pl-10 pr-8 text-sm text-[#18181B] placeholder:text-[#9C968E] focus:border-[#EA580C] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Restaurants Table */}
      {subTab === 'restaurants' && (
        <div className="mt-6 overflow-hidden rounded-2xl border border-[#E6E1D8] bg-white">
          {filteredRestaurants.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-base font-bold text-[#18181B]">Рестораны не найдены</p>
              <p className="mt-1 text-sm text-[#64605B]">
                Измените поисковый запрос или добавьте новый ресторан Бишкека.
              </p>
              <button
                type="button"
                onClick={openAddRestaurant}
                className="mt-4 min-h-[42px] rounded-xl bg-[#EA580C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
              >
                + Добавить ресторан
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E6E1D8]">
              {filteredRestaurants.map((rest) => {
                const restDishesCount = dishCountByRestaurant[rest.id] ?? 0;
                const isConfirming = confirmDeleteRestId === rest.id;

                return (
                  <div
                    key={rest.id}
                    className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-[#FAF9F7] sm:flex-row sm:items-center sm:px-6"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <img
                        src={rest.highlightDishImage}
                        alt={rest.name}
                        referrerPolicy="no-referrer"
                        className="h-14 w-20 shrink-0 rounded-xl bg-[#F2EFEA] object-cover"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-[#18181B]">{rest.name}</h3>
                          <span className="font-mono text-xs font-medium text-[#64605B] tabular-nums">
                            ★ {rest.rating.toFixed(1)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#64605B] truncate">
                          {rest.cuisine} · {rest.address}, {rest.city}
                        </p>
                        <p className="mt-0.5 text-xs text-[#78716C] tabular-nums">
                          {rest.deliveryMin}–{rest.deliveryMax} мин · от {formatPrice(rest.minOrder)} ·{' '}
                          {pluralizeItems(restDishesCount)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setFilterRestaurantId(rest.id);
                          setSubTab('dishes');
                        }}
                        className="min-h-[38px] rounded-xl border border-[#E6E1D8] bg-white px-3 py-1.5 text-xs font-semibold text-[#18181B] hover:border-[#EA580C] hover:text-[#EA580C] cursor-pointer"
                      >
                        Меню ({restDishesCount})
                      </button>

                      <button
                        type="button"
                        onClick={() => openAddDish(rest.id)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[#F2EFEA] px-3 py-1.5 text-xs font-semibold text-[#18181B] hover:bg-[#E6E1D8] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Блюдо</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditRestaurant(rest)}
                        aria-label={`Редактировать ${rest.name}`}
                        className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[#E6E1D8] bg-white text-[#57534E] hover:border-[#18181B] hover:text-[#18181B] cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>

                      {!isConfirming ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteRestId(rest.id)}
                          aria-label={`Удалить ${rest.name}`}
                          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[#E6E1D8] bg-white text-[#57534E] hover:border-red-300 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1">
                          <span className="text-xs font-medium text-red-800">
                            Удалить{restDishesCount > 0 ? ` (+${restDishesCount} блюд)` : ''}?
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteRestaurant(rest.id);
                              setConfirmDeleteRestId(null);
                            }}
                            className="rounded-md bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                          >
                            Да
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteRestId(null)}
                            className="rounded-md bg-white px-2 py-1 text-xs font-semibold text-[#18181B] cursor-pointer"
                          >
                            Нет
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Dishes Table */}
      {subTab === 'dishes' && (
        <div className="mt-6 overflow-hidden rounded-2xl border border-[#E6E1D8] bg-white">
          {filteredDishes.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-base font-bold text-[#18181B]">Блюда не найдены</p>
              <p className="mt-1 text-sm text-[#64605B]">
                Сбросьте фильтры или добавьте новое блюдо в выбранный ресторан.
              </p>
              <button
                type="button"
                onClick={() => openAddDish()}
                className="mt-4 min-h-[42px] rounded-xl bg-[#EA580C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
              >
                + Добавить блюдо
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E6E1D8]">
              {filteredDishes.map((dish) => {
                const restName = restaurantMap[dish.restaurantId]?.name ?? 'Без ресторана';
                return (
                  <div
                    key={dish.id}
                    className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-[#FAF9F7] sm:flex-row sm:items-center sm:px-6"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F2EFEA]">
                        <DishMedia
                          name={dish.name}
                          image={dish.image}
                          illustration={dish.illustration}
                          className="h-full w-full"
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-[#18181B]">{dish.name}</h3>
                          {dish.tag && (
                            <span className="text-xs font-semibold text-[#EA580C]">
                              · {dish.tag}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[#64605B] truncate">
                          {restName} · {CATEGORY_LABEL_MAP[dish.category]} · {dish.weightLabel} ·{' '}
                          {dish.prepMinutes} мин
                        </p>
                        <p className="mt-0.5 text-xs text-[#78716C] tabular-nums">
                          Вариантов: {dish.variants.length} · Добавок: {dish.addons.length}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0">
                      <span className="font-mono text-sm font-bold text-[#18181B] tabular-nums">
                        {formatPrice(dish.price)}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditDish(dish)}
                          aria-label={`Редактировать ${dish.name}`}
                          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[#E6E1D8] bg-white text-[#57534E] hover:border-[#18181B] hover:text-[#18181B] cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateDish(dish)}
                          aria-label={`Дублировать ${dish.name}`}
                          title="Дублировать блюдо"
                          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[#E6E1D8] bg-white text-[#57534E] hover:border-[#18181B] hover:text-[#18181B] cursor-pointer"
                        >
                          <Copy className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteDish(dish.id)}
                          aria-label={`Удалить ${dish.name}`}
                          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[#E6E1D8] bg-white text-[#57534E] hover:border-red-300 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Restaurant Add / Edit Modal */}
      {editingRestaurant && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isNewRestaurant ? 'Новый ресторан' : 'Редактировать ресторан'}
          onClick={() => setEditingRestaurant(null)}
        >
          <form
            onSubmit={handleSubmitRestaurant}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-[#E6E1D8] px-6 py-4">
              <h3 className="text-lg font-extrabold text-[#18181B]">
                {isNewRestaurant ? 'Добавить ресторан (Бишкек)' : `Редактировать: ${editingRestaurant.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingRestaurant(null)}
                aria-label="Закрыть форму ресторана"
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl bg-[#F2EFEA] text-[#18181B] hover:bg-[#E6E1D8] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div>
                <label className="block text-xs font-semibold text-[#57534E]">
                  Название ресторана *
                </label>
                <input
                  type="text"
                  required
                  value={editingRestaurant.name}
                  onChange={(e) =>
                    setEditingRestaurant({...editingRestaurant, name: e.target.value})
                  }
                  placeholder="Например: Барашек или Фрунзе"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3.5 text-sm focus:border-[#EA580C] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">Кухня</label>
                  <input
                    type="text"
                    value={editingRestaurant.cuisine}
                    onChange={(e) =>
                      setEditingRestaurant({...editingRestaurant, cuisine: e.target.value})
                    }
                    placeholder="Кыргызская и гриль"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3.5 text-sm focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">
                    Адрес в Бишкеке *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingRestaurant.address}
                    onChange={(e) =>
                      setEditingRestaurant({...editingRestaurant, address: e.target.value})
                    }
                    placeholder="ул. Аалы Токомбаева, 78а"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3.5 text-sm focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">От (мин)</label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={editingRestaurant.deliveryMin}
                    onChange={(e) =>
                      setEditingRestaurant({
                        ...editingRestaurant,
                        deliveryMin: Number(e.target.value),
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 font-mono text-sm tabular-nums focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">До (мин)</label>
                  <input
                    type="number"
                    min={10}
                    max={180}
                    value={editingRestaurant.deliveryMax}
                    onChange={(e) =>
                      setEditingRestaurant({
                        ...editingRestaurant,
                        deliveryMax: Number(e.target.value),
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 font-mono text-sm tabular-nums focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">Мин. заказ (сом)</label>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={editingRestaurant.minOrder}
                    onChange={(e) =>
                      setEditingRestaurant({
                        ...editingRestaurant,
                        minOrder: Number(e.target.value),
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 font-mono text-sm tabular-nums focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">Рейтинг</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    step={0.1}
                    value={editingRestaurant.rating}
                    onChange={(e) =>
                      setEditingRestaurant({
                        ...editingRestaurant,
                        rating: Number(e.target.value),
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 font-mono text-sm tabular-nums focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#57534E]">
                  Обложка ресторана (выберите из галереи или вставьте URL)
                </label>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {PHOTO_PRESETS.slice(0, 8).map((preset) => {
                    const selected = editingRestaurant.highlightDishImage === preset.url;
                    return (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() =>
                          setEditingRestaurant({
                            ...editingRestaurant,
                            highlightDishImage: preset.url,
                          })
                        }
                        className={`overflow-hidden rounded-xl border-2 text-left transition-all cursor-pointer ${
                          selected ? 'border-[#EA580C]' : 'border-transparent opacity-80 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="h-12 w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={editingRestaurant.highlightDishImage}
                  onChange={(e) =>
                    setEditingRestaurant({
                      ...editingRestaurant,
                      highlightDishImage: e.target.value,
                    })
                  }
                  placeholder="/src/assets/images/..."
                  className="mt-2 min-h-[40px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 text-xs font-mono focus:border-[#EA580C] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#E6E1D8] px-6 py-4">
              <button
                type="button"
                onClick={() => setEditingRestaurant(null)}
                className="min-h-[42px] rounded-xl border border-[#E6E1D8] px-4 py-2 text-sm font-semibold text-[#57534E] hover:bg-[#F2EFEA] cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-[#EA580C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
              >
                {isNewRestaurant ? 'Создать ресторан' : 'Сохранить'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Dish Add / Edit Modal */}
      {editingDish && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isNewDish ? 'Новое блюдо' : 'Редактировать блюдо'}
          onClick={() => setEditingDish(null)}
        >
          <form
            onSubmit={handleSubmitDish}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-[#E6E1D8] px-6 py-4">
              <h3 className="text-lg font-extrabold text-[#18181B]">
                {isNewDish ? 'Добавить блюдо в меню' : `Редактировать: ${editingDish.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingDish(null)}
                aria-label="Закрыть форму блюда"
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl bg-[#F2EFEA] text-[#18181B] hover:bg-[#E6E1D8] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {/* Restaurant & Category */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">Ресторан *</label>
                  <select
                    required
                    value={editingDish.restaurantId}
                    onChange={(e) =>
                      setEditingDish({...editingDish, restaurantId: e.target.value})
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 text-sm font-medium focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  >
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">Категория *</label>
                  <select
                    value={editingDish.category}
                    onChange={(e) =>
                      setEditingDish({
                        ...editingDish,
                        category: e.target.value as Exclude<CategoryId, 'all'>,
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 text-sm font-medium focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  >
                    {DISH_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Name & Tag */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#57534E]">
                    Название блюда *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingDish.name}
                    onChange={(e) => setEditingDish({...editingDish, name: e.target.value})}
                    placeholder="Например: Шорпо из баранины"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3.5 text-sm focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">
                    Метка (опционально)
                  </label>
                  <input
                    type="text"
                    value={editingDish.tag ?? ''}
                    onChange={(e) => setEditingDish({...editingDish, tag: e.target.value})}
                    placeholder="Хит / Новинка"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3.5 text-sm focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-[#57534E]">Описание</label>
                <textarea
                  rows={2}
                  value={editingDish.description}
                  onChange={(e) =>
                    setEditingDish({...editingDish, description: e.target.value})
                  }
                  placeholder="Состав, подача, ключевые ингредиенты..."
                  className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] p-3 text-sm focus:border-[#EA580C] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Price, Weight, Calories, Time */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">Цена (сом) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editingDish.price}
                    onChange={(e) =>
                      setEditingDish({...editingDish, price: Number(e.target.value)})
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 font-mono text-sm tabular-nums focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">Вес / объём</label>
                  <input
                    type="text"
                    value={editingDish.weightLabel}
                    onChange={(e) =>
                      setEditingDish({...editingDish, weightLabel: e.target.value})
                    }
                    placeholder="400 г"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 text-sm focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">Ккал</label>
                  <input
                    type="number"
                    min={0}
                    value={editingDish.calories}
                    onChange={(e) =>
                      setEditingDish({...editingDish, calories: Number(e.target.value)})
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 font-mono text-sm tabular-nums focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">Время (мин)</label>
                  <input
                    type="number"
                    min={5}
                    value={editingDish.prepMinutes}
                    onChange={(e) =>
                      setEditingDish({...editingDish, prepMinutes: Number(e.target.value)})
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 font-mono text-sm tabular-nums focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Media Selector */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#57534E]">
                    Изображение блюда
                  </label>
                  <div className="inline-flex rounded-lg bg-[#F2EFEA] p-0.5 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setDishMediaMode('photo')}
                      className={`rounded-md px-2.5 py-1 cursor-pointer ${
                        dishMediaMode === 'photo' ? 'bg-white text-[#18181B] shadow-sm' : 'text-[#64605B]'
                      }`}
                    >
                      Фото
                    </button>
                    <button
                      type="button"
                      onClick={() => setDishMediaMode('illustration')}
                      className={`rounded-md px-2.5 py-1 cursor-pointer ${
                        dishMediaMode === 'illustration'
                          ? 'bg-white text-[#18181B] shadow-sm'
                          : 'text-[#64605B]'
                      }`}
                    >
                      Напиток (SVG)
                    </button>
                  </div>
                </div>

                {dishMediaMode === 'photo' ? (
                  <div className="mt-2 space-y-2">
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                      {PHOTO_PRESETS.map((preset) => {
                        const selected = editingDish.image === preset.url;
                        return (
                          <button
                            key={preset.url}
                            type="button"
                            title={preset.label}
                            onClick={() => setEditingDish({...editingDish, image: preset.url})}
                            className={`overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                              selected
                                ? 'border-[#EA580C]'
                                : 'border-transparent opacity-80 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={preset.url}
                              alt={preset.label}
                              className="h-11 w-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="text"
                      value={editingDish.image ?? ''}
                      onChange={(e) => setEditingDish({...editingDish, image: e.target.value})}
                      placeholder="URL фотографии или путь /src/assets/images/..."
                      className="min-h-[38px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 font-mono text-xs focus:border-[#EA580C] focus:bg-white focus:outline-none"
                    />
                  </div>
                ) : (
                  <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {DRINK_ILLUSTRATION_PRESETS.map((item) => {
                      const active =
                        (editingDish.illustration ?? 'maksym') === item.kind;
                      return (
                        <button
                          key={item.kind}
                          type="button"
                          onClick={() =>
                            setEditingDish({
                              ...editingDish,
                              illustration: item.kind as DrinkIllustrationKind,
                            })
                          }
                          className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'border-[#EA580C] bg-orange-50 text-[#18181B]'
                              : 'border-[#E6E1D8] bg-[#FAF9F7] text-[#57534E]'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Variants Builder */}
              <div className="border-t border-[#F2EFEA] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#18181B]">Варианты порций</span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingDish({
                        ...editingDish,
                        variants: [
                          ...editingDish.variants,
                          {id: makeId('var'), label: '', priceDelta: 0},
                        ],
                      })
                    }
                    className="text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
                  >
                    + Добавить вариант
                  </button>
                </div>
                <div className="mt-2 space-y-2">
                  {editingDish.variants.map((variant, index) => (
                    <div key={variant.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={variant.label}
                        onChange={(e) => {
                          const next = [...editingDish.variants];
                          next[index] = {...variant, label: e.target.value};
                          setEditingDish({...editingDish, variants: next});
                        }}
                        placeholder="Название варианта (напр. Большая)"
                        className="min-h-[38px] flex-1 rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 text-xs focus:border-[#EA580C] focus:bg-white focus:outline-none"
                      />
                      <input
                        type="number"
                        value={variant.priceDelta}
                        onChange={(e) => {
                          const next = [...editingDish.variants];
                          next[index] = {...variant, priceDelta: Number(e.target.value)};
                          setEditingDish({...editingDish, variants: next});
                        }}
                        placeholder="+сом"
                        aria-label="Надбавка к цене в сомах"
                        className="min-h-[38px] w-24 rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-2.5 font-mono text-xs tabular-nums focus:border-[#EA580C] focus:bg-white focus:outline-none"
                      />
                      {editingDish.variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingDish({
                              ...editingDish,
                              variants: editingDish.variants.filter((_, i) => i !== index),
                            })
                          }
                          aria-label="Удалить вариант"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9C968E] hover:bg-[#F2EFEA] hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Addons Builder */}
              <div className="border-t border-[#F2EFEA] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#18181B]">Добавки к блюду</span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingDish({
                        ...editingDish,
                        addons: [
                          ...editingDish.addons,
                          {id: makeId('add'), label: '', price: 50},
                        ],
                      })
                    }
                    className="text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
                  >
                    + Добавить опцию
                  </button>
                </div>
                {editingDish.addons.length === 0 ? (
                  <p className="mt-1.5 text-xs text-[#9C968E]">
                    Добавок нет — нажмите «+ Добавить опцию», если нужны соусы или топпинги.
                  </p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {editingDish.addons.map((addon, index) => (
                      <div key={addon.id} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={addon.label}
                          onChange={(e) => {
                            const next = [...editingDish.addons];
                            next[index] = {...addon, label: e.target.value};
                            setEditingDish({...editingDish, addons: next});
                          }}
                          placeholder="Название добавки (напр. Каймак)"
                          className="min-h-[38px] flex-1 rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3 text-xs focus:border-[#EA580C] focus:bg-white focus:outline-none"
                        />
                        <input
                          type="number"
                          min={0}
                          value={addon.price}
                          onChange={(e) => {
                            const next = [...editingDish.addons];
                            next[index] = {...addon, price: Number(e.target.value)};
                            setEditingDish({...editingDish, addons: next});
                          }}
                          placeholder="сом"
                          aria-label="Цена добавки в сомах"
                          className="min-h-[38px] w-24 rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-2.5 font-mono text-xs tabular-nums focus:border-[#EA580C] focus:bg-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditingDish({
                              ...editingDish,
                              addons: editingDish.addons.filter((_, i) => i !== index),
                            })
                          }
                          aria-label="Удалить добавку"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9C968E] hover:bg-[#F2EFEA] hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#E6E1D8] px-6 py-4">
              <button
                type="button"
                onClick={() => setEditingDish(null)}
                className="min-h-[42px] rounded-xl border border-[#E6E1D8] px-4 py-2 text-sm font-semibold text-[#57534E] hover:bg-[#F2EFEA] cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-[#EA580C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
              >
                {isNewDish ? 'Добавить в меню' : 'Сохранить изменения'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
