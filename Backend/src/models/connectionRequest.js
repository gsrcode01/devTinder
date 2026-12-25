const mongoose = require("mongoose");
const pairKey = require("./pairKey");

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
        pairKey: { type: String, required: true },
        blockedBy: { type: [mongoose.Schema.Types.ObjectId], default: [] },
        messageRevision: { type: Number, default: 0 },
        status: {
            type: String,
            required: true,
            enum: {
                values: ["ignored", "interested", "accepted", "rejected"],
                message: `{VALUE} is not a valid status.`,
            },
        },
    },
    {
        timestamps: true,
        autoIndex: false,
    }
);

connectionRequestSchema.index({ pairKey: 1 }, { unique: true });
connectionRequestSchema.index({ fromUserId: 1, toUserId: 1 });
connectionRequestSchema.index({ toUserId: 1, status: 1 });

connectionRequestSchema.pre("validate", function () {
    const connectionRequest = this;
    if (!connectionRequest.fromUserId || !connectionRequest.toUserId) return;
    connectionRequest.pairKey = pairKey(connectionRequest.fromUserId, connectionRequest.toUserId);
    if (connectionRequest.fromUserId.equals(connectionRequest.toUserId)) {
        throw new Error("Cannot send connection request to yourself!");
    }
});

const connectionRequestModel = mongoose.model(
    "ConnectionRequest",
    connectionRequestSchema
);

module.exports = connectionRequestModel;
