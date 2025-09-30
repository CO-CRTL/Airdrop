export default {
  expo: {
      name: "co",
    slug: "co",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/BalanceDashboard/trueCOlogo.png",
    userInterfaceStyle: "light",
    scheme: "co.mining.app",
    extra: {
      eas: {
        projectId: "e2812b61-d573-426c-8909-1aebd3b13d83"
      }
    },
    developmentClient: {
      silentLaunch: false
    },
    packagerOpts: {
      config: "metro.config.js"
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
      url: "https://u.expo.dev/e2812b61-d573-426c-8909-1aebd3b13d83"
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
        "ITSAppUsesNonExemptEncryption": false
      },
      podfileProperties: {
        "RCT-Folly": "2022.05.16.00"
      }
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
        "android.permission.FOREGROUND_SERVICE"
      ],
    },
    web: {
      bundler: "metro"
    },
    plugins: [
      [
        "react-native-google-mobile-ads",
        {
          android_app_id: "ca-app-pub-1060451078694263~2786752308",
          ios_app_id: "ca-app-pub-1060451078694263~6300064863",
          androidAppId: "ca-app-pub-1060451078694263~2786752308",
          iosAppId: "ca-app-pub-1060451078694263~6300064863"
        }
      ],
      [
        "expo-build-properties",
        {
          ios: {
            buildReactNativeFromSource: true
          }
        }
      ]
    ],
    owner: "cnftharvey",
    platforms: ["ios", "android", "web"]
  }
}
