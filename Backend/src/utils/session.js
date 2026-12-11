const { randomUUID } = require("node:crypto");
const jwt = require("jsonwebtoken");
const Session = require("../models/session");

const cookieName = "devtinder_session";
const lifetime = 7 * 24 * 60 * 60;
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
};

async function startSession(res, user) {
    const id = randomUUID();
    const token = jwt.sign({}, process.env.JWT_SECRET, {
        algorithm: "HS256", jwtid: id, expiresIn: lifetime,
    });
    await Session.create({ _id: id, userId: user._id, expiresAt: new Date(Date.now() + lifetime * 1000) });
    res.cookie(cookieName, token, { ...cookieOptions, maxAge: lifetime * 1000 });
}

function sessionId(req) {
    const token = req.cookies?.[cookieName];
    if (!token) return null;
    try {
        const { jti } = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
        return typeof jti === "string" ? jti : null;
    } catch {
        return null;
    }
}

function clearSession(res) {
    res.clearCookie(cookieName, cookieOptions);
}

function accountData(user) {
    const { _id, firstName, lastName, emailId, photourl, about, skills, age, gender } = user;
    return { _id, firstName, lastName, emailId, photourl, about, skills, age, gender };
}

module.exports = { startSession, sessionId, clearSession, accountData };\n\n