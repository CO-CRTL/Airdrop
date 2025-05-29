use aiken/hash.{Blake2b_224, Hash}
use aiken/list
use aiken/transaction.{ScriptContext, Transaction}
use aiken/transaction/credential.{VerificationKey}
use aiken/transaction/value.{Value, PolicyId, AssetName}

// AWS Signature Verification
fn verify_aws_signature(ctx: ScriptContext, aws_pkh: Hash<Blake2b_224>) -> Bool {
  // Get the transaction signature
  let tx_sig = ctx.transaction.signatures.get(aws_pkh)?
  
  // Verify the signature matches the AWS public key hash
  // This ensures the transaction was signed by the AWS service
  tx_sig != None
}

// Token Operations
fn verify_token_transfer(ctx: ScriptContext, token_name: ByteArray, amount: Int) -> Bool {
  let tx_outputs = ctx.transaction.outputs
  let expected_value = Value.new(amount, token_name)
  
  // Check if any output contains the expected token amount
  list.any(tx_outputs, fn(output) {
    output.value.contains(expected_value)
  })
}

fn verify_token_transfers(ctx: ScriptContext, token_amounts: List<(ByteArray, Int)>) -> Bool {
  list.all(token_amounts, fn(token_amount) {
    let (token_name, amount) = token_amount
    verify_token_transfer(ctx, token_name, amount)
  })
}

fn verify_co_burn(ctx: ScriptContext, amount: Int, burn_percentage: Int) -> Bool {
  let burn_amount = (amount * burn_percentage) / 100
  let tx_inputs = ctx.transaction.inputs
  
  // Verify that the specified amount of CO tokens is being burned
  list.any(tx_inputs, fn(input) {
    input.value.contains(Value.new(burn_amount, "CO"))
  })
}

fn verify_co_transfer(ctx: ScriptContext, amount: Int) -> Bool {
  let tx_outputs = ctx.transaction.outputs
  
  // Verify that the specified amount of CO tokens is being transferred
  list.any(tx_outputs, fn(output) {
    output.value.contains(Value.new(amount, "CO"))
  })
}

fn verify_service_fee(ctx: ScriptContext, fee: Int) -> Bool {
  let tx_outputs = ctx.transaction.outputs
  
  // Verify that the service fee is included in the transaction
  list.any(tx_outputs, fn(output) {
    output.value.contains(Value.new(fee, "lovelace"))
  })
}

fn verify_dispenser(ctx: ScriptContext, dispenser_pkh: Hash<Blake2b_224>) -> Bool {
  // Verify that the transaction is signed by the dispenser
  let tx_sig = ctx.transaction.signatures.get(dispenser_pkh)?
  tx_sig != None
}

// Time window verification for 02:00 UTC daily updates
fn verify_time_window(ctx: ScriptContext) -> Bool {
  let current_time = ctx.transaction.validity_range.lower_bound.bound_value?
  let window_start = get_window_start(current_time)
  let window_end = get_window_end(current_time)
  
  current_time >= window_start && current_time <= window_end
}

fn get_window_start(time: Int) -> Int {
  // Convert time to UTC and get the start of the current 02:00 UTC window
  // Implementation depends on your time handling library
  time - (time % 86400000) + 7200000 // 02:00 UTC in milliseconds
}

fn get_window_end(time: Int) -> Int {
  // Get the end of the current 02:00 UTC window
  get_window_start(time) + 86400000 // Add 24 hours
} 