const db = require('../../../backend/config/db');

async function main() {
  try {
    const [hospitalsFields] = await db.promise().query("DESCRIBE hospitals");
    console.log("hospitals columns:");
    console.log(hospitalsFields.map(f => `${f.Field} (${f.Type})`));
  } catch (err) {
    console.error("Error:", err);
  } finally {
    process.exit(0);
  }
}

main();
