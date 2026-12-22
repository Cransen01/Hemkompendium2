import {useEffect} from 'react';
import {X} from 'lucide-react';

interface ImageLightboxProps {
  image: {src: string; alt: string} | null;
  onClose: () => void;
}

export function ImageLightbox({image, onClose}: ImageLightboxProps) {
  useEffect(() => {
    if (!image) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [image, onClose]);

  if (!image) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={image.alt}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] max-w-2xl flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Stäng bild"
          className="absolute -top-12 right-0 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white transition-colors hover:bg-black/80"
        >
          <X className="h-5 w-5" />
        </button>
        <img
          src={image.src}
          alt={image.alt}
          referrerPolicy="no-referrer"
          className="max-h-[80vh] max-w-full rounded-2xl border border-[#243452] bg-[#0b1120] object-contain shadow-2xl"
        />
        <p className="text-center text-sm font-medium text-slate-200">{image.alt}</p>
      </div>
    </div>
  );
}
