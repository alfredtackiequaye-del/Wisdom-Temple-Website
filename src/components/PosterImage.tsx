import React from "react";
import { optimizedImageUrl } from "../utils/optimizedImage";

interface PosterImageProps {
  src: string;
  alt: string;
}

/**
 * Shows a flyer or photo uncropped inside a fixed-ratio card, on "ambient
 * light": a blurred, richer copy of the image fills the card, and the full
 * image floats in the middle with soft corners and a deep, soft shadow.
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
        className="absolute inset-0 w-full h-full object-cover scale-150 blur-3xl saturate-150 opacity-90"
      />
      <span className="absolute inset-0 bg-gradient-to-b from-white/10 to-black/15" aria-hidden="true" />
      <span className="relative flex h-full w-full items-center justify-center p-4 sm:p-5">
        <img
          src={url}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="max-h-full max-w-full w-auto h-auto rounded-xl ring-1 ring-white/20 shadow-[0_22px_40px_-16px_rgba(0,0,0,0.55)] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
      </span>
    </>
  );
};
