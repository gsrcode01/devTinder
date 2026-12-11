const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { promisify } = require("node:util");
const { execFile } = require("node:child_process");
const { test } = require("node:test");
const mongoose = require("mongoose");

const run = promisify(execFile);

test("relationship migration archives duplicates and can be rerun", async (t) => {
    const name = "devtinder_migration_" + randomUUID().replaceAll("-", "");
    const uri = new URL(process.env.MONGODB_TEST_URI);
    uri.pathname = "/" + name;
    await mongoose.connect(uri.href, { serverSelectionTimeoutMS: 5000 });
    t.after(async () => {
        try { await mongoose.connection.dropDatabase(); }
        finally { await mongoose.disconnect(); }
    });
    const rows = mongoose.connection.collection("connectionrequests");
    const archive = mongoose.connection.collection("connectionrequestarchives");
    const alice = new mongoose.Types.ObjectId();
    const bob = new mongoose.Types.ObjectId();
    const { insertedIds } = await rows.insertMany([
        { fromUserId: alice, toUserId: bob, status: "interested" },
        { fromUserId: bob, toUserId: alice, status: "accepted" },
    ]);
    const migrate = () => run(process.execPath, ["src/scripts/migrateRelationships.js", "--apply"], {
        env: { ...process.env, MONGODB_URI: uri.href },
    });
    await migrate();
    await migrate();
    const kept = await rows.findOne();
    assert.ok(kept._id.equals(insertedIds[1]));
    assert.ok((await archive.findOne({ _id: insertedIds[0] })).keptRelationshipId.equals(kept._id));
    assert.equal(await rows.countDocuments(), 1);
    await assert.rejects(rows.insertOne({
        pairKey: kept.pairKey, fromUserId: alice, toUserId: bob, status: "ignored",
    }), { code: 11000 });
});\n\n