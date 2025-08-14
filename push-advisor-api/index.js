/**
 * Push Decision API with FusionAuth OAuth Integration
 *
 * - Run "npm run dev" in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run "npm run deploy" to publish your worker
 *
 * FusionAuth Application Configuration:
 * 1. Create a new application in FusionAuth admin interface
 * 2. Set the redirect URLs to include your API endpoints
 * 3. Update the FUSIONAUTH_CONFIG below with your application credentials
 */

// FusionAuth Application Configuration
const FUSIONAUTH_CONFIG = {
  url: 'https://fusionauth.ritza.co', // Your FusionAuth instance URL
  clientId: '36ee0b1b-04d7-436d-9ec8-320cfa8b8319', // Your application client ID
  clientSecret: 'nbgW4rSI2ZoFAGps9Dks3XU769YRnqTWF1egwJsbGlk', // Your application client secret
  tenantId: null, // Optional: Your tenant ID if using multi-tenant setup
  applicationName: 'Push Advisor API'
};

const openApiSpec = {
  openapi: "3.0.0",
  info: {
    title: "Push Decision API",
    description: "A simple API to help decide when it's appropriate to push code",
    version: "1.0.0"
  },
  servers: [
    {
      url: "https://gram-oauth.abdulbaaridavids04.workers.dev",
      description: "Production server"
    }
  ],
  paths: {
        "/can-i-push-to-prod": {
    get: {
      summary: "Check if it's safe to push to production",
      description: "Returns yes for Monday-Thursday, no for Friday-Sunday",
        responses: {
          "200": {
            description: "Successful response",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    answer: {
                      type: "string",
                      enum: ["yes", "no"]
                    },
                    reason: {
                      type: "string"
                    },
                    day: {
                      type: "string"
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/vibe-check": {
      get: {
        summary: "Random vibe check for pushing to GitHub",
        description: "Returns a random yes/no answer for whether it's appropriate to push right now",
        responses: {
          "200": {
            description: "Successful response",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    answer: {
                      type: "string",
                      enum: ["yes", "no"]
                    },
                    vibe: {
                      type: "string"
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/index": {
      get: {
        summary: "API index",
        description: "Returns information about all available endpoints",
        responses: {
          "200": {
            description: "Successful response",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    message: {
                      type: "string"
                    },
                    endpoints: {
                      type: "object"
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/openapi.json": {
      get: {
        summary: "OpenAPI specification",
        description: "Returns the OpenAPI specification for this API",
        responses: {
          "200": {
            description: "OpenAPI specification",
            content: {
              "application/json": {
                schema: {
                  type: "object"
                }
              }
            }
          }
        }
      }
    },
    "/deploy-history": {
      get: {
        summary: "Get deployment history (Protected)",
        description: "Returns deployment history for the authenticated user. Requires valid OAuth token.",
        security: [
          {
            "oauth2": ["api:read"]
          }
        ],
        responses: {
          "200": {
            description: "Successful response with deployment history",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    deployments: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          id: { type: "string" },
                          timestamp: { type: "string" },
                          environment: { type: "string" },
                          status: { type: "string" },
                          user: { type: "string" }
                        }
                      }
                    },
                    total: { type: "number" },
                    authenticated_user: { type: "string" }
                  }
                }
              }
            }
          },
          "401": {
            description: "Authentication required",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    error: { type: "string" },
                    message: { type: "string" }
                  }
                }
              }
            }
          },
          "403": {
            description: "Insufficient permissions",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    error: { type: "string" },
                    message: { type: "string" }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
};

const vibes = [
  "The stars are aligned ✨",
  "Mercury is in retrograde, maybe not 🪐",
  "The code gods smile upon you 😊",
  "Your git history looks chaotic 🌪️",
  "Perfect timing! 🎯",
  "The servers are feeling moody 😤",
  "Deploy with confidence! 💪",
  "Maybe wait for coffee first ☕",
  "The CI/CD pipeline whispers 'yes' 🤖",
  "Your tests are crying 😢"
];

// OAuth token validation middleware
async function validateOAuthToken(request) {
  const authHeader = request.headers.get('Authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { valid: false, error: 'Missing or invalid authorization header' };
  }

  const token = authHeader.substring(7); // Remove 'Bearer ' prefix
  
  if (!token) {
    return { valid: false, error: 'No token provided' };
  }

  try {
    // Check if it's a demo token first
    if (token.startsWith('demo_token_')) {
      // Demo token validation (for testing)
      return {
        valid: true,
        scopes: ['api:read', 'api:write'],
        userId: 'demo-user-' + token.split('_')[2]
      };
    }

    // Validate token against FusionAuth introspection endpoint
    const response = await fetch(`${FUSIONAUTH_CONFIG.url}/oauth2/introspect`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${btoa(`${FUSIONAUTH_CONFIG.clientId}:${FUSIONAUTH_CONFIG.clientSecret}`)}`
      },
      body: `token=${token}&client_id=${FUSIONAUTH_CONFIG.clientId}`
    });

    if (!response.ok) {
      return { valid: false, error: 'Token validation failed' };
    }

    const tokenInfo = await response.json();
    
    if (!tokenInfo.active) {
      return { valid: false, error: 'Token is not active' };
    }

    return { 
      valid: true, 
      scopes: tokenInfo.scope ? tokenInfo.scope.split(' ') : [],
      userId: tokenInfo.sub 
    };
  } catch (error) {
    console.error('Token validation error:', error);
    return { valid: false, error: 'Token validation service unavailable' };
  }
}

// Check if required scope is present
function hasRequiredScope(userScopes, requiredScope) {
  return userScopes.includes(requiredScope) || userScopes.includes('api:admin');
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    // CORS headers for all responses
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    // Handle preflight requests
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders
      });
    }

    // Route handling with optional OAuth validation
    switch (path) {
      case '/can-i-push-to-prod':
        return handleProdPushCheck(request, corsHeaders);
      
      case '/vibe-check':
        return handleVibeCheck(request, corsHeaders);
      
      case '/index':
        return handleIndex(corsHeaders);
      
      case '/openapi.json':
        return handleOpenApiSpec(corsHeaders);
      
      case '/':
        return handleRoot(corsHeaders);
      
      case '/.well-known/oauth-authorization-server':
        return handleOAuthDiscovery(corsHeaders);
      
      case '/deploy-history':
        return handleDeployHistory(request, corsHeaders);
      
      case '/login':
        return handleLogin(request, corsHeaders);
      
      case '/token':
        return handleTokenExchange(request, corsHeaders);
      
      default:
        return new Response(JSON.stringify({ error: 'Not found' }), {
          status: 404,
          headers: {
            'Content-Type': 'application/json',
            ...corsHeaders
          }
        });
    }
  },
};

async function handleProdPushCheck(request, corsHeaders) {
// Optional OAuth validation - endpoint works with or without auth
const authHeader = request.headers.get('Authorization');
let authInfo = null;

if (authHeader) {
  const validation = await validateOAuthToken(request);
  if (validation.valid) {
    authInfo = {
      authenticated: true,
      scopes: validation.scopes,
      userId: validation.userId
    };
  } else {
    // If auth is provided but invalid, return error
    return new Response(JSON.stringify({ 
      error: 'Invalid authentication',
      message: validation.error 
    }), {
      status: 401,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });
  }
}
const now = new Date();
const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const currentDay = dayNames[dayOfWeek];

// Safe to deploy Monday (1) through Thursday (4)
const isSafeDay = dayOfWeek >= 1 && dayOfWeek <= 4;
const answer = isSafeDay ? 'yes' : 'no';

let reason;
if (isSafeDay) {
  reason = `It's ${currentDay}! Safe to deploy to production 🚀`;
} else if (dayOfWeek === 5) {
  reason = 'It\'s Friday! Don\'t deploy before the weekend 🙅‍♂️';
} else if (dayOfWeek === 0 || dayOfWeek === 6) {
  reason = `It's ${currentDay}! Weekend deployments are risky 🛑`;
}

const response = {
  answer,
  reason,
  day: currentDay
};

// Add auth info if authenticated
if (authInfo) {
  response.auth = {
    authenticated: true,
    userId: authInfo.userId
  };
}

return new Response(JSON.stringify(response), {
  status: 200,
  headers: {
    'Content-Type': 'application/json',
    ...corsHeaders
  }
});
}

async function handleVibeCheck(request, corsHeaders) {
  // Optional OAuth validation - endpoint works with or without auth
  const authHeader = request.headers.get('Authorization');
  let authInfo = null;

  if (authHeader) {
    const validation = await validateOAuthToken(request);
    if (validation.valid) {
      authInfo = {
        authenticated: true,
        scopes: validation.scopes,
        userId: validation.userId
      };
    } else {
      // If auth is provided but invalid, return error
      return new Response(JSON.stringify({ 
        error: 'Invalid authentication',
        message: validation.error 
      }), {
        status: 401,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders
        }
      });
    }
  }

  const randomAnswer = Math.random() < 0.5 ? 'yes' : 'no';
  const randomVibe = vibes[Math.floor(Math.random() * vibes.length)];

  const response = {
    answer: randomAnswer,
    vibe: randomVibe
  };

  // Add auth info if authenticated
  if (authInfo) {
    response.auth = {
      authenticated: true,
      userId: authInfo.userId
    };
  }

  return new Response(JSON.stringify(response), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders
    }
  });
}

function handleIndex(corsHeaders) {
  const indexMessage = {
    message: "Push Decision API - Index 📋",
    description: "A simple API to help decide when it's appropriate to push code",
    version: "1.0.0",
    endpoints: {
      "/": "Root endpoint with welcome message",
      "/index": "This index endpoint with API information", 
      "/can-i-push-to-prod": "Check if it's safe to push to production (Friday check)",
      "/vibe-check": "Random vibe check for pushing to GitHub",
      "/deploy-history": "🔒 Get deployment history (OAuth required)",
      "/openapi.json": "OpenAPI specification for this API"
    },
    usage: {
      "Production check": "GET /can-i-push-to-prod",
      "Vibe check": "GET /vibe-check", 
      "Deploy history": "GET /deploy-history (requires OAuth)",
      "API docs": "GET /openapi.json"
    }
  };

  return new Response(JSON.stringify(indexMessage, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders
    }
  });
}

function handleOpenApiSpec(corsHeaders) {
  return new Response(JSON.stringify(openApiSpec, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders
    }
  });
}

function handleRoot(corsHeaders) {
  const welcomeMessage = {
    message: "Welcome to the Push Decision API! 🚀",
    endpoints: {
      "/can-i-push-to-prod": "Check if it's safe to push to production (Friday check)",
      "/vibe-check": "Random vibe check for pushing to GitHub", 
      "/deploy-history": "🔒 Get deployment history (OAuth required)",
      "/login": "🔑 Login page to get OAuth tokens",
      "/openapi.json": "OpenAPI specification for this API",
      "/.well-known/oauth-authorization-server": "OAuth authorization server discovery"
    },
    oauth: {
      enabled: true,
      authorization_url: `${FUSIONAUTH_CONFIG.url}/oauth2/authorize`,
      scopes: ["api:read", "api:write"],
      client_id: FUSIONAUTH_CONFIG.clientId,
      application_name: FUSIONAUTH_CONFIG.applicationName
    }
  };

  return new Response(JSON.stringify(welcomeMessage, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders
    }
  });
}

async function handleDeployHistory(request, corsHeaders) {
  // This endpoint requires authentication - no optional auth here!
  const validation = await validateOAuthToken(request);
  
  if (!validation.valid) {
    return new Response(JSON.stringify({ 
      error: 'Authentication required',
      message: 'This endpoint requires a valid OAuth token. Please authenticate first.',
      endpoint: '/deploy-history',
      required_scopes: ['api:read'],
      login_url: 'https://gram-oauth.abdulbaaridavids04.workers.dev/login',
      instructions: 'Visit the login URL to generate an OAuth token, then include it in the Authorization header: Bearer YOUR_TOKEN'
    }), {
      status: 401,
      headers: {
        'Content-Type': 'application/json',
        'WWW-Authenticate': 'Bearer realm="Push Advisor API"',
        ...corsHeaders
      }
    });
  }

  // Check if user has required scope
  if (!hasRequiredScope(validation.scopes, 'api:read')) {
    return new Response(JSON.stringify({ 
      error: 'Insufficient permissions',
      message: 'This endpoint requires api:read scope.',
      user_scopes: validation.scopes,
      required_scopes: ['api:read']
    }), {
      status: 403,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });
  }

  // Generate mock deployment history for the authenticated user
  const mockDeployments = [
    {
      id: 'deploy-001',
      timestamp: '2024-08-13T15:30:00Z',
      environment: 'production',
      status: 'success',
      user: validation.userId,
      version: 'v1.2.3',
      duration: '2m 34s'
    },
    {
      id: 'deploy-002', 
      timestamp: '2024-08-13T14:15:00Z',
      environment: 'staging',
      status: 'success',
      user: validation.userId,
      version: 'v1.2.2',
      duration: '1m 45s'
    },
    {
      id: 'deploy-003',
      timestamp: '2024-08-13T10:22:00Z', 
      environment: 'production',
      status: 'failed',
      user: validation.userId,
      version: 'v1.2.1',
      duration: '45s',
      error: 'Build failed: missing dependency'
    }
  ];

  const response = {
    deployments: mockDeployments,
    total: mockDeployments.length,
    authenticated_user: validation.userId,
    scopes: validation.scopes,
    message: '🔒 This is a protected endpoint - you needed OAuth to see this!',
    auth_info: {
      token_valid: true,
      user_id: validation.userId,
      scopes: validation.scopes
    }
  };

  return new Response(JSON.stringify(response, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders
    }
  });
}

