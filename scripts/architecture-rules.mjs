const webRoot = 'apps/web';
const apiRoot = 'apps/api';
const contractsRoot = 'packages/contracts';
export const src = webRoot + '/src/';
const appRoot = webRoot + '/src/app/';
const sharedRoot = webRoot + '/src/shared/';
const featureNamePattern = /^apps\/web\/src\/features\/([^/]+)\//;
const publicEntryPattern = /^apps\/web\/src\/features\/[^/]+\/(index|server|client)\.ts$/;
const projectImportPattern = /^(?:\.|@\/|@dinowiki\/|apps\/|packages\/)/;
const frameworkPattern = /^(react(-dom)?|next|express)(\/|$)/;

export const workspaceRoots = [webRoot, apiRoot, contractsRoot];

function getFeatureName(path) {
  return path.match(featureNamePattern)?.[1];
}

function crossesApplications(source, target) {
  return (
    (source.startsWith(webRoot + '/') && target.startsWith(apiRoot + '/')) ||
    (source.startsWith(apiRoot + '/') && target.startsWith(webRoot + '/'))
  );
}

export const testModule = /(?:\.test|\/test-utils)\.tsx?$|\/shared\/testing\//;
const registryConsumers = new Set([
  sharedRoot + 'lib/genus-imagery.ts',
  sharedRoot + 'lib/genus-imagery.test.ts',
]);

export function serverRoot(path) {
  return path === src + 'proxy.ts' || path === src + 'i18n/request.ts';
}

export function knownZone(path) {
  return (
    path.startsWith(appRoot) ||
    path.startsWith(sharedRoot) ||
    getFeatureName(path) ||
    path.startsWith(src + 'i18n/') ||
    path === src + 'proxy.ts'
  );
}

function checkFrontendBoundary(source, target) {
  const owner = getFeatureName(source);
  const dependency = getFeatureName(target);
  if (target === sharedRoot + 'lib/illustrations.ts' && !registryConsumers.has(source))
    return 'registry';
  if (source.startsWith(src) && !testModule.test(source) && testModule.test(target))
    return 'test-only';
  if (source.startsWith(sharedRoot + 'lib/') && target.startsWith(sharedRoot + 'components/'))
    return 'infrastructure';
  if (
    source.startsWith(sharedRoot + 'components/ui/') &&
    target.startsWith(sharedRoot + 'components/paleo/')
  )
    return 'ui';
  if (
    (source.startsWith(sharedRoot) || source.startsWith(src + 'i18n/') || serverRoot(source)) &&
    (dependency || target.startsWith(appRoot) || serverRoot(target))
  )
    return 'shared';
  if (owner && (target.startsWith(appRoot) || serverRoot(target))) return 'upstream';
  if (owner && owner === dependency && publicEntryPattern.test(target)) return 'self-entry';
  if (!dependency || owner === dependency) return undefined;
  if (owner) return 'independent';
  if (!source.startsWith(appRoot) || !publicEntryPattern.test(target)) return 'private';
  return undefined;
}

export function findViolation(source, { module: specifier, resolved: target, couldNotResolve }) {
  if (couldNotResolve && projectImportPattern.test(specifier)) return 'unresolved';
  if (
    source.startsWith(contractsRoot + '/') &&
    (target.startsWith('apps/') || frameworkPattern.test(specifier))
  )
    return 'contracts';
  if (crossesApplications(source, target)) return 'workspace';
  if (
    source.startsWith('apps/') &&
    specifier !== '@dinowiki/contracts' &&
    (target.startsWith(contractsRoot + '/') || specifier.startsWith('@dinowiki/contracts/'))
  )
    return 'contracts-entry';
  if (
    source.startsWith(src) &&
    specifier !== '@dinowiki/contracts' &&
    !knownZone(target) &&
    (projectImportPattern.test(specifier) ||
      target.startsWith('apps/') ||
      target.startsWith('scripts/'))
  )
    return 'outside';
  return checkFrontendBoundary(source, target);
}
