# Milestone 1 · Deployed login and sessions

The frontend URL previously listed in the README returned HTML with HTTP 200 for /api/profile/view. The Render API returned the older login handler's response for invalid credentials. These responses show that the public endpoints were not serving the session contract in the current repository. The provider configuration and deployed revisions still need to be checked in the dashboards.

The login screen now confirms the session through /profile/view after signup or login. The check requires JSON and the X-DevTinder-Session response header. When the API proxy returns HTML or reaches an older backend, the browser shows a retryable session error. Redux receives the account only after the browser successfully sends its cookie.

## Roll out

1. In Render, confirm the backend service uses this repository and the Backend root directory. Set MONGODB_URI, JWT_SECRET, and CLIENT_URL in the service environment. CLIENT_URL must be the exact public HTTPS frontend origin. Follow the relationship migration instructions in the README if the database still contains legacy relationships.
2. Deploy the backend revision and confirm its /profile/view returns HTTP 401, JSON, and X-DevTinder-Session: 1 in a signed-out request.
3. In Vercel, confirm the project uses this repository and frontend/devTinderUI as its root directory. Deploy the matching revision. Confirm the public site's /api/profile/view returns the same signed-out API response. If it returns HTML, check the selected project, alias, and /api rewrite before testing credentials.
4. On desktop and mobile, start with a clean browser and a dedicated test account. Sign up, reload a protected URL, sign out, and verify the protected page redirects to login. Sign in with the same account, reload the protected page, and sign out again. Confirm the session cookie is Secure, HttpOnly, and SameSite=Lax. The authenticated request should return 200 while signed in and 401 after logout.

If the rollout fails, restore the last working frontend and backend revisions as a pair. Keep the current credentials and confirm database compatibility before switching backend versions.

## Verification record

The local MongoDB integration suite passed signup, login, authenticated profile reads, logout, and rejection of revoked sessions. The suite also verified the session marker on signed-out and authenticated responses. Frontend lint and the production build passed. Live desktop and mobile verification remain pending a matched deployment.
