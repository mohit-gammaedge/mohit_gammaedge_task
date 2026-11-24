// Day 5 – Security, Testing & Production Readiness
// Read this out loud if someone asks you to explain Day 5.
// Your Day 1, Day 2, and Day 3 files are not changed by this folder.

// Topics
// Password hashing and authentication security
// CORS, CSRF, SQL injection, XSS
// Centralized error handling
// Logging
// Unit and integration testing
// Dev, staging, and production
// Docker
// CI/CD
// Health checks and monitoring
// Project structure

// Outcome
// You can explain how this backend avoids the common ways an API gets abused,
// and what "ready to deploy" means beyond "it works on my laptop".


// 1. Password hashing

// A password must never be stored as plain text.
// If the database leaks, plain text passwords are immediately usable.
// A hash is a one-way function. "Secret12" becomes a long string you cannot reverse.

// In this backend, register does:
// passwordHash = bcrypt.hash(password, 12)
// and saves passwordHash, not password.

// Login does:
// bcrypt.compare(password, user.passwordHash)
// Same password -> hashes match. Wrong password -> they do not.

// The 12 is the cost factor. Higher means slower to compute, which is good,
// because an attacker guessing millions of passwords is also slowed down.

// Extra points you can say:
// The same wrong message is returned when the email does not exist and when
// the password is wrong: "Invalid email or password".
// That stops someone from using the login API to discover which emails are registered.
// passwordHash is select: false on the mongoose user, so a normal user query
// does not include the hash in the response.


// 2. Access token and refresh token

// After login the API returns a short-lived access token (JWT, about 15 minutes).
// The frontend sends it as: Authorization: Bearer <token>
// The auth middleware checks the signature and expiry, then sets req.user.

// The refresh token is a different JWT stored in an httpOnly cookie.
// httpOnly means browser JavaScript cannot read it, which blocks a simple XSS theft.
// sameSite: "strict" means the browser does not send that cookie on a request
// that started from another site, which blocks a common CSRF trick.
// The cookie path is /api/v1/auth, so it is only sent to login, refresh, and logout.

// Rotation: each refresh deletes the old refresh token and issues a new one.
// If a stolen refresh token is used twice, the second use is not in the database.
// The API then deletes every refresh token for that user and forces a new login.
// That is the TOKEN_REUSE response in this backend.

// Say this:
// "The access token proves who you are for a few minutes.
// The refresh cookie gets you a new access token without typing the password again.
// The raw refresh token is never stored. Only its SHA-256 hash is stored."


// 3. CORS

// The browser blocks a page on http://localhost:5173 from reading a response
// that came from http://localhost:5000, unless the API allows that origin.
// This backend sends:
// cors({ origin: "http://localhost:5173", credentials: true })
// credentials: true is required because the refresh cookie is a credential.

// CORS is a browser rule. It does not protect the API from curl or Postman.
// Those tools do not enforce CORS. Authorization on the server still has to be real.


// 4. CSRF

// Cross-site request forgery: you are logged into a site, and another site
// makes your browser send a request to it (for example a hidden form POST).
// Cookie-based sessions are vulnerable if the cookie is sent automatically.

// This API reduces that by:
// - sameSite: "strict" on the refresh cookie
// - a narrow cookie path
// - the access token in the Authorization header, which another site cannot set
//   for you the way a cookie is sent automatically

// A state-changing request that relies only on a cookie should also check
// a CSRF token. This project's main protected route, GET /api/v1/auth/me,
// uses the Bearer token, not the cookie.


// 5. SQL injection

// Injection happens when user text is glued into a query string.

// Dangerous:
// "SELECT * FROM users WHERE email = '" + email + "'"
// If email is ' OR '1'='1, the query returns every user.

// Safe:
// The database driver binds the value separately from the query.
// Mongoose does this when you write User.findOne({ email }).
// You still validate the email first so garbage never reaches the database.


// 6. XSS

// Cross-site scripting: an attacker stores <script> in a name field.
// If the page inserts that name as HTML, the script runs in the victim's browser
// and can steal tokens that JavaScript can read.

// Defenses:
// React escapes text inside JSX, so {user.name} is shown as text, not executed.
// Do not use dangerouslySetInnerHTML for user content.
// Keep the refresh token in an httpOnly cookie so page scripts cannot read it.
// Keep access tokens out of localStorage if you can. This screen keeps the
// access token in React state, so a full page reload clears it.


// 7. Input validation

// The client can send anything. The backend checks it before using it.
// This project uses Zod on register and login.
// A bad register returns 400 VALIDATION_ERROR with a field and a message,
// for example "Password must be at least 8 characters".
// Validation is not security by itself, but it stops bad data early and
// gives the client a clear error instead of a 500.


