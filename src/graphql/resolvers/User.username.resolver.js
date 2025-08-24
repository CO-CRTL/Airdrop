import { util } from '@aws-appsync/utils';

/**
 * Request mapping template for User.username field
 * No request processing needed for field resolvers
 */
export function request(ctx) {
  return null;
}

/**
 * Response mapping template for User.username field
 * Returns the username from the source object
 */
export function response(ctx) {
  if (ctx.error) {
    util.error(ctx.error.message, ctx.error.type);
  }
  
  // Ensure username exists and return it
  if (ctx.source && ctx.source.username) {
    return ctx.source.username;
  }
  
  // Fallback to generated username if none exists
  if (ctx.source && ctx.source.walletAddress) {
    return `Miner_${ctx.source.walletAddress.substring(5, 13)}`;
  }
  
  return 'UnknownUser';
}
