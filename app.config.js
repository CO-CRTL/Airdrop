// Load environment variables from .env if present
// This allows using EXPO_PUBLIC_* and non-prefixed keys locally without exporting in the shell
require('dotenv').config();

const {
  EXPO_PUBLIC_ANDROID_APP_ID,
  EXPO_PUBLIC_ANDROID_MINING_FUNCTION,
  EXPO_PUBLIC_APP_AWS_REGION,
  EXPO_PUBLIC_COGNITO_USER_POOLS_ID,
  EXPO_PUBLIC_COGNITO_USER_POOLS_CLIENT_ID,
  EXPO_PUBLIC_APPSYNC_GRAPHQL_ENDPOINT,
  EXPO_PUBLIC_COGNITO_IDENTITY_POOL_ID,
  EXPO_PUBLIC_APPSYNC_REALTIME_ENDPOINT,
  EXPO_PUBLIC_EXPO_ID,
  EXPO_PUBLIC_EXPO_UPDATE_URL,
  EXPO_PUBLIC_G_PROJECT_ID,
  EXPO_PUBLIC_G_PROJECT_NUMBER,
  EXPO_PUBLIC_IOS_APP_ID,
  EXPO_PUBLIC_IOS_MINING_FUNCTION,
  EXPO_PUBLIC_GOOGLE_MOBILE_ADS_APP_ID_ANDROID,
  EXPO_PUBLIC_GOOGLE_MOBILE_ADS_APP_ID_IOS,
  // Keep fallbacks for non-prefixed versions
  ANDROID_APP_ID,
  ANDROID_MINING_FUNCTION,
  APP_AWS_REGION,
  COGNITO_USER_POOLS_ID,
  COGNITO_USER_POOLS_CLIENT_ID,
  APPSYNC_GRAPHQL_ENDPOINT,
  COGNITO_IDENTITY_POOL_ID,
  APPSYNC_REALTIME_ENDPOINT,
  EXPO_ID,
  EXPO_UPDATE_URL,
  G_PROJECT_ID,
  G_PROJECT_NUMBER,
  IOS_APP_ID,
  IOS_MINING_FUNCTION,
  GOOGLE_MOBILE_ADS_APP_ID_ANDROID,
  GOOGLE_MOBILE_ADS_APP_ID_IOS
} = process.env;

// Function to get env var with EXPO_PUBLIC_ fallback
const getEnvVar = (publicKey, fallbackKey, defaultValue = undefined) => {
  const value = process.env[publicKey] || process.env[fallbackKey] || defaultValue;
  console.log(`🔍 app.config.js - Looking for: ${publicKey} or ${fallbackKey}`);
  console.log(`📄 All process.env keys:`, Object.keys(process.env).length);
  console.log(`📄 AWS-related keys:`, Object.keys(process.env).filter(k => k.includes('AWS') || k.includes('COGNITO') || k.includes('APPSYNC') || k.includes('EXPO_PUBLIC')));
  console.log(`📦 Found value:`, value ? `${value.substring(0, 10)}...` : 'undefined');
  console.log(`📦 Direct check - ${publicKey}:`, process.env[publicKey] ? 'EXISTS' : 'MISSING');
  return value;
};

// Fallback to test app IDs if environment variables are not set
const ANDROID_ADS_APP_ID = getEnvVar('EXPO_PUBLIC_GOOGLE_MOBILE_ADS_APP_ID_ANDROID', 'GOOGLE_MOBILE_ADS_APP_ID_ANDROID', 'ca-app-pub-3940256099942544~3347511713');
const IOS_ADS_APP_ID = getEnvVar('EXPO_PUBLIC_GOOGLE_MOBILE_ADS_APP_ID_IOS', 'GOOGLE_MOBILE_ADS_APP_ID_IOS', 'ca-app-pub-3940256099942544~1458002511');

