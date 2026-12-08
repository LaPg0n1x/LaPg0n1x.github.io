export type CategoryId =
  | 'all'
  | 'kyrgyz'
  | 'plov_manty'
  | 'lagman'
  | 'tandoor'
  | 'burgers'
  | 'pizza'
  | 'bowls'
  | 'pasta'
  | 'desserts'
  | 'drinks';

export type DeliveryMode = 'delivery' | 'pickup';

export type SortOption = 'popular' | 'fast' | 'price_asc' | 'rating';

export type PaymentMethod = 'card' | 'mbank' | 'sbp' | 'cash';

export type OrderStage = 'accepted' | 'cooking' | 'courier' | 'delivered';

export interface DishVariant {
  id: string;
  label: string;
  priceDelta: number;
}

export interface DishAddon {
  id: string;
  label: string;
  price: number;
}

export type DrinkIllustrationKind =
  | 'matcha'
  | 'yuzu'
  | 'espresso'
  | 'maksym'
  | 'chalap'
  | 'seabuckthorn';

export interface Dish {
  id: string;
  dbId?: number;
  restaurantId: string;
  category: Exclude<CategoryId, 'all'>;
  name: string;
  description: string;
  price: number;
  weightLabel: string;
  calories: number;
  prepMinutes: number;
  rating: number;
  image?: string;
  illustration?: DrinkIllustrationKind;
  tag?: string;
  variants: DishVariant[];
  addons: DishAddon[];
}

export interface Restaurant {
  id: string;
  dbId?: number;
  name: string;
  city: 'Бишкек';
  cuisine: string;
  rating: number;
  reviewsCount: number;
  deliveryMin: number;
  deliveryMax: number;
  minOrder: number;
  address: string;
  highlightDishImage: string;
}

export interface CartItem {
  cartKey: string;
  dishId: string;
  name: string;
  restaurantName: string;
  image?: string;
  illustration?: DrinkIllustrationKind;
  variantId: string;
  variantLabel: string;
  addonIds: string[];
  addonLabels: string[];
  note: string;
  unitPrice: number;
  quantity: number;
}

export interface Order {
  id: string;
  dbOrderId?: number;
  createdAt: string;
  mode: DeliveryMode;
  address: string;
  apartment?: string;
  leaveAtDoor: boolean;
  paymentMethod: PaymentMethod;
  items: CartItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  promoCode?: string;
  stage: OrderStage;
  etaMinutes: number;
  courierName: string;
  courierTransport: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken?: string;
  user: {
    id: string;
    email: string;
  };
}

