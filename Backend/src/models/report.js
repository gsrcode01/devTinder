const mongoose = require("mongoose");

const schema = new mongoose.Schema({
    reporterId: { type: mongoose.Schema.Types.ObjectId, required: true },
    targetUserId: { type: mongoose.Schema.Types.ObjectId, required: true },
    messageId: mongoose.Schema.Types.ObjectId,
    reason: { type: String, required: true, maxlength: 500 },
    status: { type: String, default: "pending" },
}, { timestamps: true });

schema.index({ status: 1, createdAt: 1 });

module.exports = mongoose.model("Report", schema);\n\n