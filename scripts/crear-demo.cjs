const { execFileSync } = require('node:child_process');
const { dirname, join } = require('node:path');

const expoDirectory = dirname(require.resolve('expo/package.json'));
execFileSync(process.execPath, [join(expoDirectory, 'bin', 'cli'), 'export', '--platform', 'web'], {
  stdio: 'inherit',
  env: { ...process.env, EXPO_NO_DOTENV: '1', EXPO_PUBLIC_COACH_API_URL: '' },
});
