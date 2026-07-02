const db = require('../../../backend/config/db');

async function main() {
  try {
    const [ehcMasterFields] = await db.promise().query("DESCRIBE ehc_master");
    console.log("ehc_master columns:");
    console.log(ehcMasterFields.map(f => `${f.Field} (${f.Type})`));

    const [claimsFields] = await db.promise().query("DESCRIBE claims");
    console.log("\nclaims columns:");
    console.log(claimsFields.map(f => `${f.Field} (${f.Type})`));
  } catch (err) {
    console.error("Error:", err);
  } finally {
    process.exit(0);
  }
}

main();
