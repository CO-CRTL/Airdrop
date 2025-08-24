import { util } from '@aws-appsync/utils';

/**
 * Request mapping template for User.id field
 * No request processing needed for field resolvers
 */
export function request(ctx) {
  return null;
}

/**
 * Response mapping template for User.id field
 * Returns the ID from the source object
 */
export function response(ctx) {
  if (ctx.error) {
    util.error(ctx.error.message, ctx.error.type);
  }
  
  // Ensure ID exists and return it
  if (ctx.source && ctx.source.id) {
    return ctx.source.id;
  }
  
  // Generate ID if none exists (fallback)
  if (ctx.source && ctx.source.walletAddress) {
    return `user_${util.time.nowISO8601()}_${ctx.source.walletAddress.substring(5, 13)}`;
  }
  
  // Last resort fallback
  return `user_${util.time.nowISO8601()}_${util.autoId()}`;
}
