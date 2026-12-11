const mongoose = require("mongoose");
const connectDB = require("../config/database");
const Relationship = require("../models/connectionRequest");
const pairKey = require("../models/pairKey");

async function migrate() {
    await connectDB();
    const archive = mongoose.connection.collection("connectionrequestarchives");
    const priority = { accepted: 0, rejected: 1, interested: 2, ignored: 3 };
    const winners = new Map();
    const collection = Relationship.collection;
    for await (const row of collection.find().sort({ _id: 1 })) {
        const key = pairKey(row.fromUserId, row.toUserId);
        const current = winners.get(key);
        if (!current || priority[row.status] < priority[current.status]) winners.set(key, row);
    }

    let archived = 0;
    for await (const row of collection.find()) {
        const key = pairKey(row.fromUserId, row.toUserId);
        const winner = winners.get(key);
        if (row._id.equals(winner._id)) continue;
        await archive.updateOne({ _id: row._id }, {
            $setOnInsert: { ...row, keptRelationshipId: winner._id, archivedAt: new Date() },
        }, { upsert: true });
        await collection.deleteOne({ _id: row._id });
        archived++;
    }
    for (const [key, row] of winners) {
        await collection.updateOne({ _id: row._id }, { $set: { pairKey: key } });
    }

    await Relationship.createIndexes();
    console.log('Canonical relationships: ' + winners.size + '. Archived duplicates: ' + archived + '.');
}

if (!process.argv.includes("--apply")) {
    console.error("Stop the API, back up MongoDB, then rerun with --apply.");
    process.exitCode = 1;
} else {
    migrate().catch(() => {
        console.error("Relationship migration failed. Verify database access and rerun with the API stopped.");
        process.exitCode = 1;
    }).finally(() => mongoose.disconnect());
}\n\n