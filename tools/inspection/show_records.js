const db = require('../../../backend/config/db');

async function main() {
  try {
    const [ehcRecords] = await db.promise().query("SELECT * FROM ehc_master LIMIT 5");
    console.log("ehc_master records:");
    console.log(JSON.stringify(ehcRecords, null, 2));

    const [claims] = await db.promise().query("SELECT * FROM claims WHERE claim_type = 'Health Checkup' LIMIT 5");
    console.log("\nclaims (Health Checkup) records:");
    console.log(JSON.stringify(claims, null, 2));
  } catch (err) {
    console.error("Error:", err);
  } finally {
    process.exit(0);
  }
}

main();
