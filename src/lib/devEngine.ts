import type {
  AuthSession,
  CartItem,
  CategoryId,
  DeliveryMode,
  Dish,
  DishAddon,
  DishVariant,
  DrinkIllustrationKind,
  Order,
  OrderStage,
  PaymentMethod,
  Restaurant,
} from '../types/food';

const rawUrl = (import.meta.env.VITE_DEV_ENGINE_URL ?? '').trim().replace(/\/+$/, '');
const rawKey = (import.meta.env.VITE_DEV_ENGINE_ANON_KEY ?? '').trim();

export const ENGINE_URL = rawUrl;
export const ENGINE_ANON_KEY = rawKey;
export const isDevEngineConfigured = Boolean(ENGINE_URL && ENGINE_ANON_KEY);

interface DbRestaurantRow {
  id: number;
  slug: string;
  name: string;
  city: string;
  cuisine: string;
  rating: number;
  reviews_count: number;
  delivery_min: number;
  delivery_max: number;
  min_order: number;
  address: string;
  highlight_dish_image: string | null;
}

interface DbDishRow {
  id: number;
  slug: string;
  restaurant_id: number;
  category: Exclude<CategoryId, 'all'>;
  name: string;
  description: string;
  price: number;
  weight_label: string;
  calories: number;
  prep_minutes: number;
  rating: number;
  image: string | null;
  illustration: DrinkIllustrationKind | null;
  tag: string | null;
  variants: DishVariant[] | string;
  addons: DishAddon[] | string;
}

interface DbOrderItemRow {
  id: number;
  order_id: number;
  dish_id: number | null;
  dish_name: string;
  restaurant_name: string;
  variant_label: string;
  addon_labels: string[] | string;
  note: string;
  unit_price: number;
  quantity: number;
}

interface DbOrderRow {
  id: number;
  order_number: string;
  mode: DeliveryMode;
  address: string;
  apartment: string;
  leave_at_door: boolean;
  payment_method: 'card' | 'mbank' | 'cash';
  promo_code: string | null;
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total: number;
  stage: OrderStage;
  eta_minutes: number;
  created_at: string;
  order_items?: DbOrderItemRow[];
}

function parseJsonArray<T>(val: T[] | string | null | undefined): T[] {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function makeHeaders(accessToken?: string, extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: ENGINE_ANON_KEY,
    Authorization: `Bearer ${accessToken || ENGINE_ANON_KEY}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    return (
      data?.error_description ||
      data?.msg ||
      data?.message ||
      data?.hint ||
      `Ошибка запроса (${res.status})`
    );
  } catch {
    return `Ошибка запроса (${res.status})`;
  }
}

export async function signInWithPassword(email: string, password: string): Promise<AuthSession> {
  const res = await fetch(`${ENGINE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: makeHeaders(),
    body: JSON.stringify({email: email.trim(), password}),
  });
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  const data = await res.json();
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    user: {
      id: data.user?.id ?? '',
      email: data.user?.email ?? email.trim(),
    },
  };
}

