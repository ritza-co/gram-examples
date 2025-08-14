# Push Advisor API - OAuth Integration Guide

## Overview

This project demonstrates how to implement OAuth authentication with the Push Advisor API for use with Gram's MCP server integration. It supports both Gram's OAuth proxy and custom OAuth server configurations.

## Features

- **Cloudflare Worker API** with OAuth support
- **Flexible authentication** - works with or without OAuth tokens
- **Gram MCP integration** with custom OAuth server
- **OpenAPI 3.1 specification** with OAuth security schemes
- **OAuth discovery endpoint** for MCP compliance

## Quick Start

### 1. Deploy the Cloudflare Worker

```bash
npm run deploy
```

### 2. Configure FusionAuth OAuth Server

Set up your OAuth application at `https://fusionauth.ritza.io` with:

- **Client ID & Secret**: Generate new OAuth application credentials
- **Redirect URI**: `https://gram.example.com/oauth/push-advisor-api/callback`
- **Scopes**: `api:read`, `api:write`
- **Grant Types**: `authorization_code`, `refresh_token`

### 3. Environment Variables

Set the following environment variables for your Cloudflare Worker:

```bash
FUSIONAUTH_CLIENT_ID=your-client-id
FUSIONAUTH_CLIENT_SECRET=your-client-secret
```

### 4. Gram Configuration

#### Option A: Using Gram OAuth Proxy

Configure in your Gram dashboard:
- Authorization Endpoint: `https://fusionauth.ritza.io/oauth2/authorize`
- Token Endpoint: `https://fusionauth.ritza.io/oauth2/token`
- Client ID: `${FUSIONAUTH_CLIENT_ID}`
- Client Secret: `${FUSIONAUTH_CLIENT_SECRET}`
- Scopes: `api:read api:write`

#### Option B: Custom OAuth Server

Upload the `.mcp.json` file to your Gram server configuration.

## API Endpoints

### Main Endpoints

- `GET /can-i-push-to-prod` - Check if it's safe to push to production
- `GET /vibe-check` - Get a random vibe check for pushing code
- `GET /index` - API documentation and endpoints
- `GET /openapi.json` - OpenAPI specification

### OAuth Endpoints

- `GET /.well-known/oauth-authorization-server` - OAuth discovery document

## Authentication

### Without OAuth
All endpoints work without authentication:

```bash
curl https://canpushtoprod.abdulbaaridavids04.workers.dev/can-i-push-to-prod
```

### With OAuth Token
Include Bearer token in Authorization header:

```bash
curl -H "Authorization: Bearer your-access-token" \\
  https://canpushtoprod.abdulbaaridavids04.workers.dev/can-i-push-to-prod
```

Authenticated responses include additional `auth` information:

```json
{
  "answer": "yes",
  "reason": "It's Tuesday! Safe to deploy to production 🚀",
  "day": "Tuesday",
  "auth": {
    "authenticated": true,
    "userId": "user-123"
  }
}
```

## OAuth Flow

### Authorization Code Flow

1. **Authorization**: Redirect user to FusionAuth authorization endpoint
2. **Token Exchange**: Exchange authorization code for access token
3. **API Access**: Use access token to call protected endpoints
4. **Token Validation**: API validates tokens against FusionAuth introspection endpoint

### Supported Grant Types

- `authorization_code` - For user-facing applications
- `client_credentials` - For server-to-server authentication
- `refresh_token` - For token renewal

## MCP Integration

### .mcp.json Configuration

```json
{
  "name": "push-advisor-api",
  "version": "1.0.0",
  "oauth": {
    "authorization_url": "https://fusionauth.ritza.io/oauth2/authorize",
    "token_url": "https://fusionauth.ritza.io/oauth2/token",
    "client_id": "${FUSIONAUTH_CLIENT_ID}",
    "scopes": ["api:read", "api:write"]
  },
  "tools": [
    {
      "name": "can_i_push_to_prod",
      "endpoint": "/can-i-push-to-prod",
      "required_scopes": ["api:read"]
    }
  ]
}
```

### Gram Server Setup

1. **Create MCP Server** in Gram dashboard
2. **Mark as Public** (required for OAuth proxy)
3. **Configure OAuth** using one of the methods above
4. **Test Integration** with MCP client

## Security Features

- **Token Validation**: All OAuth tokens validated against FusionAuth
- **Scope Checking**: Endpoints verify required scopes
- **CORS Support**: Proper CORS headers for web applications
- **Error Handling**: Detailed OAuth error responses

## Testing

### Test Unauthenticated Access

```bash
curl https://canpushtoprod.abdulbaaridavids04.workers.dev/can-i-push-to-prod
```

### Test OAuth Flow

1. Get authorization code from FusionAuth
2. Exchange for access token
3. Test API with token:

```bash
curl -H "Authorization: Bearer $ACCESS_TOKEN" \\
  https://canpushtoprod.abdulbaaridavids04.workers.dev/vibe-check
```

## Troubleshooting

### Common Issues

1. **Invalid Token Error**
   - Verify token hasn't expired
   - Check FusionAuth configuration
   - Ensure correct scopes granted

2. **CORS Issues**
   - API includes proper CORS headers
   - Check browser network tab for preflight requests

3. **Gram Integration Issues**
   - Verify server is marked as "public"
   - Check OAuth configuration matches FusionAuth settings
   - Ensure redirect URIs match

### Debug Endpoints

- `GET /` - Shows OAuth configuration status
- `GET /.well-known/oauth-authorization-server` - OAuth discovery document

## Next Steps

1. **Set up FusionAuth** with your OAuth application
2. **Configure Gram** using the provided configuration
3. **Test the integration** with both authenticated and unauthenticated requests
4. **Deploy to production** with proper environment variables

## Support

For issues with:
- **Gram integration**: Contact Speakeasy team
- **FusionAuth setup**: Check FusionAuth documentation
- **API issues**: Review CloudFlare Worker logs