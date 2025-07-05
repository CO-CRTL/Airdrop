const {
  ANDROID_APP_ID,
  ANDROID_MINING_FUNCTION,
  APP_AWS_REGION,
  COGNITO_USER_POOLS_ID,
  COGNITO_USER_POOL_CLIENT_ID,
  APPSYNC_GRAPHQL_ENDPOINT,
  COGNITO_IDENTITY_POOL_ID,
  APPSYNC_REALTIME_ENDPOINT,
  EXPO_ID,
  EXPO_UPDATE_URL,
  G_PROJECT_ID,
  G_PROJECT_NUMBER,
  IOS_APP_ID,
  IOS_MINING_FUNCTION
} = process.env;

// Debug: Log the EXPO_ID to see what we're getting
console.log('🔍 EXPO_ID from env:', EXPO_ID);
console.log('🔍 EXPO_ID type:', typeof EXPO_ID);
console.log('🔍 EXPO_ID length:', EXPO_ID?.length);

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
        // projectId: EXPO_ID  // Temporarily commented out to test UUID error
      },
      ANDROID_APP_ID: ANDROID_APP_ID,
      ANDROID_MINING_FUNCTION: ANDROID_MINING_FUNCTION,
      APP_AWS_REGION: APP_AWS_REGION,
      COGNITO_USER_POOLS_ID: COGNITO_USER_POOLS_ID,
      COGNITO_USER_POOL_CLIENT_ID: COGNITO_USER_POOL_CLIENT_ID,
      APPSYNC_GRAPHQL_ENDPOINT: APPSYNC_GRAPHQL_ENDPOINT,
      COGNITO_IDENTITY_POOL_ID: COGNITO_IDENTITY_POOL_ID,
      APPSYNC_REALTIME_ENDPOINT: APPSYNC_REALTIME_ENDPOINT,
      EXPO_ID: EXPO_ID,
      EXPO_UPDATE_URL: EXPO_UPDATE_URL,
      G_PROJECT_ID: G_PROJECT_ID,
      G_PROJECT_NUMBER: G_PROJECT_NUMBER,
      IOS_APP_ID: IOS_APP_ID,
      IOS_MINING_FUNCTION: IOS_MINING_FUNCTION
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
      "expo-screen-orientation"
    ]
  },
  owner: "cnftharvey",
  platforms: ["ios", "android", "web"]
}
