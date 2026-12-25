const fs = require("node:fs");

try {
    const uri = fs.readFileSync(
        "/mnt/secrets/easyshop-mongodb-uri",
        "utf8"
    );

    const jwt = fs.readFileSync(
        "/mnt/secrets/easyshop-jwt-secret",
        "utf8"
    );

    if (!uri.trim() || !jwt.trim()) {
        throw new Error("Missing runtime credentials");
    }

    process.env.MONGODB_URI = uri;
    process.env.JWT_SECRET = jwt;
    process.env.NODE_ENV = "production";
    process.env.HOSTNAME = "0.0.0.0";
    process.env.PORT = "3000";

    process.chdir("/app");

    require("/app/server.js");

} catch (error) {
    console.error(
        "Application bootstrap failed: " + error.name
    );

    process.exit(1);
}