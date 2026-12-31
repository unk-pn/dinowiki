import { useTranslations } from 'next-intl';
import { useLayoutEffect, useRef } from 'react';

import { Link } from '@/i18n/navigation';

import type { RecordData } from './model';
import { Jump, navigate, useSection } from './navigation';
import { periodHref } from './period-navigation';
import { labels, number, relation, shortName, valid } from './science';
import { styles } from './styles';

interface StageScaleProps extends RecordData {
  preview?: boolean;
}
const mesozoicPeriodPattern = / (Triassic|Jurassic|Cretaceous)$/;

export function StageScale({ data, locale, vocabulary, context, preview }: StageScaleProps) {
  const t = useTranslations('Genus');
  const { params } = useSection();
  const all = context?.stages ?? [];
  const relevant = all.flatMap((stage, i) =>
    data.period.stageKeys.includes(stage.key) ||
    data.species.some((item) => ['overlap', 'point', 'edge'].includes(relation(item.period, stage)))
      ? [i]
      : []
  );
  const stages =
    preview && relevant.length
      ? all.slice(Math.max(0, Math.min(...relevant) - 1), Math.max(...relevant) + 2)
      : all;
  const epochs: { name: string; duration: number }[] = [];
  for (const stage of stages) {
    const last = epochs.at(-1);
    if (last?.name === stage.epoch) last.duration += stage.fromMa - stage.toMa;
    else epochs.push({ name: stage.epoch, duration: stage.fromMa - stage.toMa });
  }
  const oldest = stages[0]?.fromMa;
  const youngest = stages.at(-1)?.toMa;
  const selected =
    stages.find((s) => s.key === params.get('stage')) ??
    stages.find((s) => data.period.stageKeys.includes(s.key)) ??
    stages.find((s) => data.species.some((item) => relation(item.period, s) === 'overlap')) ??
    stages[0];
  const minDuration = Math.min(...stages.map((stage) => stage.fromMa - stage.toMa));
  const duration = (oldest ?? 0) - (youngest ?? 0);
  const scale = minDuration > 0 && oldest !== undefined && youngest !== undefined && duration > 0;
  const position = (age: number) => (100 * ((oldest ?? 0) - age)) / duration + '%';
  const stageName = (key: string) => labels([key], vocabulary, 'stages');
  const shortStage = (key: string) =>
    stages.find((s) => s.key === key)?.shortName ?? stageName(key);
  const viewport = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const container = viewport.current;
    if (!container) return;
    function center() {
      if (!container) return;
      const active = container.querySelector('[aria-pressed=true]');
      const label = active?.parentElement?.previousElementSibling;
      if (!active || !label) return;
      const box = active.getBoundingClientRect();
      container.scrollLeft +=
        box.left -
        container.getBoundingClientRect().left +
        (box.width - container.clientWidth - label.clientWidth) / 2;
    }
    center();
    const observer = new ResizeObserver(center);
    observer.observe(container);
    return () => observer.disconnect();
  }, [selected?.key, scale, preview]);
  const current = selected ? stages.indexOf(selected) : -1;
  const chart = context?.chart?.replace('ICS International Chronostratigraphic Chart v', 'ICS ');
  const move = (index: number) => {
    const next = stages[index];
    if (!next) return;
    navigate('time', { stage: next.key });
  };
  const strip = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = strip.current;
    if (!row || typeof ResizeObserver === 'undefined') return;
    // Stagger colliding labels without stretching the underlying time intervals.
    function fit() {
      if (!row) return;
      const end = row.lastElementChild;
      if (!end) return;
      const area = row.getBoundingClientRect();
      const lastDate = end.getBoundingClientRect().left;
      let nextDate = area.left;
      const lines: number[] = [];
      for (const button of row.querySelectorAll('button')) {
        const label = button.querySelector('span');
        const date = button.querySelector('small');
        if (!label || !date) continue;
        const bounds = button.getBoundingClientRect();
        const width = label.offsetWidth;
        const left = Math.max(
          area.left,
          Math.min(area.right - width, bounds.left + (bounds.width - width) / 2)
        );
        let level = lines.findIndex((right) => right + 6 <= left);
        if (level === -1) level = lines.length;
        lines[level] = left + width;
        label.style.left = left - bounds.left + 'px';
        label.style.bottom = 8 + level * 20 + 'px';
        const tick = date.getBoundingClientRect();
        const show = tick.left >= nextDate && tick.right + 4 <= lastDate;
        date.style.visibility = show ? 'visible' : 'hidden';
        if (show) nextDate = tick.right + 4;
      }
      row.style.setProperty('--rows', String(lines.length));
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(row);
    document.fonts?.addEventListener('loadingdone', fit);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener('loadingdone', fit);
    };
  }, [preview, scale, context, locale, vocabulary]);
  if (preview) {
    const epoch = labels(data.period.epochKeys, vocabulary, 'epochs');
    const keys = data.period.stageKeys;
    const single = keys.length === 1 ? keys[0] : undefined;
    const periods = new Set(
      all.filter((stage) => keys.includes(stage.key)).map((stage) => stage.periodName)
    );
    const period = periods.size === 1 ? [...periods][0] : undefined;
    const title = single ? shortStage(single) : epoch || keys.map(shortStage).join(', ');
    const first = data.species[0]?.period;
    const shared =
      data.species.length > 1 &&
      first &&
      valid(first) &&
      data.species.every(
        ({ period }) => period.fromMa === first.fromMa && period.toMa === first.toMa
      );
    return (
      <section className={styles.plate}>
        <p className={styles.eyebrow}>{(single ? epoch : period) || t('time')}</p>
        <h2 data-compact={!single || title.length > 9}>{title || t('missing')}</h2>
        {scale && (
          <div ref={strip} className={styles.strip}>
            {stages.map((stage) => (
              <button
                key={stage.key}
                aria-label={stageName(stage.key)}
                title={stageName(stage.key)}
                style={{ flex: stage.fromMa - stage.toMa }}
                data-hit={data.species.some((s) => relation(s.period, stage) === 'overlap')}
                onClick={() => navigate('time', { stage: stage.key })}
              >
                <span>{shortStage(stage.key)}</span>
                <small>{number(stage.fromMa, locale)}</small>
              </button>
            ))}
            <span>{number(youngest, locale)}</span>
          </div>
        )}
        {shared ? (
          <small>
            {number(first.fromMa, locale)}
            {first.toMa !== first.fromMa && '–' + number(first.toMa, locale)} {t('ma')}
            {t('sharedInterval')}
          </small>
        ) : (
          data.species.map(
            ({ period, name }) =>
              valid(period) && (
                <small key={name}>
                  <i lang="la">{name}</i> · {number(period.fromMa, locale)}
                  {period.toMa !== period.fromMa && '–' + number(period.toMa, locale)} {t('ma')}
                </small>
              )
          )
        )}
        <Jump tab="time">{t('openTime')} ↗</Jump>
      </section>
    );
  }

  const selectedPeriod = selected?.epoch.match(mesozoicPeriodPattern)?.[1];
  const periodName = stages.every((s) => s.periodName === selected?.periodName)
    ? selected?.periodName
    : undefined;
  return (
    <section className={styles.time}>
      <p className={styles.eyebrow}>
        {t('timeline')} · {chart}
      </p>
      <div className={styles.timeHead}>
        <h2>{t('timeTitle')}</h2>
        {scale && (
          <small>
            {number(oldest, locale)}–{number(youngest, locale)} {t('ma')}
          </small>
        )}
      </div>
      {scale && (
        <>
          <p>{t('proportions')}</p>
          <div className={styles.legend}>
            <span>{t('intervals')}</span>
            <span>{t('selected')}</span>
          </div>
          <p className={styles.hint}>{t('scroll')}</p>
        </>
      )}
      {scale && selected && (
        <strong className="mb-4 block text-sm text-muted-foreground">
          {selectedPeriod ? (
            <>
              <Link
                href={periodHref(selectedPeriod)}
                className="underline underline-offset-4 hover:text-brand-text"
              >
                {selected.periodName ?? selectedPeriod}
              </Link>
              {' / '}
              <Link
                href={periodHref(selected.epoch)}
                className="underline underline-offset-4 hover:text-brand-text"
              >
                {labels([selected.epoch], vocabulary, 'epochs')}
              </Link>
            </>
          ) : (
            labels([selected.epoch], vocabulary, 'epochs')
          )}
        </strong>
      )}
      <div ref={viewport} className={styles.scroll}>
        <div
          className={styles.plotTime}
          style={{
            minWidth: scale
              ? 'calc(var(--label) + ' +
                Math.max(stages.length * 92, (duration / minDuration) * 72) +
                'px)'
              : 0,
          }}
        >
          {scale && (
            <>
              {periodName && (
                <div>
                  <span>{t('period')}</span>
                  <div className={styles.epochs}>
                    <span>{periodName}</span>
                  </div>
                </div>
              )}
              <div>
                <span>{t('epoch')}</span>
                <div className={styles.epochs}>
                  {epochs.map((epoch) => (
                    <span key={epoch.name} style={{ flex: epoch.duration }}>
                      {labels([epoch.name], vocabulary, 'epochs')}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <span>{t('stage')}</span>
                <div className={styles.stages}>
                  {stages.map((stage) => (
                    <button
                      key={stage.key}
                      aria-label={stageName(stage.key)}
                      aria-pressed={stage === selected}
                      style={{ flex: stage.fromMa - stage.toMa }}
                      data-hit={data.species.some(
                        (item) => relation(item.period, stage) === 'overlap'
                      )}
                      onClick={() => navigate('time', { stage: stage.key })}
                    >
                      {shortStage(stage.key)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span>{t('ma')}</span>
                <div className={styles.axis}>
                  {stages.map((stage) => (
                    <span key={stage.key} style={{ left: position(stage.fromMa) }}>
                      {number(stage.fromMa, locale)}
                    </span>
                  ))}
                  <span>{number(youngest, locale)}</span>
                </div>
              </div>
              <strong>
                {t('records')} · {t('sameScale')}
              </strong>
            </>
          )}
          {data.species.map(({ name, period }) => (
            <div key={name} data-species={name} tabIndex={-1}>
              <span>
                <Jump tab="species" values={{ species: name }}>
                  <i lang="la">{shortName(name)}</i>
                </Jump>
                <small>
                  {valid(period)
                    ? number(period.fromMa, locale) +
                      (period.fromMa !== period.toMa ? '–' + number(period.toMa, locale) : '')
                    : labels(period.stageKeys, vocabulary, 'stages') ||
                      labels(period.epochKeys, vocabulary, 'epochs') ||
                      t('missing')}
                </small>
                {period.resolution && labels([period.resolution], vocabulary, 'periodResolution')}
              </span>
              {scale && (
                <div className={styles.track}>
                  {stages.map((stage) => (
                    <span
                      key={stage.key}
                      data-selected={stage === selected}
                      style={{ flex: stage.fromMa - stage.toMa }}
                    />
                  ))}
                  {valid(period) && (
                    <b
                      style={{
                        left: position(period.fromMa),
                        width: (100 * (period.fromMa - period.toMa)) / duration + '%',
                      }}
                    />
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      {!data.species.length && t('missing')}
      {selected && (
        <div className={styles.control}>
          <div>
            <button
              aria-label={t('previous')}
              disabled={!current}
              onClick={() => move(current - 1)}
            >
              ‹
            </button>
            <span>
              {t('selected')}
              <small>
                {current + 1} / {stages.length}
              </small>
            </span>
            <button
              aria-label={t('next')}
              disabled={current === stages.length - 1}
              onClick={() => move(current + 1)}
            >
              ›
            </button>
          </div>
          <div aria-live="polite">
            <strong>
              {selectedPeriod ? (
                <Link
                  href={periodHref(selected.key)}
                  className="underline underline-offset-4 hover:text-brand-text"
                >
                  {stageName(selected.key)}
                </Link>
              ) : (
                stageName(selected.key)
              )}
            </strong>
            　
            <small>
              {number(selected.fromMa, locale)}–{number(selected.toMa, locale)} {t('ma')}
            </small>
            <p>
              {data.species.map((item) => (
                <span key={item.name}>
                  <i lang="la">{shortName(item.name)}</i> · {t(relation(item.period, selected))}　
                </span>
              ))}
            </p>
            {selected.examples.length > 0 && (
              <div>
                {t('examples')} ·{' '}
                {selected.examples.map((example) => (
                  <Link
                    key={example.genus}
                    href={
                      '/catalog/' +
                      encodeURIComponent(example.genus) +
                      '?tab=time&stage=' +
                      encodeURIComponent(selected.key)
                    }
                  >
                    {example.species} ↗{' '}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {chart && (
        <small>
          {t('bounds', { chart })} {t('caution')}
        </small>
      )}
    </section>
  );
}
