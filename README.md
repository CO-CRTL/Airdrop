# Cardano Online

A cross-platform mobile and web application for logging in and watching an advert with social features to be rewarded in Cardano token rewards system.

## Features

- **Mining**: Click mine once a day and verify you're human by watching an advert.
- **Chat features**: Chat, make groups and create announcements.
- **User Activity Tracking**: Earn CO tokens for being Online, Clicking and Walking.
- **Cardano Rewards**: Settled in & on ADA, Connect your Cardano wallet and claim CO.
- **AWS Solution**: Secure authentication and data management.

## Tech Stack

- React Native
- TypeScript
- AWS Services
- GraphQL
- Cardano Blockchain

## Getting Started

### Prerequisites

- Node.js 16+
- Expo CLI
- AWS Account
- AWS CLI configured

- AWS services:
- Amplify
- DynamoDB
- EventBridge (CloudWatch)
- Cognito User Pool
- S3 Bucket
- AppSync API
- Lambda 
- SNS

### Installation

1. Clone the repository:
```bash
git clone https://github.com/CO-crtl/COHW.git

```

2. Install dependencies:
```bash
npm
```

### Running the App

#### Web

```bash
npx expo --web
```

#### iOS

```bash
npx expo --ios
```

#### Android

```bash
npx expo --android
```

## Project Structure

```
COHW/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── Button.tsx      # Button component
│   │   ├── Card.tsx        # Card component
│   │   ├── ChatBubble.tsx  # Chat bubble component
│   │   ├── InputField.tsx  # Input field component
│   │   ├── LanguageSelector.tsx # Language selection component
│   │   ├── MiningButton.tsx # Mining button component
│   │   ├── ProgressBar.tsx # Progress bar component
│   │   ├── StatsCard.tsx   # Statistics card component
│   │   └── TransactionItem.tsx # Transaction item component
│   ├── screens/            # Screen components
│   │   ├── chat/          # Chat related screens (subfolder)
│   │   ├── ChatScreen.tsx # Main chat screen
│   │   ├── CircleOfTrustScreen.tsx # Circle of Trust screen
│   │   ├── GroupsScreen.tsx # Groups management screen
│   │   ├── HomeScreen.tsx  # Home/dashboard screen
│   │   ├── MiningRateScreen.tsx # Mining rate screen
│   │   ├── MiningScreen.tsx # Mining screen
│   │   ├── ProfileScreen.tsx # User profile screen
│   │   ├── SignInScreen.tsx # Sign in screen
│   │   ├── SignUpScreen.tsx # Sign up screen
│   │   └── WalletScreen.tsx # Wallet management screen
│   ├── navigation/         # Navigation configuration
│   │   ├── types.ts       # Navigation type definitions
│   │   └── index.tsx      # Navigation setup
│   ├── context/           # React Context providers
│   │   └── AWSAuthContext.tsx # AWS Authentication context
│   ├── services/          # API and external services
<<<<<<< HEAD
│   │   ├── AdService.ts   # Advertisement service
=======
│   │   ├── AdService.ts   # Mobile Advertisement service
>>>>>>> d9aa94fb2b158c7ead4ab00466396e2672a24f9d
│   │   ├── AdService.web.ts # Web advertisement service
│   │   ├── AirdropService.ts # Airdrop management service
│   │   ├── AWSAuthService.ts # AWS Authentication service
│   │   ├── CardanoBlockchainService.ts # Cardano blockchain integration
│   │   ├── ClickService.ts # Click tracking service
│   │   ├── DynamoDBService.ts # DynamoDB operations
│   │   ├── HealthService.ts # Health check service
│   │   ├── RewardCalculationService.ts # Reward calculation logic
│   │   ├── S3StorageService.ts # S3 storage operations
│   │   ├── SettlementOrchestratorService.ts # Settlement orchestration
│   │   └── VerificationService.ts # User verification service
│   ├── graphql/           # GraphQL operations
│   │   └── schema.graphql # GraphQL schema definition
│   ├── types/            # TypeScript type definitions
│   │   ├── global.d.ts   # Global type definitions
│   │   ├── navigation.d.ts # Navigation type definitions
│   │   ├── react-app.d.ts # React app type definitions
│   │   └── react-native.d.ts # React Native type definitions
│   ├── utils/            # Utility functions (folder)
│   └── aws-config.ts     # AWS service configuration
├── assets/               # Static assets
│   ├── Airdrop/         # Airdrop related images
│   ├── BalanceDashboard/ # Balance dashboard images
│   ├── Chat/            # Chat interface images
│   ├── CircleOfTrust/   # Circle of Trust images
│   ├── ClaimPage/       # Claim page images
│   ├── Homescreen/      # Home screen images
│   ├── Language/        # Language selection images
│   ├── MenuPannel/      # Menu panel images
│   ├── MiningRate/      # Mining rate images
│   ├── Profile/         # Profile related images
│   ├── SignIn/          # Sign in images
│   ├── Windows/         # Windows interface images
│   ├── adaptive-icon.png # Adaptive app icon
│   ├── favicon.png      # Favicon
│   ├── icon.png         # App icon
│   └── splash-icon.png  # Splash screen icon
├── infrastructure/       # Infrastructure code
│   └── lambda/          # AWS Lambda functions
│       └── dailySettlement.js # Daily settlement function
├── App.tsx              # Main app component
├── index.ts             # Entry point
├── app.config.js        # Expo configuration
├── amplify.yml          # AWS Amplify configuration
├── babel.config.js      # Babel configuration
├── eas.json            # Expo Application Services configuration
├── eslint.config.js    # ESLint configuration
├── metro.config.js     # Metro bundler configuration
├── tsconfig.json       # TypeScript configuration
├── package.json        # Dependencies and scripts
├── yarn.lock           # Yarn lockfile
└── README.md           # Project documentation
```

## Cardano Integration

This app tracks user actions through mining, serving as the basis for the CO reward system thanks to Mining rate. Actions that generate rewards include:

- Clicking each time in the app.
- Walking data read from only Android and iOS devices (not available on Web)
- Online by clicking the mining rate button for the first time each day, verify the user is human by watching an advert.

Rewards are distributed in CO tokens. The app includes functionality to:

- Earn CO rewards
- Track reward and balance history
- Claim CO rewards to a Cardano wallet

## Acknowledgments

<<<<<<< HEAD
- **DynamoDB**: Data storage
- **S3**: Media storage
- **Cognito**: User authentication
- **AppSync**: GraphQL API
- **Analytics**: User action tracking

## License

GNU v3 General Public License.

## Acknowledgments

- Cardano Blockchain!
- React Native Community!
- EXPO!
=======
- Cardano Blockchain!
- React Native Community!
- EXPO!

### Required Environment Variables

To enable authentication on your Amplify deployment, you must configure the following environment variables in the Amplify Console:

1. Go to your Amplify app in the AWS Console
2. Navigate to **App settings** → **Environment variables**
3. Add the following variables:

```
APP_AWS_REGION=your-aws-region (e.g., us-east-1)
COGNITO_USER_POOL_ID=your-cognito-user-pool-id
COGNITO_CLIENT_ID=your-cognito-app-client-id  
COGNITO_IDENTITY_POOL_ID=your-cognito-identity-pool-id
APPSYNC_GRAPHQL_ENDPOINT=your-appsync-graphql-endpoint
APPSYNC_REALTIME_ENDPOINT=your-appsync-realtime-endpoint
COGNITO_DOMAIN=your-cognito-domain (optional, for OAuth)
```

>>>>>>> d9aa94fb2b158c7ead4ab00466396e2672a24f9d
