const express = require("express");
const mongoose = require("mongoose");
const Message = require("../models/message");
const Relationship = require("../models/connectionRequest");
const User = require("../models/user");
const Report = require("../models/report");
const pairKey = require("../models/pairKey");
const { userAuth } = require("../middlewares/auth");

const router = express.Router();
const canChat = (viewer, target) => ({
    pairKey: pairKey(viewer, target), status: "accepted", "blockedBy.0": { $exists: false },
});
const validTarget = (viewer, target) =>
    mongoose.isObjectIdOrHexString(target) && !viewer.equals(target);

router.get("/conversations/:userId/messages", userAuth, async (req, res) => {
    const { userId } = req.params;
    const { before } = req.query;
    if (!validTarget(req.user._id, userId) ||
        (before !== undefined && !mongoose.isObjectIdOrHexString(before))) return res.sendStatus(400);
    try {
        const relation = await Relationship.findOne(canChat(req.user._id, userId));
        if (!relation) return res.sendStatus(404);
        const filter = { relationshipId: relation._id };
        if (before) filter._id = { $lt: before };
        const messages = await Message.find(filter).sort({ _id: -1 }).limit(51).lean();
        const data = messages.slice(0, 50);
        res.json({ data: data.reverse(), before: messages.length > 50 ? String(data[0]._id) : null });
    } catch {
        res.status(503).json({ message: "Could not load messages. Try again." });
    }
});

router.post("/conversations/:userId/messages", userAuth, async (req, res) => {
    const viewer = req.user._id;
    const { userId } = req.params;
    const { text, clientMessageId } = req.body ?? {};
    if (!validTarget(viewer, userId) || typeof text !== "string" || !text.trim() || text.trim().length > 2000 ||
        typeof clientMessageId !== "string" || !/^[0-9a-f-]{36}$/i.test(clientMessageId)) return res.sendStatus(400);
    try {
        const message = await mongoose.connection.transaction(async (session) => {
            // A write to the relationship serializes sends with blocks.
            const relation = await Relationship.findOneAndUpdate(
                canChat(viewer, userId), { $inc: { messageRevision: 1 } }, { session },
            );
            if (!relation) return null;
            const key = { relationshipId: relation._id, senderId: viewer, clientMessageId };
            return Message.findOneAndUpdate(key, { $setOnInsert: { text: text.trim() } },
                { upsert: true, returnDocument: "after", session, runValidators: true });
        });
        if (!message) return res.sendStatus(404);
        res.json({ data: message });
    } catch {
        res.status(503).json({ message: "Could not send your message. Try again." });
    }
});

router.post("/members/:userId/block", userAuth, async (req, res) => {
    const viewer = req.user._id;
    const { userId } = req.params;
    if (!validTarget(viewer, userId)) return res.sendStatus(400);
    try {
        if (!await User.exists({ _id: userId })) return res.sendStatus(404);
        const filter = { pairKey: pairKey(viewer, userId) };
        const update = {
            $addToSet: { blockedBy: viewer },
            $setOnInsert: { fromUserId: viewer, toUserId: userId, status: "ignored" },
        };
        try {
            await Relationship.updateOne(filter, update, { upsert: true });
        } catch (error) {
            if (error.code !== 11000) throw error;
            await Relationship.updateOne(filter, update);
        }
        res.sendStatus(204);
    } catch {
        res.status(503).json({ message: "Could not block this member. Try again." });
    }
});

router.post("/members/:userId/report", userAuth, async (req, res) => {
    const viewer = req.user._id;
    const { userId } = req.params;
    const { reason, messageId } = req.body ?? {};
    if (!validTarget(viewer, userId) || typeof reason !== "string" ||
        !reason.trim() || reason.trim().length > 500) return res.sendStatus(400);
    try {
        if (!await User.exists({ _id: userId })) return res.sendStatus(404);
        if (messageId !== undefined) {
            if (!mongoose.isObjectIdOrHexString(messageId)) return res.sendStatus(400);
            const relation = await Relationship.findOne({ pairKey: pairKey(viewer, userId), status: "accepted" });
            if (!relation || !await Message.exists({
                _id: messageId, relationshipId: relation._id, senderId: userId,
            })) return res.sendStatus(404);
        }
        await Report.create({ reporterId: viewer, targetUserId: userId, messageId, reason: reason.trim() });
        res.sendStatus(201);
    } catch {
        res.status(503).json({ message: "Could not submit your report. Try again." });
    }
});

module.exports = router;\n\n\n