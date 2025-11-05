const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // ✅ Capitalized
  date: { type: Date, default: Date.now },
  content: String,
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }] // ✅ Capitalized
});

module.exports = mongoose.model("Post", postSchema); // ✅ Capitalized
