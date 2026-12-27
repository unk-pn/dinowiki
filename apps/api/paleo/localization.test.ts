import { expect, test } from 'bun:test';

import type { OpenPaleoDataset } from '@open-paleo/types';

import { catalogKey } from './catalog';
import { loadPaleo, readDataset } from './load';
import { createLocalization, type Translation } from './localization';
import { sourceHash, specimenSourceHash } from './source-hash';

function required<T>(value: T | null | undefined, key: string): T {
  if (value == null) throw new Error('Missing fixture: ' + key);
  return value;
}
test('identifies a missing fixture by key', () => {
  expect(() => required(undefined, 'Example')).toThrow('Missing fixture: Example');
});
function dataset(): OpenPaleoDataset {
  return {
    _metadata: {
      version: '2026.12.19.2',
      schema_version: '0.4.10',
      commit: '0'.repeat(40),
      built_at: '2026-12-19T10:27:50Z',
      license: 'CC-BY-4.0',
      attribution: 'Open Paleo contributors',
      genus_count: 1,
      clade_count: 0,
    },
    clades: {},
    tree: { Life: {} },
    genera: {
      Aardonyx: {
        genus: 'Aardonyx',
        parent: 'Sauropodiformes',
        taxonomy: ['Life', 'Sauropodiformes'],
        description: 'Original description.',
        etymology: 'Original etymology.',
        diet: 'herbivore',
        diagnostic_features: ['First feature.', 'Second feature.'],
        references: [{ id: 'ref1', title: 'Original title' }],
        species: [
          {
            name: 'Aardonyx celestae',
            status: 'valid',
            period: { stage: ['Hettangian'], from_ma: 201.4 },
            etymology: 'Original species etymology.',
            erected_in: 'ref1',
            type_specimen: {
              specimen_id: ['BP/1/6254'],
              material: 'Left maxilla.',
            },
          },
          {
            name: 'Aardonyx sp.',
            status: 'disputed',
            erected_in: 'ref1',
            period: {},
          },
        ],
      },
    },
  };
}

function translation(
  original: string,
  text: string,
  status: Translation['status'] = 'machine-translated'
): Translation {
  return { text, sourceHash: sourceHash(original), status };
}

const etymologyPath = catalogKey(['genera', 'Aardonyx', 'etymology']);

test('uses English for missing fields while using Russian for other fields', () => {
  const localization = createLocalization(dataset(), {
    genera: {
      Aardonyx: {
        description: translation('Original description.', 'Описание.'),
      },
    },
  });
  const result = localization.getEntity('genera', 'Aardonyx', 'ru');
  expect(result?.description).toBe('Описание.');
  expect(result?.etymology).toBe('Original etymology.');
  expect(localization.coverage.genera.get(etymologyPath)?.status).toBe('missing');
  expect(localization.issues).toEqual([]);
});

test('reports stale translations and returns the current source text', () => {
  const localization = createLocalization(dataset(), {
    genera: {
      Aardonyx: {
        etymology: translation('Old etymology.', 'Перевод старого текста.'),
      },
    },
  });
  expect(localization.getEntity('genera', 'Aardonyx', 'ru')?.etymology).toBe('Original etymology.');
  expect(localization.coverage.genera.get(etymologyPath)?.status).toBe('stale');
  expect(localization.issues).toMatchObject([
    { kind: 'stale', path: ['genera', 'Aardonyx', 'etymology'] },
  ]);
});

test('keeps a rejected translation in coverage and serves English', () => {
  const localization = createLocalization(dataset(), {
    genera: {
      Aardonyx: {
        etymology: translation('Original etymology.', 'Этимология.', 'rejected'),
      },
    },
  });
  expect(localization.getEntity('genera', 'Aardonyx', 'ru')?.etymology).toBe('Original etymology.');
  expect(localization.coverage.genera.get(etymologyPath)?.status).toBe('rejected');
  expect(localization.issues).toEqual([]);
});

