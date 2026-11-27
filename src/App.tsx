import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  ShoppingBag,
} from 'lucide-react';
import {
  BrickSet,
  REGIONAL_SETS,
  formatNumberFR,
  formatPriceFR,
} from './data/sets';
import { RegionalHouse3D } from './components/RegionalHouse3D';
import { SetFallbackSvg } from './components/SetFallbackSvg';
import { CartItem, CartPanel } from './components/CartPanel';
import { OrderModal } from './components/OrderModal';
import { downloadStudioLdr } from './utils/exportLdraw';

export default function App() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeViewIndex, setActiveViewIndex] = useState(0);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [cartPulse, setCartPulse] = useState(false);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);

  const currentSet: BrickSet = REGIONAL_SETS[selectedIndex];
  const currentView =
    currentSet.views[activeViewIndex] ?? currentSet.views[0];
  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Reset active angle view when switching sets
  useEffect(() => {
    setActiveViewIndex(0);
  }, [selectedIndex]);

  // Clear temporary "Ajouté" confirmation feedback
  useEffect(() => {
    if (!justAddedId) return;
    const timer = window.setTimeout(() => setJustAddedId(null), 1300);
    return () => window.clearTimeout(timer);
  }, [justAddedId]);

  useEffect(() => {
    if (!cartPulse) return;
    const timer = window.setTimeout(() => setCartPulse(false), 700);
    return () => window.clearTimeout(timer);
  }, [cartPulse]);

  const handleSelectSetByIndex = (index: number, scrollTop = false) => {
    const normalized =
      ((index % REGIONAL_SETS.length) + REGIONAL_SETS.length) %
      REGIONAL_SETS.length;
    setSelectedIndex(normalized);
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectSetById = (setId: string) => {
    const idx = REGIONAL_SETS.findIndex((s) => s.id === setId);
    if (idx !== -1) {
      setSelectedIndex(idx);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevSet = () => handleSelectSetByIndex(selectedIndex - 1);
  const handleNextSet = () => handleSelectSetByIndex(selectedIndex + 1);

  const handleAddToCart = (setToAdd: BrickSet) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.set.id === setToAdd.id);
      if (existing) {
        return prev.map((item) =>
          item.set.id === setToAdd.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [...prev, { set: setToAdd, quantity: 1 }];
    });
    setJustAddedId(setToAdd.id);
    setCartPulse(true);
  };

  const handleIncrementCart = (setId: string) => {
    setCart((prev) =>
      prev.map((item) =>
        item.set.id === setId ? { ...item, quantity: item.quantity + 1 } : item,
      ),
    );
  };

  const handleDecrementCart = (setId: string) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.set.id === setId
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleJumpToCart = () => {
    const el = document.getElementById('panier-panel');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setCartPulse(true);
    }
  };

  const markImageFailed = (key: string) => {
    setFailedImages((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <div className="min-h-screen bg-[#0c0e12] text-[#f3f4f6]">
      {/* Sticky Navigation Bar — 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-white/[0.09] bg-[#0c0e12]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-6 px-4 py-3 sm:px-6 lg:gap-8 lg:px-8">
          {/* Zone 1: Brand wordmark + 18+ badge */}
          <button
            type="button"
            onClick={() => handleSelectSetByIndex(0, true)}
            className="flex shrink-0 items-center gap-2.5 text-left whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4a359]"
          >
            <span className="inline-flex h-6 items-center justify-center rounded border border-[#d4a359]/60 bg-[#d4a359]/12 px-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#eab96e]">
              18+
            </span>
            <span className="font-display text-lg font-semibold tracking-wide text-white sm:text-xl">
              ATELIER BRIQUES
            </span>
          </button>

          {/* Zone 2: Regional interactive filter controls (desktop) */}
          <nav
            aria-label="Filtrer par région"
            className="hidden items-center gap-1 rounded-xl border border-white/[0.08] bg-[#141820] p-1 md:flex"
          >
            {REGIONAL_SETS.map((set, idx) => {
              const isActive = idx === selectedIndex;
              return (
                <button
                  key={set.id}
                  type="button"
                  onClick={() => handleSelectSetByIndex(idx)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#d4a359] ${
                    isActive
                      ? 'bg-[#d4a359] text-[#0c0e12] font-semibold'
                      : 'text-zinc-300 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  {set.region}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Cart button with live counter */}
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={handleJumpToCart}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/[0.12] bg-[#141820] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#d4a359]/60 hover:text-[#eab96e] focus-visible:outline-2 focus-visible:outline-[#d4a359]"
            >
              <ShoppingBag className="h-4 w-4 text-[#d4a359]" aria-hidden="true" />
              <span>Panier</span>
              <span className="inline-flex min-w-[22px] items-center justify-center rounded bg-[#d4a359] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#0c0e12] tabular-nums">
                {totalCartItems}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Regional Selector Bar (non-sticky so mobile sticky height stays minimal) */}
      <div className="border-b border-white/[0.07] bg-[#141820]/70 px-4 py-2.5 md:hidden">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {REGIONAL_SETS.map((set, idx) => {
            const isActive = idx === selectedIndex;
            return (
              <button
                key={set.id}
                type="button"
                onClick={() => handleSelectSetByIndex(idx)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#d4a359] text-[#0c0e12] font-semibold'
                    : 'bg-[#1b202b] text-zinc-300 hover:text-white'
                }`}
              >
                {set.region}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Container */}
      <main className="mx-auto max-w-[1380px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        {/* Quiet editorial collection kicker */}
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#d4a359]">
              Collection Architecture Régionale 18+
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Maquettes de patrimoine en briques de collection
            </h1>
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span>5 régions françaises</span>
            <span aria-hidden="true">·</span>
            <span>Socles d’exposition numérotés</span>
            <span aria-hidden="true">·</span>
            <span>Livraison offerte</span>
          </div>
        </div>

        {/* 2-Column Main Layout: 1.45fr Product Showcase / 0.85fr Sticky Cart */}
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[1.45fr_0.85fr]">
          {/* LEFT COLUMN: Product Showcase */}
          <section
            aria-label={`Présentation du set ${currentSet.title}`}
            className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#141820]"
          >
            {/* Showcase Top Bar: Reference metadata + Carousel Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.09] px-5 py-3.5 sm:px-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span className="font-mono font-medium text-[#eab96e]">
                  {currentSet.ref}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-zinc-200">{currentSet.region}</span>
                <span aria-hidden="true">·</span>
                <span>{currentSet.difficulty}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevSet}
                  aria-label="Set précédent"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.09] bg-[#1b202b] text-zinc-200 transition-colors hover:border-[#d4a359]/60 hover:text-[#eab96e] focus-visible:outline-2 focus-visible:outline-[#d4a359]"
                >
                  <ChevronLeft className="h-4.5 w-4.5" />
                </button>
                <span className="min-w-[46px] text-center font-mono text-xs font-medium text-zinc-300 tabular-nums">
                  {selectedIndex + 1} / {REGIONAL_SETS.length}
                </span>
                <button
                  type="button"
                  onClick={handleNextSet}
                  aria-label="Set suivant"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.09] bg-[#1b202b] text-zinc-200 transition-colors hover:border-[#d4a359]/60 hover:text-[#eab96e] focus-visible:outline-2 focus-visible:outline-[#d4a359]"
                >
                  <ChevronRight className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            {/* Interactive View Mode Tabs (for sets with multiple angles / 3D) */}
            {currentSet.views.length > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#1b202b]/55 px-5 py-2.5 sm:px-6">
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="tablist"
                  aria-label="Angles de vue du modèle"
                >
                  {currentSet.views.map((view, idx) => {
                    const isSelected = idx === activeViewIndex;
                    return (
                      <button
                        key={view.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActiveViewIndex(idx)}
                        className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#d4a359] ${
                          isSelected
                            ? 'bg-[#d4a359] text-[#0c0e12] font-semibold'
                            : 'bg-[#141820] text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        {view.type === '3d' && (
                          <Box className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{view.label}</span>
                      </button>
                    );
                  })}
                </div>
                <span className="hidden text-xs text-zinc-400 xl:inline">
                  {currentView.caption}
                </span>
              </div>
            )}

            {/* Main Visual Viewport (Studio Photo or Interactive 3D Canvas) */}
            <div className="relative h-[360px] w-full bg-[#dcd6cb] sm:h-[450px] lg:h-[490px]">
              {currentView.type === '3d' ? (
                <RegionalHouse3D
                  setId={currentSet.id}
                  onExportStudio={() => downloadStudioLdr(currentSet)}
                />
              ) : failedImages[currentView.id] || !currentView.src ? (
                <SetFallbackSvg
                  setId={currentSet.id}
                  title={currentSet.title}
                  refCode={currentSet.ref}
                />
              ) : (
                <img
                  key={currentView.id}
                  src={currentView.src}
                  alt={currentView.alt}
                  referrerPolicy="no-referrer"
                  onError={() => markImageFailed(currentView.id)}
                  className="h-full w-full object-cover object-center"
                />
              )}

              {/* Quick 3D Studio toggle button when viewing a studio photo */}
              {currentView.type === 'image' && currentSet.hasInteractive3D && (
                <button
                  type="button"
                  onClick={() => {
                    const idx3d = currentSet.views.findIndex((v) => v.type === '3d');
                    if (idx3d !== -1) setActiveViewIndex(idx3d);
                  }}
                  className="absolute top-3.5 right-3.5 inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#d4a359]/55 bg-[#0c0e12]/88 px-3.5 py-2 text-xs font-semibold text-[#eab96e] shadow-lg transition-colors hover:border-[#eab96e] hover:bg-[#141820] focus-visible:outline-2 focus-visible:outline-[#d4a359]"
                >
                  <Box className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Explorer en 3D 360°</span>
                </button>
              )}

              {/* Subtle bottom caption bar for photo views */}
              {currentView.type === 'image' && (
                <div className="pointer-events-none absolute right-0 bottom-0 left-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-5 pt-10 pb-3.5">
                  <p className="text-xs font-medium text-white/95">
                    {currentView.label} —{' '}
                    <span className="font-normal text-zinc-200">
                      {currentView.caption}
                    </span>
                  </p>
                </div>
              )}
            </div>

            {/* Thumbnail Strip (Studio Photos + Interactive 3D) */}
            {currentSet.views.length > 1 && (
              <div
                className={`grid gap-2.5 border-t border-white/[0.08] bg-[#141820] px-5 py-3.5 sm:px-6 ${
                  currentSet.views.length >= 4 ? 'grid-cols-4' : 'grid-cols-2 sm:max-w-md'
                }`}
              >
                {currentSet.views.map((view, idx) => {
                  const isSelected = idx === activeViewIndex;
                  const thumbKey = `thumb-${view.id}`;
                  return (
                    <button
                      key={view.id}
                      type="button"
                      onClick={() => setActiveViewIndex(idx)}
                      className={`group relative overflow-hidden rounded-lg border text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#d4a359] ${
                        isSelected
                          ? 'border-[#eab96e] ring-1 ring-[#eab96e]/60'
                          : 'border-white/[0.09] opacity-80 hover:border-white/25 hover:opacity-100'
                      }`}
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[#1b202b]">
                        {view.type === '3d' ? (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-[#1f2633] via-[#171c26] to-[#11151d] px-2 text-center">
                            <Box className="h-5 w-5 text-[#eab96e]" />
                            <span className="font-mono text-[10px] font-semibold tracking-wider text-[#eab96e]">
                              360° 3D
                            </span>
                          </div>
                        ) : failedImages[thumbKey] || !view.src ? (
                          <div className="flex h-full w-full items-center justify-center bg-[#1b202b] text-[10px] text-zinc-400">
                            {view.shortLabel}
                          </div>
                        ) : (
                          <img
                            src={view.src}
                            alt={view.alt}
                            referrerPolicy="no-referrer"
                            onError={() => markImageFailed(thumbKey)}
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                        )}
                      </div>
                      <div className="bg-[#1b202b] px-2 py-1.5 text-center">
                        <span
                          className={`block truncate text-[11px] font-medium ${
                            isSelected ? 'text-[#eab96e]' : 'text-zinc-300'
                          }`}
                        >
                          {view.shortLabel}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Product Info, Specs & Primary Purchase Actions */}
            <div className="border-t border-white/[0.09] p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-[1.75rem]">
                    {currentSet.title}
                  </h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    {currentSet.subtitle}
                  </p>
                </div>

                <div className="shrink-0 sm:text-right">
                  <p className="font-mono text-2xl font-semibold text-[#eab96e] tabular-nums">
                    {formatPriceFR(currentSet.price)}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    TVA incluse · En stock
                  </p>
                </div>
              </div>

              {/* Technical Specifications Row — clean hairline grid */}
              <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/[0.09] bg-white/[0.09] sm:grid-cols-4">
                <div className="bg-[#1b202b] px-4 py-3">
                  <dt className="text-[11px] font-medium text-zinc-400">
                    Pièces
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                    {formatNumberFR(currentSet.pieces)} pièces
                  </dd>
                </div>
                <div className="bg-[#1b202b] px-4 py-3">
                  <dt className="text-[11px] font-medium text-zinc-400">
                    Base
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                    {currentSet.baseStuds}
                  </dd>
                </div>
                <div className="bg-[#1b202b] px-4 py-3">
                  <dt className="text-[11px] font-medium text-zinc-400">
                    Dimensions
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                    {currentSet.dimensions}
                  </dd>
                </div>
                <div className="bg-[#1b202b] px-4 py-3">
                  <dt className="text-[11px] font-medium text-zinc-400">
                    Âge conseillé
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-[#eab96e] tabular-nums">
                    {currentSet.age}
                  </dd>
                </div>
              </dl>

              {/* Description & Highlights */}
              <p className="mt-5 text-sm leading-relaxed text-zinc-300">
                {currentSet.description}
              </p>

              <ul className="mt-4 grid grid-cols-1 gap-2 border-t border-white/[0.07] pt-4 sm:grid-cols-2">
                {currentSet.highlights.map((highlight) => (
                  <li
                    key={highlight}
                    className="flex items-start gap-2 text-xs leading-relaxed text-zinc-400"
                  >
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d4a359]"
                      aria-hidden="true"
                    />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>

              {/* Primary Action Row */}
              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/[0.09] pt-5">
                <button
                  type="button"
                  onClick={() => handleAddToCart(currentSet)}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#d4a359] px-6 py-3 text-sm font-semibold text-[#0c0e12] transition-all duration-150 hover:bg-[#eab96e] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#eab96e] sm:flex-initial sm:min-w-[230px]"
                >
                  {justAddedId === currentSet.id ? (
                    <>
                      <Check className="h-4.5 w-4.5" />
                      <span>Ajouté au panier</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4.5 w-4.5" />
                      <span>Ajouter au panier</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleNextSet}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-[#1b202b] px-5 py-3 text-sm font-medium text-zinc-200 whitespace-nowrap transition-colors duration-150 hover:border-[#d4a359]/60 hover:text-[#eab96e] focus-visible:outline-2 focus-visible:outline-[#d4a359]"
                >
                  <span>Set suivant</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => downloadStudioLdr(currentSet)}
                  title="Télécharger le fichier LDraw (.ldr) compatible BrickLink Studio 2.0"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#d4a359]/35 bg-[#1b202b] px-4 py-3 text-sm font-medium text-[#eab96e] whitespace-nowrap transition-colors duration-150 hover:border-[#eab96e] hover:bg-[#d4a359]/12 focus-visible:outline-2 focus-visible:outline-[#d4a359]"
                >
                  <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Exporter Studio 2.0 (.ldr)</span>
                </button>
              </div>
            </div>
          </section>

          {/* RIGHT COLUMN: Sticky Cart Panel */}
          <CartPanel
            items={cart}
            onIncrement={handleIncrementCart}
            onDecrement={handleDecrementCart}
            onClear={handleClearCart}
            onCheckout={() => setIsOrderModalOpen(true)}
            onSelectSet={handleSelectSetById}
            highlightPulse={cartPulse}
          />
        </div>

        {/* BOTTOM CATALOG STRIP: All 5 Regional Sets */}
        <section
          aria-labelledby="catalogue-heading"
          className="mt-12 border-t border-white/[0.09] pt-8"
        >
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#d4a359]">
                Catalogue complet
              </p>
              <h2
                id="catalogue-heading"
                className="mt-1 font-display text-2xl font-semibold tracking-tight text-white"
              >
                Les 5 architectures régionales
              </h2>
            </div>
            <p className="text-xs text-zinc-400">
              Cliquez sur un coffret pour afficher sa fiche détaillée
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {REGIONAL_SETS.map((set, idx) => {
              const isSelected = idx === selectedIndex;
              const cardImgKey = `card-${set.id}`;
              return (
                <button
                  key={set.id}
                  type="button"
                  onClick={() => handleSelectSetByIndex(idx, true)}
                  className={`group flex flex-col overflow-hidden rounded-xl border bg-[#141820] text-left transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#d4a359] ${
                    isSelected
                      ? 'border-[#d4a359] ring-1 ring-[#d4a359]/45'
                      : 'border-white/[0.09] hover:border-white/25'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#d7d1c6]">
                    {failedImages[cardImgKey] ? (
                      <SetFallbackSvg
                        setId={set.id}
                        title={set.title}
                        refCode={set.ref}
                      />
                    ) : (
                      <img
                        src={set.thumbnail}
                        alt={set.title}
                        referrerPolicy="no-referrer"
                        onError={() => markImageFailed(cardImgKey)}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    )}
                    {set.hasInteractive3D && (
                      <span className="absolute top-2.5 left-2.5 rounded bg-[#0c0e12]/85 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-[#eab96e]">
                        {set.views.length > 2 ? '3 vues + 3D' : 'Photo + 3D'}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="font-mono text-[11px] text-zinc-400">
                        {set.region}
                      </p>
                      <h3 className="mt-1 text-sm font-semibold leading-snug text-white group-hover:text-[#eab96e]">
                        {set.title}
                      </h3>
                    </div>

                    <div className="mt-3.5 flex items-baseline justify-between border-t border-white/[0.07] pt-3">
                      <span className="font-mono text-xs text-zinc-400 tabular-nums">
                        {formatNumberFR(set.pieces)} pcs
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#eab96e] tabular-nums">
                        {formatPriceFR(set.price)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Quiet Collector Footer */}
      <footer className="mt-14 border-t border-white/[0.08] bg-[#0c0e12] py-6">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-4 text-xs text-zinc-500 sm:px-6 lg:px-8">
          <span>
            ATELIER BRIQUES — Collection Architecture Régionale 18+
          </span>
          <span>
            Édition collector pour adultes · Expérience 100 % côté client
          </span>
        </div>
      </footer>

      {/* Final Checkout Modal */}
      <OrderModal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
      />
    </div>
  );
}
