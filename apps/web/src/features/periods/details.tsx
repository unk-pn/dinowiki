import { useTranslations } from 'next-intl';

import type { Interval, PeriodsData } from '@dinowiki/contracts';

import { Disclosure } from '@/shared/components/ui/disclosure';
import { TextLink } from '@/shared/components/ui/text-link';

import { Fauna } from './fauna';
import { ScientificText } from './scientific-text';

interface DetailsProps {
  data: PeriodsData;
  id: string;
  parents: Interval[];
  select: (id: string) => void;
}

export function Details({ data, id, parents, select }: DetailsProps) {
  const t = useTranslations('Periods');
  const events = data.events.filter((x) => x.ids.includes(id));
  const ancestor = parents.findLast((u) => data.events.some((x) => x.ids.includes(u.id)));
  const all = data.genera.filter((x) => x.records[id]);
  return (
    <div id="b-details">
      <Disclosure reveal="scroll" title={t('events')}>
        <div className="b-inside">
          {events.length ? (
            events.map((e) => (
              <article key={e.url} className="b-event">
                <h3>{e.title}</h3>
                <p>
                  <ScientificText text={e.body} data={data} id={id} />
                </p>
                <TextLink href={e.url} target="_blank" rel="noreferrer">
                  {e.source}
                </TextLink>
              </article>
            ))
          ) : (
            <p className="b-evidence">
              {t('missing')}{' '}
              {ancestor && (
                <button className="b-link" onClick={() => select(ancestor.id)}>
                  {ancestor.name}
                </button>
              )}
            </p>
          )}
        </div>
      </Disclosure>
      <Disclosure
        reveal="scroll"
        title={t('fauna')}
        meta={<small>{t('counts', { n: all.length })}</small>}
      >
        <Fauna key={id} all={all} id={id} />
      </Disclosure>
    </div>
  );
}
