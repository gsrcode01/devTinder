const express = require("express");
const requestsRouter = express.Router();
const ConnectionRequest = require("../models/connectionRequest");
const User = require("../models/user");\nconst pairKey = require("../models/pairKey");
const { userAuth } = require("../middlewares/auth");

requestsRouter.post(
    "/request/send/:status/:toUserId",
    userAuth,
    async (req, res) => {
        try {
            const fromUserId = req.user._id;
            const toUserId = req.params.toUserId;
            const status = req.params.status;

            const allowedStatus = ["interested", "ignored"];
            if (!allowedStatus.includes(status)) {
                return res.status(400).json({ message: "Invalid status type: " + status });
            }

            const toUser = await User.findById(toUserId);
            if (!toUser) {
                return res.status(404).json({ message: "User not found!" });
            }

            const connectionRequest = new ConnectionRequest({
                fromUserId,
                toUserId,
                status,
            });

            let data;
            try {
                data = await connectionRequest.save();
            } catch (error) {
                if (error.code !== 11000) throw error;
                const existing = await ConnectionRequest.findOne({ pairKey: pairKey(fromUserId, toUser._id) });
                if (existing?.fromUserId.equals(fromUserId) && existing.status === status && !existing.blockedBy.length) {
                    return res.json({ data: existing });
                }
                return res.status(409).json({ message: "You already have an interaction with this member." });
            }

            res.json({
                message: `${req.user.firstName} is ${status} in ${toUser.firstName}`,
                data: data,
            });
        } catch (err) {
            res.status(400).send("Error: " + err.message);
        }
    }
);

requestsRouter.post(
    "/request/review/:status/:requestId",
    userAuth,
    async (req, res) => {
        try {
            const loggedInUser = req.user;
            const { status, requestId } = req.params;

            const allowedStatus = ["accepted", "rejected"];
            if (!allowedStatus.includes(status)) {
                return res.status(400).json({ message: "Invalid status type: " + status });
            }

            const data = await ConnectionRequest.findOneAndUpdate(
                { _id: requestId, toUserId: loggedInUser._id, status: "interested", "blockedBy.0": { $exists: false } },
                { $set: { status } },
                { returnDocument: "after", runValidators: true },
            );
            if (!data) {
                return res
                    .status(404)
                    .json({ message: "Connection request not found" });
            }

            res.json({ message: "Connection request " + status, data });
        } catch (err) {
            res.status(400).send("Error: " + err.message);
        }
    }
);

module.exports = requestsRouter;

\n\n\n