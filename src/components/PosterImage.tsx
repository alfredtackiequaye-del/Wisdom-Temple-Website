import React from "react";
import { optimizedImageUrl } from "../utils/optimizedImage";

interface PosterImageProps {
  src: string;
  alt: string;
}

/**
 * Shows a flyer or photo uncropped inside a fixed-ratio card, presented like
 * a mounted print: a soft, warm mat (a blurred copy of the image under a
 * cream wash) with the full image set inside it, rounded and gently lifted.
 * The parent must be `relative overflow-hidden` with a set aspect ratio.
 */
export const PosterImage: React.FC<PosterImageProps> = ({ src, alt }) => {
  const url = optimizedImageUrl(src);
  return (
    <>
      <img
        src={url}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover scale-125 blur-2xl"
      />
      <span className="absolute inset-0 bg-mist-100/70" aria-hidden="true" />
      <span className="relative flex h-full w-full items-center justify-center p-3 sm:p-4">
        <img
          src={url}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="max-h-full max-w-full w-auto h-auto rounded-lg ring-1 ring-black/5 shadow-[0_12px_28px_-10px_rgba(8,43,36,0.5)] transition-transform duration-500 group-hover:scale-[1.02]"
        />
      </span>
    </>
  );
};