export async function signUpWithPassword(
  email: string,
  password: string,
): Promise<{session: AuthSession | null; needsConfirmation: boolean}> {
  const res = await fetch(`${ENGINE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: makeHeaders(),
    body: JSON.stringify({email: email.trim(), password}),
  });
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  const data = await res.json();
  if (data.access_token) {
    return {
      needsConfirmation: false,
      session: {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        user: {
          id: data.user?.id ?? '',
          email: data.user?.email ?? email.trim(),
        },
      },
    };
  }
  return {session: null, needsConfirmation: true};
}

export async function fetchCurrentUser(
  accessToken: string,
): Promise<{id: string; email: string} | null> {
  const res = await fetch(`${ENGINE_URL}/auth/v1/user`, {
    headers: makeHeaders(accessToken),
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (!data?.id) return null;
  return {id: data.id, email: data.email ?? ''};
}

export async function checkIsAdmin(accessToken: string): Promise<boolean> {
  try {
    const rpcRes = await fetch(`${ENGINE_URL}/rest/v1/rpc/is_admin`, {
      method: 'POST',
      headers: makeHeaders(accessToken),
      body: JSON.stringify({}),
    });
    if (rpcRes.ok) {
      const val = await rpcRes.json();
      if (typeof val === 'boolean') return val;
      if (Array.isArray(val) && val.length > 0 && typeof val[0]?.is_admin === 'boolean') {
        return val[0].is_admin;
      }
    }
  } catch {
    // fallback to table check below
  }

  try {
    const res = await fetch(`${ENGINE_URL}/rest/v1/admins?select=email,role`, {
      headers: makeHeaders(accessToken),
    });
    if (!res.ok) return false;
    const rows = await res.json();
    return Array.isArray(rows) && rows.length > 0;
  } catch {
    return false;
  }
}

export async function fetchCatalogFromBackend(): Promise<{
  restaurants: Restaurant[];
  dishes: Dish[];
}> {
  const [restRes, dishRes] = await Promise.all([
    fetch(`${ENGINE_URL}/rest/v1/restaurants?select=*&is_active=eq.true&order=id.asc`, {
      headers: makeHeaders(),
    }),
    fetch(`${ENGINE_URL}/rest/v1/dishes?select=*&is_available=eq.true&order=id.asc`, {
      headers: makeHeaders(),
    }),
  ]);

  if (!restRes.ok) throw new Error(await parseError(restRes));
  if (!dishRes.ok) throw new Error(await parseError(dishRes));

  const restRows: DbRestaurantRow[] = await restRes.json();
  const dishRows: DbDishRow[] = await dishRes.json();

  const slugByDbId: Record<number, string> = {};
  const restaurants: Restaurant[] = restRows.map((r) => {
    slugByDbId[r.id] = r.slug;
    return {
      id: r.slug,
      dbId: r.id,
      name: r.name,
      city: 'Бишкек',
      cuisine: r.cuisine,
      rating: Number(r.rating),
      reviewsCount: r.reviews_count,
      deliveryMin: r.delivery_min,
      deliveryMax: r.delivery_max,
      minOrder: r.min_order,
      address: r.address,
      highlightDishImage:
        r.highlight_dish_image || '/src/assets/images/dish_uzgen_plov_1796479856759.jpg',
    };
  });

  const dishes: Dish[] = dishRows
    .filter((d) => Boolean(slugByDbId[d.restaurant_id]))
    .map((d) => ({
      id: d.slug,
      dbId: d.id,
      restaurantId: slugByDbId[d.restaurant_id],
      category: d.category,
      name: d.name,
      description: d.description,
      price: d.price,
      weightLabel: d.weight_label,
      calories: d.calories,
      prepMinutes: d.prep_minutes,
      rating: Number(d.rating),
      image: d.image ?? undefined,
      illustration: d.illustration ?? undefined,
      tag: d.tag ?? undefined,
      variants: parseJsonArray<DishVariant>(d.variants),
      addons: parseJsonArray<DishAddon>(d.addons),
    }));

  return {restaurants, dishes};
}

export async function saveRestaurantToBackend(
  accessToken: string,
  restaurant: Restaurant,
  isNew: boolean,
): Promise<Restaurant> {
  const payload = {
    slug: restaurant.id,
    name: restaurant.name,
    city: 'Бишкек',
    cuisine: restaurant.cuisine,
    rating: restaurant.rating,
    reviews_count: restaurant.reviewsCount,
    delivery_min: restaurant.deliveryMin,
    delivery_max: restaurant.deliveryMax,
    min_order: restaurant.minOrder,
    address: restaurant.address,
    highlight_dish_image: restaurant.highlightDishImage,
    is_active: true,
  };

  const url =
    !isNew && restaurant.dbId
      ? `${ENGINE_URL}/rest/v1/restaurants?id=eq.${restaurant.dbId}`
      : `${ENGINE_URL}/rest/v1/restaurants`;

  const res = await fetch(url, {
    method: !isNew && restaurant.dbId ? 'PATCH' : 'POST',
    headers: makeHeaders(accessToken, {Prefer: 'return=representation'}),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const rows: DbRestaurantRow[] = await res.json();
  const saved = rows[0];
  return saved ? {...restaurant, dbId: saved.id, id: saved.slug} : restaurant;
}

export async function deleteRestaurantFromBackend(
  accessToken: string,
  restaurant: Restaurant,
): Promise<void> {
  if (!restaurant.dbId) return;
  const delDishes = await fetch(
    `${ENGINE_URL}/rest/v1/dishes?restaurant_id=eq.${restaurant.dbId}`,
    {
      method: 'DELETE',
      headers: makeHeaders(accessToken),
    },
  );
  if (!delDishes.ok) throw new Error(await parseError(delDishes));

  const delRest = await fetch(`${ENGINE_URL}/rest/v1/restaurants?id=eq.${restaurant.dbId}`, {
    method: 'DELETE',
    headers: makeHeaders(accessToken),
  });
  if (!delRest.ok) throw new Error(await parseError(delRest));
}

export async function saveDishToBackend(
  accessToken: string,
  dish: Dish,
  restaurantDbId: number,
  isNew: boolean,
): Promise<Dish> {
  const payload = {
    slug: dish.id,
    restaurant_id: restaurantDbId,
    category: dish.category,
    name: dish.name,
    description: dish.description,
    price: dish.price,
    weight_label: dish.weightLabel,
    calories: dish.calories,
    prep_minutes: dish.prepMinutes,
    rating: dish.rating,
    image: dish.image ?? null,
    illustration: dish.illustration ?? null,
    tag: dish.tag ?? null,
    variants: dish.variants,
    addons: dish.addons,
    is_available: true,
  };

  const url =
    !isNew && dish.dbId
      ? `${ENGINE_URL}/rest/v1/dishes?id=eq.${dish.dbId}`
      : `${ENGINE_URL}/rest/v1/dishes`;

  const res = await fetch(url, {
    method: !isNew && dish.dbId ? 'PATCH' : 'POST',
    headers: makeHeaders(accessToken, {Prefer: 'return=representation'}),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const rows: DbDishRow[] = await res.json();
  const saved = rows[0];
  return saved ? {...dish, dbId: saved.id, id: saved.slug} : dish;
}

export async function deleteDishFromBackend(accessToken: string, dish: Dish): Promise<void> {
  if (!dish.dbId) return;
  const res = await fetch(`${ENGINE_URL}/rest/v1/dishes?id=eq.${dish.dbId}`, {
    method: 'DELETE',
    headers: makeHeaders(accessToken),
  });
  if (!res.ok) throw new Error(await parseError(res));
}

export async function fetchFavoritesFromBackend(
  accessToken: string,
  dishes: Dish[],
  restaurants: Restaurant[],
): Promise<{dishIds: string[]; restaurantIds: string[]}> {
  const res = await fetch(`${ENGINE_URL}/rest/v1/favorites?select=dish_id,restaurant_id`, {
    headers: makeHeaders(accessToken),
  });
  if (!res.ok) return {dishIds: [], restaurantIds: []};
  const rows: {dish_id: number | null; restaurant_id: number | null}[] = await res.json();

  const dishSlugByDbId = Object.fromEntries(dishes.filter((d) => d.dbId).map((d) => [d.dbId!, d.id]));
  const restSlugByDbId = Object.fromEntries(
    restaurants.filter((r) => r.dbId).map((r) => [r.dbId!, r.id]),
  );

  const dishIds: string[] = [];
  const restaurantIds: string[] = [];
  for (const row of rows) {
    if (row.dish_id && dishSlugByDbId[row.dish_id]) dishIds.push(dishSlugByDbId[row.dish_id]);
    if (row.restaurant_id && restSlugByDbId[row.restaurant_id]) {
      restaurantIds.push(restSlugByDbId[row.restaurant_id]);
    }
  }
  return {dishIds, restaurantIds};
}

export async function setFavoriteDishInBackend(
  accessToken: string,
  dishDbId: number,
  isAdding: boolean,
): Promise<void> {
  if (isAdding) {
    const res = await fetch(`${ENGINE_URL}/rest/v1/favorites`, {
      method: 'POST',
      headers: makeHeaders(accessToken),
      body: JSON.stringify({dish_id: dishDbId}),
    });
    if (!res.ok) throw new Error(await parseError(res));
  } else {
    const res = await fetch(`${ENGINE_URL}/rest/v1/favorites?dish_id=eq.${dishDbId}`, {
      method: 'DELETE',
      headers: makeHeaders(accessToken),
    });
    if (!res.ok) throw new Error(await parseError(res));
  }
}

export async function setFavoriteRestaurantInBackend(
  accessToken: string,
  restaurantDbId: number,
  isAdding: boolean,
): Promise<void> {
  if (isAdding) {
    const res = await fetch(`${ENGINE_URL}/rest/v1/favorites`, {
      method: 'POST',
      headers: makeHeaders(accessToken),
      body: JSON.stringify({restaurant_id: restaurantDbId}),
    });
    if (!res.ok) throw new Error(await parseError(res));
  } else {
    const res = await fetch(
      `${ENGINE_URL}/rest/v1/favorites?restaurant_id=eq.${restaurantDbId}`,
      {
        method: 'DELETE',
        headers: makeHeaders(accessToken),
      },
    );
    if (!res.ok) throw new Error(await parseError(res));
  }
}

export async function fetchOrdersFromBackend(
  accessToken: string,
  dishes: Dish[],
): Promise<Order[]> {
  const res = await fetch(
    `${ENGINE_URL}/rest/v1/orders?select=*,order_items(*)&order=created_at.desc`,
    {
      headers: makeHeaders(accessToken),
    },
  );
  if (!res.ok) throw new Error(await parseError(res));
  const rows: DbOrderRow[] = await res.json();
  const dishByDbId = Object.fromEntries(dishes.filter((d) => d.dbId).map((d) => [d.dbId!, d]));

  return rows.map((row) => {
    const items: CartItem[] = (row.order_items ?? []).map((it) => {
      const matched = it.dish_id ? dishByDbId[it.dish_id] : undefined;
      return {
        cartKey: `${it.id}-${it.dish_id ?? 'x'}`,
        dishId: matched?.id ?? String(it.dish_id ?? it.id),
        name: it.dish_name,
        restaurantName: it.restaurant_name,
        image: matched?.image,
        illustration: matched?.illustration,
        variantId: 'std',
        variantLabel: it.variant_label,
        addonIds: [],
        addonLabels: parseJsonArray<string>(it.addon_labels),
        note: it.note,
        unitPrice: it.unit_price,
        quantity: it.quantity,
      };
    });

    return {
      id: row.order_number,
      dbOrderId: row.id,
      createdAt: new Date(row.created_at).toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      mode: row.mode,
      address: row.address,
      apartment: row.apartment || undefined,
      leaveAtDoor: row.leave_at_door,
      paymentMethod: row.payment_method,
      items,
      subtotal: row.subtotal,
      discount: row.discount,
      deliveryFee: row.delivery_fee,
      total: row.total,
      promoCode: row.promo_code ?? undefined,
      stage: row.stage,
      etaMinutes: row.eta_minutes,
      courierName: 'Азамат Токтосунов',
      courierTransport: 'Электровелосипед',
    };
  });
}

export async function createOrderInBackend(
  accessToken: string,
  payload: {
    mode: DeliveryMode;
    address: string;
    apartment: string;
    leaveAtDoor: boolean;
    paymentMethod: PaymentMethod;
    promoCode?: string;
    subtotal: number;
    discount: number;
    deliveryFee: number;
    total: number;
    items: CartItem[];
    dishes: Dish[];
  },
): Promise<{dbOrderId: number; orderNumber: string}> {
  const dbPayment: 'card' | 'mbank' | 'cash' =
    payload.paymentMethod === 'sbp' ? 'mbank' : payload.paymentMethod;

  const orderRes = await fetch(`${ENGINE_URL}/rest/v1/orders`, {
    method: 'POST',
    headers: makeHeaders(accessToken, {Prefer: 'return=representation'}),
    body: JSON.stringify({
      mode: payload.mode,
      address: payload.address,
      apartment: payload.apartment,
      leave_at_door: payload.leaveAtDoor,
      payment_method: dbPayment,
      promo_code: payload.promoCode ?? null,
      subtotal: payload.subtotal,
      discount: payload.discount,
      delivery_fee: payload.deliveryFee,
      total: payload.total,
      eta_minutes: payload.mode === 'pickup' ? 18 : 28,
    }),
  });
  if (!orderRes.ok) throw new Error(await parseError(orderRes));
  const createdRows: DbOrderRow[] = await orderRes.json();
  const created = createdRows[0];
  if (!created) throw new Error('Не удалось создать заказ');

  const dbDishIdBySlug = Object.fromEntries(
    payload.dishes.filter((d) => d.dbId).map((d) => [d.id, d.dbId!]),
  );

  const itemsPayload = payload.items.map((item) => ({
    order_id: created.id,
    dish_id: dbDishIdBySlug[item.dishId] ?? null,
    dish_name: item.name,
    restaurant_name: item.restaurantName,
    variant_label: item.variantLabel,
    addon_labels: item.addonLabels,
    note: item.note,
    unit_price: item.unitPrice,
    quantity: item.quantity,
  }));

  const itemsRes = await fetch(`${ENGINE_URL}/rest/v1/order_items`, {
    method: 'POST',
    headers: makeHeaders(accessToken),
    body: JSON.stringify(itemsPayload),
  });
  if (!itemsRes.ok) throw new Error(await parseError(itemsRes));

  return {dbOrderId: created.id, orderNumber: created.order_number};
}

export async function advanceOrderStageInBackend(
  accessToken: string,
  dbOrderId: number,
  nextStage: OrderStage,
  nextEta: number,
): Promise<void> {
  const res = await fetch(`${ENGINE_URL}/rest/v1/orders?id=eq.${dbOrderId}`, {
    method: 'PATCH',
    headers: makeHeaders(accessToken),
    body: JSON.stringify({stage: nextStage, eta_minutes: nextEta}),
  });
  if (!res.ok) throw new Error(await parseError(res));
}
