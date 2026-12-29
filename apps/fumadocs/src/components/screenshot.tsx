import { ImageZoom } from "fumadocs-ui/components/image-zoom";

/** Taken by `bun run screenshots` in `apps/extension`. */
const PICTURES = import.meta.glob<ImageMetadata>(
  "/content/docs/guide/images/*.webp",
  { eager: true, import: "default" }
);

/** They have twice the pixels, for sharp screens. */
const PIXEL_RATIO = 2;

/** A picture of the extension, by its file's name. A click shows it larger. */
export const Screenshot = ({ alt, name }: { alt: string; name: string }) => {
  const picture = PICTURES[`/content/docs/guide/images/${name}.webp`];
  if (picture === undefined) {
    throw new Error(`There is no screenshot named "${name}"`);
  }
  return (
    <ImageZoom
      alt={alt}
      className="rounded-lg border"
      height={picture.height / PIXEL_RATIO}
      src={picture.src}
      width={picture.width / PIXEL_RATIO}
    />
  );
};