test('reports invalid leaves and protected source fields while accepting valid siblings', () => {
  const localization = createLocalization(dataset(), {
    genera: {
      Aardonyx: {
        etymology: {
          text: ' ',
          sourceHash: 'invalid',
          status: 'machine-translated',
        },
        description: translation('Original description.', 'Описание.'),
        taxonomy: translation('Life', 'Жизнь'),
      },
    },
  });
  expect(localization.getEntity('genera', 'Aardonyx', 'ru')).toMatchObject({
    taxonomy: ['Life', 'Sauropodiformes'],
    description: 'Описание.',
    etymology: 'Original etymology.',
  });
  expect(localization.coverage.genera.get(etymologyPath)?.status).toBe('invalid');
  expect(localization.issues).toMatchObject([
    { kind: 'invalid', path: ['genera', 'Aardonyx', 'etymology'] },
    { kind: 'orphaned', path: ['genera', 'Aardonyx', 'taxonomy'] },
  ]);
});

test('applies reviewed and machine translations by stable keys and leaves the original intact', () => {
  const source = dataset();
  const original = required(source.genera.Aardonyx, 'source.genera.Aardonyx');
  original.species = [required(original.species[1], 'original.species[1]'), original.species[0]];
  original.diagnostic_features?.reverse();
  const localization = createLocalization(source, {
    genera: {
      Aardonyx: {
        displayName: translation('Aardonyx', 'Аардоникс', 'reviewed'),
        etymology: translation('Original etymology.', 'Этимология.'),
        diagnostic_features: {
          [sourceHash('First feature.')]: translation('First feature.', 'Первый признак.'),
        },
        species: {
          'Aardonyx celestae': {
            etymology: translation('Original species etymology.', 'Этимология вида.'),
          },
        },
      },
    },
    vocabulary: {
      diet: { herbivore: translation('herbivore', 'растительноядный') },
    },
  });
  const english = localization.getEntity('genera', 'Aardonyx', 'en');
  const russian = localization.getEntity('genera', 'Aardonyx', 'ru');

  expect(russian).toMatchObject({
    displayName: 'Аардоникс',
    genus: 'Aardonyx',
    diet: 'herbivore',
    etymology: 'Этимология.',
    diagnostic_features: ['Second feature.', 'Первый признак.'],
    references: [{ id: 'ref1', title: 'Original title' }],
    species: [
      { name: 'Aardonyx sp.' },
      {
        name: 'Aardonyx celestae',
        etymology: 'Этимология вида.',
        period: { stage: ['Hettangian'], from_ma: 201.4 },
      },
    ],
  });
  expect(english).toEqual({ ...original, displayName: 'Aardonyx' });
  expect(original.etymology).toBe('Original etymology.');
  expect(original.diagnostic_features).toEqual(['Second feature.', 'First feature.']);
  expect(original.species[1]?.etymology).toBe('Original species etymology.');
  expect(localization.getVocabulary('ru')).toMatchObject({
    diet: { herbivore: 'растительноядный' },
    stages: { Hettangian: 'Hettangian' },
  });
  expect(localization.getEntity('genera', '__proto__', 'ru')).toBeUndefined();
  expect(localization.issues).toEqual([]);
});

test('flags old diagnostic items and type material whose catalogue number changed', () => {
  const source = dataset();
  const species = required(source.genera.Aardonyx, 'source.genera.Aardonyx').species[0];
  required(species.type_specimen, 'species.type_specimen').specimen_id = ['NEW-ID'];
  const oldItem = sourceHash('Old feature.');
  const localization = createLocalization(source, {
    genera: {
      Aardonyx: {
        diagnostic_features: {
          [oldItem]: translation('Old feature.', 'Старый признак.'),
        },
        species: {
          'Aardonyx celestae': {
            type_specimen: {
              material: {
                ...translation('Left maxilla.', 'Левая верхнечелюстная кость.'),
                sourceHash: specimenSourceHash('Left maxilla.', ['BP/1/6254']),
              },
            },
          },
        },
      },
    },
  });
  expect(localization.getEntity('genera', 'Aardonyx', 'ru')).toMatchObject({
    diagnostic_features: ['First feature.', 'Second feature.'],
    species: [
      { type_specimen: { material: 'Left maxilla.', specimen_id: ['NEW-ID'] } },
      { name: 'Aardonyx sp.' },
    ],
  });
  expect(localization.issues).toMatchObject([
    {
      kind: 'stale',
      path: ['genera', 'Aardonyx', 'diagnostic_features', oldItem],
    },
    {
      kind: 'stale',
      path: ['genera', 'Aardonyx', 'species', 'Aardonyx celestae', 'type_specimen', 'material'],
    },
  ]);
});

