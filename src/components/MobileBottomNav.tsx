import {ClipboardList, ShoppingBag, SlidersHorizontal, Store, Utensils} from 'lucide-react';
import type {ActiveTab} from './Header';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  cartCount,
  onOpenCart,
}: MobileBottomNavProps) {
  const navBtn = (tab: ActiveTab, label: string, Icon: typeof Utensils) => {
    const active = activeTab === tab;
    return (
      <button
        type="button"
        onClick={() => onSelectTab(tab)}
        className={`flex h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
          active ? 'text-[#EA580C]' : 'text-[#64605B]'
        }`}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
        <span>{label}</span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Мобильная навигация"
      className="fixed bottom-0 left-0 right-0 z-40 grid h-14 grid-cols-5 border-t border-[#E6E1D8] bg-white/95 backdrop-blur-md md:hidden"
    >
      {navBtn('menu', 'Меню', Utensils)}
      {navBtn('restaurants', 'Кухни', Store)}
      {navBtn('orders', 'Заказы', ClipboardList)}
      {navBtn('admin', 'Админ', SlidersHorizontal)}
      <button
        type="button"
        onClick={onOpenCart}
        className="relative flex h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#18181B] cursor-pointer"
      >
        <div className="relative">
          <ShoppingBag className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />
          {cartCount > 0 && (
            <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#18181B] px-1 font-mono text-[9px] font-bold text-white tabular-nums">
              {cartCount}
            </span>
          )}
        </div>
        <span>Корзина</span>
      </button>
    </nav>
  );
}
