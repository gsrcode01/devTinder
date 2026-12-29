const assert = require("node:assert/strict");
const { randomBytes, randomUUID } = require("node:crypto");
const { once } = require("node:events");
const { test } = require("node:test");
const mongoose = require("mongoose");

test("members can connect, with cookie sessions and authorization enforced", async (t) => {
    assert.ok(process.env.MONGODB_TEST_URI, "Set MONGODB_TEST_URI to a disposable MongoDB server.");
    process.env.JWT_SECRET = randomBytes(32).toString("hex");
    const app = require("../src/app");
    const Relationship = require("../src/models/connectionRequest");
    const User = require("../src/models/user");
    const Session = require("../src/models/session");
    await mongoose.connect(process.env.MONGODB_TEST_URI, {
        dbName: "devtinder_test_" + randomUUID().replaceAll("-", ""),
        serverSelectionTimeoutMS: 5000,
    });
    t.after(async () => {
        try { await mongoose.connection.dropDatabase(); }
        finally { await mongoose.disconnect(); }
    });
    const Message = require("../src/models/message");
    const Report = require("../src/models/report");
    await Promise.all([Relationship.createIndexes(), User.init(), Session.init(), Message.init(), Report.init()]);

    const server = app.listen(0, "127.0.0.1");
    t.after(() => new Promise((resolve) => server.close(resolve)));
    await once(server, "listening");
    const url = "http://127.0.0.1:" + server.address().port;

    function browser() {
        let cookie = "";
        return {
            get cookie() { return cookie; },
            async request(path, { method = "GET", body, headers = {} } = {}) {
                const res = await fetch(url + path, {
                    method,
                    headers: {
                        ...(cookie && { Cookie: cookie }),
                        "Content-Type": "application/json",
                        "X-DevTinder-Request": "1",
                        Origin: "http://localhost:5173",
                        ...headers,
                    },
                    body: body === undefined ? undefined : JSON.stringify(body),
                });
                const next = res.headers.get("set-cookie");
                if (next) cookie = next.split(";")[0];
                return res;
            },
        };
    }
    const password = "Example!Pass123";
    async function signup(firstName) {
        const client = browser();
        const response = await client.request("/signup", {
            method: "POST", body: { firstName, lastName: "Example", emailId: firstName + "@example.com", password },
        });
        assert.equal(response.status, 201);
        assert.match(response.headers.get("set-cookie"), /HttpOnly/i);
        assert.match(response.headers.get("set-cookie"), /SameSite=Lax/i);
        const payload = await response.json();
        assert.equal(payload.token, undefined);
        assert.equal(payload.data.password, undefined);
        return { client, id: payload.data._id, firstName };
    }
    const guest = browser();
    const signedOut = await guest.request("/profile/view");
    assert.equal(signedOut.status, 401);
    assert.equal(signedOut.headers.get("x-devtinder-session"), "1");
    assert.match(signedOut.headers.get("access-control-expose-headers"), /X-DevTinder-Session/i);
    const alice = await signup("Alice");
    const charlie = await signup("Charlie");
    const bob = await signup("Bobby");

    const edit = await bob.client.request("/profile/edit", {
        method: "PATCH", body: { about: "Backend developer", skills: ["Rust"] },
    });
    assert.equal(edit.status, 200);
    const restored = await bob.client.request("/profile/view");
    assert.equal(restored.headers.get("x-devtinder-session"), "1");
    assert.deepEqual((await restored.json()).data.skills, ["Rust"]);
    assert.equal((await bob.client.request("/feed", { headers: { Origin: "https://untrusted.example" } })).status, 403);
    assert.equal((await bob.client.request("/profile/edit", {
        method: "PATCH", body: { about: "Invalid change" }, headers: { "X-DevTinder-Request": "" },
    })).status, 403);
    assert.equal((await guest.request("/profile/view", {
        headers: { Authorization: "Bearer " + bob.client.cookie.split("=")[1] },
    })).status, 401);

    const page = await (await alice.client.request("/feed?limit=1")).json();
    assert.equal(page.data[0]._id, charlie.id);
    const match = await (await alice.client.request("/feed?limit=1&search=Bobby%20Example&role=Backend&skills=Rust")).json();
    assert.equal(match.data[0]._id, bob.id);
    const action = (member, target, status = "interested") =>
        member.client.request("/request/send/" + status + "/" + target.id, { method: "POST" });
    assert.equal((await action(alice, charlie, "ignored")).status, 200);
    const next = await (await alice.client.request("/feed?limit=1&cursor=" + page.nextCursor)).json();
    assert.equal(next.data[0]._id, bob.id);

    const [send, duplicate, reverse] = await Promise.all([action(alice, bob), action(alice, bob), action(bob, alice)]);
    assert.equal(await Relationship.countDocuments({ pairKey: [alice.id, bob.id].sort().join(":") }), 1);
    assert.ok([send, duplicate, reverse].some((res) => res.status === 200));
    const winner = await Relationship.findOne({ pairKey: [alice.id, bob.id].sort().join(":") });
    const sender = String(winner.fromUserId) === alice.id ? alice : bob;
    const recipient = sender === alice ? bob : alice;
    assert.equal((await action(sender, recipient)).status, 200);
    const received = await (await recipient.client.request("/user/requests/received")).json();
    assert.equal(received.data[0]._id, String(winner._id));

    const review = (member, status, id) =>
        member.client.request("/request/review/" + status + "/" + id, { method: "POST" });
    assert.equal((await review(charlie, "accepted", winner.id)).status, 404);
    assert.equal((await review(sender, "accepted", winner.id)).status, 404);
    assert.equal((await review(recipient, "accepted", winner.id)).status, 200);
    for (const [member, other] of [[alice, bob], [bob, alice]]) {
        const response = await member.client.request("/user/connections");
        assert.deepEqual((await response.json()).data.map((entry) => entry._id), [other.id]);
    }
    const requestToDecline = await (await action(bob, charlie)).json();
    assert.equal((await review(charlie, "rejected", requestToDecline.data._id)).status, 200);
    assert.equal((await (await charlie.client.request("/user/connections")).json()).data.length, 0);

    const conversation = (client, target) => client.request("/conversations/" + target + "/messages");
    const sendMessage = (client, target, body) =>
        client.request("/conversations/" + target + "/messages", { method: "POST", body });
    const clientMessageId = randomUUID();
    const messageBody = { text: "Let's work on Rust together.", clientMessageId };
    assert.equal((await sendMessage(alice.client, bob.id, { text: " ", clientMessageId })).status, 400);
    assert.equal((await sendMessage(charlie.client, bob.id, messageBody)).status, 404);
    const posted = await sendMessage(alice.client, bob.id, messageBody);
    assert.equal(posted.status, 200);
    const message = (await posted.json()).data;
    const repeated = await sendMessage(alice.client, bob.id, messageBody);
    assert.equal((await repeated.json()).data._id, message._id);
    for (const [member, other] of [[alice, bob], [bob, alice]]) {
        const history = await (await conversation(member.client, other.id)).json();
        assert.deepEqual(history.data.map((row) => row.text), [messageBody.text]);
    }

    const report = (client, target, body) =>
        client.request("/members/" + target + "/report", { method: "POST", body });
    assert.equal((await report(charlie.client, alice.id, { reason: "Unrelated", messageId: message._id })).status, 404);
    assert.equal((await report(bob.client, alice.id, { reason: "Review", messageId: message._id })).status, 201);
    assert.equal(await Report.countDocuments({ reporterId: bob.id }), 1);
    assert.equal((await bob.client.request("/members/" + alice.id + "/block", { method: "POST" })).status, 204);
    assert.equal((await conversation(alice.client, bob.id)).status, 404);
    assert.equal((await sendMessage(alice.client, bob.id, messageBody)).status, 404);
    assert.deepEqual((await (await alice.client.request("/user/connections")).json()).data, []);

    const newPassword = "Another!Pass456";
    assert.equal((await bob.client.request("/profile/password", {
        method: "PATCH", body: { currentPassword: password, newPassword },
    })).status, 200);
    const second = browser();
    const login = (value) => second.request("/login", {
        method: "POST", body: { emailId: "Bobby@example.com", password: value },
    });
    assert.equal((await login(password)).status, 400);
    assert.equal((await login(newPassword)).status, 200);
    const loggedOutCookie = second.cookie;
    assert.equal((await second.request("/logout", { method: "POST" })).status, 204);
    assert.equal((await guest.request("/profile/view", { headers: { Cookie: loggedOutCookie } })).status, 401);
    await login(newPassword);
    assert.equal((await bob.client.request("/logout/all", { method: "POST" })).status, 204);
    assert.equal((await second.request("/profile/view")).status, 401);
});
