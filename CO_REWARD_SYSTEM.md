# CO Reward System Documentation

## Overview

CO (Circle of Opportunity) is a utility token index that represents network contribution within the platform. It functions as a point system that determines a user's allocation of Cardano and Native Assets (CNAs) airdrops. The CO reward system is designed to incentivize daily engagement, physical activity, and social interaction.

## Core Concepts

- **CO Token**: An unlimited supply token generated based on daily user activity and mining rates
- **Daily Window**: Mining periods that reset at 02:00 UTC every day
- **Airdrop Allocation**: Determined by a user's share of the total CO supply
- **Claiming**: Users can claim airdrops by burning 50% of their CO balance
- **Verification**: Users must verify by watching an advertisement to receive CO rewards

## Reward Formula

A user's CO per window is determined with the following formula:

```
Base Rate × Booster × Bonus = CO/window
```

### Base Rate Components

1. **Online (10 CO)**
   - Fixed rate of 10 CO for being verified online
   - Requires watching an advertisement to verify

2. **Walking (0.1 CO per 1000 steps)**
   - Physical steps tracked by the device
   - Each 1000 steps accounts for 0.1 CO
   - Not available on desktop versions

3. **Clicking (0.01 CO per 1000 clicks)**
   - Manual clicks registered per progress bar (1000 clicks)
   - Capped at 1 Click Per Second (CPS)
   - Designed for casual gameplay and to deter malicious actors

### Booster Components

1. **Online (1.0)**
   - Base multiplier when verified

2. **Circle of Trust (up to 1.0)**
   - 0.142857142857 per member, up to 7 members
   - Requires 7 members online each window to receive CNA airdrops
   - Total boost: 7 × 0.142857142857 = 1.0

3. **Connect (1.0)**
   - Boost for confirming an on-chain connection each epoch
   - Fuels the Cardano treasury

### Bonus Components

1. **Online (100%)**
   - Base percentage when verified

2. **Bonds (up to 100%)**
   - 1% bonus per bond that is online
   - Maximum 100% bonus with 100 bonds online
   - Bonds are the platform's friends list

3. **Streak (up to 100%)**
   - 1% increase per consecutive window online
   - Lost if streak is broken

## Airdrop Allocation

The user's share of an airdrop is calculated as:

```
UserCOBalance/TotalCO = UserAirdrop/Window
```

- Minimum airdrop quantity: 50 ADA per window
- Value is registered at the time of airdrop
- Anyone can create airdrops (DAOs, Community members, Founders, Projects)

## Claiming Process

1. User initiates a claim through the dispenser
2. 50% of the user's total CO balance is burned
3. User sends a specific ADA amount (~3 ADA) to verify their wallet
   - Transaction fee: 1 ADA
   - Random verification amount: 0.1-0.2 ADA
   - EUTXO requirement: ~2 ADA
4. Claimed tokens are sent to the user's wallet

## Verification System

The platform uses an advertisement verification system to:
- Ensure users are real humans
- Generate revenue from malicious actors
- Create a sustainable ecosystem

## Daily Reset

- Mining windows reset at 02:00 UTC daily
- At reset time:
  1. Previous day's mining sessions are settled on Cardano
  2. Streaks are updated (incremented for active users, reset for inactive)
  3. Global statistics are updated

## Circle of Trust Requirement

- Users must have at least 7 members in their Circle of Trust online during a window to qualify for CNA airdrops
- This creates a network effect and encourages social interaction

## Implementation Services

The CO reward system is implemented through several services:

1. **RewardCalculationService**: Implements the CO formula
2. **CardanoSettlementService**: Handles daily settlement on Cardano
3. **DispenserService**: Manages the claiming process and CO burning
4. **CircleOfTrustService**: Verifies the 7-member requirement
5. **DailyResetService**: Handles the 02:00 UTC reset

## Technical Implementation

The system uses `@harmoniclabs/plu-ts` for TypeScript smart contract development on Cardano. This provides:
- Type-safe smart contract development
- Integration with the Cardano blockchain
- Support for native assets and tokens
- Transaction building capabilities

## Security Considerations

- Field-level authorization ensures only owners can access their records
- Owner fields are properly secured to prevent reassignment
- Verification through advertisements prevents abuse
- Rate limiting (1 CPS) prevents click farming
