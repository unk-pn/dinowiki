const generatedFilesPattern =
  '(^|/)(\\.next|coverage|build|out)/|next-env\\.d\\.ts$';
const installedDependenciesPattern = '(^|/)node_modules/';
export default {
  options: {
    tsConfig: { fileName: 'apps/web/tsconfig.json' },
    tsPreCompilationDeps: 'specify',
    doNotFollow: { path: installedDependenciesPattern },
    exclude: { path: generatedFilesPattern },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'node', 'default'],
      mainFields: ['types', 'module', 'main'],
      extensions: ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.json', '.css'],
    },
  },
  forbidden: [
    {
      name: 'runtime-cycle',
      severity: 'error',
      from: {},
      to: { circular: true, viaOnly: { dependencyTypesNot: ['type-only'] } },
    },
  ],
};
