const { execFileSync } = require('node:child_process');
const { dirname, join } = require('node:path');

const { readdirSync } = require('node:fs');

// Expo copies public/ verbatim, including untracked and ignored files.
const files = readdirSync(join(__dirname, '..', 'public'), { withFileTypes: true });
if (files.some(file => !file.isFile() || file.name !== 'pose-runtime.js')) {
  throw new Error('Hay archivos sin revisar en public/. Revisa la carpeta antes de exportar la demo.');
}

const expoDirectory = dirname(require.resolve('expo/package.json'));
execFileSync(process.execPath, [join(expoDirectory, 'bin', 'cli'), 'export', '--platform', 'web'], {
  stdio: 'inherit',
  env: { ...process.env, EXPO_NO_DOTENV: '1', EXPO_PUBLIC_COACH_API_URL: '' },
});
