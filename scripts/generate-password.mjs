import crypto from "crypto";

const length = 16;
const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
const password = Array.from(crypto.randomBytes(length))
  .map((byte) => chars[byte % chars.length])
  .join("");

console.log("\n========================================================");
console.log("  Shree Dwarkadhish Enterprises - Password Generator");
console.log("========================================================");
console.log(`  Suggested Secure Password: ${password}`);
console.log("\n  To use this password, update your .env file:");
console.log(`  ADMIN_PASSWORD=${password}`);
console.log("========================================================\n");