function handleLogin(request, corsHeaders) {
  if (request.method === 'GET') {
    // Return the login page HTML
    const loginPageHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Push Advisor API - Login</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 600px;
            margin: 50px auto;
            padding: 20px;
            background-color: #f5f5f5;
        }
        .container {
            background: white;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1 { color: #333; margin-bottom: 10px; }
        .subtitle { color: #666; margin-bottom: 30px; }
        .oauth-flow {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 6px;
            margin-bottom: 20px;
        }
        .manual-form {
            background: #fff3cd;
            padding: 20px;
            border-radius: 6px;
            border-left: 4px solid #ffc107;
        }
        input[type="text"], input[type="password"] {
            width: 100%;
            padding: 10px;
            margin: 10px 0;
            border: 1px solid #ddd;
            border-radius: 4px;
            box-sizing: border-box;
        }
        button {
            background: #007bff;
            color: white;
            padding: 12px 24px;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 16px;
        }
        button:hover { background: #0056b3; }
        .warning { color: #856404; margin-bottom: 15px; }
        .oauth-btn {
            background: #28a745;
            text-decoration: none;
            display: inline-block;
            margin-bottom: 20px;
        }
        .oauth-btn:hover { background: #1e7e34; text-decoration: none; color: white; }
        .token-result {
            background: #d4edda;
            border: 1px solid #c3e6cb;
            color: #155724;
            padding: 15px;
            border-radius: 4px;
            margin-top: 20px;
            word-break: break-all;
        }
        .endpoint-info {
            background: #e9ecef;
            padding: 15px;
            border-radius: 4px;
            margin-top: 20px;
        }
        code { 
            background: #f8f9fa; 
            padding: 2px 4px; 
            border-radius: 3px;
            font-family: 'Monaco', 'Consolas', monospace;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔐 Push Advisor API - Login</h1>
        <p class="subtitle">Get an OAuth token to access protected endpoints</p>
        
        <div class="oauth-flow">
            <h3>🚀 Recommended: OAuth Flow</h3>
            <p>Click below to start the OAuth authorization flow with FusionAuth:</p>
            <a href="https://fusionauth.ritza.co/oauth2/authorize?client_id=${FUSIONAUTH_CONFIG.clientId}&response_type=code&redirect_uri=https://gram-oauth.abdulbaaridavids04.workers.dev/token&scope=api:read%20api:write&state=manual-login" 
               class="oauth-btn button">🔗 Login with FusionAuth</a>
        </div>

        <div class="manual-form">
            <h3>⚠️ Demo: Manual Token Generation</h3>
            <p class="warning">For testing only! In production, use the OAuth flow above.</p>
            <form id="tokenForm">
                <input type="text" id="username" placeholder="Username (demo: any value)" required>
                <input type="password" id="password" placeholder="Password (demo: any value)" required>
                <button type="submit">Generate Demo Token</button>
            </form>
        </div>

        <div class="endpoint-info">
            <h3>📋 How to Use Your Token</h3>
            <p>Once you have a token, use it in API requests:</p>
            <code>curl -H "Authorization: Bearer YOUR_TOKEN" https://gram-oauth.abdulbaaridavids04.workers.dev/deploy-history</code>
            
            <h4>Available Endpoints:</h4>
            <ul>
                <li><strong>Protected:</strong> <code>/deploy-history</code> - Requires OAuth token</li>
                <li><strong>Public:</strong> <code>/can-i-push-to-prod</code> - Works without token</li>
                <li><strong>Public:</strong> <code>/vibe-check</code> - Works without token</li>
            </ul>
        </div>
    </div>

    <script>
        document.getElementById('tokenForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            try {
                const response = await fetch('/token', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password, grant_type: 'demo' })
                });
                
                const result = await response.json();
                
                if (result.access_token) {
                    const tokenDiv = document.createElement('div');
                    tokenDiv.className = 'token-result';
                    tokenDiv.innerHTML = \`
                        <h4>✅ Demo Token Generated!</h4>
                        <p><strong>Access Token:</strong></p>
                        <p><code>\${result.access_token}</code></p>
                        <p><strong>Expires:</strong> \${result.expires_in} seconds</p>
                        <p><strong>Scopes:</strong> \${result.scope}</p>
                        <button onclick="navigator.clipboard.writeText('\${result.access_token}')">📋 Copy Token</button>
                    \`;
                    document.querySelector('.container').appendChild(tokenDiv);
                } else {
                    alert('Error: ' + result.error);
                }
            } catch (error) {
                alert('Error generating token: ' + error.message);
            }
        });
    </script>
</body>
</html>`;

    return new Response(loginPageHTML, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        ...corsHeaders
      }
    });
  }
  
  // For other methods, return method not allowed
  return new Response(JSON.stringify({ error: 'Method not allowed' }), {
    status: 405,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders
    }
  });
}

async function handleTokenExchange(request, corsHeaders) {
  if (request.method === 'GET') {
    // Handle OAuth callback from FusionAuth
    const url = new URL(request.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const error = url.searchParams.get('error');

    if (error) {
      return new Response(`
<!DOCTYPE html>
<html>
<head><title>OAuth Error</title></head>
<body style="font-family: sans-serif; max-width: 600px; margin: 50px auto; padding: 20px;">
    <h1>❌ OAuth Error</h1>
    <p>Error: ${error}</p>
    <p>Description: ${url.searchParams.get('error_description') || 'Unknown error'}</p>
    <a href="/login">← Back to Login</a>
</body>
</html>`, {
        status: 400,
        headers: { 'Content-Type': 'text/html; charset=utf-8', ...corsHeaders }
      });
    }

    if (!code) {
      return new Response(`
<!DOCTYPE html>
<html>
<head><title>Missing Code</title></head>
<body style="font-family: sans-serif; max-width: 600px; margin: 50px auto; padding: 20px;">
    <h1>❌ Missing Authorization Code</h1>
    <p>No authorization code received from FusionAuth.</p>
    <a href="/login">← Back to Login</a>
</body>
</html>`, {
        status: 400,
        headers: { 'Content-Type': 'text/html; charset=utf-8', ...corsHeaders }
      });
    }

    try {
      // Exchange authorization code for access token
      const tokenResponse = await fetch(`${FUSIONAUTH_CONFIG.url}/oauth2/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${btoa(`${FUSIONAUTH_CONFIG.clientId}:${FUSIONAUTH_CONFIG.clientSecret}`)}`
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code: code,
          redirect_uri: 'https://gram-oauth.abdulbaaridavids04.workers.dev/token',
          client_id: FUSIONAUTH_CONFIG.clientId
        })
      });

      if (!tokenResponse.ok) {
        const errorText = await tokenResponse.text();
        throw new Error(`Token exchange failed: ${errorText}`);
      }

      const tokenData = await tokenResponse.json();

      return new Response(`
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>OAuth Success</title>
    <style>
        body { font-family: sans-serif; max-width: 600px; margin: 50px auto; padding: 20px; }
        .success { background: #d4edda; border: 1px solid #c3e6cb; color: #155724; padding: 15px; border-radius: 4px; }
        .token { background: #f8f9fa; padding: 15px; border-radius: 4px; margin: 10px 0; word-break: break-all; font-family: monospace; }
        button { background: #007bff; color: white; padding: 10px 20px; border: none; border-radius: 4px; cursor: pointer; }
    </style>
</head>
<body>
    <div class="success">
        <h1>✅ OAuth Success!</h1>
        <p>You have successfully authenticated with FusionAuth.</p>
        
        <h3>🔑 Your Access Token:</h3>
        <div class="token" id="token">${tokenData.access_token}</div>
        <button onclick="copyToken()">📋 Copy Token</button>
        
        <h3>📋 Token Details:</h3>
        <ul>
            <li><strong>Expires in:</strong> ${tokenData.expires_in} seconds</li>
            <li><strong>Token Type:</strong> ${tokenData.token_type}</li>
            <li><strong>Scope:</strong> ${tokenData.scope || 'default'}</li>
        </ul>
        
        <h3>🧪 Test Your Token:</h3>
        <p>Try this curl command:</p>
        <div class="token">curl -H "Authorization: Bearer ${tokenData.access_token}" https://gram-oauth.abdulbaaridavids04.workers.dev/deploy-history</div>
        
        <p><a href="/login">← Back to Login</a></p>
    </div>
    
    <script>
        function copyToken() {
            const token = document.getElementById('token').textContent;
            navigator.clipboard.writeText(token).then(() => {
                alert('Token copied to clipboard!');
            });
        }
    </script>
</body>
</html>`, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8', ...corsHeaders }
      });

    } catch (error) {
      return new Response(`
<!DOCTYPE html>
<html>
<head><title>Token Exchange Error</title></head>
<body style="font-family: sans-serif; max-width: 600px; margin: 50px auto; padding: 20px;">
    <h1>❌ Token Exchange Error</h1>
    <p>Failed to exchange authorization code for access token:</p>
    <p><code>${error.message}</code></p>
    <a href="/login">← Back to Login</a>
</body>
</html>`, {
        status: 500,
        headers: { 'Content-Type': 'text/html; charset=utf-8', ...corsHeaders }
      });
    }
  }

  if (request.method === 'POST') {
    // Handle demo token generation
    try {
      const body = await request.json();
      
      if (body.grant_type === 'demo') {
        // Generate a demo token (for testing purposes)
        const demoToken = {
          access_token: `demo_token_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          token_type: 'Bearer',
          expires_in: 3600,
          scope: 'api:read api:write',
          demo: true,
          username: body.username,
          generated_at: new Date().toISOString()
        };

        return new Response(JSON.stringify(demoToken), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            ...corsHeaders
          }
        });
      }
      
      return new Response(JSON.stringify({ error: 'Unsupported grant type' }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders
        }
      });
      
    } catch (error) {
      return new Response(JSON.stringify({ error: 'Invalid request body' }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders
        }
      });
    }
  }

  return new Response(JSON.stringify({ error: 'Method not allowed' }), {
    status: 405,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders
    }
  });
}

function handleOAuthDiscovery(corsHeaders) {
  const discoveryDoc = {
    "issuer": FUSIONAUTH_CONFIG.url,
    "authorization_endpoint": `${FUSIONAUTH_CONFIG.url}/oauth2/authorize`,
    "token_endpoint": `${FUSIONAUTH_CONFIG.url}/oauth2/token`,
    "introspection_endpoint": `${FUSIONAUTH_CONFIG.url}/oauth2/introspect`,
    "userinfo_endpoint": `${FUSIONAUTH_CONFIG.url}/oauth2/userinfo`,
    "jwks_uri": `${FUSIONAUTH_CONFIG.url}/.well-known/jwks.json`,
    "registration_endpoint": `${FUSIONAUTH_CONFIG.url}/oauth2/register`,
    "response_types_supported": ["code"],
    "response_modes_supported": ["query", "form_post"],
    "grant_types_supported": ["authorization_code", "refresh_token", "client_credentials"],
    "subject_types_supported": ["public"],
    "id_token_signing_alg_values_supported": ["RS256"],
    "scopes_supported": ["openid", "profile", "email", "api:read", "api:write"],
    "token_endpoint_auth_methods_supported": ["client_secret_basic", "client_secret_post", "none"],
    "claims_supported": ["aud", "exp", "iat", "iss", "sub", "email", "email_verified", "preferred_username", "scope"],
    "code_challenge_methods_supported": ["plain", "S256"],
    "introspection_endpoint_auth_methods_supported": ["client_secret_basic", "client_secret_post"],
    "registration_endpoint_auth_methods_supported": ["client_secret_basic", "client_secret_post", "none"]
  };

  return new Response(JSON.stringify(discoveryDoc, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders
    }
  });
}