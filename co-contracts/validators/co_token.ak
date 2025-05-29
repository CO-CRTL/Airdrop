use aiken/hash.{Blake2b_224, Hash}
use aiken/list
use aiken/transaction.{ScriptContext}
use aiken/transaction/credential.{VerificationKey}
use aiken/interval.{Finite}
use ../lib/helpers

type Action {
  Mint { amount: Int }
  Burn { amount: Int }
  Transfer { amount: Int, to: VerificationKey }
}

type Datum {
  deployment_time: Int
  locked_until: Int // 365 days from deployment
}

type DeploymentParams {
  dispenser_pkh: Hash<Blake2b_224>
}

validator(deployment_params: DeploymentParams) {
  fn co_token(datum: Datum, redeemer: Action, ctx: ScriptContext) -> Bool {
    let current_time = 
      ctx.transaction.validity_range.lower_bound.bound_value?

    when redeemer is {
      Mint { amount } -> {
        // Minting can only be done by authorized dispenser
        verify_dispenser(ctx, deployment_params.dispenser_pkh) && 
        amount > 0 &&
        verify_time_window(ctx)  // Only allow minting during update window
      }
      
      Burn { amount } -> {
        // Burning is allowed anytime for claiming mechanism
        amount > 0
      }
      
      Transfer { amount, to } -> {
        // Transfers only allowed after global unlock period
        current_time >= datum.locked_until && 
        amount > 0 &&
        verify_co_transfer(ctx, amount)
      }
    }
  }
} 