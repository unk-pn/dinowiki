import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

import { getGenusImagery, getSpeciesImagery } from '../apps/web/src/shared/lib/genus-imagery.ts';
import { genusImagery, speciesImagery } from '../apps/web/src/shared/lib/illustrations.ts';
import {
  originalSha256,
  variantWidths,
} from '../apps/web/src/shared/testing/illustration-tools.ts';

const [archive, ...selection] = process.argv.slice(2);
if (!archive) throw new Error('Provide the editorial archive directory.');
const reviews = JSON.parse(readFileSync(join(archive, 'review.json'), 'utf8'));
const keys = selection.length
  ? selection
  : [...Object.keys(genusImagery), ...Object.keys(speciesImagery)];
const failures = [];
const revisionPattern = /^https:\/\/commons\.wikimedia\.org\/w\/index\.php\?oldid=\d+$/;

function inspect(path) {
  const result = execFileSync('magick', [resolve(path), '-format', '%w %h %[opaque]', 'info:'], {
    encoding: 'utf8',
  });
  const [width, height, opaque] = result.split(' ');
  return { width: Number(width), height: Number(height), opaque };
}

function check(key, work, review) {
  function report(message) {
    failures.push(key + ' — ' + message);
  }
  try {
    variantWidths(work.width);
  } catch (error) {
    report(error.message);
  }
  if (basename(work.sourceFile) !== work.sourceFile) {
    report('Invalid source filename');
    return;
  }
  if (!review) report('Missing editorial record');
  else {
    if (review.page !== work.source || !revisionPattern.test(review.revision))
      report('Check Commons file and permanent revision');
    if (
      !review.media?.startsWith('https://upload.wikimedia.org/wikipedia/commons/') ||
      review.media.includes('/thumb/') ||
      !decodeURIComponent(review.media).endsWith('/' + work.sourceFile) ||
      !Number.isFinite(Date.parse(review.timestamp)) ||
      !Number.isFinite(Date.parse(review.checkedAt))
    )
      report('Missing media revision or review date');
    if (review.species !== work.species || !review.speciesEvidence?.trim())
      report('Species not confirmed');
    if (
      review.credit !== work.author ||
      !review.author?.trim() ||
      review.note?.en !== work.note?.en ||
      review.note?.ru !== work.note?.ru
    )
      report('Check author, credit and revision notes');
    if (
      review.license !== work.rights.label ||
      review.licenseUrl !== work.rights.url ||
      !review.rightsEvidence?.trim()
    )
      report('Check licence and permissions');
    if (review.approved !== true) report('Editorial approval pending');
  }
  try {
    const path = join(archive, work.sourceFile);
    const bytes = readFileSync(path);
    const sha = originalSha256(bytes);
    if (sha !== work.originalSha256) report('Original SHA-256 mismatch');
    if (createHash('sha1').update(bytes).digest('hex') !== review?.commonsSha1)
      report('Original does not match the recorded Commons checksum');
    const original = inspect(path);
    if (original.width !== work.width || original.height !== work.height)
      report('Original dimensions mismatch');
    if (original.opaque === 'false') {
      for (const { src } of work.variants) {
        if (inspect(join('apps/web/public', src)).opaque !== 'false')
          report('Lost transparency in ' + src);
      }
    }
  } catch (error) {
    report(error.message);
  }
}

for (const key of keys) {
  const work = Object.hasOwn(speciesImagery, key)
    ? getSpeciesImagery(key.split(' ')[0], key)
    : getGenusImagery(key);
  if (!work) failures.push('Unknown illustration ' + key);
  else check(key, work, reviews[key]);
}
for (const failure of failures) console.error(failure);
if (failures.length) process.exitCode = 1;
else console.log('Editorial records and originals verified for ' + keys.length + ' illustrations.');
