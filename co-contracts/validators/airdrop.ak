use aiken/hash.{Blake2b_224, Hash}
use aiken/list
use aiken/transaction.{ScriptContext}
use aiken/transaction/credential.{VerificationKey}
use ../lib/helpers

type AirdropParams {
  min_ada_value: Int,      // 50 ADA minimum
  service_fee: Int,        // 1 ADA service fee
  aws_pkh: Hash<Blake2b_224>,  // AWS service public key hash
}

type AirdropDatum {
  token_name: ByteArray,
  total_amount: Int,
  start_time: Int,         // Window start (02:00 UTC)
  end_time: Int,           // Window end (next 02:00 UTC)
  claimed: Bool,
}

type ClaimAction {
  Claim { 
    user_co_balance: Int,
    total_co_supply: Int,
    member_count: Int,
  }
}

validator(params: AirdropParams) {
  fn airdrop(datum: AirdropDatum, redeemer: ClaimAction, ctx: ScriptContext) -> Bool {
    when redeemer is {
      Claim { user_co_balance, total_co_supply, member_count } -> {
        // Verify AWS signature for balance and member count
        verify_aws_signature(ctx, params.aws_pkh) &&
        // Check minimum 7 members
        member_count >= 7 &&
        // Calculate user's share based on CO balance
        let share = (user_co_balance * datum.total_amount) / total_co_supply
        // Verify service fee is paid
        verify_service_fee(ctx, params.service_fee) &&
        // Ensure proper token distribution
        verify_token_transfer(ctx, datum.token_name, share) &&
        // Verify time window for 02:00 UTC updates
        verify_time_window(ctx)
      }
    }
  }
} 