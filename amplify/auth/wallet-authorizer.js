const crypto = require('crypto');

// Simple JWT-like token generation (for demo - use proper JWT library in production)
function generateToken(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  
  // In production, use proper JWT signing
  const signature = crypto.createHmac('sha256', process.env.JWT_SECRET || 'your-secret-key')
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64url');
  
  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

exports.handler = async (event) => {
  console.log('Wallet authorizer called:', JSON.stringify(event, null, 2));
  
  try {
    // Extract authorization header
    const authHeader = event.headers?.authorization || event.headers?.Authorization;
    
    if (!authHeader) {
      throw new Error('No authorization header');
    }
    
    // Remove 'Bearer ' prefix if present
    const token = authHeader.replace('Bearer ', '');
    
    // For now, accept any token (in production, validate the JWT)
    // This is where you'd validate the wallet signature
    
    // Generate user context for AppSync
    const user = {
      sub: 'wallet-user', // User ID
      walletAddress: 'addr1q9nxf2m20d3jww4ctr26amxpclkgjfv2742vv829t9e4zdx3hlgsg0k3p2h07vh68wflqwgxg78naf5p7vrteumy6tjqg56dwv', // Example address
      username: 'WalletUser',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24), // 24 hours
    };
    
    return {
      isAuthorized: true,
      resolverContext: {
        user: JSON.stringify(user),
      },
      deniedFields: [],
      ttlOverride: 3600, // 1 hour cache
    };
    
  } catch (error) {
    console.error('Authorization failed:', error);
    
    return {
      isAuthorized: false,
      resolverContext: {},
      deniedFields: [],
      ttlOverride: 0,
    };
  }
};
