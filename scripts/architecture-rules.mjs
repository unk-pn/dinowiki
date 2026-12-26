const webRoot = 'apps/web';
const apiRoot = 'apps/api';
const contractsRoot = 'packages/contracts';
const appRoot = webRoot + '/src/app/';
const sharedRoot = webRoot + '/src/shared/';
const featureNamePattern = /^apps\/web\/src\/features\/([^/]+)\//;
const publicEntryPattern =
  /^apps\/web\/src\/features\/[^/]+\/(index|server|client)\.ts$/;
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

function checkFrontendBoundary(source, target) {
  const owner = getFeatureName(source);
  const dependency = getFeatureName(target);
  if (
    source.startsWith(sharedRoot) &&
    (dependency || target.startsWith(appRoot))
  )
    return 'shared';
  if (owner && target.startsWith(appRoot)) return 'upstream';
  if (!dependency || owner === dependency) return undefined;
  if (owner) return 'independent';
  if (!source.startsWith(appRoot) || !publicEntryPattern.test(target))
    return 'private';
  return undefined;
}

export function findViolation(
  source,
  { module: specifier, resolved: target, couldNotResolve }
) {
  if (couldNotResolve && projectImportPattern.test(specifier))
    return 'unresolved';
  if (
    source.startsWith(contractsRoot + '/') &&
    (target.startsWith('apps/') || frameworkPattern.test(specifier))
  )
    return 'contracts';
  if (crossesApplications(source, target)) return 'workspace';
  if (
    source.startsWith('apps/') &&
    specifier !== '@dinowiki/contracts' &&
    (target.startsWith(contractsRoot + '/') ||
      specifier.startsWith('@dinowiki/contracts/'))
  )
    return 'contracts-entry';
  return checkFrontendBoundary(source, target);
}
