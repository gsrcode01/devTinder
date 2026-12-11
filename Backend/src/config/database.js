const mongoose = require("mongoose");

const connectDB = async () => {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is required");
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
};

module.exports = connectDB;\n