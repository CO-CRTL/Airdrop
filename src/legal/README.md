# Legal Documents - Cardano Online

This directory contains the legal documents for the Cardano Online application.

## Documents

- **[Privacy Policy](./PrivacyPolicy.md)** - Describes how we collect, use, and protect user information
- **[Terms of Service](./TermsOfService.md)** - Governs the use of our application and services

## Implementation Notes

These documents should be:

1. **Displayed during onboarding** - Users should review and accept both documents when creating accounts or connecting wallets
2. **Accessible in-app** - Provide easy access through settings or help sections
3. **Referenced in UI** - Include links in wallet connection screens and account creation flows
4. **Updated as needed** - Review and update when adding new features or changing data practices

## Integration with App

### SignIn/SignUp Screens
- Add checkboxes for accepting Terms of Service and Privacy Policy
- Require acceptance before allowing account creation or wallet connection
- Provide modal or web view access to full document text

### Settings Screen
- Include "Legal" section with links to both documents
- Display current version dates
- Allow users to review documents at any time

### Wallet Connection
- Show privacy notice about wallet data collection
- Confirm user understanding of blockchain transaction transparency
- Link to relevant sections of Privacy Policy

## Customization Required

Before deploying these documents, update the following placeholders:

- **Contact email addresses** - Replace example emails with actual support contacts
- **Jurisdiction information** - Update governing law and dispute resolution sections
- **Company information** - Add proper legal entity name and address
- **Effective dates** - Set actual implementation dates

## Legal Review

These documents are templates based on industry best practices and the Snek.fun examples provided. Before implementation:

1. Have legal counsel review all documents
2. Ensure compliance with applicable laws in your jurisdiction
3. Verify alignment with your actual data practices
4. Update regularly as your service evolves
