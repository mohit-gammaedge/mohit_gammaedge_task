// SQL vs NoSQL in Depth
// 1. What is a Database?

// A database is an organized system for storing, retrieving, updating, and managing data persistently. Databases fall into two broad families: SQL (relational) and NoSQL (non-relational).

// 2. SQL (Relational Databases)

// SQL stands for Structured Query Language. It is the language used to talk to relational databases (RDBMS). Examples: PostgreSQL, MySQL, SQLite, Oracle, SQL Server.

// Core idea

// Data is stored in tables (like Excel sheets) made of rows (records) and columns (fields). The structure (schema) is defined up front and every row must follow it.

// users

// id (PK)	name	email
// 1	Mohit	mohit@test.com
// 2	Riya	riya@test.com

// orders

// id (PK)	user_id (FK)	amount
// 101	1	500
// 102	1	250
// 103	2	900
// Key concepts
// Primary key (PK): uniquely identifies each row.
// Foreign key (FK): a column that references another table's primary key, creating a relationship.
// Relationships: one-to-one, one-to-many (a user has many orders), many-to-many (students and courses, via a join table).
// Normalization: splitting data into separate tables to avoid duplication. A user's email is stored once, not in every order.
// JOIN: combines rows from multiple tables in one query.
// Fixed schema: you define columns and types first. Changing it later needs a migration (ALTER TABLE).
// Basic SQL
// sql
// -- Create
// CREATE TABLE users (
//   id SERIAL PRIMARY KEY,
//   name VARCHAR(50) NOT NULL,
//   email VARCHAR(100) UNIQUE NOT NULL
// );

// -- Insert
// INSERT INTO users (name, email) VALUES ('Mohit', 'mohit@test.com');

// -- Read
// SELECT * FROM users WHERE email = 'mohit@test.com';

// -- Update
// UPDATE users SET name = 'Mohit Joshi' WHERE id = 1;

// -- Delete
// DELETE FROM users WHERE id = 1;

// -- Join: each user with their orders
// SELECT u.name, o.amount
// FROM users u
// JOIN orders o ON o.user_id = u.id
// WHERE o.amount > 300;
// ACID properties (SQL's biggest strength)

// A transaction is a group of operations that succeed or fail as one unit.

// Letter	Meaning	Example (bank transfer)
// Atomicity	All or nothing	Debit and credit both happen, or neither does
// Consistency	Data always follows the rules	Balance can't go negative if constrained
// Isolation	Concurrent transactions don't interfere	Two transfers don't corrupt each other
// Durability	Committed data survives crashes	Money isn't lost after a power cut
// sql
// BEGIN;
// UPDATE accounts SET balance = balance - 500 WHERE id = 1;
// UPDATE accounts SET balance = balance + 500 WHERE id = 2;
// COMMIT;   -- or ROLLBACK if anything fails
// Pros
// Strong consistency and reliable transactions
// Powerful querying (joins, aggregations, GROUP BY)
// Data integrity through constraints (UNIQUE, NOT NULL, foreign keys)
// Mature, standardized, huge ecosystem
// Cons
// Rigid schema, so schema changes need migrations
// Joins get expensive on huge datasets
// Traditionally scales vertically (a bigger machine). Horizontal scaling is possible but harder.


// NoSQL (Non-Relational Databases)

// NoSQL means "Not Only SQL". It is a family of databases that don't use the table-and-row model and usually offer a flexible schema and easy horizontal scaling.

// The four main types

// 1. Document databases: MongoDB, CouchDB, Firestore
// Data is stored as JSON-like documents. Related data can be embedded inside one document.

// json
// {
//   "_id": "u1",
//   "name": "Mohit",
//   "email": "mohit@test.com",
//   "orders": [
//     { "id": 101, "amount": 500 },
//     { "id": 102, "amount": 250 }
//   ]
// }

// Best for: apps, CMS, catalogs, user profiles. This is what you're using with Mongoose.

// 2. Key-value stores: Redis, DynamoDB, Memcached
// Like a giant dictionary: key → value. Extremely fast.

// session:abc123 → { userId: 1, role: "admin" }

// Best for: caching, sessions, rate limiting, leaderboards.

// 3. Column-family (wide-column): Cassandra, HBase
// Data is organized by columns and partitions, built for massive write volume across many servers.
// Best for: time-series, IoT, logs, analytics at huge scale.

// 4. Graph databases: Neo4j, Amazon Neptune
// Stores nodes and edges (relationships) directly.
// Best for: social networks, recommendation engines, fraud detection.

// Basic MongoDB operations
// js
// // Create
// await User.create({ name: "Mohit", email: "mohit@test.com" });

// // Read
// await User.find({ role: "admin" });s

// // Update
// await User.updateOne({ _id: id }, { $set: { name: "Mohit Joshi" } });

// // Delete
// await User.deleteOne({ _id: id });
// Key concepts
// Flexible (dynamic) schema: documents in one collection can have different fields. (Mongoose adds optional schema rules on top.)
// Denormalization and embedding: data that is read together is stored together, so there are no joins and reads are fast. The cost is duplication.
// Horizontal scaling (sharding): data is spread across many servers.
// BASE (instead of ACID, in many NoSQL systems): Basically Available, Soft state, Eventually consistent. Updates may take a moment to appear on all nodes.

