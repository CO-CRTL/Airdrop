/**
 * ErgoScript Contracts for ERGO Airdrop System
 * 
 * Handles:
 * - ERG PY token minting policy
 * - ERG CO token minting policy
 * - Queue management
 * - 24-hour window validation
 */

// ERG PY Token Minting Policy
{
  val ergoPYTokenId = fromBase64("ERG_PY_TOKEN_ID")
  val mintAmount = 1L
  
  // Validate that this is a PY mint
  val isValidPYMint = OUTPUTS.forall { out =>
    out.tokens.exists { token =>
      token._1 == ergoPYTokenId && token._2 >= mintAmount
    }
  }
  
  // Validate 24-hour window (would need oracle integration)
  val isIn24HourWindow = true // Placeholder - would check oracle
  
  // Validate transaction
  sigmaProp(isValidPYMint && isIn24HourWindow)
}

// ERG CO Token Minting Policy
{
  val ergoCOTokenId = fromBase64("ERG_CO_TOKEN_ID")
  val mintThreshold = 2000L // 2k ADA equivalent in ERG
  
  // Validate that this is a CO mint
  val isValidCOMint = OUTPUTS.forall { out =>
    out.tokens.exists { token =>
      token._1 == ergoCOTokenId && token._2 >= 1L
    }
  }
  
  // Validate minimum airdrop value (would need oracle integration)
  val meetsThreshold = true // Placeholder - would check oracle
  
  // Validate transaction
  sigmaProp(isValidCOMint && meetsThreshold)
}

// Queue Management Contract
{
  val queueBoxId = INPUTS(0).id
  val playerAddress = SELF.R4[Coll[Byte]].get
  
  // Add player to front of queue (24h active priority)
  val addToQueue = {
    val newQueueBox = OUTPUTS(0)
    val queueUpdated = newQueueBox.tokens(0)._2 == SELF.tokens(0)._2 + 1L
    
    sigmaProp(queueUpdated && newQueueBox.R4[Coll[Byte]].get == playerAddress)
  }
  
  // Remove player from queue (processed airdrop)
  val removeFromQueue = {
    val newQueueBox = OUTPUTS(0)
    val queueUpdated = newQueueBox.tokens(0)._2 == SELF.tokens(0)._2 - 1L
    
    sigmaProp(queueUpdated)
  }
  
  // Process queue (front-to-back for 24h active)
  val processQueue = {
    val firstPlayer = SELF.R4[Coll[Byte]].get
    
    // Validate player is in 24-hour window (would need oracle)
    val isIn24HourWindow = true // Placeholder
    
    // Validate this is the first player in queue
    val isFirstPlayer = INPUTS(0).R4[Coll[Byte]].get == firstPlayer
    
    sigmaProp(isIn24HourWindow && isFirstPlayer)
  }
  
  // Default validation
  sigmaProp(addToQueue || removeFromQueue || processQueue)
}

// Active Sign Contract
{
  val playerAddress = SELF.R4[Coll[Byte]].get
  val lastActiveTime = SELF.R5[Long].get
  val currentTime = CONTEXT.HEIGHT
  
  // Validate 24-hour window (2 blocks = 2 minutes on ERGO)
  // 24 hours = 1440 minutes = 720 blocks (5-minute blocks)
  val windowDuration = 720L
  val isIn24HourWindow = (currentTime - lastActiveTime) <= windowDuration
  
  // Validate secret signature
  val secretSignature = INPUTS(0).R6[Coll[Byte]].get
  val isValidSignature = true // Would validate actual signature
  
  // Validate transaction
  val isValidActiveSign = isIn24HourWindow && isValidSignature
  
  // Update last active time
  val updatedLastActive = OUTPUTS(0).R5[Long].get == currentTime
  
  // Validate ERG PY token minting
  val ergoPYTokenId = fromBase64("ERG_PY_TOKEN_ID")
  val mintAmount = 1L
  val hasPyToken = OUTPUTS.exists { out =>
    out.tokens.exists { token =>
      token._1 == ergoPYTokenId && token._2 >= mintAmount
    }
  }
  
  sigmaProp(isValidActiveSign && updatedLastActive && hasPyToken)
}

// Airdrop Distribution Contract
{
  val creatorAddress = SELF.R4[Coll[Byte]].get
  val totalValue = SELF.tokens(0)._2
  
  // Validate minimum airdrop value (2k ADA = 1 CO)
  val mintThreshold = 2000000L // 2k ADA in lovelaces (ERG equivalent)
  val meetsThreshold = totalValue >= mintThreshold
  
  // Calculate CO tokens to mint
  val coTokens = totalValue / mintThreshold
  
  // Validate ERG CO token minting
  val ergoCOTokenId = fromBase64("ERG_CO_TOKEN_ID")
  val hasCoTokens = OUTPUTS.exists { out =>
    out.tokens.exists { token =>
      token._1 == ergoCOTokenId && token._2 >= coTokens
    }
  }
  
  // Validate recipients received rewards
  val recipientsReceivedRewards = OUTPUTS.forall { out =>
    out.propositionBytes == creatorAddress || 
    out.value >= 1000000L // Minimum box value (0.001 ERG)
  }
  
  sigmaProp(meetsThreshold && hasCoTokens && recipientsReceivedRewards)
}

// ERGO ZAP Smart Contract
// Similar to Cardano ZAP - Swap half of tokenIn for tokenOut, then add liquidity
{
  val poolBoxId = INPUTS(0).id
  val tokenIn = INPUTS(0).tokens(0)._1
  val amountIn = INPUTS(0).tokens(0)._2
  val minAmountOut = SELF.R4[Long].get
  val slippage = SELF.R5[Int].get
  
  // Calculate amounts (50% swap, 50% direct liquidity)
  val swapAmount = amountIn / 2L
  val directLiquidityAmount = amountIn - swapAmount
  
  // Get quote from DEX (Ergo DEX)
  val quoteAmount = OUTPUTS(1).tokens(0)._2
  val quoteToken = OUTPUTS(1).tokens(0)._1
  
  // Validate swap output
  val isValidSwap = OUTPUTS(1).tokens.exists { token =>
    token._1 == quoteToken && token._2 >= minAmountOut
  }
  
  // Validate liquidity addition
  val isValidLiquidity = OUTPUTS(2).tokens.exists { token =>
    token._1 == tokenIn && token._2 >= directLiquidityAmount
  }
  
  // Validate slippage protection
  val slippageProtected = quoteAmount >= (minAmountOut - (minAmountOut * slippage / 100))
  
  // Validate DEX fee (Ergo DEX typically 0.3%)
  val dexFee = 3L // 0.3% in basis points
  val feeAmount = (quoteAmount * dexFee) / 10000L
  val amountAfterFee = quoteAmount - feeAmount
  
  // Validate transaction
  sigmaProp(isValidSwap && isValidLiquidity && slippageProtected && amountAfterFee >= minAmountOut)
}
