const express = require("express");
const mongoose = require("mongoose");

const userRouter = express.Router();
const { userAuth } = require("../middlewares/auth");
const ConnectionRequest = require("../models/connectionRequest");
const User = require("../models/user");
const { getIndiaDevelopers } = require("../utils/githubDiscovery");

const USER_SAFE_DATA = "firstName lastName photourl age gender about skills";

// Get all pending received connection requests
userRouter.get("/user/requests/received", userAuth, async (req, res) => {
    try {
        const loggedInUser = req.user;
        const connectionRequests = await ConnectionRequest.find({
            toUserId: loggedInUser._id,
            status: "interested",
            "blockedBy.0": { $exists: false },
        }).populate("fromUserId", USER_SAFE_DATA);

        res.json({
            message: "Data fetched successfully",
            data: connectionRequests,
        });
    } catch (err) {
        res.status(400).send("Error: " + err.message);
    }
});

// Get all connections of the user
userRouter.get("/user/connections", userAuth, async (req, res) => {
    try {
        const loggedInUser = req.user;

        const connectionRequests = await ConnectionRequest.find({
            "blockedBy.0": { $exists: false },
            $or: [
                { toUserId: loggedInUser._id, status: "accepted" },
                { fromUserId: loggedInUser._id, status: "accepted" },
            ],
        })
            .populate("fromUserId", USER_SAFE_DATA)
            .populate("toUserId", USER_SAFE_DATA);

        const data = connectionRequests.map((row) => {
            if (row.fromUserId._id.toString() === loggedInUser._id.toString()) {
                return row.toUserId;
            }
            return row.fromUserId;
        });

        res.json({ data });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

userRouter.get("/feed/github", userAuth, async (req, res) => {
    const page = Number(req.query.page ?? 1);
    if (!Number.isInteger(page) || page < 1 || page > 100) {
        return res.status(400).json({ message: "Page must be between 1 and 100." });
    }

    try {
        res.json(await getIndiaDevelopers(page));
    } catch (error) {
        const rateLimited = error.status === 429;
        res.status(rateLimited ? 429 : 502).json({
            message: rateLimited
                ? "GitHub discovery reached its rate limit. Try again later."
                : "GitHub discovery is temporarily unavailable.",
        });
    }
});

function searchPattern(value) {
    return new RegExp(value.trim().slice(0, 80).replace(/[.*+?^$(){}|[\]\\]/g, "\\$&"), "i");
}

userRouter.get("/feed", userAuth, async (req, res) => {
    const { cursor, search, role, skills } = req.query;
    if (cursor !== undefined && !mongoose.isObjectIdOrHexString(cursor)) {
        return res.status(400).json({ message: "Invalid discovery cursor." });
    }
    const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 30));
    try {
        const userId = req.user._id;
        const interactions = await ConnectionRequest.find({
            $or: [{ fromUserId: userId }, { toUserId: userId }],
        }).select("fromUserId toUserId").lean();
        const excluded = [userId, ...interactions.map(({ fromUserId, toUserId }) =>
            fromUserId.equals(userId) ? toUserId : fromUserId
        )];
        const filter = {
            _id: { $nin: excluded, ...(cursor ? { $gt: cursor } : {}) },
            emailId: { $not: /^dev\d+_[^@]+@devtinder\.io$/i },
        };
        const criteria = [];
        if (typeof search === "string" && search.trim()) {
            const name = search.trim().split(/\s+/).slice(0, 4);
            const text = searchPattern(search);
            criteria.push({ $or: [
                { $and: name.map((part) => ({
                    $or: [{ firstName: searchPattern(part) }, { lastName: searchPattern(part) }],
                })) },
                { about: text }, { skills: text },
            ] });
        }
        if (typeof role === "string" && role.trim()) {
            const text = searchPattern(role);
            criteria.push({ $or: [{ about: text }, { skills: text }] });
        }
        if (typeof skills === "string" && skills.trim()) {
            criteria.push({ skills: { $in: skills.split(",").filter((skill) => skill.trim()).slice(0, 12).map(searchPattern) } });
        }
        if (criteria.length) filter.$and = criteria;

        const rows = await User.find(filter).select(USER_SAFE_DATA).sort({ _id: 1 }).limit(limit + 1).lean();
        const data = rows.slice(0, limit);
        const nextCursor = rows.length > limit ? String(data.at(-1)._id) : null;
        res.json({ data, nextCursor });
    } catch {
        res.status(503).json({ message: "Could not load developers. Try again." });
    }
});

module.exports = userRouter;
