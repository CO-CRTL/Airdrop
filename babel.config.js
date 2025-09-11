module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // Make sure we're only using the worklets plugin, not the reanimated one
      'react-native-worklets/plugin',
    ],
  };
};