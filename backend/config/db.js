async function connectDB() {
  if (!process.env.MONGO_URI) {
    console.log("MONGO_URI is not set. Auth data is kept in memory for this process.");
    return;
  }

  const mongoose = require("mongoose");
  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB connected");
}

module.exports = { connectDB };
