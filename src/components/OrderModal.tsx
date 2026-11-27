import { useEffect } from 'react';
import { Heart, X } from 'lucide-react';

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function OrderModal({ isOpen, onClose }: OrderModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md transition-opacity duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-message"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#141820] px-8 py-10 text-center shadow-[0_32px_90px_rgba(0,0,0,0.75)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la fenêtre"
          className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4a359]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#d4a359]/30 bg-[#d4a359]/10">
          <Heart className="h-8 w-8 fill-[#e11d48] text-[#e11d48]" />
        </div>

        <h2
          id="order-modal-message"
          className="font-display text-2xl font-semibold tracking-tight text-white sm:text-[1.75rem]"
        >
          Bisous je vous aime, Maximilien
        </h2>

        <p className="mt-3 text-sm text-zinc-400">
          ATELIER BRIQUES · Collection Architecture Régionale 18+
        </p>

        <div className="mt-8">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] min-w-[140px] items-center justify-center rounded-lg border border-[#d4a359]/40 bg-[#1b202b] px-6 py-2.5 text-sm font-semibold text-[#eab96e] transition-colors hover:border-[#eab96e] hover:bg-[#d4a359]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4a359]"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
