const crypto = require("crypto");

function matches(doc, query) {
  return Object.entries(query).every(([key, value]) => String(doc[key]) === String(value));
}

function withId(doc) {
  return { ...doc, id: doc._id };
}

function createCollection(uniqueFields = []) {
  const items = [];

  return {
    async create(data) {
      for (const field of uniqueFields) {
        if (data[field] != null && items.some((doc) => doc[field] === data[field])) {
          const error = new Error(`Duplicate value for ${field}`);
          error.code = 11000;
          throw error;
        }
      }

      const doc = {
        ...data,
        _id: crypto.randomBytes(12).toString("hex"),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      items.push(doc);
      return withId(doc);
    },

    findOne(query) {
      const found = items.find((doc) => matches(doc, query));
      const promise = Promise.resolve(found ? withId(found) : null);
      promise.select = () => promise;
      return promise;
    },

    async findById(id) {
      const found = items.find((doc) => doc._id === String(id));
      return found ? withId(found) : null;
    },

    async findOneAndDelete(query) {
      const index = items.findIndex((doc) => matches(doc, query));
      if (index === -1) return null;
      const [doc] = items.splice(index, 1);
      return withId(doc);
    },

    async deleteOne(query) {
      const index = items.findIndex((doc) => matches(doc, query));
      if (index === -1) return { deletedCount: 0 };
      items.splice(index, 1);
      return { deletedCount: 1 };
    },

    async deleteMany(query) {
      let deletedCount = 0;
      for (let i = items.length - 1; i >= 0; i -= 1) {
        if (matches(items[i], query)) {
          items.splice(i, 1);
          deletedCount += 1;
        }
      }
      return { deletedCount };
    },
  };
}

const User = createCollection(["email"]);
const RefreshToken = createCollection(["tokenHash"]);

module.exports = { User, RefreshToken };