// 8. Centralized error handling

// Every route should not invent its own crash response.
// asyncHandler turns a rejected promise into next(err).
// The last middleware in app.js logs the error and returns:
// { success: false, error: { code: "SERVER_ERROR", message: "Something went wrong" } }
// The client does not see the stack trace. You do, in the server log.

// Known errors are returned on purpose before that handler:
// 400 validation, 401 bad login or missing token, 403 forbidden, 404 unknown route, 409 email taken.


// 9. Logging

// console.error is enough while learning. In production, logs have levels:

// error  – the request failed and someone may need to act
// warn   – something odd, like a refresh token reuse
// info   – server started, user registered (do not log the password)
// debug  – extra detail, off in production

// A structured log is one JSON line, so a log tool can search it:
// { "level": "warn", "code": "TOKEN_REUSE", "userId": "..." }
// Never log passwords, access tokens, refresh tokens, or the Authorization header.


// 10. Testing

// A unit test checks one function with no server and no database.
// Example: hashToken("abc") always returns the same sha256 hex string.

// An integration test starts the app and calls it like a client.
// Example:
// POST /api/v1/auth/register with a weak password -> 400
// POST /api/v1/auth/register with a valid body -> 201
// POST /api/v1/auth/login with the wrong password -> 401
// POST /api/v1/auth/login with the right password -> 200 and an accessToken
// GET /api/v1/auth/me without a token -> 401
// GET /api/v1/auth/me with the token -> 200 and the same email

// You run these on every change so a broken login is caught before a user sees it.


// 11. Dev, staging, and production

// Development: your laptop. Detailed errors, local database, NODE_ENV=development.
//   The refresh cookie is not marked Secure, so http://localhost works.
// Staging: a copy of production used by the team. Real-like data, not customer data.
//   You deploy here first.
// Production: real users. NODE_ENV=production, HTTPS, Secure cookies,
//   real secrets, and no stack traces in API responses.

// Secrets live in environment variables, not in git.
// This backend reads ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET from .env.
// .env is gitignored. .env.example lists the names without the real secrets.


// 12. Docker

// "It works on my machine" fails when the server has a different Node version.
// A Docker image packages the app and the exact runtime.

// Example idea, not a file you have to run today:
// FROM node:22
// WORKDIR /app
// COPY package*.json ./
// RUN npm ci --omit=dev
// COPY . .
// CMD ["node", "server.js"]

// The same image runs on your laptop and on the server.
// The database is usually a second container. They talk over a private network.
// Configuration still comes from environment variables, not from values baked into the image.


// 13. CI/CD

// CI (continuous integration): on every push, a server runs install, lint, and tests.
// If tests fail, you do not merge.

// CD (continuous delivery or deployment): if CI passes, the same pipeline builds
// the image and deploys it to staging, then to production after approval.

// Say this:
// "CI answers: does this commit still work?
// CD answers: can we ship that working commit without manual copy-paste?"


// 14. Health checks and monitoring

// GET /api/v1/health returns { success: true, data: { status: "ok" } }.
// A load balancer or Docker calls that URL. If it stops returning 200,
// the machine is taken out of rotation or restarted.

// A deeper health check also pings the database.
// If MongoDB is down, the process can still say "I am up" while every login fails.
// Monitoring is the graphs and alerts around that: error rate, response time,
// CPU, and disk. You alert when error rate jumps, not when you happen to look at the logs.


// 15. Project structure in this backend

// backend/
//   server.js              starts the process and connects the database
//   app.js                 express app, middleware, routes
//   routes/                URLs only. auth.routes.js, userRoutes.js
//   controllers/           the work for each URL
//   models/                User, RefreshToken, and the in-memory stand-in
//   middleware/            authenticate, authorize, validation
//   validators/            Zod schemas
//   utils/                 JWT helpers and asyncHandler
//   config/db.js           Mongo connection when MONGO_URI is set
//   .env                   secrets, not committed

// A route file should stay thin:
// router.post("/login", validate(loginSchema), ctrl.login)
// The controller does the work. The middleware rejects bad input and missing tokens.


// 16. A short answer you can give

// "Day 5 is about not trusting the client and being able to run the API for real users.
// Passwords are hashed with bcrypt. Login returns a short JWT, and the refresh token
// sits in an httpOnly cookie that is rotated on every refresh.
// Zod validates input. One error handler hides stack traces.
// CORS only allows the frontend origin. React escapes text, which helps against XSS.
// Queries use the driver instead of string concatenation, which helps against injection.
// Tests cover register, login, and /me.
// Dev, staging, and production use different settings.
// Docker makes the runtime the same everywhere.
// CI runs the tests, health checks tell the platform the process is alive,
// and secrets stay in environment variables."