test('marks descendants of an invalid locale branch and applies its valid siblings', () => {
  const localization = createLocalization(dataset(), {
    genera: {
      Aardonyx: {
        species: null,
        description: translation('Original description.', 'Описание.'),
      },
    },
  });
  const speciesPath = catalogKey([
    'genera',
    'Aardonyx',
    'species',
    'Aardonyx celestae',
    'etymology',
  ]);
  expect(localization.coverage.genera.get(speciesPath)?.status).toBe('invalid-branch');
  expect(localization.coverage.genera.get(etymologyPath)?.status).toBe('missing');
  expect(localization.issues).toMatchObject([
    { kind: 'invalid-branch', path: ['genera', 'Aardonyx', 'species'] },
  ]);
  expect(localization.getEntity('genera', 'Aardonyx', 'ru')).toMatchObject({
    description: 'Описание.',
    species: [{ etymology: 'Original species etymology.' }, { name: 'Aardonyx sp.' }],
  });
});

test('freezes the source snapshot and keeps other consumers isolated', async () => {
  const source = await readDataset();
  const localization = createLocalization(source, {});
  const sourceSpecies = required(source.genera.Aardonyx, 'source.genera.Aardonyx').species[0];
  const english = required(
    localization.getEntity('genera', 'Aardonyx', 'en'),
    "localization.getEntity('genera', 'Aardonyx', 'en')"
  );
  const russian = required(
    localization.getEntity('genera', 'Aardonyx', 'ru'),
    "localization.getEntity('genera', 'Aardonyx', 'ru')"
  );
  const original = sourceSpecies.etymology;

  expect(Object.isFrozen(source._metadata)).toBe(true);
  expect(Object.isFrozen(sourceSpecies)).toBe(true);
  expect(Object.isFrozen(english.species)).toBe(true);
  expect(Object.isFrozen(russian)).toBe(true);
  expect(Reflect.set(sourceSpecies, 'etymology', 'Changed source')).toBe(false);
  expect(Reflect.set(english.species[0], 'etymology', 'Changed by consumer')).toBe(false);
  expect(Reflect.set(russian, 'description', 'Changed by another consumer')).toBe(false);
  expect(localization.getEntity('genera', 'Aardonyx', 'ru')?.species[0].etymology).toBe(original);
  expect(structuredClone(english)).toEqual(russian);
});

test('loads the checked-in pilot by genus and species names', async () => {
  const paleo = await loadPaleo();
  const translated = [
    'Aardonyx',
    'Abdarainurus',
    'Abditosaurus',
    'Abelisaurus',
    'Abrictosaurus',
    'Abrosaurus',
    'Abydosaurus',
    'Acantholipan',
    'Acanthopholis',
    'Achelousaurus',
    'Tyrannosaurus',
    'Spinosaurus',
    'Therizinosaurus',
    'Triceratops',
    'Velociraptor',
    'Diplodocus',
    'Brachiosaurus',
    'Stegosaurus',
  ];
  expect(paleo.issues).toEqual([]);
  expect(paleo.warnings).toEqual([]);
  for (const id of translated) {
    const english = required(paleo.getEntity('genera', id, 'en'), id);
    const russian = required(paleo.getEntity('genera', id, 'ru'), id);
    expect(russian.description).not.toBe(english.description);
    expect(russian.references).toEqual(english.references);
    for (const species of english.species) {
      const localized = russian.species.find(({ name }) => name === species.name);
      expect(localized?.period).toEqual(species.period);
      if (species.etymology) expect(localized?.etymology).not.toBe(species.etymology);
    }
  }

  expect(paleo.getEntity('genera', 'Achillesaurus', 'ru')).toEqual(
    paleo.getEntity('genera', 'Achillesaurus', 'en')
  );
});

test('rejects invalid translation values without losing valid siblings', () => {
  const valid = translation('Original etymology.', 'Этимология.');
  for (const etymology of [
    { ...valid, text: '  ' },
    { ...valid, extra: true },
    { ...valid, status: 'pending' },
    { ...valid, sourceHash: 'abc' },
  ]) {
    const localization = createLocalization(dataset(), {
      genera: {
        Aardonyx: { etymology, description: translation('Original description.', 'Описание.') },
      },
    });
    expect(localization.coverage.genera.get(etymologyPath)?.status).toBe('invalid');
    expect(localization.getEntity('genera', 'Aardonyx', 'ru')).toMatchObject({
      etymology: 'Original etymology.',
      description: 'Описание.',
    });
  }
});
