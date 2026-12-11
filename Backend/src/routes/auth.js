const express = require("express");
const authRouter = express.Router();
const { validateSignUpData } = require("../utils/validation");
const User = require("../models/user");
const bcrypt = require("bcrypt");
const Session = require("../models/session");
const { userAuth } = require("../middlewares/auth");
const { startSession, sessionId, clearSession, accountData } = require("../utils/session");

authRouter.post('/signup', async (req, res) => {
    try {
        //Validation of the data provided
        validateSignUpData(req);
        const { firstName, lastName, emailId, password } = req.body;

        //encryption of the password
        const hashpass = await bcrypt.hash(password, 10);

        //creating a new instance of the user model
        const user = new User({
            firstName,
            lastName,
            emailId,
            password: hashpass,
        });

        const savedUser = await user.save();
        await startSession(res, savedUser);\n        res.status(201).json({ data: accountData(savedUser) });
    } catch (err) {
        if (err.code === 11000) return res.status(409).send("Could not register with this email");
        res.status(400).send("Could not create account. Check the submitted fields.");
    }
});

authRouter.post('/login', async (req, res) => {
    try {
        const { emailId, password } = req.body;
        if (typeof emailId !== "string" || typeof password !== "string") {
            return res.status(400).send("Invalid credentials");
        }
        const user = await User.findOne({ emailId: emailId });

        if (!user) {
            return res.status(400).send("Invalid credentials");
        }

        const isPassValid = await user.validatePassword(password);
        if (isPassValid) {
            await startSession(res, user);\n            res.json({ data: accountData(user) });
        } else {
            return res.status(400).send("Invalid credentials");
        }

    } catch {
        res.status(503).send("Could not sign in. Try again.");
    }
});

authRouter.post("/logout", async (req, res) => {
    try {
        const id = sessionId(req);
        if (id) await Session.deleteOne({ _id: id });
        clearSession(res);
        res.sendStatus(204);
    } catch {
        res.status(503).json({ message: "Could not sign out. Try again." });
    }
});

authRouter.post("/logout/all", userAuth, async (req, res) => {
    try {
        await Session.deleteMany({ userId: req.user._id });
        clearSession(res);
        res.sendStatus(204);
    } catch {
        res.status(503).json({ message: "Could not sign out all devices. Try again." });
    }
});

module.exports = authRouter;\n\n\n