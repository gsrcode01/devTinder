const mongoose = require("mongoose");\nconst pairKey = require("./pairKey");

const connectionRequestSchema = new mongoose.Schema(
    {
        fromUserId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        toUserId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        pairKey: { type: String, required: true },\n        blockedBy: { type: [mongoose.Schema.Types.ObjectId], default: [] },\n        messageRevision: { type: Number, default: 0 },\n        status: {
            type: String,
            required: true,
            enum: {
                values: ["ignored", "interested", "accepted", "rejected"],
                message: `{VALUE} is not a valid status.`,
            },
        },
    },
    {
        timestamps: true,\n        autoIndex: false,
    }
);

connectionRequestSchema.index({ pairKey: 1 }, { unique: true });\nconnectionRequestSchema.index({ fromUserId: 1, toUserId: 1 });\nconnectionRequestSchema.index({ toUserId: 1, status: 1 });

connectionRequestSchema.pre("validate", function () {
    const connectionRequest = this;
    if (!connectionRequest.fromUserId || !connectionRequest.toUserId) return;\n    connectionRequest.pairKey = pairKey(connectionRequest.fromUserId, connectionRequest.toUserId);\n    if (connectionRequest.fromUserId.equals(connectionRequest.toUserId)) {
        throw new Error("Cannot send connection request to yourself!");
    }
});

const connectionRequestModel = mongoose.model(
    "ConnectionRequest",
    connectionRequestSchema
);

module.exports = connectionRequestModel;

\n\n\n