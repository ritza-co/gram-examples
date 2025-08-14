# FusionAuth Application Setup Guide

This guide walks you through creating a new FusionAuth application for the Push Advisor API.

## Prerequisites

- Access to a FusionAuth instance (self-hosted or FusionAuth Cloud)
- Admin credentials for the FusionAuth instance
- Basic understanding of OAuth 2.0 concepts

## Step-by-Step Setup

### 1. Access FusionAuth Admin Interface

1. Navigate to your FusionAuth admin panel:
   - Self-hosted: `https://your-fusionauth-domain.com/admin`
   - FusionAuth Cloud: `https://your-instance.fusionauth.io/admin`

2. Log in with your admin credentials

### 2. Create New Application

1. In the admin dashboard, navigate to **Applications**
2. Click the **Add** button (+ icon)
3. Fill in the application details:
   - **Name**: `Push Advisor API`
   - **Application Id**: `push-advisor-api` (optional, leave blank for auto-generation)

### 3. Configure OAuth Settings

1. Click on the **OAuth** tab in the application configuration
2. Configure the OAuth settings:

   **Grant Types:**
   - ✅ Authorization Code
   - ✅ Refresh Token
   - ❌ Client Credentials (optional for service-to-service)
   - ❌ Implicit (not recommended for security)

   **Redirect URLs:**
   ```
   https://gram-oauth.abdulbaaridavids04.workers.dev/callback
   https://localhost:8787/callback
   http://localhost:3000/callback
   https://gram.example.com/oauth/push-advisor-api/callback
   ```

   **Logout URL:**
   ```
   https://gram-oauth.abdulbaaridavids04.workers.dev
   ```

   **Authorized Origin URLs:**
   ```
   https://gram-oauth.abdulbaaridavids04.workers.dev
   https://localhost:8787
   http://localhost:3000
   ```

### 4. Configure Advanced Settings (Optional)

1. **JWT Settings** (if using JWTs):
   - **JWT signing algorithm**: RS256 (recommended)
   - **JWT duration**: 3600 seconds (1 hour)

2. **Refresh Token Settings**:
   - **Refresh token duration**: 43200 minutes (30 days)
   - **Refresh token usage policy**: Reusable

### 5. Set Up Scopes (Optional)

If you want fine-grained access control:

1. Go to **Settings** → **API Keys** in the admin panel
2. Create custom scopes:
   - `api:read` - Read access to API endpoints
   - `api:write` - Write access to API endpoints
   - `push:check` - Access to push decision endpoints
   - `vibe:check` - Access to vibe check endpoints

### 6. Save and Get Credentials

1. Click **Save** to create the application
2. After saving, note down these important values:
   - **Client Id**: Found in the OAuth tab
   - **Client Secret**: Found in the OAuth tab (click "Show" to reveal)
   - **Application Id**: Found in the General tab

### 7. Update API Configuration

Update your `index.js` file with the FusionAuth application details:

```javascript
const FUSIONAUTH_CONFIG = {
  url: 'https://your-fusionauth-instance.com', // Your FusionAuth URL
  clientId: 'your-actual-client-id', // From step 6
  clientSecret: 'your-actual-client-secret', // From step 6
  tenantId: null, // Optional: if using multi-tenant setup
  applicationName: 'Push Advisor API'
};
```

### 8. Test the Configuration

1. Start your API locally:
   ```bash
   npm run dev
   ```

2. Test the OAuth discovery endpoint:
   ```bash
   curl http://localhost:8787/.well-known/oauth-authorization-server
   ```

3. Test the authorization flow:
   - Navigate to: `https://your-fusionauth.com/oauth2/authorize?client_id=your-client-id&response_type=code&redirect_uri=http://localhost:8787/callback&scope=openid`
   - Complete the login flow
   - Verify you're redirected to your callback URL

### 9. Production Deployment

When deploying to production:

1. **Environment Variables** (Cloudflare Workers):
   ```bash
   wrangler secret put FUSIONAUTH_CLIENT_ID
   wrangler secret put FUSIONAUTH_CLIENT_SECRET
   ```

2. **Update URLs**: Replace localhost URLs with your production URLs in FusionAuth

3. **Security**: Ensure your FusionAuth instance has proper SSL certificates and security configurations

## Troubleshooting

### Common Issues

1. **Invalid Redirect URI**: Ensure all redirect URLs in FusionAuth exactly match those in your application
2. **CORS Issues**: Add your domain to the authorized origin URLs
3. **Token Validation Fails**: Check that the client credentials are correct and the token is not expired

### Testing with cURL

Test token introspection:
```bash
curl -X POST "https://your-fusionauth.com/oauth2/introspect" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -H "Authorization: Basic $(echo -n 'client_id:client_secret' | base64)" \
  -d "token=your-access-token&client_id=your-client-id"
```

## Next Steps

1. Configure your Gram MCP server to use this FusionAuth application
2. Set up user registration and management in FusionAuth
3. Implement role-based access control using FusionAuth groups
4. Add additional OAuth scopes for fine-grained permissions

## Resources

- [FusionAuth OAuth Documentation](https://fusionauth.io/docs/v1/tech/oauth/)
- [Cloudflare Workers OAuth Example](https://developers.cloudflare.com/workers/examples/)
- [OAuth 2.0 RFC](https://tools.ietf.org/html/rfc6749)