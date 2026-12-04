import {
  createBrandOgImage,
  ogImageAlt,
  ogImageContentType,
  ogImageSize,
} from "@/lib/brand-og-image";

export const alt = ogImageAlt;
export const size = ogImageSize;
export const contentType = ogImageContentType;

export default async function Image() {
  return createBrandOgImage();
}