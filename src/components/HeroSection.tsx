import {useState} from 'react';
import {ArrowRight, Check, ChevronDown, MapPin} from 'lucide-react';
import {HERO_IMAGE, PRESET_ADDRESSES} from '../data/catalog';
import type {DeliveryMode} from '../types/food';

interface HeroSectionProps {
  deliveryMode: DeliveryMode;
  onChangeMode: (mode: DeliveryMode) => void;
  address: string;
  onChangeAddress: (address: string) => void;
  restaurantsCount: number;
  onExploreMenu: () => void;
}

export function HeroSection({
  deliveryMode,
  onChangeMode,
  address,
  onChangeAddress,
  restaurantsCount,
  onExploreMenu,
}: HeroSectionProps) {
  const [addressMenuOpen, setAddressMenuOpen] = useState(false);
  const [customInputOpen, setCustomInputOpen] = useState(false);
  const [customDraft, setCustomDraft] = useState(address);

  const handleSaveCustomAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customDraft.trim();
    if (trimmed) {
      onChangeAddress(trimmed);
    }
    setCustomInputOpen(false);
    setAddressMenuOpen(false);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 pb-8 sm:px-6 lg:px-8 lg:pt-10 lg:pb-12">
      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left Column: Culinary Headline & Interactive Address / Delivery Mode */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#E6E1D8] bg-white p-6 sm:p-8 lg:col-span-6 lg:p-10">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#EA580C]">
              Доставка по Бишкеку за 25–35 минут
            </p>

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#18181B] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12] [text-wrap:balance]">
              Горячие блюда из лучших ресторанов Бишкека к вашему столу
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#57534E]">
              Бешбармак, праздничный плов, босо лагман, манты и боорсоки с каймаком, а также
              бургеры и пицца — настраивайте порции и отслеживайте курьера в реальном времени.
            </p>
          </div>

          <div className="mt-8 space-y-4">
            {/* Delivery / Pickup Segmented Toggle */}
            <div className="inline-flex rounded-xl bg-[#F2EFEA] p-1" role="group" aria-label="Способ получения">
              <button
                type="button"
                onClick={() => onChangeMode('delivery')}
                className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  deliveryMode === 'delivery'
                    ? 'bg-white text-[#18181B] shadow-sm'
                    : 'text-[#64605B] hover:text-[#18181B]'
                }`}
              >
                Доставка курьером
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('pickup')}
                className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  deliveryMode === 'pickup'
                    ? 'bg-white text-[#18181B] shadow-sm'
                    : 'text-[#64605B] hover:text-[#18181B]'
                }`}
              >
                Самовывоз (-10%)
              </button>
            </div>

            {/* Address Selector & Primary CTA */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <button
                  type="button"
                  onClick={() => setAddressMenuOpen((prev) => !prev)}
                  aria-expanded={addressMenuOpen}
                  className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] px-3.5 py-2.5 text-left text-sm font-medium text-[#18181B] transition-colors hover:border-[#D4CEC3] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <MapPin className="h-4 w-4 shrink-0 text-[#EA580C]" aria-hidden="true" />
                    <span className="truncate">
                      {deliveryMode === 'delivery'
                        ? address
                        : 'Пункт выдачи: пр. Чуй, 155, Бишкек'}
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#64605B] transition-transform ${
                      addressMenuOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {addressMenuOpen && (
                  <div className="absolute left-0 right-0 top-full z-20 mt-2 rounded-2xl border border-[#E6E1D8] bg-white p-2 shadow-xl">
                    <div className="px-2.5 py-1.5 text-xs font-medium text-[#78716C]">
                      Сохранённые адреса
                    </div>
                    {PRESET_ADDRESSES.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          onChangeAddress(preset);
                          setCustomDraft(preset);
                          setAddressMenuOpen(false);
                          setCustomInputOpen(false);
                        }}
                        className="flex min-h-[40px] w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm text-[#18181B] hover:bg-[#F2EFEA] cursor-pointer"
                      >
                        <span className="truncate">{preset}</span>
                        {address === preset && (
                          <Check className="h-4 w-4 shrink-0 text-[#EA580C]" aria-hidden="true" />
                        )}
                      </button>
                    ))}

                    <div className="my-1.5 border-t border-[#E6E1D8]" />

                    {!customInputOpen ? (
                      <button
                        type="button"
                        onClick={() => setCustomInputOpen(true)}
                        className="w-full rounded-lg px-2.5 py-2 text-left text-sm font-semibold text-[#EA580C] hover:bg-orange-50 cursor-pointer"
                      >
                        + Указать другой адрес
                      </button>
                    ) : (
                      <form onSubmit={handleSaveCustomAddress} className="flex gap-2 p-1">
                        <input
                          type="text"
                          value={customDraft}
                          onChange={(e) => setCustomDraft(e.target.value)}
                          placeholder="Улица, дом, город"
                          className="min-w-0 flex-1 rounded-lg border border-[#D4CEC3] px-3 py-1.5 text-sm focus:border-[#EA580C] focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="submit"
                          className="rounded-lg bg-[#18181B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#27272A] cursor-pointer"
                        >
                          Ок
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onExploreMenu}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#C2410C] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2"
              >
                <span>Выбрать блюда</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Editorial Hero Food Spread */}
        <div className="relative overflow-hidden rounded-3xl border border-[#E6E1D8] bg-[#F2EFEA] lg:col-span-6">
          <img
            src={HERO_IMAGE}
            alt="Ассорти горячих блюд, пицца, бургер, поке-боул и выпечка на столе"
            referrerPolicy="no-referrer"
            className="h-64 w-full object-cover sm:h-80 lg:h-full"
          />
        </div>
      </div>

      {/* Full-width 4-Column Service Highlights Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[#E6E1D8] py-5 sm:grid-cols-4 sm:gap-6">
        <div>
          <div className="font-mono text-xl font-semibold text-[#18181B] tabular-nums">
            25–35 мин
          </div>
          <div className="mt-0.5 text-xs text-[#64605B]">Среднее время доставки</div>
        </div>
        <div>
          <div className="font-mono text-xl font-semibold text-[#18181B] tabular-nums">
            0 сом от 1 500 сом
          </div>
          <div className="mt-0.5 text-xs text-[#64605B]">Бесплатная доставка заказов</div>
        </div>
        <div>
          <div className="font-mono text-xl font-semibold text-[#18181B] tabular-nums">
            4.9 / 5.0
          </div>
          <div className="mt-0.5 text-xs text-[#64605B]">Рейтинг по отзывам гостей</div>
        </div>
        <div>
          <div className="font-mono text-xl font-semibold text-[#18181B] tabular-nums">
            {restaurantsCount} кухонь
          </div>
          <div className="mt-0.5 text-xs text-[#64605B]">Проверенные рестораны Бишкека</div>
        </div>
      </div>
    </section>
  );
}
