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
      },
      // OAuth Configuration
      WEB_CLIENT_ID: process.env.WEB_CLIENT_ID,
      WEB_CLIENT_SECRET: process.env.WEB_CLIENT_SECRET,
      GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
      IOS_CLIENT_ID: process.env.IOS_CLIENT_ID,
      APPLE_CLIENT_ID: process.env.APPLE_CLIENT_ID,
      APPLE_REDIRECT_URI: process.env.APPLE_REDIRECT_URI,
      EXPO_APPLE_ID: process.env.EXPO_APPLE_ID,
      EXPO_ASC_APP_ID: process.env.EXPO_ASC_APP_ID,
      EXPO_APPLE_TEAM_ID: process.env.EXPO_APPLE_TEAM_ID,
      DISCORD_CLIENT_ID: process.env.DISCORD_CLIENT_ID,
      DISCORD_CLIENT_SECRET: process.env.DISCORD_CLIENT_SECRET,
      UNITY_CLIENT_ID: process.env.UNITY_CLIENT_ID,
      UNITY_CLIENT_SECRET: process.env.UNITY_CLIENT_SECRET,
      UNITY_PROJECT_ID: process.env.UNITY_PROJECT_ID,
      DISCORD_WEBHOOK_URL: process.env.DISCORD_WEBHOOK_URL,
      BLOCKFROST_PROJECT_ID: process.env.BLOCKFROST_PROJECT_ID,
      
      // Facebook/Meta Platform Configuration
      FACEBOOK_APP_ID: process.env.FACEBOOK_APP_ID,
      FACEBOOK_APP_SECRET: process.env.FACEBOOK_APP_SECRET,
      FACEBOOK_REDIRECT_URI: process.env.FACEBOOK_REDIRECT_URI,
      FACEBOOK_ACCESS_TOKEN: process.env.FACEBOOK_ACCESS_TOKEN,
      
      // WhatsApp Business API Configuration
      WHATSAPP_ACCOUNT_ID: process.env.WHATSAPP_ACCOUNT_ID,
      WHATSAPP_ACCESS_TOKEN: process.env.WHATSAPP_ACCESS_TOKEN,
      WHATSAPP_PHONE_NUMBER_ID: process.env.WHATSAPP_PHONE_NUMBER_ID,
      WHATSAPP_BUSINESS_ACCOUNT_ID: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID,
      
      // Twilio WhatsApp Configuration (alternative)
      TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID,
      TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN,
      
      // Iagon Compute Configuration
      IAGON_API_KEY: process.env.IAGON_API_KEY,
      IAGON_API_ENDPOINT: process.env.IAGON_API_ENDPOINT || 'https://api.iagon.com',
      
      // News API Keys
      GUARDIAN_API_KEY: process.env.GUARDIAN_API_KEY,
      NEWS_API_KEY: process.env.NEWS_API_KEY,
      
      // Library API Keys
      GOOGLE_BOOKS_API_KEY: process.env.GOOGLE_BOOKS_API_KEY,
      SPRINGER_API_KEY: process.env.SPRINGER_API_KEY,
      IEEE_API_KEY: process.env.IEEE_API_KEY,
      ACM_API_KEY: process.env.ACM_API_KEY,
      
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
      usesAppleSignIn: true,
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
      "expo-font",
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
          },
          android: {
            permissions: [
              "android.permission.RECORD_AUDIO",
              "android.permission.CAMERA",
              "android.permission.MODIFY_AUDIO_SETTINGS",
              "android.permission.ACCESS_NETWORK_STATE",
              "android.permission.INTERNET",
              "android.permission.WAKE_LOCK",
              "android.permission.FOREGROUND_SERVICE",
              "android.permission.SYSTEM_ALERT_WINDOW",
              "android.permission.READ_EXTERNAL_STORAGE",
              "android.permission.WRITE_EXTERNAL_STORAGE"
            ]
          }
        }
      ],
      [
        "@react-native-google-signin/google-signin",
        {
          iosUrlScheme: "com.googleusercontent.apps.co.mining.app"
        }
      ],
      "expo-apple-authentication",
      "expo-screen-capture",
      "expo-barcode-scanner"
    ],
    owner: "cnftharvey",
    platforms: ["ios", "android", "web"]
  }
}
