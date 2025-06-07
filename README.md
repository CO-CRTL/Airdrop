# Cardano Online

A cross-platform mobile and web application for logging in and watching an advert with social features to be rewarded in Cardano token rewards system.

## Features

- **Mining**: Click mine once a day and verify you're human by watching an advert.
- **Chat features**: Chat, make groups and create announcements.
- **User Activity Tracking**: Earn CO tokens for being Online, Clicking and Walking.
- **Cardano Rewards**: Connect your Cardano wallet and claim CO.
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
- DynamoDB
- Cognito User Pool
- S3 Bucket
- AppSync API
- GraphQL
- Pinpoint Project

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
CardanoOnline/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── Button/         # Button components
│   │   ├── Card/          # Card components
│   │   └── common/        # Common UI elements
│   ├── screens/            # Screen components
│   │   ├── auth/          # Authentication screens
│   │   ├── mining/        # Mining related screens
│   │   ├── wallet/        # Wallet management screens
│   │   └── profile/       # User profile screens
│   ├── navigation/         # Navigation configuration
│   │   ├── types.ts       # Navigation type definitions
│   │   └── index.tsx      # Navigation setup
│   ├── context/           # React Context providers
│   │   └── AWSAuthContext.tsx  # AWS Authentication context
│   ├── services/          # API and external services
│   │   ├── AWSAuthService.ts   # AWS Authentication service
│   │   ├── DynamoDBService.ts  # DynamoDB operations
│   │   └── AppSyncService.ts   # GraphQL operations
│   ├── hooks/             # Custom React hooks
│   ├── utils/             # Utility functions
│   ├── graphql/           # GraphQL operations
│   │   ├── queries/      # GraphQL queries
│   │   ├── mutations/    # GraphQL mutations
│   │   └── subscriptions/# GraphQL subscriptions
│   └── types/            # TypeScript type definitions
├── assets/               # Static assets
│   ├── images/          # Image assets
│   └── icons/           # Icon assets
├── App.tsx              # Main app component
├── app.config.js        # Expo configuration
├── aws-config.ts        # AWS service configuration
└── package.json         # Dependencies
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

## AWS Configuration

- **DynamoDB**: Data storage
- **S3**: Media storage
- **Cognito**: User authentication
- **AppSync**: GraphQL API
- **Analytics**: User action tracking

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

GNU v3 General Public License.

## Acknowledgments

- Cardano Blockchain!
- React Native Community!
- EXPO!
