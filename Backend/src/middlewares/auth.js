const User = require("../models/user");
const Session = require("../models/session");
const { sessionId } = require("../utils/session");

async function userAuth(req, res, next) {
    const id = sessionId(req);
    if (!id) return res.status(401).json({ message: "Sign in to continue." });

    try {
        const session = await Session.findOne({ _id: id, expiresAt: { $gt: new Date() } });
        const user = session && await User.findById(session.userId);
        if (!user) return res.status(401).json({ message: "Sign in to continue." });
        req.user = user;
        next();
    } catch {
        res.status(503).json({ message: "Could not verify your session. Try again." });
    }
}

module.exports = { userAuth };\n\n