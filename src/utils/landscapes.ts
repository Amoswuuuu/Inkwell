import { imageUrl, imageSet } from './reader';

export const DEFAULT_LANDSCAPE = '/landscapes/043.webp';

export function landscapeGallery(heroImage: string, alternateHeroImage: string) {
  const paths = Array.from({ length: 56 }, (_, index) => {
    const number = String(index + 1).padStart(3, '0');
    return {
      id: `/landscapes/${number}.webp`,
      label: number,
      thumbnail: `/landscapes/thumb/${number}.webp`,
      mobile: `/landscapes/mobile/${number}.webp`,
    };
  });
  for (const [id, label] of [
    [heroImage, '自定义主背景'],
    [alternateHeroImage, '自定义备用背景'],
  ]) {
    if (id && !paths.some(image => image.id === id)) {
      const small = imageUrl(id, 660) || id;
      paths.push({ id, label, thumbnail: small, mobile: small });
    }
  }
  return paths.map(image => ({
    ...image,
    src: imageUrl(image.id, 1920) || image.id,
    srcset: imageSet(image.id, [660, 960, 1200, 1680, 1920]),
  }));
}
