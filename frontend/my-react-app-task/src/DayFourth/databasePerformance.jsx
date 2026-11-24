// Day 4 – Database, Performance & Background Processing
// Read this out loud if someone asks you to explain Day 4.
// Your Day 1, Day 2, and Day 3 files are not changed by this folder.

// Topics
// SQL vs NoSQL databases
// Schema design basics
// CRUD operations
// Indexing and query optimization
// Pagination and filtering
// Caching fundamentals (Redis concept)
// Background jobs and async tasks

// Outcome
// You can explain where data lives, why a query is slow, and how a server stays fast
// when work does not have to finish inside the HTTP request.


// 1. Why a database exists

// A variable in Node.js disappears when the process stops.
// The auth users in this project are stored in memory when MONGO_URI is not set.
// Restart the server and those accounts are gone.
// A database writes data to disk so it is still there after a restart.

// Example:
// User registers { name: "Mohit", email: "mohit@gmail.com" }.
// Without a database: the object sits in an array. Kill node, the array is empty.
// With MongoDB: the document is stored in the "users" collection. Restart node,
// User.findOne({ email: "mohit@gmail.com" }) still finds it.


// 2. SQL vs NoSQL

// SQL databases (PostgreSQL, MySQL) store rows in tables.
// Every row in a table has the same columns. Relationships use keys.

// users table
// id | name  | email
// 1  | Mohit | mohit@gmail.com
//
// orders table
// id | user_id | total
// 10 | 1       | 499
//
// "Show Mohit's orders" joins the tables:
// SELECT orders.* FROM orders
// JOIN users ON users.id = orders.user_id
// WHERE users.email = 'mohit@gmail.com';

// NoSQL databases (MongoDB) store documents, usually JSON-like.
// Related data can be embedded in one document or referenced by id.
// This project's mongoose models are NoSQL documents:

// User document
// { _id, name, email, passwordHash, role, createdAt }
//
// RefreshToken document
// { _id, user: <User _id>, tokenHash, expiresAt }

// How to answer "which one should I pick?"
// Use SQL when the data is highly related and you need strong transactions
// (money moving between two accounts must both succeed or both fail).
// Use MongoDB when each record is a flexible document and you mostly read
// one record by id or by a field like email.
// Neither one is "faster" by default. Indexes and query shape decide speed.


// 3. Schema design

// A schema is the shape you promise the data will have.
// In this backend, the User schema says:
// - name is a required string
// - email is required, unique, and stored lowercase
// - passwordHash is required and is not returned by normal queries (select: false)
// - role is only "user" or "admin"

// Good schema habits:
// Store what you query. If you log in by email, email must be easy to look up.
// Do not store the raw password. Store passwordHash.
// Do not trust a price sent by the browser. Store the price on the product document
// and read it on the server when the order is created.

// Embedding vs referencing, with an example:
// A blog post with 3 tags can embed the tags: { title, tags: ["node", "api"] }.
// A user with thousands of orders should reference them: each order has user: userId.
// If you embed thousands of orders inside the user, every login loads a huge document.


// 4. CRUD

// CRUD is the four operations every API and database supports.

// Create  -> INSERT / collection.insertOne / Model.create
// Read    -> SELECT / find / Model.findOne
// Update  -> UPDATE / findOneAndUpdate
// Delete  -> DELETE / deleteOne

// This project's user list is CRUD over HTTP:
// POST   /api/users      create  { name, email, age }
// GET    /api/users      read the list
// PUT    /api/users/2    replace user 2
// DELETE /api/users/2    delete user 2

// Auth is also CRUD against a user store:
// POST /api/v1/auth/register  creates a user document
// POST /api/v1/auth/login     reads the user by email and compares the password hash

// Say this if asked for a walk-through:
// "Register hashes the password, then creates one user row or document.
// Login finds that one user by email, compares the hash, and does not create a new user."


// 5. Indexing and query optimization

// Without an index, the database checks every document. That is a collection scan.
// An index is a sorted side-structure, like the index at the back of a book.

// Example:
// 1 million users. Login runs User.findOne({ email }).
// No index: the database may read all 1 million documents.
// Unique index on email: it jumps almost directly to that email.

// In this project the email field is unique: true, so MongoDB builds a unique index.
// Refresh tokens index tokenHash as unique, and expiresAt with expireAfterSeconds: 0
// so MongoDB can delete expired refresh tokens by itself.

// An index is not free. Every insert and update must also update the index.
// Index fields you filter or sort on (email, user id, createdAt).
// Do not index every field "just in case".

// How you know a query is slow:
// It gets slower as the table grows.
// You filter on a field that has no index.
// You return whole documents when the screen only needs name and email.
// You do work in a loop that could be one query. Example of the slow version:
// for each user id, run a separate findById. That is N queries.
// The faster version is one query: find({ _id: { $in: ids } }).


// 6. Pagination and filtering

// Never send the entire table to the client once the data is real.
// The client asks for one page.

// GET /api/users?role=admin&sort=name&page=2&limit=20

// page 2 and limit 20 means "skip the first 20, return the next 20".
// In MongoDB that is:
// User.find({ role: "admin" }).sort({ name: 1 }).skip(20).limit(20)

// Also return the total so the UI can show "page 2 of 15":
// { data: [ ...20 users ], page: 2, limit: 20, total: 300 }

// Filtering means the database does the search, not the browser.
// Bad: download 100,000 users and filter in React.
// Good: GET /api/users?email=mohit@gmail.com and let the index find one document.

// The in-memory /api/users list in this project returns every user.
// That is fine for two or three practice records. Say that clearly in an interview:
// "The practice route returns the full array. A production list would be paginated."


// 7. Caching (Redis)

// A cache stores an answer you already computed so the next request skips the slow work.
// Redis is an in-memory key-value store used as a cache. It is very fast and can expire keys.

// Example:
// The homepage needs "top 10 products". The SQL query takes 200ms.
// First request: run the query, save the JSON in Redis for 60 seconds.
//   SET products:top10 "<json>" EX 60
// Next requests for 60 seconds: GET products:top10 and return it. No database hit.
// After a product price changes, delete the key so the next request rebuilds it.
//   DEL products:top10

// Cache data that is read often and changes rarely (product list, public profile).
// Do not cache a password check. Do not cache a bank balance for a long time.

// Simple rule to say out loud:
// "If the data must be fresh and correct every time, read the database.
// If many users ask for the same slow read, cache it with a short expiry."


// 8. Background jobs

// An HTTP request should finish quickly. Some work is slow or can wait:
// sending email, resizing an image, generating a report, calling a payment webhook again.

// Bad: the register request waits 4 seconds for an email provider, then responds.
// The user stares at a spinner, and a timeout looks like a failed registration
// even if the user row was already saved.

// Good: save the user, respond 201 immediately, and push a job onto a queue.
// A worker process, separate from the web server, picks up the job and sends the email.
// If the email fails, the worker retries. The user's account already exists.

// Example job:
// { type: "send-welcome-email", to: "mohit@gmail.com", userId: "..." }

// Tools people mention: BullMQ with Redis, or a simple jobs collection in MongoDB
// that a worker polls. You do not need the tool name as much as the idea:
// the request records the work, a worker does the work later.


// 9. A short answer you can give

// "Day 4 is about keeping data and keeping the API fast.
// SQL tables or MongoDB documents store the data after the server restarts.
// The schema decides the fields, and indexes make lookups like email fast.
// CRUD is create, read, update, delete, which map to POST, GET, PUT, and DELETE.
// Lists should be filtered and paginated.
// Redis caches repeated reads.
// Slow side effects such as email go to a background job so the HTTP response stays quick."
