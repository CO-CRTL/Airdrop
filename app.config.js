// Load environment variables from .env if present
// This allows using EXPO_PUBLIC_* and non-prefixed keys locally without exporting in the shell
require('dotenv').config();

const {
  // SECURE: Only use EXPO_PUBLIC_ for non-sensitive client-side values
  EXPO_PUBLIC_EXPO_ID,
  EXPO_PUBLIC_GOOGLE_MOBILE_ADS_APP_ID_ANDROID,
  EXPO_PUBLIC_GOOGLE_MOBILE_ADS_APP_ID_IOS,
  // AWS Configuration for web deployment (Amplify Hosting)
  EXPO_PUBLIC_APP_AWS_REGION,
  EXPO_PUBLIC_APPSYNC_GRAPHQL_ENDPOINT,
  // PRIVATE: Server-side only environment variables (no EXPO_PUBLIC_ prefix)
  ANDROID_APP_ID,
  ANDROID_MINING_FUNCTION,
  EXPO_ID,
  EXPO_UPDATE_URL,
  G_PROJECT_ID,
  G_PROJECT_NUMBER,
  IOS_APP_ID,
  IOS_MINING_FUNCTION,
  GOOGLE_MOBILE_ADS_APP_ID_ANDROID,
  GOOGLE_MOBILE_ADS_APP_ID_IOS
} = process.env;

// Function to get env var with fallback (for non-sensitive data only)
const getEnvVar = (primaryKey, defaultValue = undefined) => {
  return process.env[primaryKey] || defaultValue;
};

// Fallback to test app IDs if environment variables are not set
const ANDROID_ADS_APP_ID = EXPO_PUBLIC_GOOGLE_MOBILE_ADS_APP_ID_ANDROID || GOOGLE_MOBILE_ADS_APP_ID_ANDROID || 'ca-app-pub-1060451078694263~2786752308';
const IOS_ADS_APP_ID = EXPO_PUBLIC_GOOGLE_MOBILE_ADS_APP_ID_IOS || GOOGLE_MOBILE_ADS_APP_ID_IOS || 'ca-app-pub-1060451078694263~6300064863';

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
      // AWS Configuration - explicitly mapped from EAS environment variables
      // (set in expo.dev → Build → Environment Variables)
      APP_AWS_REGION: process.env.APP_AWS_REGION,
      APPSYNC_GRAPHQL_ENDPOINT: process.env.APPSYNC_GRAPHQL_ENDPOINT,
      
      // Cognito Authentication Configuration
      COGNITO_USER_POOL_ID: process.env.COGNITO_USER_POOL_ID,
      COGNITO_USER_POOL_WEB_CLIENT_ID: process.env.COGNITO_USER_POOL_WEB_CLIENT_ID,
      COGNITO_IDENTITY_POOL_ID: process.env.COGNITO_IDENTITY_POOL_ID,
      
      // Google Mobile Ads Configuration
      GOOGLE_MOBILE_ADS_APP_ID_ANDROID: ANDROID_ADS_APP_ID,
      GOOGLE_MOBILE_ADS_APP_ID_IOS: IOS_ADS_APP_ID,
      
      // AdSense Configuration for Web
      ADSENSE_CLIENT_ID: 'ca-pub-3940256099942544', // Replace with your AdSense publisher ID
      ADSENSE_DISPLAY_AD_UNIT_ID: '1234567890', // Replace with your display ad unit ID (can show video ads automatically)
      
      // SECURE: These are now only available server-side (build time only)
      // Client will get these through secure API calls after authentication
      EXPO_ID: EXPO_PUBLIC_EXPO_ID || EXPO_ID || "e2812b61-d573-426c-8909-1aebd3b13d83"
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
