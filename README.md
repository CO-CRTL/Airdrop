# Cardano Online

A cross-platform mobile and web application that rewards verified human activity with CO tokens on Cardano.

## 🚀 Key Features

- **OAuth Magic Wallets**: Sign in with Google/Discord + 4-digit PIN for instant Cardano wallet creation
- **MetaMask Integration**: MetaMask with Cardano Wallet Snap for native Cardano addresses
- **Daily Mining**: Click mine once daily, verify humanity via ads, earn CO tokens
- **Multi-Platform Support**: Hardware, Mobile and Web wallets supported
- **Real-time Chat**: Groups, announcements, and community features
- **Activity Rewards**: Earn CO for being actively connected
- **Cardano Integration**: Direct settlement on Cardano blockchain
- **AWS Amplify Backend**: Secure authentication and data management

## 🛠 Tech Stack

- **Frontend**: React Native, TypeScript, Expo
- **Backend**: AWS Amplify Gen 2, GraphQL
- **Blockchain**: Cardano (Harmonic Labs plu-ts)
- **Authentication**: AWS Cognito + OAuth (Google/Apple)
- **Database**: AWS DynamoDB
- **Storage**: AWS S3
- **Deployment**: AWS Amplify Hosting
- **Settlement**: Blockfrost
- **Market Data**: Dex Hunter, Taptools, CoinGeko

### Prerequisites

- **Node.js 18+** (recommended)
- **Bun** Speed
- **Npm** ampx sandbox
- **Expo CLI**: `npm install -g @expo/cli`
- **AWS Account** with Amplify access
- **Google/Apple Developer Accounts** (for OAuth)


. Install dependencies:
```bash
bun install
```

. Set up AWS Amplify:
```bash
npx create amplify@latest
npx ampx sandbox
npx ampx generate graphql-client-code
npx ampx generate forms
npx ampx generate outputs
```

### Running the App``

#### WEB
```bash
bunx expo start
```

#### Android
```bash
# Web build
bun run build:web

# Mobile builds (EAS)
bun run build:ios
bun run build:android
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

## 🔐 OAuth Magic Wallets

**Revolutionary wallet creation** - Users can instantly create Cardano wallets by signing in with Google or Apple:

- **Magic Password System** - 4-digit PIN required for all transactions and login
- **No seed phrases** - OAuth accounts generate secure Cardano wallets
- **Instant onboarding** - OAuth + PIN = instant wallet access
- **Secure backup** - Wallet credentials tied to OAuth account
- **Cross-platform** - Works on web, iOS, and Android
- **Cardano-compatible** - Full CIP-1852 derivation support
- **PIN Security** - PBKDF2 encryption with 100,000 iterations

## 💎 Cardano Integration

**CO Token Rewards System** - Earn CO tokens through verified human activity:

- **Daily Mining**: Click mine once daily for ad verification
- **Activity Tracking**: Earn Base x Boosters x Bonuses after verification. 
- **Real-time Settlement**: CO tokens settled on Cardano blockchain
- **Wallet Integration**: Connect existing Cardano wallets or use OAuth magic wallets
- **Transaction History**: View all CO transactions on-chain

**Supported Wallets**:
- OAuth Magic Wallets (Google/Discord)
- MetaMask with Cardano Wallet Snap
- Vespr, Begin, Eternl, Tokeo, Yoroi

## 🔒 Security Features

### OAuth Magic Wallet Security
- **Magic Password PIN**: 4-digit PIN required for all transactions
- **BIP-39 Mnemonics**: 24-word seed phrases generated from OAuth entropy
- **CIP-1852 Derivation**: Cardano-compatible key derivation paths
- **PIN Encryption**: PBKDF2 with 100,000 iterations and random salt
- **Secure Storage**: Encrypted credentials in Expo SecureStore
- **No Cloud Storage**: Private keys and PINs never leave the device
- **OAuth Backup**: Wallet recovery through OAuth account
- **Lockout Protection**: 5-minute lockout after 5 failed PIN attempts

### Backend Security
- **AWS Cognito**: JWT token validation and user management
- **OAuth Integration**: Google/Apple OAuth 2.0 with proper scopes
- **IAM Roles**: Fine-grained access control
- **Encryption**: Data encrypted in transit and at rest
- **Amplify Gen 2**: Latest AWS security best practices

- **Epoch**: Resets Chats, 

## 🚨 Current Status

**Development Phase**: Active development with OAuth wallet integration
- ✅ OAuth Magic Wallet system implemented
- ✅ Cardano wallet generation (BIP-39 + CIP-1852)
- ✅ AWS Amplify Gen 2 backend
- 🔄 TypeScript errors being resolved (176 → 0)
- 🔄 Apple OAuth configuration in progress
- 🔄 Domain activation pending (Route 53)

## 🛠 Troubleshooting

### TypeScript Errors
```bash
# Check TypeScript errors
bunx tsc --noEmit

# Fix common issues
bunx tsc --noEmit --skipLibCheck
```

### OAuth Setup Issues
1. **Google OAuth**: Ensure `WEB_CLIENT_ID`, `GOOGLE_CLIENT_ID`, `IOS_CLIENT_ID` are set
2. **Apple OAuth**: Configure `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`
3. **Amplify Secrets**: Run `npx ampx sandbox secret set` for each OAuth credential

### Build Issues
```bash
# Clear caches
bun install --force
npx expo install --fix

# Regenerate Amplify
npx ampx generate
```

## 📚 Documentation

- [OAuth Wallet Implementation](./docs/OAUTH_WALLET_IMPLEMENTATION.md)
- [Mining System Guide](./docs/MINE_BUTTON_AND_ENV_SETUP.md)
- [Security Fixes](./docs/SECURITY_FIXES.md)
- [Fee System Guide](./docs/UPDATED_FEE_SYSTEM_GUIDE.md)

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Cardano Foundation** - Blockchain infrastructure
- **Harmonic Labs** - plu-ts Cardano library
- **React Native Community** - Cross-platform framework
- **Expo Platform** - Development tools
- **AWS Amplify** - Backend-as-a-Service
- **Google/Apple** - OAuth authentication

---

© 2025 Cardano Online (COHW). All rights reserved.