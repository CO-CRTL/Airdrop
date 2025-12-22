# COHW - Community Open Hardware Wallet

## 🌟 Public Repository - Open for Collaboration

This repository is **public and open for collaboration**. We welcome contributions from developers, designers, and community members who want to help build the future of decentralized wallets and blockchain infrastructure.

## 🎯 Main Goals

- **Let everyone code and collaborate** - Open development process with community involvement
- **Unified but flexible** - Ensure everyone is as unified as possible while allowing experiments for innovation
- **Fork-friendly** - People can fork and start their own site whenever they want

## 🔄 Repository Sync & Voting System

We use a **community-led voting system** for repository changes:

- **50%+ approval for 7 days** - Changes require 50%+ community approval maintained for 7 days before being committed to the main repo
- **Multiple repos support** - When you vote to push changes, it updates all connected repositories
- **Fork anytime** - Anyone can fork the repository and start their own site at any time
- **Experimentation encouraged** - While we aim for unity, we support experimentation and innovation

### How It Works

1. Propose changes via the voting system
2. Community votes using PY tokens (50%+ required)
3. If approved for 7 consecutive days, changes sync to all repos
4. You can always fork and go your own way if you prefer

## 🛠️ Development Setup

### Prerequisites

- Node.js 18+
- React Native / Expo CLI
- Git

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd COHW

# Install dependencies
npm install

# Start development server
npm start
```

## 📁 Repository Structure

```
COHW/
├── src/
│   ├── components/      # React components
│   ├── services/        # Business logic services
│   ├── screens/         # Screen components
│   └── context/         # React context providers
├── docs/               # Documentation
└── README.md           # This file
```

## 🤝 Contributing

We welcome contributions! Here's how you can help:

1. **Fork the repository** - Create your own fork
2. **Create a branch** - Work on your feature or fix
3. **Submit a proposal** - Use the voting system to propose changes
4. **Get community approval** - Wait for 50%+ approval for 7 days
5. **Changes sync automatically** - Once approved, changes sync to all repos

### Contribution Guidelines

- Follow existing code style and conventions
- Write clear commit messages
- Add tests for new features
- Update documentation as needed
- Be respectful and collaborative

## 🔗 Related Repositories

This project is part of a larger ecosystem. Multiple repositories work together:

- **Main Repository** - This repo (COHW)
- **Iagon Integration** - Decentralized cloud services
- **Developer Tools** - Additional development resources
- Harmonic, https://www.harmoniclabs.tech/
- EXPO, https://docs.expo.dev/
- Cardano, https://developers.cardano.org/
- ERG, https://docs.ergoplatform.com/
- Iagon, https://docs.iagon.com/
- Cursor ai, https://cursor.com/
- Discord, https://discord.com/developers/docs/intro
- Claude, https://Claude.ai/
- IOHK, https://iohk.io/
- adahandle, https://handle.me/ 
- Minswap, https://docs.minswap.org/

- Snekx
- Snek.fun
- Snek.com
- Taptools




All repos can be accessed and managed from the Developer page in the app.

## 📝 License

[Add your license here]

## 💬 Community

- **Discord**: [Add Discord link]
- **GitHub Discussions**: [Add GitHub Discussions link]
- **Twitter**: [Add Twitter link]

## 🙏 Acknowledgments

Thank you to all contributors and community members who help make this project possible!

---

**Remember**: This is a public, open-source project. Fork it, experiment, and contribute back when you're ready. We're all building the future together! 🚀








EXPO - (SEPERATE GITHU)

## 🎁 Contributing to Expo

This project contributes **OAuth Wallet Connector** packages to the Expo ecosystem:

### Published Packages

- **`expo-oauth-wallet-connector`** - Connect any OAuth provider to wallet creation
  - [npm](https://www.npmjs.com/package/expo-oauth-wallet-connector)
  - [Expo Docs](https://docs.expo.dev/versions/latest/sdk/oauth-wallet-connector/)
  - [GitHub](https://github.com/expo/expo/tree/main/packages/expo-oauth-wallet-connector)

### Features

- 🔐 OAuth-to-Wallet: Create wallets from Google, Discord, GitHub, Apple, etc.
- 🔒 Secure: Uses `expo-secure-store` and `expo-crypto` for key management
- 🌐 Multi-Provider: Supports 50+ OAuth providers
- 📱 Cross-Platform: Works on iOS, Android, and Web
- 🎯 Cardano Ready: Generates CIP-30 compatible wallets

### Installation

npx expo install expo-oauth-wallet-connector### Usage
ript
import { OAuthWalletConnector } from 'expo-oauth-wallet-connector';

const connector = OAuthWalletConnector.getInstance();
const result = await connector.connectOAuthToWallet('google', userId, pin);## 🔗 Expo Ecosystem

Built with and for:
- [Expo SDK 54+](https://docs.expo.dev/)
- [Expo Secure Store](https://docs.expo.dev/versions/latest/sdk/securestore/)
- [Expo Crypto](https://docs.expo.dev/versions/latest/sdk/crypto/)
- [Expo Web Browser](https://docs.expo.dev/versions/latest/sdk/webbrowser/)


expo-oauth-wallet-connector/
├── src/
│   ├── OAuthWalletConnector.ts    # Main connector service
│   ├── OnboarderService.ts         # Wallet creation from OAuth
│   ├── OAuthService.ts             # OAuth provider integrations
│   └── types.ts                    # TypeScript interfaces
├── package.json
├── README.md
├── LICENSE
└── expo-module.config.json
