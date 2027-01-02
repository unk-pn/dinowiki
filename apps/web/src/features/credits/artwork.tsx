import { initialTopic, sheetTransform } from './sheet-transform';
import { styles as s } from './styles';
const engravings = [
  <>
    <path d="M12 9h43m5 0h15M12 18v32m0-26h13v-6h10m-10 6v8h10M12 42h24m-24 8h18" />
    <path className={s.fine} d="M38 18h32m-32 14h48m-48 10h34m-39 8h46" />
    <path d="M79 9h11" />
  </>,
  <>
    <path d="M17 13h63v33H17zM12 17v-8h8m57 0h8v8m0 25v8h-8m-57 0h-8v-8" />
    <path
      className={s.fine}
      d="M21 38c10-2 12-10 22-12s14 2 22-3l11-6m-55 27c12-3 15-12 25-14s14 1 21-4l9-5m-48 22c8-3 12-8 20-10s12 0 18-3l10-5m-36 17c10-6 15-4 23-7l13-6M18 56h39m5 0h17"
    />
  </>,
  <>
    <path d="m20 12-8 8 8 8m16-16 8 8-8 8m-5-20-6 23M56 12h26m-26 8h16" />
    <path d="M15 38h15m4 0h35m-47 8h11m4 0h45m-60 8h24" />
    <path className={s.fine} d="M15 44v11" />
  </>,
  <>
    <path d="M12 8h51m5 0h13" />
    <g className={s.dots}>
      <circle cx="14" cy="21" r="1.5" />
      <circle cx="14" cy="36" r="1.5" />
      <circle cx="14" cy="51" r="1.5" />
    </g>
    <path d="M21 20h18m4 0h8M21 35h8m4 0h19M21 50h14m4 0h16" />
    <path className={s.fine} d="M21 25h42m-42 15h53m-53 15h40" />
  </>,
];
const strokes = [
  ['M69 18h16', 'M72 42h13', 'M79 50h9'],
  ['M47 41c13-6 18-3 29-8', 'M63 56h18'],
  ['M70 38h12', 'M49 54h17', 'M72 20h11'],
  ['M63 25h13', 'M74 40h8', 'M61 55h18'],
];
const silhouette = 'M6 37 121 0 197 26 82 63Z';
export function Artwork() {
  return (
    <svg
      className={s.drawing}
      viewBox="0 17 202 228"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {[3, 2, 1, 0].map((i) => (
        <g key={i} transform={'translate(0 ' + (12 + i * 57) + ')'}>
          <g
            data-paper={i}
            data-picked={i === initialTopic ? '' : undefined}
            className={s.paper}
            transform={sheetTransform(
              Number(i === initialTopic),
              Number(i - 1 === initialTopic) - Number(i + 1 === initialTopic)
            )}
          >
            <path className={s.cut} d="M6 37 82 63 197 26v4L82 67 6 41Z M82 63v4" />
            <path className={s.surface} d={silhouette} />
            <g className={s.etch} transform="matrix(.96,-.31,.84,.30,16,36)">
              {engravings[i]}
              {strokes[i]?.map((d) => (
                <path key={d} className={s.finish} pathLength={1} d={d} />
              ))}
            </g>
            <path className={s.curl} d="M16 39 127 3.29" />
            <path className={s.spine} d="M76 59.71 187 24" />
          </g>
        </g>
      ))}
      {/* Stationary hit regions keep the pointer still as the sheets move. */}
      {[3, 2, 1, 0].map((i) => (
        <path
          key={i}
          data-leaf={i}
          className={s.hit}
          transform={'translate(0 ' + (12 + i * 57) + ')'}
          d={silhouette}
        />
      ))}
    </svg>
  );
}
