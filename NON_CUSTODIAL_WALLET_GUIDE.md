# Non-Custodial Wallet Integration Guide

Your app now supports secure, non-custodial wallets where private keys are encrypted client-side and never leave the user's device.

## 🔐 Security Features

- **Client-side encryption**: Private keys encrypted with user passphrase using AES-GCM
- **Secure storage**: Encrypted data stored in device's secure storage (expo-secure-store)
- **Server-side safety**: Only public addresses stored on server for rewards
- **No key exposure**: Private keys never transmitted to your servers

## 🚀 How to Use

### 1. Create Non-Custodial Wallet

```typescript
import AuthenticationService from './src/services/AuthenticationService';
import PassphraseModal from './src/components/PassphraseModal';

// In your signup flow
const authService = AuthenticationService.getInstance();

const handleCreateWallet = async (passphrase: string) => {
  const result = await authService.createNonCustodialWallet(userId, passphrase);
  
  if (result.success) {
    console.log('Wallet created:', result.wallet?.publicAddress);
    // Show backup instructions to user
  }
};
```

### 2. Access Wallet for Transactions

```typescript
import WalletGenerationService from './src/services/WalletGenerationService';

const walletService = WalletGenerationService.getInstance();

// Recover wallet for signing transactions
const credentials = await walletService.recoverEncryptedWallet(userId, passphrase);

if (credentials) {
  // Use credentials.privateKey for signing
  // Use credentials.address for display
  // Never log or store the private key
}
```

### 3. Show Passphrase Modal

```typescript
import PassphraseModal from './src/components/PassphraseModal';

const [showPassphraseModal, setShowPassphraseModal] = useState(false);

<PassphraseModal
  visible={showPassphraseModal}
  onConfirm={handleCreateWallet}
  onCancel={() => setShowPassphraseModal(false)}
  title="Create Secure Wallet"
  description="Your wallet will be encrypted and stored securely on your device."
/>
```

## 🔄 Integration with Rewards

Your existing rewards system works unchanged:

1. **User signs up** → Non-custodial wallet created
2. **Public address saved** → Server stores `userId` ↔ `publicAddress`
3. **Rewards calculated** → Uses public address for attribution
4. **Settlement** → Pays to public address (user controls private key)

## 📱 User Experience Flow

1. **Sign Up**: User creates account (email/OAuth)
2. **Wallet Creation**: Passphrase modal appears
3. **Backup Instructions**: User writes down seed phrase
4. **Secure Storage**: Wallet encrypted and stored locally
5. **Normal Usage**: User can transact, earn rewards, etc.

## 🛡️ Security Best Practices

- **Passphrase strength**: Enforced client-side validation
- **Biometric auth**: SecureStore requires device authentication
- **No server keys**: Private keys never leave the device
- **Backup warnings**: Clear instructions for seed phrase storage

## 🔧 Technical Details

### Encryption
- **Algorithm**: AES-GCM 256-bit
- **Key derivation**: PBKDF2 with 100,000 iterations
- **Salt**: 32 random bytes per wallet
- **IV**: 12 random bytes per encryption

### Storage
- **Local**: expo-secure-store with biometric authentication
- **Server**: Only public address and wallet ID
- **Backup**: Optional encrypted blob (still unreadable by server)

## 🚨 Important Notes

- **Seed phrase backup**: Users MUST write down their 15-word mnemonic
- **Passphrase recovery**: No way to recover if passphrase is forgotten
- **Device loss**: Only recoverable with seed phrase + passphrase
- **Server compromise**: Private keys remain safe (never stored)

## 📋 Next Steps

1. **Integrate into AuthScreen**: Add passphrase modal to signup flow
2. **Add backup UI**: Show seed phrase to user during wallet creation
3. **Transaction signing**: Use recovered credentials for on-chain operations
4. **Recovery flow**: Allow users to restore from seed phrase

Your rewards system continues to work exactly as before, but now with maximum security for user funds!
