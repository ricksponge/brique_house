import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { BrickSet, formatPriceFR } from '../data/sets';

export interface CartItem {
  set: BrickSet;
  quantity: number;
}

interface CartPanelProps {
  items: CartItem[];
  onIncrement: (setId: string) => void;
  onDecrement: (setId: string) => void;
  onClear: () => void;
  onCheckout: () => void;
  onSelectSet: (setId: string) => void;
  highlightPulse?: boolean;
}

export function CartPanel({
  items,
  onIncrement,
  onDecrement,
  onClear,
  onCheckout,
  onSelectSet,
  highlightPulse = false,
}: CartPanelProps) {
  const totalCount = items.reduce((acc, item) => acc + item.quantity, 0);
  const totalPrice = items.reduce(
    (acc, item) => acc + item.set.price * item.quantity,
    0,
  );
  const isEmpty = totalCount === 0;

  return (
    <aside
      id="panier-panel"
      aria-label="Panier de commande"
      className={`rounded-2xl border bg-[#141820] p-6 transition-colors duration-200 lg:sticky lg:top-24 ${
        highlightPulse ? 'border-[#d4a359]/70' : 'border-white/[0.09]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b border-white/[0.09] pb-4">
        <div className="flex items-center gap-2.5">
          <ShoppingBag className="h-4.5 w-4.5 text-[#d4a359]" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold tracking-tight text-white">
            Votre panier
          </h2>
        </div>

        <button
          type="button"
          onClick={onClear}
          disabled={isEmpty}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Vider</span>
        </button>
      </div>

      {/* Items list */}
      <div className="py-5">
        {isEmpty ? (
          <div className="rounded-xl border border-dashed border-white/[0.09] bg-[#1b202b]/50 px-5 py-8 text-center">
            <p className="text-sm font-medium text-zinc-300">
              Votre panier est vide
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
              Sélectionnez un coffret régional puis cliquez sur « Ajouter au
              panier » pour préparer votre commande collector.
            </p>
          </div>
        ) : (
          <ul className="space-y-3" aria-label="Articles dans le panier">
            {items.map(({ set, quantity }) => (
              <li
                key={set.id}
                className="flex items-start gap-3.5 rounded-xl border border-white/[0.07] bg-[#1b202b] p-3"
              >
                <button
                  type="button"
                  onClick={() => onSelectSet(set.id)}
                  className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-[#d7d1c6] focus-visible:outline-2 focus-visible:outline-[#d4a359]"
                  title={`Afficher ${set.title}`}
                >
                  <img
                    src={set.thumbnail}
                    alt={set.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectSet(set.id)}
                      className="truncate text-left text-sm font-semibold text-white transition-colors hover:text-[#eab96e]"
                    >
                      {set.title}
                    </button>
                  </div>

                  <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
                    {set.ref} · {set.region}
                  </p>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div
                      className="inline-flex items-center rounded-lg border border-white/[0.09] bg-[#141820]"
                      role="group"
                      aria-label={`Quantité pour ${set.title}`}
                    >
                      <button
                        type="button"
                        onClick={() => onDecrement(set.id)}
                        aria-label={`Retirer un exemplaire de ${set.title}`}
                        className="flex h-8 w-8 items-center justify-center text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-[#d4a359]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[28px] text-center font-mono text-xs font-semibold text-white tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onIncrement(set.id)}
                        aria-label={`Ajouter un exemplaire de ${set.title}`}
                        className="flex h-8 w-8 items-center justify-center text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-[#d4a359]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="font-mono text-sm font-semibold text-[#eab96e] tabular-nums">
                      {formatPriceFR(set.price * quantity)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Summary */}
      <div className="space-y-2.5 border-t border-white/[0.09] pt-4 text-sm">
        <div className="flex items-center justify-between text-zinc-400">
          <span>Nombre de sets</span>
          <span className="font-mono font-medium text-zinc-200 tabular-nums">
            {totalCount}
          </span>
        </div>
        <div className="flex items-center justify-between text-zinc-400">
          <span>Livraison</span>
          <span className="font-medium text-[#eab96e]">Gratuite</span>
        </div>
        <div className="flex items-baseline justify-between border-t border-white/[0.09] pt-3">
          <span className="text-base font-semibold text-white">Total TTC</span>
          <span className="font-mono text-xl font-semibold text-white tabular-nums">
            {formatPriceFR(totalPrice)}
          </span>
        </div>
      </div>

      {/* Checkout CTA */}
      <button
        type="button"
        disabled={isEmpty}
        onClick={onCheckout}
        className="mt-5 flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#16a34a] px-6 py-3 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#15803d] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16a34a] disabled:cursor-not-allowed disabled:bg-[#1b202b] disabled:text-zinc-500 disabled:hover:bg-[#1b202b]"
      >
        Commander
      </button>

      <p className="mt-3 text-center text-xs text-zinc-500">
        Coffret collector numéroté · Livret d’architecture inclus
      </p>
    </aside>
  );
}
