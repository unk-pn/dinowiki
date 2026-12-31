import type { PeriodsData } from '@dinowiki/contracts';

import { Link } from '@/i18n/navigation';

interface ScientificTextProps {
  text: string;
  data: PeriodsData;
  id: string;
}

// Capture candidate genus names so split retains them alongside the prose.
const genusNamePattern = /(\b[A-Z][a-z]+\b)/g;

const otherTaxa = new Set(['Montsechia', 'Thalattoarchon']);

export function ScientificText({ text, data, id }: ScientificTextProps) {
  return (
    <>
      {text.split(genusNamePattern).map((part, i) => {
        const genus = data.genera.find((x) => x.name === part);
        if (!genus && !otherTaxa.has(part)) return part;
        return genus?.records[id] ? (
          <Link key={i} href={'/catalog/' + part} prefetch={false}>
            <i lang="la">{part}</i>
          </Link>
        ) : (
          <i key={i} lang="la">
            {part}
          </i>
        );
      })}
    </>
  );
}
