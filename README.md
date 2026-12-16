# NexaMart gateway

Express entry point for the user, product, order, AI and Laravel services. Start the [Docker stack](https://github.com/shah-nexamart/nexamart-services) for the integrated environment. The /health route reports gateway liveness. The /protected route checks bearer authentication. All marketplace API routes start with /api.

For local development build the sibling security package first. Run `npm ci`, `npm run build` and `npm test`. Supply JWT_ACCESS_SECRET and JWT_REFRESH_SECRET to match the user service. WEB_ORIGIN takes comma-separated exact browser origins. General requests are limited to 100 per minute. Authentication endpoints each allow five per minute with an additional five failed logins per 15 minutes. Limits are process-local and use the immediate peer address. Configure trusted proxy boundaries and a shared counter store before scaling horizontally.
