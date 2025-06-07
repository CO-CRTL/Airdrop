const {
  ANDROID_APP_ID,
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
  IOS_APP_ID,
  IOS_MINING_FUNCTION
} = process.env;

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
      ANDROID_APP_ID: ANDROID_APP_ID,
      ANDROID_MINING_FUNCTION: ANDROID_MINING_FUNCTION,
      AWS_COGNITO_USER_POOLS_ID: AWS_COGNITO_USER_POOLS_ID,
      AWS_REGION: AWS_REGION,
      AWS_USER_POOL_CLIENT_ID: AWS_USER_POOL_CLIENT_ID,
      AWS_GRAPHQL_ENDPOINT: AWS_GRAPHQL_ENDPOINT,
      AWS_IDENTITY_POOL_ID: AWS_IDENTITY_POOL_ID,
      AWS_REALTIME_ENDPOINT: AWS_REALTIME_ENDPOINT,
      EXPO_ID: EXPO_ID,
      EXPO_UPDATE_URL: EXPO_UPDATE_URL,
      G_PROJECT_ID: G_PROJECT_ID,
      G_PROJECT_NUMBER: G_PROJECT_NUMBER,
      IOS_APP_ID: IOS_APP_ID,
      IOS_MINING_FUNCTION: IOS_MINING_FUNCTION,
      GOOGLE_MOBILE_ADS_APP_ID: GOOGLE_MOBILE_ADS_APP_ID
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
    plugins: [
      "expo-font",
      "expo-av",
      "expo-sensors",
      "expo-screen-orientation",
      "expo-web-browser",
      [
        "react-native-google-mobile-ads",
        {
          "android_app_id": GOOGLE_MOBILE_ADS_APP_ID,
          "ios_app_id": GOOGLE_MOBILE_ADS_APP_ID,
          "user_tracking_usage_description": "This identifier will be used to deliver personalized ads to you."
        }
      ]
    ], 
  },
  owner: "cnftharvey",
  platforms: ["ios", "web", "android"]
}
