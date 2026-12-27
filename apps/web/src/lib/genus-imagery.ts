import type { PaleoLanguage } from '@dinowiki/contracts';

const rights = {
  PD: { label: 'Public Domain', url: null },
  BY4: {
    label: 'CC BY 4.0',
    url: 'https://creativecommons.org/licenses/by/4.0/',
  },
  SA4: {
    label: 'CC BY-SA 4.0',
    url: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  SA3: {
    label: 'CC BY-SA 3.0',
    url: 'https://creativecommons.org/licenses/by-sa/3.0/',
  },
};

interface GenusImageryEntry {
  species: string;
  author: string;
  rights: keyof typeof rights;
  sourceFile: string;
  originalSha256: string;
  width: number;
  height: number;
  variantWidths: [number, number, ...number[]];
  note?: Record<PaleoLanguage, string>;
}

export const genusImagery: Readonly<Record<string, GenusImageryEntry>> = {
  Aardonyx: {
    species: 'Aardonyx celestae',
    author: 'Matthew Bonnan (Mbonnan1)',
    rights: 'PD',
    sourceFile: 'Fig_2_-_Aardonyx_life_restoration_by_Matthew_Bonnan.jpg',
    originalSha256:
      '19a02ff4e6bdc71eca2856b363ae5c95c0785517fa9002023a88550d87ec94b0',
    width: 2000,
    height: 646,
    variantWidths: [320, 640, 1280],
    note: {
      en: 'The human silhouette is a scale reference in the original illustration.',
      ru: 'Силуэт человека служит масштабным ориентиром в оригинальной иллюстрации.',
    },
  },
  Achelousaurus: {
    species: 'Achelousaurus horneri',
    author: 'Connor Ashbridge',
    rights: 'BY4',
    sourceFile: 'Achelousaurus_horneri.png',
    originalSha256:
      '79d4733bc1f94903f04128f66c3949886f0210bed8be87334b85fcdb5b472275',
    width: 4000,
    height: 1779,
    variantWidths: [320, 640, 1280],
  },
  Acrocanthosaurus: {
    species: 'Acrocanthosaurus atokensis',
    author: 'Mario Lanzas (Mariolanzas)',
    rights: 'SA4',
    sourceFile: 'Acrocanthosaurus_restoration.jpg',
    originalSha256:
      'd5289bca7846564669ebe335853f15b70b074a50e253d06d1e91d3679f212784',
    width: 1015,
    height: 369,
    variantWidths: [320, 640, 1015],
    note: {
      en: 'The source revision includes background edits and cropping by Monsieur X.',
      ru: 'В исходной версии фон и кадр изменил Monsieur X.',
    },
  },
  Adasaurus: {
    species: 'Adasaurus mongoliensis',
    author: 'PaleoNeolitic',
    rights: 'SA4',
    sourceFile: 'Adasaurus_Restoration.jpg',
    originalSha256:
      '84809e79b1c362e6f2e3c111768cdda9c280be7079020ea8ccbc98af733612a4',
    width: 4489,
    height: 1854,
    variantWidths: [320, 640, 1280],
  },
  Allosaurus: {
    species: 'Allosaurus fragilis',
    author: 'Fred Wierum',
    rights: 'SA4',
    sourceFile: 'Allosaurus_Revised.jpg',
    originalSha256:
      '7cdd303849dfb0fffe978afbf2c30b61ebb1c414193f11dfda3f9ee66b89df59',
    width: 4570,
    height: 2093,
    variantWidths: [320, 640, 1280],
  },
  Brachiosaurus: {
    species: 'Brachiosaurus altithorax',
    author: 'Levi bernardo',
    rights: 'SA3',
    sourceFile: 'Brachiosaurus_althi.jpg',
    originalSha256:
      '9351e2bb37975f7797804e6cf2cd659a66108c37667a8ba14a3c73e1c5679354',
    width: 6389,
    height: 4115,
    variantWidths: [320, 640, 1280],
  },
  Spinosaurus: {
    species: 'Spinosaurus aegyptiacus',
    author: 'PaleoGeekSquared',
    rights: 'SA4',
    sourceFile: 'Spinosaurus_aegyptiacus_by_PaleoGeek.png',
    originalSha256:
      '386e47b10e03f4673b09cc9ad039cbe6ffb3c0ecaa507cec0235219bb1528acc',
    width: 7066,
    height: 3975,
    variantWidths: [320, 640, 1280],
    note: {
      en: 'The posture and proportions follow the interpretation documented with the original artwork.',
      ru: 'Поза и пропорции следуют интерпретации, указанной в описании оригинала.',
    },
  },
  Stegosaurus: {
    species: 'Stegosaurus ungulatus',
    author: 'Slate Weasel',
    rights: 'PD',
    sourceFile: 'Stegosaurus_ungulatus_colored_final.png',
    originalSha256:
      'f9b840a8216888cdb85582e4706fd41e3827c2e9b36ba27d5d6dce06b01129f9',
    width: 3597,
    height: 1843,
    variantWidths: [320, 640, 1280],
  },
  Triceratops: {
    species: 'Triceratops prorsus',
    author: 'Connor Ashbridge',
    rights: 'BY4',
    sourceFile: 'Triceratops_prorsus.png',
    originalSha256:
      '5b49a92709bc5d14df7b59889d5435b453c2ae3e8b0e97de0992451714563655',
    width: 4000,
    height: 1553,
    variantWidths: [320, 640, 1280],
  },
  Tyrannosaurus: {
    species: 'Tyrannosaurus rex',
    author: 'Steveoc 86',
    rights: 'SA4',
    sourceFile: 'Tyrannosaurus-rex-Profile-steveoc86.png',
    originalSha256:
      '3444980d52178a393e886092ab403b79333e543195d2dfde7172e73c98c3aa0e',
    width: 1024,
    height: 427,
    variantWidths: [320, 640, 1024],
    note: {
      en: 'Proportions follow Scott Hartman’s skeletal reconstruction. Fossil impressions preserve scales in parts of the body. Colours and details of the covering are interpretive.',
      ru: 'Пропорции основаны на скелетной реконструкции Скотта Хартмана. Отпечатки сохранили чешую на отдельных участках тела. Окраска и детали покрова передают интерпретацию автора.',
    },
  },
};

export function getGenusImagery(genus: string) {
  if (!Object.hasOwn(genusImagery, genus)) return;
  const entry = genusImagery[genus];
  if (entry === undefined) return;
  const id = genus.toLowerCase() + '-' + entry.originalSha256.slice(0, 12);
  const [first, ...rest] = entry.variantWidths;
  function variant(width: number) {
    return { width, src: `/genera/${id}-${width}.webp` };
  }
  const variants = [variant(first), ...rest.map(variant)] satisfies [
    unknown,
    ...unknown[],
  ];
  return {
    ...entry,
    id,
    source:
      'https://commons.wikimedia.org/wiki/File:' +
      encodeURIComponent(entry.sourceFile),
    rights: rights[entry.rights],
    variants,
  };
}

export type GenusImagery = NonNullable<ReturnType<typeof getGenusImagery>>;
