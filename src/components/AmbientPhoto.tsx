import React from "react";

interface AmbientPhotoProps {
  src: string;
  alt: string;
  /** Sizing for the photo, e.g. "aspect-[4/5]". */
  className?: string;
  /** Extra classes for the visible image, e.g. "object-top". */
  imgClassName?: string;
  loading?: "lazy" | "eager";
  onError?: React.ReactEventHandler<HTMLImageElement>;
}

/**
 * A photograph with "ambient light": no mount or border, just soft corners and
 * a gentle glow in the photo's own colours spreading beneath it, so the picture
 * itself carries the colour. The glow is a blurred copy of the same image.
 */
export const AmbientPhoto: React.FC<AmbientPhotoProps> = ({
  src,
  alt,
  className = "",
  imgClassName = "",
  loading = "lazy",
  onError,
}) => (
  <div className={`ambient-photo group/photo relative isolate ${className}`}>
    <img src={src} alt="" aria-hidden="true" loading={loading} decoding="async" className="ambient-photo-light" />
    <div className="ambient-surface relative h-full w-full overflow-hidden">
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        onError={onError}
        className={`absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover/photo:scale-[1.03] ${imgClassName}`}
      />
    </div>
  </div>
);
