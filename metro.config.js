const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Ensure platform-specific extensions are properly resolved
config.resolver.platforms = ['web', 'ios', 'android', 'native'];

// Add support for TypeScript platform extensions
config.resolver.sourceExts = [
  ...config.resolver.sourceExts,
  'web.ts',
  'web.tsx',
  'ios.ts',
  'ios.tsx',
  'android.ts',
  'android.tsx',
  'native.ts',
  'native.tsx'
];

// Reduce worker count to avoid file watcher timeouts on Windows
config.maxWorkers = 4;

module.exports = config; 