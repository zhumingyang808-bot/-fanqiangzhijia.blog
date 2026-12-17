export interface SkyAssetInfo {
  id: 'sky-home' | 'sky-fox' | 'sky-library' | 'sky-tools' | 'sky-footer';
  alt: string;
  widths: number[];
  originalWidth: number;
  originalHeight: number;
  isFallback: boolean;
}

export const SKY_ASSETS: Record<SkyAssetInfo['id'], SkyAssetInfo> = {
  'sky-home': {
    id: 'sky-home',
    alt: '翻墙之家云端旅行漂浮岛屿、蓝色小屋、热气球与纸飞机场景',
    widths: [480, 768, 1024, 1344],
    originalWidth: 1344,
    originalHeight: 756,
    isFallback: false,
  },
  'sky-fox': {
    id: 'sky-fox',
    alt: '戴着蓝色飞行围巾和护目镜的橙色狐狸旅行家站在云端露台',
    widths: [480, 768, 1024, 1344],
    originalWidth: 1344,
    originalHeight: 756,
    isFallback: false,
  },
  'sky-library': {
    id: 'sky-library',
    alt: '云端木质图书馆、落地窗、旅行地图与飞行的纸飞机',
    widths: [480, 768, 1024, 1344],
    originalWidth: 1344,
    originalHeight: 756,
    isFallback: false,
  },
  'sky-tools': {
    id: 'sky-tools',
    alt: '浮空岛航空工具观测台上的黄铜望远镜、指南针、蓝色工具箱与热气球',
    widths: [480, 768, 1024],
    originalWidth: 1024,
    originalHeight: 576,
    isFallback: false,
  },
  'sky-footer': {
    id: 'sky-footer',
    alt: '日落云海旅行小镇上的蓝顶小屋、风车、晚霞与橙色热气球',
    widths: [480, 768, 1024],
    originalWidth: 1024,
    originalHeight: 409,
    isFallback: false,
  },
};

export function getSkySrcSet(id: SkyAssetInfo['id'], format: 'avif' | 'webp'): string {
  const widths = SKY_ASSETS[id].widths;
  return widths.map((w) => `/images/sky/${id}-${w}.${format} ${w}w`).join(', ');
}
