const express = require("express");\nconst mongoose = require("mongoose");\n\nconst userRouter = express.Router();\nconst { userAuth } = require("../middlewares/auth");\nconst ConnectionRequest = require("../models/connectionRequest");\nconst User = require("../models/user");\nconst { getIndiaDevelopers } = require("../utils/githubDiscovery");\n\nconst USER_SAFE_DATA = "firstName lastName photourl age gender about skills";\n\n// Get all pending received connection requests\nuserRouter.get("/user/requests/received", userAuth, async (req, res) => {\n    try {\n        const loggedInUser = req.user;\n        const connectionRequests = await ConnectionRequest.find({\n            toUserId: loggedInUser._id,\n            status: "interested",\n            "blockedBy.0": { $exists: false },\n        }).populate("fromUserId", USER_SAFE_DATA);\n\n        res.json({\n            message: "Data fetched successfully",\n            data: connectionRequests,\n        });\n    } catch (err) {\n        res.status(400).send("Error: " + err.message);\n    }\n});\n\n// Get all connections of the user\nuserRouter.get("/user/connections", userAuth, async (req, res) => {\n    try {\n        const loggedInUser = req.user;\n\n        const connectionRequests = await ConnectionRequest.find({\n            "blockedBy.0": { $exists: false },\n            $or: [\n                { toUserId: loggedInUser._id, status: "accepted" },\n                { fromUserId: loggedInUser._id, status: "accepted" },\n            ],\n        })\n            .populate("fromUserId", USER_SAFE_DATA)\n            .populate("toUserId", USER_SAFE_DATA);\n\n        const data = connectionRequests.map((row) => {\n            if (row.fromUserId._id.toString() === loggedInUser._id.toString()) {\n                return row.toUserId;\n            }\n            return row.fromUserId;\n        });\n\n        res.json({ data });\n    } catch (err) {\n        res.status(400).json({ message: err.message });\n    }\n});\n\nuserRouter.get("/feed/github", userAuth, async (req, res) => {\n    const page = Number(req.query.page ?? 1);\n    if (!Number.isInteger(page) || page < 1 || page > 100) {\n        return res.status(400).json({ message: "Page must be between 1 and 100." });\n    }\n\n    try {\n        res.json(await getIndiaDevelopers(page));\n    } catch (error) {\n        const rateLimited = error.status === 429;\n        res.status(rateLimited ? 429 : 502).json({\n            message: rateLimited\n                ? "GitHub discovery reached its rate limit. Try again later."\n                : "GitHub discovery is temporarily unavailable.",\n        });\n    }\n});\n\nfunction searchPattern(value) {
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

module.exports = userRouter;\n\n\n