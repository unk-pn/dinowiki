import { useTranslations } from 'next-intl';

import type { GenusSpecies } from '@dinowiki/contracts';

import { getSpeciesImagery } from '@/shared/lib/genus-imagery';

import { GenusFigure } from './genus-figure';
import { Kinship } from './kinship';
import type { RecordData } from './model';
import { Jump, useSection } from './navigation';
import { labels, number, range, shortName, valid } from './science';
import { styles } from './styles';
import { StageScale } from './time';

function country(item: GenusSpecies, context: RecordData['context']) {
  return (
    context?.species.find((species) => species.name === item.name)?.countryName ??
    item.location?.countryCode
  );
}
interface OverviewProps extends RecordData {
  count: number;
}
export function Overview({ count, ...record }: OverviewProps) {
  const { data, context } = record;
  const t = useTranslations('Genus');
  return (
    <>
      <div className={styles.lead}>
        <section className={styles.intro}>
          <h2>{t('about')}</h2>
          <p>{context?.introduction ?? data.description.split('\n')[0]}</p>
          {data.etymology && (
            <p className="mt-5 text-base text-muted-foreground">
              <strong>{t('name')} · </strong>
              {data.etymology}
            </p>
          )}
        </section>
        <StageScale {...record} preview />
      </div>
      <div className={styles.columns}>
        <section>
          <h2>{t('places')}</h2>
          <div className={styles.pairs}>
            {data.species.slice(0, 3).map((item) => (
              <div key={item.name}>
                {item.location && (
                  <>
                    <Jump tab="finds" values={{ species: item.name }}>
                      {country(item, context) || t('find')} <span>↗</span>
                    </Jump>
                    {item.location.formation && (
                      <small>
                        {t('formation')} {item.location.formation}
                      </small>
                    )}
                  </>
                )}
                <p>
                  <Jump tab="species" values={{ species: item.name }}>
                    <i lang="la">{shortName(item.name)}</i>
                  </Jump>
                  {context?.species.some((s) => s.name === item.name && s.typeSpecies) && (
                    <small>{t('type')}</small>
                  )}
                </p>
              </div>
            ))}
          </div>
          {!data.species.length && t('missing')}
        </section>
        <Kinship {...record} preview />
      </div>
      <p className={styles.colophon}>
        {t('based')} · <Jump tab="sources">{t('publications', { count })} ↗</Jump>
      </p>
    </>
  );
}
export function SpeciesList({ data, context, locale, vocabulary }: RecordData) {
  const t = useTranslations('Genus');
  const catalog = useTranslations('Catalog');
  return (
    <section className={styles.speciesList}>
      <h2>
        {t('speciesHeading')} <small>{data.species.length}</small>
      </h2>
      {!data.species.length && t('missing')}
      {data.species.map((item) => {
        const info = context?.species.find((s) => s.name === item.name);
        const work = getSpeciesImagery(data.genus, item.name);
        const age =
          labels(item.period.stageKeys, vocabulary, 'stages') ||
          labels(item.period.epochKeys, vocabulary, 'epochs');
        const authors = info?.authors?.split(';');
        return (
          <section
            key={item.name}
            data-species={item.name}
            tabIndex={-1}
            className={styles.species}
          >
            {work ? (
              <GenusFigure
                speciesOnly
                work={work}
                locale={locale}
                genus={item.name}
                displayName={item.name}
              />
            ) : (
              <small className={styles.noImage}>{catalog('imageMissing')}</small>
            )}
            <div className={styles.info}>
              <div>
                <h3>
                  <i lang="la">{item.name}</i>
                </h3>
                {info?.authors && authors && info.described != null && (
                  <details className="text-sm text-muted-foreground">
                    <summary>
                      {authors[0]?.split(',')[0]}
                      {authors.length > 1 ? ' et al.' : ''}, {info.described}
                    </summary>
                    {info.authors}
                  </details>
                )}

                <small>
                  {item.status === 'valid'
                    ? t('valid')
                    : labels([item.status], vocabulary, 'speciesStatus')}
                  {country(item, context) && ' · ' + country(item, context)}
                </small>
                <Jump tab="time" values={{ species: item.name }}>
                  {valid(item.period)
                    ? number(item.period.fromMa, locale) +
                      (item.period.toMa === item.period.fromMa
                        ? ''
                        : '–' + number(item.period.toMa, locale)) +
                      ' ' +
                      t('ma')
                    : age || t('time')}{' '}
                  ↗
                </Jump>
              </div>
              <dl>
                {(
                  [
                    ['size', item.lengthM, 'metres'],
                    ['mass', item.massKg, 'kg'],
                  ] as const
                ).map(([label, value, unit]) => (
                  <div key={label}>
                    <dt>{t(label)}</dt>
                    <dd>{value ? range(value, locale) + ' ' + t(unit) : t('estimate')}</dd>
                  </div>
                ))}
              </dl>
              {item.location && (
                <Jump tab="finds" values={{ species: item.name }}>
                  <span className="sr-only">{country(item, context)} </span>
                  {t('find')} →
                </Jump>
              )}
            </div>
          </section>
        );
      })}

      <small>{t('measure')}</small>
    </section>
  );
}
export function FindList({ data, context }: RecordData) {
  const t = useTranslations('Genus');
  const { params } = useSection();
  const target = params.get('species');
  const finds = data.species.filter((item) => item.location);
  return (
    <div className={styles.editorial}>
      <section>
        <h2>
          {t('localities')} <small>{finds.length}</small>
        </h2>
        <p>{finds.length ? t('scope') : t('missing')}</p>
        {finds.map((item) => {
          const loc = item.location;
          if (!loc) return null;
          return (
            <section className={styles.find} key={item.name} tabIndex={-1} data-species={item.name}>
              <p className={styles.eyebrow}>
                {[country(item, context), loc.regionName ?? loc.regionCode]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <h3>{[loc.group, loc.formation].filter(Boolean).join(' · ') || t('missing')}</h3>
              <dl>
                {loc.locality && (
                  <div>
                    <dt>{t('place')}</dt>
                    <dd>{loc.locality}</dd>
                  </div>
                )}
                <div>
                  <dt>{t('taxon')}</dt>
                  <dd>
                    <Jump tab="species" values={{ species: item.name }}>
                      <i lang="la">{item.name}</i> ↗
                    </Jump>
                  </dd>
                </div>
              </dl>
              {loc.notes && (
                <details>
                  <summary>{t('notes')}</summary>
                  {loc.notes}
                </details>
              )}
            </section>
          );
        })}
      </section>
      <aside>
        <h3>{t('geography')}</h3>
        <p>{t('caution')}</p>
        <Jump tab="time" values={target ? { species: target } : {}}>
          <span className="sr-only">{t('time')} · </span>
          {t('compare')} →
        </Jump>
      </aside>
    </div>
  );
}
