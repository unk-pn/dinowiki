import { loadPaleo } from './load';

const [command, option] = Bun.argv.slice(2);
if (
  (command !== 'validate' && command !== 'coverage') ||
  (option && option !== '--json')
) {
  throw new Error('Usage: bun run paleo/check.ts <validate|coverage> [--json]');
}

const { coverage, issues, warnings, metadata } = await loadPaleo();

if (command === 'validate') {
  if (option === '--json') {
    console.log(
      JSON.stringify({ dataset: metadata.version, issues, warnings }, null, 2)
    );
  } else {
    for (const warning of warnings) console.warn(warning);
    for (const { kind, path, message } of issues) {
      console.error(`${kind} ${JSON.stringify(path)}: ${message}`);
    }
    console.log(
      `Open Paleo ${metadata.version} · ${issues.length} localization issue(s)`
    );
  }
  if (issues.length) process.exitCode = 1;
} else {
  const sections = Object.entries(coverage).map(([section, fields]) => {
    const totals = {
      missing: 0,
      stale: 0,
      invalid: 0,
      'invalid-branch': 0,
      'invalid-file': 0,
      rejected: 0,
      'machine-translated': 0,
      reviewed: 0,
    };
    for (const { status } of fields.values()) totals[status]++;
    const translated = totals['machine-translated'] + totals.reviewed;
    const percent = fields.size ? (100 * translated) / fields.size : 0;
    return {
      section,
      total: fields.size,
      translated,
      percent: Number(percent.toFixed(2)),
      ...totals,
    };
  });
  if (option === '--json') {
    const fields = Object.values(coverage).flatMap((values) =>
      Array.from(values.values())
    );
    console.log(
      JSON.stringify(
        { dataset: metadata.version, sections, fields, issues, warnings },
        null,
        2
      )
    );
  } else {
    console.log(`Open Paleo ${metadata.version}`);
    console.table(sections);
    for (const { kind, path, message } of issues) {
      if (kind === 'invalid-file' || kind === 'invalid-branch') {
        console.warn(`${kind} ${JSON.stringify(path)}: ${message}`);
      }
    }
    for (const warning of warnings) console.warn(warning);
    if (issues.length)
      console.warn(
        `${issues.length} localization issue(s). Run localization:validate for details.`
      );
  }
}
