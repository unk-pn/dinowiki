import base, { importSorting } from './eslint.config.mjs';

export default [...base, { files: ['**/*.{ts,tsx}'], ...importSorting }];
