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
      }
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
      url: "https://u.expo.dev/e2812b61-d573-426c-8909-1aebd3b13d83",
      enabled: true,
      fallbackToCacheTimeout: 0,
      checkAutomatically: "ON_LOAD"
    },
    assetBundlePatterns: [
      "**/*"
    ],
    ios: {
      supportsTablet: true,
      usesPushNotifications: true,
      bundleIdentifier: "co.mining.app",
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
      permissions: [
        "INTERNET",
        "ACCESS_NETWORK_STATE",
        "ACTIVITY_RECOGNITION",
        "android.permission.ACTIVITY_RECOGNITION",
        "android.permission.FOREGROUND_SERVICE"
      ],
    },
    web: {
      bundler: "metro",
      favicon: "./assets/favicon.png",
      name: "CO",
      shortName: "CO",
      lang: "en",
      scope: "/",
      startUrl: "/",
      display: "standalone",
      backgroundColor: "#ffffff",
      themeColor: "#ffffff",
      customUrls: {
        "route66.domain": "https://route66.domain"
      }
    },
    plugins: [
      "expo-font",
      "expo-av",
      "expo-sensors",
      "expo-screen-orientation",
      [
        "react-native-google-mobile-ads",
        {
          androidAppId: "ca-app-pub-1060451078694263~2786752308",
          iosAppId: "ca-app-pub-1060451078694263~6300064863",
          android_app_id: "ca-app-pub-1060451078694263~2786752308",
          ios_app_id: "ca-app-pub-1060451078694263~6300064863",
        }
      ]
    ]
  },
  owner: "cnftharvey",
  platforms: ["ios", "android", "web"]
}
