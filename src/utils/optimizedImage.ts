const LOCAL_IMAGE_PATTERN =
  /^\/(?!assets\/optimized\/)([^?#]+)\.(?:jpe?g|png)(?:[?#].*)?$/i;

/** Return the generated WebP path for a public image when one exists. */
export function optimizedImageUrl(source: string): string {
  const match = source.match(LOCAL_IMAGE_PATTERN);
  if (!match) return source;

  const [, path] = match;
  const filename = path.split("/").pop() || "";
  const optimizedPath = `/assets/optimized/${filename.replace(/\.(?:jpe?g|png)$/i, "")}.webp`;

  return optimizedPath;
}

export function galleryThumbnailUrl(source: string): string {
  const optimizedSource = optimizedImageUrl(source);
  if (optimizedSource !== source) return optimizedSource;

  if (source.includes("images.unsplash.com")) {
    return source.replace(/([?&])w=\d+/i, "$1w=320");
  }

  return source;
}

/** Church photos that ship with a 900px-wide "-mobile" copy for phones. */
const PHOTOS_WITH_MOBILE = new Set([
  "auditorium-congregation",
  "auditorium-hall",
  "christmas-youth-choir",
  "pastor-preaching",
  "choir-white-gold",
  "pastor-preaching-centre",
  "youth-dance-ministry",
]);

/** A srcSet that lets phones download the small copy of a church photo. */
export function mobileSrcSet(source: string): string | undefined {
  const match = source.match(/^\/assets\/photos\/([a-z0-9-]+)\.webp$/);
  if (!match || !PHOTOS_WITH_MOBILE.has(match[1])) return undefined;
  return `/assets/photos/${match[1]}-mobile.webp 900w, ${source} 2000w`;
}