export default {
  expo: {
    name: "co",
    slug: "co",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/BalanceDashboard/trueCOlogo.png",
    userInterfaceStyle: "light",
    scheme: "co.mining.app",
    experiments: {
      tsconfigPaths: true
    },
    extra: {
      eas: {
        projectId: "e2812b61-d573-426c-8909-1aebd3b13d83"
      },
      ANDROID_APP_ID: getEnvVar('EXPO_PUBLIC_ANDROID_APP_ID', 'ANDROID_APP_ID'),
      ANDROID_MINING_FUNCTION: getEnvVar('EXPO_PUBLIC_ANDROID_MINING_FUNCTION', 'ANDROID_MINING_FUNCTION'),
      APP_AWS_REGION: getEnvVar('EXPO_PUBLIC_APP_AWS_REGION', 'APP_AWS_REGION'),
      COGNITO_USER_POOLS_ID: getEnvVar('EXPO_PUBLIC_COGNITO_USER_POOLS_ID', 'COGNITO_USER_POOLS_ID'),
      COGNITO_USER_POOLS_CLIENT_ID: getEnvVar('EXPO_PUBLIC_COGNITO_USER_POOLS_CLIENT_ID', 'COGNITO_USER_POOLS_CLIENT_ID'),
      // Expose required runtime values for native clients
      APPSYNC_GRAPHQL_ENDPOINT: getEnvVar('EXPO_PUBLIC_APPSYNC_GRAPHQL_ENDPOINT', 'APPSYNC_GRAPHQL_ENDPOINT'),
      COGNITO_IDENTITY_POOL_ID: getEnvVar('EXPO_PUBLIC_COGNITO_IDENTITY_POOL_ID', 'COGNITO_IDENTITY_POOL_ID'), 
      APPSYNC_REALTIME_ENDPOINT: getEnvVar('EXPO_PUBLIC_APPSYNC_REALTIME_ENDPOINT', 'APPSYNC_REALTIME_ENDPOINT'),
      EXPO_ID: getEnvVar('EXPO_PUBLIC_EXPO_ID', 'EXPO_ID', "e2812b61-d573-426c-8909-1aebd3b13d83"),
      EXPO_UPDATE_URL: getEnvVar('EXPO_PUBLIC_EXPO_UPDATE_URL', 'EXPO_UPDATE_URL'),
      G_PROJECT_ID: getEnvVar('EXPO_PUBLIC_G_PROJECT_ID', 'G_PROJECT_ID'),
      G_PROJECT_NUMBER: getEnvVar('EXPO_PUBLIC_G_PROJECT_NUMBER', 'G_PROJECT_NUMBER'),
      IOS_APP_ID: getEnvVar('EXPO_PUBLIC_IOS_APP_ID', 'IOS_APP_ID'),
      IOS_MINING_FUNCTION: getEnvVar('EXPO_PUBLIC_IOS_MINING_FUNCTION', 'IOS_MINING_FUNCTION')
    },
    developmentClient: {
      silentLaunch: false,
      developmentClient: true
    },
    splash: {
      image: "./assets/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    runtimeVersion: {
      policy: "sdkVersion"
    },
    updates: {
      url: EXPO_UPDATE_URL,
      enabled: true,
      fallbackToCacheTimeout: 0,
    },
    assetBundlePatterns: [
      "**/*"
    ],
    ios: {
      supportsTablet: true,
      usesPushNotifications: true,
      bundleIdentifier: "co.mining.app",
      jsEngine: "hermes",
      infoPlist: {
        "UIBackgroundModes": [
          "fetch"
        ],
        "NSMotionUsageDescription": "This app needs to access motion data to count your steps and track your physical activity.",
        "NSHealthShareUsageDescription": "This app needs access to your health data to track your steps and physical activity.",
        "NSHealthUpdateUsageDescription": "This app needs permission to save your physical activity data.",
        "ITSAppUsesNonExemptEncryption": false,
      },
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      edgeToEdgeEnabled: true,
      package: "co.mining.app",
      jsEngine: "hermes",
      permissions: [
        "INTERNET",
        "ACCESS_NETWORK_STATE",
        "ACTIVITY_RECOGNITION",
        "android.permission.ACTIVITY_RECOGNITION",
        "android.permission.FOREGROUND_SERVICE"
      ],
    },
    web: {
      bundler: "metro"
    },
    plugins: [
      "expo-font",
      "expo-av",
      "expo-sensors",
      "expo-screen-orientation",
      [
        "react-native-google-mobile-ads",
        {
          androidAppId: ANDROID_ADS_APP_ID,
          iosAppId: IOS_ADS_APP_ID,
        }
      ]
    ]
  },
  owner: "cnftharvey",
  platforms: ["ios", "android", "web"]
}
