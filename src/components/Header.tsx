import {LogOut, ShieldCheck, ShoppingBag, User} from 'lucide-react';
import {formatPrice} from '../utils/format';

export type ActiveTab = 'menu' | 'restaurants' | 'favorites' | 'orders' | 'admin';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  cartCount: number;
  cartSubtotal: number;
  activeOrdersCount: number;
  onOpenCart: () => void;
  userEmail?: string | null;
  isAdmin?: boolean;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: {id: ActiveTab; label: string}[] = [
  {id: 'menu', label: 'Меню'},
  {id: 'restaurants', label: 'Рестораны'},
  {id: 'favorites', label: 'Избранное'},
  {id: 'orders', label: 'Заказы'},
  {id: 'admin', label: 'Админ'},
];

export function Header({
  activeTab,
  onSelectTab,
  cartCount,
  cartSubtotal,
  activeOrdersCount,
  onOpenCart,
  userEmail,
  isAdmin,
  onOpenAuth,
  onSignOut,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E6E1D8] bg-[#FAF9F7]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('menu')}
          className="text-xl font-extrabold tracking-tight text-[#18181B] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] rounded-md px-1 -ml-1 cursor-pointer"
        >
          Подача
        </button>

        {/* Zone 2: Navigation links */}
        <nav aria-label="Основная навигация" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] rounded ${
                  isActive
                    ? 'text-[#18181B] font-semibold'
                    : 'text-[#64605B] hover:text-[#18181B]'
                }`}
              >
                {item.label}
                {item.id === 'orders' && activeOrdersCount > 0 && (
                  <span className="ml-1.5 font-mono text-xs text-[#EA580C] tabular-nums">
                    ({activeOrdersCount})
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-[#EA580C]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Account + Primary Cart CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          {userEmail ? (
            <div className="flex items-center gap-1.5 rounded-xl border border-[#E6E1D8] bg-white px-3 py-1.5">
              {isAdmin ? (
                <ShieldCheck className="h-3.5 w-3.5 text-[#EA580C] shrink-0" aria-hidden="true" />
              ) : (
                <User className="h-3.5 w-3.5 text-[#64605B] shrink-0" aria-hidden="true" />
              )}
              <span className="hidden max-w-[130px] truncate text-xs font-medium text-[#18181B] sm:inline">
                {userEmail}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                title="Выйти из аккаунта"
                aria-label="Выйти из аккаунта"
                className="ml-1 rounded-md p-1 text-[#64605B] hover:bg-[#F2EFEA] hover:text-[#18181B] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E6E1D8] bg-white px-3.5 py-2 text-xs font-semibold text-[#18181B] transition-colors hover:border-[#18181B] whitespace-nowrap cursor-pointer"
            >
              <User className="h-3.5 w-3.5 text-[#64605B]" aria-hidden="true" />
              <span>Войти</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex min-h-[42px] items-center gap-2.5 rounded-xl bg-[#18181B] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#27272A] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2"
          >
            <ShoppingBag className="h-4 w-4 text-orange-400" aria-hidden="true" />
            <span>Корзина</span>
            {cartCount > 0 && (
              <span className="border-l border-white/20 pl-2.5 font-mono text-xs tabular-nums text-orange-200">
                {cartCount} · {formatPrice(cartSubtotal)}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
