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

### Installation

1. Clone the repository:
```bash
git clone https://github.com/CO-crtl/COHW.git
```

2. Install dependencies:
```bash
npm install
```

3. Set up AWS Amplify:
```bash
npx create amplify@latest
npx ampx sandbox
ampx generate graphql-client-code
ampx generate forms
ampx generate outputs
```

### Running the App

#### Web
```bash
npx expo start --web
```

#### iOS
```bash
npx expo start --ios
```

#### Android
```bash
npx expo start --android
```

## Project Structure

```
COHW/
├── src/
│   ├── components/          # Reusable UI components
│   ├── screens/            # Screen components
│   ├── navigation/         # Navigation configuration
│   ├── context/           # React Context providers
│   ├── services/          # API and external services
│   ├── graphql/           # GraphQL operations
│   ├── types/            # TypeScript type definitions
│   ├── utils/            # Utility functions
│   └── aws-config.ts     # AWS service configuration
├── assets/               # Static assets
├── infrastructure/       # Infrastructure code
├── privacy-policy.md     # Privacy Policy
├── terms-of-service.md   # Terms of Service
└── [config files]        # Various configuration files
```

## Cardano Integration

Cardano Online tracks user actions through mining, serving as the basis for the CO reward system. Actions that generate rewards include:

- **Clicking**: Earn rewards for each click in the app
- **Walking**: Earn rewards based on step count (mobile devices only)
- **Daily Verification**: Watch an advertisement to verify human activity and unlock daily mining

Rewards are distributed in CO tokens on the Cardano blockchain. The app includes functionality to:

- Earn CO tokens through daily activities
- Track reward history and current balance
- Claim CO tokens to a connected Cardano wallet
- View transaction history on the blockchain

## Security Features

### Client-Side Security
- Cognito authentication with secure token management
- No private keys or seed phrases ever stored
- Secure wallet connection protocols

### Backend Security
- JWT token validation
- AWS IAM role-based access control
- Encrypted data in transit and at rest

### Data Protection
- Regular security audits and monitoring
- Multi-factor authentication for sensitive operations
- Strict access controls and data segregation

## Legal Documents

The application includes comprehensive legal documentation:

- **[Privacy Policy](./privacy-policy.md)**: Details on data collection, usage, and protection
- **[Terms of Service](./terms-of-service.md)**: User agreements, rights, and responsibilities

## Cloudflare Deployment

The app is configured to work with Cloudflare for web hosting:

1. Set up your domain in Cloudflare
2. Install Wrangler CLI:
```bash
npm run setup:cloudflare
```
3. Configure your domain and deploy:
```bash
npm run deploy:cloudflare
```

## Acknowledgments

- Cardano Blockchain
- React Native Community
- Expo Platform
- AWS Services
- Cloudflare

---

© 2025 Cardano Online. All rights reserved.