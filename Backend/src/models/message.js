const mongoose = require("mongoose");

const schema = new mongoose.Schema({
    relationshipId: { type: mongoose.Schema.Types.ObjectId, required: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, required: true },
    clientMessageId: { type: String, required: true },
    text: { type: String, required: true, maxlength: 2000 },
}, { timestamps: true });

schema.index({ relationshipId: 1, _id: -1 });
schema.index({ relationshipId: 1, senderId: 1, clientMessageId: 1 }, { unique: true });

module.exports = mongoose.model("Message", schema);\n\n