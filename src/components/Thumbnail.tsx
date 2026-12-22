import {useEffect, useState} from 'react';
import {getAutoEmoji, resolveThumbnailSrc} from '../lib/maintenance';

interface ThumbnailProps {
  id: string;
  image?: string;
  name: string;
  room?: string;
  category?: string;
  tags?: string[];
  onEnlarge?: (src: string, alt: string) => void;
  className?: string;
}

export function Thumbnail({
  id,
  image,
  name,
  room,
  category,
  tags,
  onEnlarge,
  className = '',
}: ThumbnailProps) {
  const src = resolveThumbnailSrc(id, image);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [src]);

  const emoji = getAutoEmoji({id, name, room, category, tags});
  const canEnlarge = loaded && !failed && !!onEnlarge;

  const handleClick = (e: React.MouseEvent) => {
    if (!canEnlarge) return;
    e.stopPropagation();
    onEnlarge(src, name);
  };

  if (canEnlarge) {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={`Förstora bild på ${name}`}
        title="Klicka för att förstora"
        className={`relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#243452] bg-[#0b1120] transition-transform duration-150 hover:scale-105 hover:border-sky-400/60 ${className}`}
      >
        <img
          src={src}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      </button>
    );
  }

  return (
    <div
      className={`relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1f2d47] bg-[#0e1628] ${className}`}
      aria-hidden="true"
    >
      {!failed && (
        <img
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-150 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
      {(!loaded || failed) && (
        <span className="select-none text-xl leading-none">{emoji}</span>
      )}
    </div>
  );
}
