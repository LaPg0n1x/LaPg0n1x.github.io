import {useEffect, useMemo, useRef, useState} from 'react';
import {ArrowUpDown, Lock, Search, ShieldAlert, SlidersHorizontal, X} from 'lucide-react';
import {AdminPanel} from './components/AdminPanel';
import {AuthModal} from './components/AuthModal';
import {CartDrawer} from './components/CartDrawer';
import {DishCard} from './components/DishCard';
import {DishModal} from './components/DishModal';
import {Header, type ActiveTab} from './components/Header';
import {HeroSection} from './components/HeroSection';
import {MobileBottomNav} from './components/MobileBottomNav';
import {OrdersView} from './components/OrdersView';
import {RestaurantGrid} from './components/RestaurantGrid';
import {CATEGORIES, DISHES, PRESET_ADDRESSES, RESTAURANTS} from './data/catalog';
import {
  advanceOrderStageInBackend,
  checkIsAdmin,
  createOrderInBackend,
  deleteDishFromBackend,
  deleteRestaurantFromBackend,
  fetchCatalogFromBackend,
  fetchCurrentUser,
  fetchFavoritesFromBackend,
  fetchOrdersFromBackend,
  isDevEngineConfigured,
  saveDishToBackend,
  saveRestaurantToBackend,
  setFavoriteDishInBackend,
  setFavoriteRestaurantInBackend,
} from './lib/devEngine';
import type {
  AuthSession,
  CartItem,
  CategoryId,
  DeliveryMode,
  Dish,
  Order,
  OrderStage,
  PaymentMethod,
  Restaurant,
  SortOption,
} from './types/food';

const STORAGE_CART_KEY = 'podacha_cart_v2';
const STORAGE_FAV_DISHES_KEY = 'podacha_fav_dishes_v2';
const STORAGE_FAV_RESTAURANTS_KEY = 'podacha_fav_restaurants_v2';
const STORAGE_ORDERS_KEY = 'podacha_orders_v1';
const STORAGE_RESTAURANTS_KEY = 'podacha_restaurants_bishkek_v1';
const STORAGE_DISHES_KEY = 'podacha_dishes_bishkek_v1';
const STORAGE_AUTH_KEY = 'podacha_auth_session_v1';

