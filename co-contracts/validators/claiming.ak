use aiken/hash.{Blake2b_224, Hash}
use aiken/list
use aiken/transaction.{ScriptContext}
use aiken/transaction/credential.{VerificationKey}
use ../lib/helpers

type ClaimParams {
  service_fee: Int,        // 1 ADA service fee
  burn_percentage: Int,    // 50% burn rate
  deployment_time: Int,    // Contract deployment time
  unlock_period: Int,      // 365 days in milliseconds
}

type ClaimOption {
  TokensOnly
  TokensAndCO
}

type ClaimAction {
  Claim {
    option: ClaimOption,
    co_amount: Int,
    token_amounts: List<(ByteArray, Int)>
  }
}

validator(params: ClaimParams) {
  fn claiming(datum: Datum, redeemer: ClaimAction, ctx: ScriptContext) -> Bool {
    when redeemer is {
      Claim { option, co_amount, token_amounts } -> {
        // Verify service fee
        verify_service_fee(ctx, params.service_fee) &&
        
        when option is {
          TokensOnly -> {
            // Verify CO burn
            verify_co_burn(ctx, co_amount, params.burn_percentage) &&
            // Verify token transfers
            verify_token_transfers(ctx, token_amounts)
          }
          
          TokensAndCO -> {
            // Check if global unlock period has passed
            let current_time = ctx.transaction.validity_range.lower_bound.bound_value?
            current_time >= (params.deployment_time + params.unlock_period) &&
            // Verify CO burn
            verify_co_burn(ctx, co_amount, params.burn_percentage) &&
            // Verify all token transfers including CO
            verify_token_transfers(ctx, token_amounts) &&
            verify_co_transfer(ctx, co_amount)
          }
        }
      }
    }
  }
} 