const {
  ANDROID_AD_ID,
  ANDROID_MINING_FUNCTION,
  AWS_COGNITO_USER_POOLS_ID,  
  AWS_REGION,
  AWS_USER_POOL_CLIENT_ID,
  AWS_GRAPHQL_ENDPOINT,
  AWS_IDENTITY_POOL_ID,
  AWS_REALTIME_ENDPOINT,
  EXPO_ID,
  EXPO_UPDATE_URL,
  G_PROJECT_ID,
  G_PROJECT_NUMBER,
  IOS_AD_ID,
  IOS_MINING_FUNCTION
} = process.env;

// Mock values for local development
const isDevelopment = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV;

const mockValues = {
  AWS_REGION: 'us-east-1',
  AWS_COGNITO_USER_POOLS_ID: 'us-east-1_MOCK123456',
  AWS_USER_POOL_CLIENT_ID: 'mock-client-id-1234567890abcdef',
  AWS_IDENTITY_POOL_ID: 'us-east-1:mock-identity-pool-id-1234567890',
  AWS_GRAPHQL_ENDPOINT: 'https://mock-api.appsync-api.us-east-1.amazonaws.com/graphql',
  AWS_REALTIME_ENDPOINT: 'wss://mock-api.appsync-realtime-api.us-east-1.amazonaws.com/graphql',
  EXPO_ID: '@mock/co-app',
  EXPO_UPDATE_URL: 'https://u.expo.dev/mock-update-url',
  G_PROJECT_ID: 'mock-project-12345',
  G_PROJECT_NUMBER: '123456789012',
  ANDROID_AD_ID: 'ca-app-pub-3940256099942544/6300978111', // Google's test ad unit
  IOS_AD_ID: 'ca-app-pub-3940256099942544/2934735716', // Google's test ad unit
  ANDROID_MINING_FUNCTION: 'mock-android-mining-function',
  IOS_MINING_FUNCTION: 'mock-ios-mining-function'
};

// Use real values if available, otherwise use mock values for development
const getConfigValue = (envValue, mockKey) => {
  if (envValue) return envValue;
  if (isDevelopment) return mockValues[mockKey];
  return undefined;
};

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
      ANDROID_AD_ID: getConfigValue(ANDROID_AD_ID, 'ANDROID_AD_ID'),
      ANDROID_MINING_FUNCTION: getConfigValue(ANDROID_MINING_FUNCTION, 'ANDROID_MINING_FUNCTION'),
      AWS_COGNITO_USER_POOLS_ID: getConfigValue(AWS_COGNITO_USER_POOLS_ID, 'AWS_COGNITO_USER_POOLS_ID'),
      AWS_REGION: getConfigValue(AWS_REGION, 'AWS_REGION'),
      AWS_USER_POOL_CLIENT_ID: getConfigValue(AWS_USER_POOL_CLIENT_ID, 'AWS_USER_POOL_CLIENT_ID'),
      AWS_GRAPHQL_ENDPOINT: getConfigValue(AWS_GRAPHQL_ENDPOINT, 'AWS_GRAPHQL_ENDPOINT'),
      AWS_IDENTITY_POOL_ID: getConfigValue(AWS_IDENTITY_POOL_ID, 'AWS_IDENTITY_POOL_ID'),
      AWS_REALTIME_ENDPOINT: getConfigValue(AWS_REALTIME_ENDPOINT, 'AWS_REALTIME_ENDPOINT'),
      EXPO_ID: getConfigValue(EXPO_ID, 'EXPO_ID'),
      EXPO_UPDATE_URL: getConfigValue(EXPO_UPDATE_URL, 'EXPO_UPDATE_URL'),
      G_PROJECT_ID: getConfigValue(G_PROJECT_ID, 'G_PROJECT_ID'),
      G_PROJECT_NUMBER: getConfigValue(G_PROJECT_NUMBER, 'G_PROJECT_NUMBER'),
      IOS_AD_ID: getConfigValue(IOS_AD_ID, 'IOS_AD_ID'),
      IOS_MINING_FUNCTION: getConfigValue(IOS_MINING_FUNCTION, 'IOS_MINING_FUNCTION')
    },
    developmentClient: {
      silentLaunch: true,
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
        "ITSAppUsesNonExemptEncryption": false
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
    plugins: [
      "expo-font",
      "expo-av",
      "expo-sensors",
      "expo-screen-orientation",
      "expo-web-browser"
    ], 
  },
  owner: "cnftharvey",
  platforms: ["ios", "web", "android"]
}