const STAGE_SEQUENCE: OrderStage[] = ['accepted', 'cooking', 'courier', 'delivered'];

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('menu');
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('delivery');
  const [address, setAddress] = useState<string>(PRESET_ADDRESSES[0]);

  const [session, setSession] = useState<AuthSession | null>(() =>
    loadJson<AuthSession | null>(STORAGE_AUTH_KEY, null),
  );
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [authChecking, setAuthChecking] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authHint, setAuthHint] = useState<string | undefined>(undefined);

  const [restaurants, setRestaurants] = useState<Restaurant[]>(() =>
    loadJson<Restaurant[]>(STORAGE_RESTAURANTS_KEY, RESTAURANTS),
  );
  const [dishes, setDishes] = useState<Dish[]>(() =>
    loadJson<Dish[]>(STORAGE_DISHES_KEY, DISHES),
  );

  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('popular');

  const [cart, setCart] = useState<CartItem[]>(() => loadJson<CartItem[]>(STORAGE_CART_KEY, []));
  const [favoriteDishIds, setFavoriteDishIds] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_FAV_DISHES_KEY, ['beshbarmak-classic', 'navat-festive-plov']),
  );
  const [favoriteRestaurantIds, setFavoriteRestaurantIds] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_FAV_RESTAURANTS_KEY, ['navat', 'supara']),
  );
  const [orders, setOrders] = useState<Order[]>(() => loadJson<Order[]>(STORAGE_ORDERS_KEY, []));

  const [activeDish, setActiveDish] = useState<Dish | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const menuSectionRef = useRef<HTMLElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_FAV_DISHES_KEY, JSON.stringify(favoriteDishIds));
    } catch {
      // ignore
    }
  }, [favoriteDishIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_FAV_RESTAURANTS_KEY,
        JSON.stringify(favoriteRestaurantIds),
      );
    } catch {
      // ignore
    }
  }, [favoriteRestaurantIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_RESTAURANTS_KEY, JSON.stringify(restaurants));
    } catch {
      // ignore
    }
  }, [restaurants]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_DISHES_KEY, JSON.stringify(dishes));
    } catch {
      // ignore
    }
  }, [dishes]);

  useEffect(() => {
    try {
      if (session) {
        window.localStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify(session));
      } else {
        window.localStorage.removeItem(STORAGE_AUTH_KEY);
      }
    } catch {
      // ignore
    }
  }, [session]);

  useEffect(() => {
    if (!isDevEngineConfigured) return;
    let cancelled = false;
    fetchCatalogFromBackend()
      .then((catalog) => {
        if (cancelled || catalog.restaurants.length === 0) return;
        setRestaurants(catalog.restaurants);
        setDishes(catalog.dishes);
      })
      .catch(() => {
        // fallback to cached catalog
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isDevEngineConfigured || !session?.accessToken) {
      setIsAdmin(false);
      return;
    }
    let cancelled = false;
    setAuthChecking(true);
    (async () => {
      const user = await fetchCurrentUser(session.accessToken);
      if (cancelled) return;
      if (!user) {
        setSession(null);
        setIsAdmin(false);
        setAuthChecking(false);
        return;
      }
      const adminFlag = await checkIsAdmin(session.accessToken);
      if (cancelled) return;
      setIsAdmin(adminFlag);
      setAuthChecking(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.accessToken]);

  useEffect(() => {
    if (!isDevEngineConfigured || !session?.accessToken) return;
    let cancelled = false;
    Promise.all([
      fetchFavoritesFromBackend(session.accessToken, dishes, restaurants),
      fetchOrdersFromBackend(session.accessToken, dishes),
    ])
      .then(([favs, remoteOrders]) => {
        if (cancelled) return;
        setFavoriteDishIds(favs.dishIds);
        setFavoriteRestaurantIds(favs.restaurantIds);
        setOrders(remoteOrders);
      })
      .catch(() => {
        // ignore transient network errors
      });
    return () => {
      cancelled = true;
    };
  }, [session?.accessToken, dishes, restaurants]);

  // Automatic gentle progression for active local orders (when offline/local)
  useEffect(() => {
    if (isDevEngineConfigured) return;
    const hasActive = orders.some((o) => o.stage !== 'delivered');
    if (!hasActive) return;

    const timer = window.setInterval(() => {
      setOrders((prev) =>
        prev.map((order) => {
          const idx = STAGE_SEQUENCE.indexOf(order.stage);
          if (idx === -1 || idx >= STAGE_SEQUENCE.length - 1) return order;
          const nextStage = STAGE_SEQUENCE[idx + 1];
          return {
            ...order,
            stage: nextStage,
            etaMinutes: Math.max(0, order.etaMinutes - 9),
          };
        }),
      );
    }, 14000);

    return () => window.clearInterval(timer);
  }, [orders]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  };

  const restaurantMap = useMemo(() => {
    return Object.fromEntries(restaurants.map((r) => [r.id, r]));
  }, [restaurants]);

  const filteredDishes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = dishes.filter((dish) => {
      const rest = restaurantMap[dish.restaurantId];
      if (!rest) return false;
      if (selectedCategory !== 'all' && dish.category !== selectedCategory) return false;
      if (selectedRestaurantId && dish.restaurantId !== selectedRestaurantId) return false;
      if (q) {
        const restName = rest.name.toLowerCase();
        const matches =
          dish.name.toLowerCase().includes(q) ||
          dish.description.toLowerCase().includes(q) ||
          restName.includes(q);
        if (!matches) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'fast') return a.prepMinutes - b.prepMinutes;
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'rating') return b.rating - a.rating;
      return 0;
    });
  }, [dishes, searchQuery, selectedCategory, selectedRestaurantId, sortBy, restaurantMap]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart],
  );
  const activeOrdersCount = useMemo(
    () => orders.filter((o) => o.stage !== 'delivered').length,
    [orders],
  );

  const getDishTotalQuantityInCart = (dishId: string) =>
    cart.filter((i) => i.dishId === dishId).reduce((sum, i) => sum + i.quantity, 0);

  const addItemToCart = (payload: {
    dish: Dish;
    variantId: string;
    variantLabel: string;
    addonIds: string[];
    addonLabels: string[];
    note: string;
    unitPrice: number;
    quantity: number;
  }) => {
    const sortedAddons = [...payload.addonIds].sort().join(',');
    const cartKey = `${payload.dish.id}__${payload.variantId}__${sortedAddons}__${payload.note}`;
    const restName = restaurantMap[payload.dish.restaurantId]?.name ?? 'Кухня';

    setCart((prev) => {
      const existing = prev.find((item) => item.cartKey === cartKey);
      if (existing) {
        return prev.map((item) =>
          item.cartKey === cartKey
            ? {...item, quantity: item.quantity + payload.quantity}
            : item,
        );
      }
      return [
        ...prev,
        {
          cartKey,
          dishId: payload.dish.id,
          name: payload.dish.name,
          restaurantName: restName,
          image: payload.dish.image,
          illustration: payload.dish.illustration,
          variantId: payload.variantId,
          variantLabel: payload.variantLabel,
          addonIds: payload.addonIds,
          addonLabels: payload.addonLabels,
          note: payload.note,
          unitPrice: payload.unitPrice,
          quantity: payload.quantity,
        },
      ];
    });

    showToast(`«${payload.dish.name}» добавлено в корзину`);
  };

  const handleQuickAdd = (dish: Dish) => {
    const defaultVariant = dish.variants[0] ?? {id: 'std', label: 'Стандарт', priceDelta: 0};
    addItemToCart({
      dish,
      variantId: defaultVariant.id,
      variantLabel: defaultVariant.label,
      addonIds: [],
      addonLabels: [],
      note: '',
      unitPrice: dish.price + defaultVariant.priceDelta,
      quantity: 1,
    });
  };

  const handleUpdateDefaultQuantity = (dish: Dish, delta: number) => {
    const defaultVariantId = dish.variants[0]?.id ?? 'std';
    const target =
      cart.find((i) => i.dishId === dish.id && i.variantId === defaultVariantId && i.addonIds.length === 0) ??
      cart.find((i) => i.dishId === dish.id);

    if (!target) {
      if (delta > 0) handleQuickAdd(dish);
      return;
    }
    handleUpdateCartQuantity(target.cartKey, delta);
  };

  const handleUpdateCartQuantity = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey ? {...item, quantity: item.quantity + delta} : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveCartItem = (cartKey: string) => {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
  };

  const handleToggleFavoriteDish = (dishId: string) => {
    const isCurrentlyFav = favoriteDishIds.includes(dishId);
    setFavoriteDishIds((prev) =>
      isCurrentlyFav ? prev.filter((id) => id !== dishId) : [...prev, dishId],
    );
    if (isDevEngineConfigured && session?.accessToken) {
      const target = dishes.find((d) => d.id === dishId);
      if (target?.dbId) {
        setFavoriteDishInBackend(session.accessToken, target.dbId, !isCurrentlyFav).catch(() => {
          showToast('Не удалось обновить избранное в базе');
        });
      }
    }
  };

  const handleToggleFavoriteRestaurant = (restaurantId: string) => {
    const isCurrentlyFav = favoriteRestaurantIds.includes(restaurantId);
    setFavoriteRestaurantIds((prev) =>
      isCurrentlyFav
        ? prev.filter((id) => id !== restaurantId)
        : [...prev, restaurantId],
    );
    if (isDevEngineConfigured && session?.accessToken) {
      const target = restaurants.find((r) => r.id === restaurantId);
      if (target?.dbId) {
        setFavoriteRestaurantInBackend(session.accessToken, target.dbId, !isCurrentlyFav).catch(
          () => {
            showToast('Не удалось обновить избранное в базе');
          },
        );
      }
    }
  };

  const handleSelectRestaurant = (restaurantId: string) => {
    setSelectedRestaurantId(restaurantId);
    setSelectedCategory('all');
    setActiveTab('menu');
    window.setTimeout(() => {
      menuSectionRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
    }, 60);
  };

  const handlePlaceOrder = async (payload: {
    address: string;
    apartment: string;
    leaveAtDoor: boolean;
    paymentMethod: PaymentMethod;
    promoCode?: string;
    subtotal: number;
    discount: number;
    deliveryFee: number;
    total: number;
  }) => {
    if (isDevEngineConfigured && !session?.accessToken) {
      setCartOpen(false);
      setAuthHint('Войдите или зарегистрируйтесь, чтобы оформить заказ.');
      setAuthModalOpen(true);
      return;
    }

    const couriers = [
      {name: 'Азамат Токтосунов', transport: 'Электровелосипед'},
      {name: 'Эрлан Бектуров', transport: 'Скутер'},
      {name: 'Бекжан Алиев', transport: 'Автодоставка'},
    ];
    const picked = couriers[orders.length % couriers.length];

    let orderIdLabel = `№${1042 + orders.length}`;
    let dbOrderId: number | undefined;

    if (isDevEngineConfigured && session?.accessToken) {
      try {
        const created = await createOrderInBackend(session.accessToken, {
          mode: deliveryMode,
          address: payload.address,
          apartment: payload.apartment,
          leaveAtDoor: payload.leaveAtDoor,
          paymentMethod: payload.paymentMethod,
          promoCode: payload.promoCode,
          subtotal: payload.subtotal,
          discount: payload.discount,
          deliveryFee: payload.deliveryFee,
          total: payload.total,
          items: cart,
          dishes,
        });
        orderIdLabel = created.orderNumber;
        dbOrderId = created.dbOrderId;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка оформления заказа');
        return;
      }
    }

    const newOrder: Order = {
      id: orderIdLabel,
      dbOrderId,
      createdAt: new Date().toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      mode: deliveryMode,
      address: payload.address,
      apartment: payload.apartment || undefined,
      leaveAtDoor: payload.leaveAtDoor,
      paymentMethod: payload.paymentMethod,
      items: [...cart],
      subtotal: payload.subtotal,
      discount: payload.discount,
      deliveryFee: payload.deliveryFee,
      total: payload.total,
      promoCode: payload.promoCode,
      stage: 'accepted',
      etaMinutes: deliveryMode === 'pickup' ? 18 : 28,
      courierName: picked.name,
      courierTransport: picked.transport,
    };

    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);
    setCartOpen(false);
    setActiveTab('orders');
    showToast(`Заказ ${newOrder.id} оформлен`);
  };

  const handleAdvanceOrderStage = async (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    const idx = STAGE_SEQUENCE.indexOf(target.stage);
    if (idx === -1 || idx >= STAGE_SEQUENCE.length - 1) return;
    const nextStage = STAGE_SEQUENCE[idx + 1];
    const nextEta = Math.max(0, target.etaMinutes - 9);

    if (isDevEngineConfigured && target.dbOrderId) {
      if (!session?.accessToken || !isAdmin) {
        showToast('Статус заказа может переключать только администратор');
        return;
      }
      try {
        await advanceOrderStageInBackend(session.accessToken, target.dbOrderId, nextStage, nextEta);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка обновления статуса');
        return;
      }
    }

    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? {...order, stage: nextStage, etaMinutes: nextEta} : order,
      ),
    );
  };

  const handleRepeatOrder = (order: Order) => {
    setCart(order.items);
    setCartOpen(true);
    showToast(`Позиции из заказа ${order.id} добавлены в корзину`);
  };

  const handleSaveRestaurant = async (restaurant: Restaurant, isNew: boolean) => {
    let finalRest = restaurant;
    if (isDevEngineConfigured) {
      if (!session?.accessToken || !isAdmin) {
        showToast('Нет прав администратора для изменения ресторанов');
        return;
      }
      try {
        finalRest = await saveRestaurantToBackend(session.accessToken, restaurant, isNew);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка сохранения ресторана');
        return;
      }
    }
    setRestaurants((prev) =>
      isNew ? [finalRest, ...prev] : prev.map((r) => (r.id === finalRest.id ? finalRest : r)),
    );
    showToast(
      isNew ? `Ресторан «${finalRest.name}» добавлен` : `Ресторан «${finalRest.name}» обновлён`,
    );
  };

  const handleDeleteRestaurant = async (restaurantId: string) => {
    const removed = restaurantMap[restaurantId];
    if (isDevEngineConfigured && removed) {
      if (!session?.accessToken || !isAdmin) {
        showToast('Нет прав администратора для удаления ресторана');
        return;
      }
      try {
        await deleteRestaurantFromBackend(session.accessToken, removed);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка удаления ресторана');
        return;
      }
    }
    setRestaurants((prev) => prev.filter((r) => r.id !== restaurantId));
    setDishes((prev) => prev.filter((d) => d.restaurantId !== restaurantId));
    if (selectedRestaurantId === restaurantId) {
      setSelectedRestaurantId(null);
    }
    showToast(removed ? `Ресторан «${removed.name}» удалён` : 'Ресторан удалён');
  };

  const handleSaveDish = async (dish: Dish, isNew: boolean) => {
    let finalDish = dish;
    if (isDevEngineConfigured) {
      if (!session?.accessToken || !isAdmin) {
        showToast('Нет прав администратора для изменения меню');
        return;
      }
      const restDbId = restaurantMap[dish.restaurantId]?.dbId;
      if (!restDbId) {
        showToast('Сначала выберите ресторан из базы данных');
        return;
      }
      try {
        finalDish = await saveDishToBackend(session.accessToken, dish, restDbId, isNew);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка сохранения блюда');
        return;
      }
    }
    setDishes((prev) => (isNew ? [finalDish, ...prev] : prev.map((d) => (d.id === finalDish.id ? finalDish : d))));
    showToast(isNew ? `Блюдо «${finalDish.name}» добавлено в меню` : `Блюдо «${finalDish.name}» обновлено`);
  };

  const handleDeleteDish = async (dishId: string) => {
    const removed = dishes.find((d) => d.id === dishId);
    if (isDevEngineConfigured && removed) {
      if (!session?.accessToken || !isAdmin) {
        showToast('Нет прав администратора для удаления блюда');
        return;
      }
      try {
        await deleteDishFromBackend(session.accessToken, removed);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка удаления блюда');
        return;
      }
    }
    setDishes((prev) => prev.filter((d) => d.id !== dishId));
    showToast(removed ? `Блюдо «${removed.name}» удалено` : 'Блюдо удалено');
  };

  const handleResetCatalog = async () => {
    if (isDevEngineConfigured) {
      try {
        const catalog = await fetchCatalogFromBackend();
        setRestaurants(catalog.restaurants);
        setDishes(catalog.dishes);
        setSelectedRestaurantId(null);
        showToast('Каталог синхронизирован с базой данных');
        return;
      } catch {
        showToast('Не удалось обновить каталог из базы');
        return;
      }
    }
    setRestaurants(RESTAURANTS);
    setDishes(DISHES);
    setSelectedRestaurantId(null);
    showToast('Восстановлен исходный каталог Бишкека');
  };

  const scrollToMenu = () => {
    setActiveTab('menu');
    window.setTimeout(() => {
      menuSectionRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
    }, 50);
  };

  const selectedRestaurant = selectedRestaurantId ? restaurantMap[selectedRestaurantId] : null;
  const favoriteDishes = dishes.filter((d) => favoriteDishIds.includes(d.id));
  const favoriteRestaurants = restaurants.filter((r) => favoriteRestaurantIds.includes(r.id));

  return (
    <div className="min-h-screen bg-[#FAF9F7] pb-20 text-[#18181B] md:pb-8">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        activeOrdersCount={activeOrdersCount}
        onOpenCart={() => setCartOpen(true)}
        userEmail={session?.user.email}
        isAdmin={isAdmin}
        onOpenAuth={() => {
          setAuthHint(undefined);
          setAuthModalOpen(true);
        }}
        onSignOut={() => {
          setSession(null);
          setIsAdmin(false);
          showToast('Вы вышли из аккаунта');
        }}
      />

      <main>
        {activeTab === 'menu' && (
          <>
            <HeroSection
              deliveryMode={deliveryMode}
              onChangeMode={setDeliveryMode}
              address={address}
              onChangeAddress={setAddress}
              restaurantsCount={restaurants.length}
              onExploreMenu={scrollToMenu}
            />

            {/* Interactive Menu & Discovery Section */}
            <section
              ref={menuSectionRef}
              id="menu-catalog"
              className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8"
            >
              {/* Search & Sort Controls */}
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-[#18181B]">
                    {selectedRestaurant ? selectedRestaurant.name : 'Популярное меню'}
                  </h2>
                  <p className="mt-0.5 text-sm text-[#64605B]">
                    {selectedRestaurant
                      ? `${selectedRestaurant.cuisine} · ${selectedRestaurant.deliveryMin}–${selectedRestaurant.deliveryMax} мин`
                      : 'Нажмите на любое блюдо, чтобы выбрать размер и добавки'}
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  {/* Search Input */}
                  <div className="relative min-w-[240px] sm:w-72">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9C968E]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Поиск блюда или ресторана..."
                      aria-label="Поиск блюда или ресторана"
                      className="min-h-[42px] w-full rounded-xl border border-[#E6E1D8] bg-white pl-10 pr-9 text-sm text-[#18181B] placeholder:text-[#9C968E] focus:border-[#EA580C] focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Очистить поиск"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64605B] hover:bg-[#F2EFEA] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {/* Sort Select */}
                  <div className="relative">
                    <ArrowUpDown
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64605B]"
                      aria-hidden="true"
                    />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      aria-label="Сортировка блюд"
                      className="min-h-[42px] appearance-none rounded-xl border border-[#E6E1D8] bg-white pl-9 pr-8 text-sm font-medium text-[#18181B] focus:border-[#EA580C] focus:outline-none cursor-pointer"
                    >
                      <option value="popular">Популярные</option>
                      <option value="fast">Быстрее всего</option>
                      <option value="price_asc">Сначала дешевле</option>
                      <option value="rating">Высокий рейтинг</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Restaurants Quick Strip */}
              <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1" aria-label="Выбор ресторана Бишкека">
                <button
                  type="button"
                  onClick={() => setSelectedRestaurantId(null)}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedRestaurantId === null
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-[#F2EFEA] text-[#57534E] hover:text-[#18181B]'
                  }`}
                >
                  Все рестораны Бишкека
                </button>
                {restaurants.map((rest) => {
                  const active = selectedRestaurantId === rest.id;
                  return (
                    <button
                      key={rest.id}
                      type="button"
                      onClick={() => setSelectedRestaurantId(active ? null : rest.id)}
                      className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#EA580C] text-white'
                          : 'bg-[#F2EFEA] text-[#57534E] hover:text-[#18181B]'
                      }`}
                    >
                      {rest.name}
                    </button>
                  );
                })}
              </div>

              {/* Active Restaurant Filter Reset Bar */}
              {selectedRestaurant && (
                <div className="mt-4 flex items-center justify-between rounded-2xl border border-[#E6E1D8] bg-white px-4 py-3">
                  <div className="flex items-center gap-2 text-sm">
                    <SlidersHorizontal className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                    <span className="text-[#57534E]">
                      Показано меню ресторана{' '}
                      <strong className="font-semibold text-[#18181B]">
                        {selectedRestaurant.name}
                      </strong>{' '}
                      ({selectedRestaurant.address}, Бишкек)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedRestaurantId(null)}
                    className="text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer shrink-0 ml-3"
                  >
                    Показать все кухни
                  </button>
                </div>
              )}

              {/* Category Filter Tabs */}
              <div
                className="mt-4 flex items-center gap-2 overflow-x-auto pb-2"
                role="tablist"
                aria-label="Категории блюд"
              >
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`min-h-[40px] rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] ${
                        active
                          ? 'bg-[#18181B] text-white'
                          : 'border border-[#E6E1D8] bg-white text-[#57534E] hover:border-[#D4CEC3] hover:text-[#18181B]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Dish Grid */}
              {filteredDishes.length > 0 ? (
                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredDishes.map((dish) => (
                    <DishCard
                      key={dish.id}
                      dish={dish}
                      restaurantName={restaurantMap[dish.restaurantId]?.name ?? 'Кухня'}
                      isFavorite={favoriteDishIds.includes(dish.id)}
                      cartQuantity={getDishTotalQuantityInCart(dish.id)}
                      onToggleFavorite={handleToggleFavoriteDish}
                      onOpenDetails={setActiveDish}
                      onQuickAdd={handleQuickAdd}
                      onUpdateDefaultQuantity={handleUpdateDefaultQuantity}
                    />
                  ))}
                </div>
              ) : (
                <div className="mt-8 rounded-3xl border border-[#E6E1D8] bg-white p-10 text-center">
                  <p className="text-base font-bold text-[#18181B]">Ничего не найдено</p>
                  <p className="mt-1 text-sm text-[#64605B]">
                    Попробуйте изменить поисковый запрос или выбрать другую категорию.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                      setSelectedRestaurantId(null);
                    }}
                    className="mt-5 min-h-[42px] rounded-xl bg-[#18181B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#27272A] cursor-pointer"
                  >
                    Сбросить фильтры
                  </button>
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'restaurants' && (
          <RestaurantGrid
            restaurants={restaurants}
            dishes={dishes}
            favoriteRestaurantIds={favoriteRestaurantIds}
            onToggleFavoriteRestaurant={handleToggleFavoriteRestaurant}
            onSelectRestaurant={handleSelectRestaurant}
            onOpenAdmin={() => setActiveTab('admin')}
          />
        )}

        {activeTab === 'favorites' && (
          <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6">
              <h2 className="text-2xl font-extrabold tracking-tight text-[#18181B]">Избранное</h2>
              <p className="mt-1 text-sm text-[#64605B]">
                Сохранённые блюда и любимые кухни для быстрого повторного заказа
              </p>
            </div>

            {favoriteDishes.length === 0 && favoriteRestaurants.length === 0 ? (
              <div className="rounded-3xl border border-[#E6E1D8] bg-white p-10 text-center">
                <p className="text-base font-bold text-[#18181B]">Список избранного пуст</p>
                <p className="mt-1 text-sm text-[#64605B]">
                  Нажмите на иконку сердца на карточке блюда или ресторана, чтобы сохранить их здесь.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('menu')}
                  className="mt-5 min-h-[42px] rounded-xl bg-[#EA580C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
                >
                  Перейти к меню
                </button>
              </div>
            ) : (
              <div className="space-y-10">
                {favoriteDishes.length > 0 && (
                  <div>
                    <h3 className="mb-4 text-lg font-bold text-[#18181B]">Любимые блюда</h3>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                      {favoriteDishes.map((dish) => (
                        <DishCard
                          key={dish.id}
                          dish={dish}
                          restaurantName={restaurantMap[dish.restaurantId]?.name ?? 'Кухня'}
                          isFavorite={true}
                          cartQuantity={getDishTotalQuantityInCart(dish.id)}
                          onToggleFavorite={handleToggleFavoriteDish}
                          onOpenDetails={setActiveDish}
                          onQuickAdd={handleQuickAdd}
                          onUpdateDefaultQuantity={handleUpdateDefaultQuantity}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {favoriteRestaurants.length > 0 && (
                  <div>
                    <h3 className="mb-4 text-lg font-bold text-[#18181B]">Любимые кухни</h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {favoriteRestaurants.map((rest) => (
                        <div
                          key={rest.id}
                          className="flex items-center justify-between gap-4 rounded-2xl border border-[#E6E1D8] bg-white p-4"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-[#18181B] truncate">{rest.name}</div>
                            <div className="text-xs text-[#64605B]">
                              {rest.cuisine} · {rest.deliveryMin}–{rest.deliveryMax} мин
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSelectRestaurant(rest.id)}
                            className="min-h-[38px] rounded-xl bg-[#F2EFEA] px-3.5 text-xs font-semibold text-[#18181B] hover:bg-[#18181B] hover:text-white cursor-pointer shrink-0"
                          >
                            К блюдам
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {activeTab === 'orders' && (
          <OrdersView
            orders={orders}
            onAdvanceStage={handleAdvanceOrderStage}
            onRepeatOrder={handleRepeatOrder}
            onBrowseMenu={() => setActiveTab('menu')}
          />
        )}

        {activeTab === 'admin' && (
          !isDevEngineConfigured ? (
            <section className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
              <div className="rounded-3xl border border-[#E6E1D8] bg-white p-10">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2EFEA] text-[#18181B]">
                  <Lock className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-xl font-extrabold text-[#18181B]">
                  Подключите ключи бэкенда
                </h2>
                <p className="mt-2 text-sm text-[#64605B]">
                  Чтобы проверять права администратора и сохранять изменения в базе, добавьте переменные{' '}
                  <code className="font-mono text-xs text-[#18181B]">VITE_DEV_ENGINE_URL</code> и{' '}
                  <code className="font-mono text-xs text-[#18181B]">VITE_DEV_ENGINE_ANON_KEY</code> в панель Secrets.
                </p>
              </div>
            </section>
          ) : authChecking ? (
            <section className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
              <div className="rounded-3xl border border-[#E6E1D8] bg-white p-10 text-sm text-[#64605B]">
                Проверяем права доступа...
              </div>
            </section>
          ) : !session ? (
            <section className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
              <div className="rounded-3xl border border-[#E6E1D8] bg-white p-10">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2EFEA] text-[#18181B]">
                  <Lock className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-xl font-extrabold text-[#18181B]">
                  Вход в админ-панель
                </h2>
                <p className="mt-2 text-sm text-[#64605B]">
                  Управление ресторанами и меню Бишкека доступно только подтверждённым администраторам.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAuthHint('Войдите с email из списка администраторов.');
                    setAuthModalOpen(true);
                  }}
                  className="mt-6 min-h-[44px] rounded-xl bg-[#EA580C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
                >
                  Войти как администратор
                </button>
              </div>
            </section>
          ) : !isAdmin ? (
            <section className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
              <div className="rounded-3xl border border-[#E6E1D8] bg-white p-10">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                  <ShieldAlert className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-xl font-extrabold text-[#18181B]">Доступ ограничен</h2>
                <p className="mt-2 text-sm text-[#64605B]">
                  Аккаунт <strong className="text-[#18181B]">{session.user.email}</strong> не входит в список администраторов.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSession(null);
                    setIsAdmin(false);
                    setAuthHint('Войдите с email из списка администраторов.');
                    setAuthModalOpen(true);
                  }}
                  className="mt-6 min-h-[44px] rounded-xl bg-[#18181B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#27272A] cursor-pointer"
                >
                  Сменить аккаунт
                </button>
              </div>
            </section>
          ) : (
            <AdminPanel
              restaurants={restaurants}
              dishes={dishes}
              onSaveRestaurant={handleSaveRestaurant}
              onDeleteRestaurant={handleDeleteRestaurant}
              onSaveDish={handleSaveDish}
              onDeleteDish={handleDeleteDish}
              onResetDefaults={handleResetCatalog}
            />
          )
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="mt-8 border-t border-[#E6E1D8] bg-white/60">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-[#64605B] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="font-bold text-[#18181B]">Подача</span>
            <span aria-hidden="true">·</span>
            <span>Доставка еды по Бишкеку</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveTab('menu')}
              className="hover:text-[#18181B] cursor-pointer"
            >
              Меню
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('restaurants')}
              className="hover:text-[#18181B] cursor-pointer"
            >
              Рестораны
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className="hover:text-[#18181B] cursor-pointer"
            >
              Отследить заказ
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className="hover:text-[#18181B] cursor-pointer"
            >
              Админ-панель
            </button>
          </div>
        </div>
      </footer>

      {/* Dish Customization Modal */}
      <DishModal
        dish={activeDish}
        restaurantName={activeDish ? (restaurantMap[activeDish.restaurantId]?.name ?? 'Кухня') : ''}
        onClose={() => setActiveDish(null)}
        onAddConfigured={addItemToCart}
      />

      {/* Slide-Over Cart & Checkout Drawer */}
      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        deliveryMode={deliveryMode}
        onChangeMode={setDeliveryMode}
        address={address}
        onChangeAddress={setAddress}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        onPlaceOrder={handlePlaceOrder}
      />

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      {/* Account Login Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        hint={authHint}
        onAuthenticated={(newSession) => {
          setSession(newSession);
          showToast(`Вы вошли как ${newSession.user.email}`);
        }}
      />

      {/* Non-intrusive Action Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-18 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-medium text-white shadow-xl md:bottom-6"
        >
          <span>{toastMessage}</span>
          {cartCount > 0 && !cartOpen && (
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="font-semibold text-orange-400 hover:text-orange-300 cursor-pointer whitespace-nowrap"
            >
              Открыть корзину
            </button>
          )}
        </div>
      )}
    </div>
  );
}
