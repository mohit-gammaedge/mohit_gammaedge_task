if (process.env.MONGO_URI) {
  module.exports = {
    User: require("./user"),
    RefreshToken: require("./refreshToken"),
  };
} else {
  module.exports = require("./memory");
}
