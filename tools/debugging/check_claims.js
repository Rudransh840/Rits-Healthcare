const db = require('../../../backend/config/db');

async function main() {
  try {
    const [claims] = await db.promise().query(
      "SELECT id, employee_id, claim_type, status FROM claims WHERE claim_type = 'Health Checkup' LIMIT 10"
    );
    console.log("Health Checkup claims:");
    console.log(claims);

    const [ehcMasters] = await db.promise().query(
      "SELECT * FROM ehc_master LIMIT 10"
    );
    console.log("\nehc_master records:");
    console.log(ehcMasters);

    if (claims.length > 0) {
      const claim = claims[0];
      const [[emp]] = await db.promise().query(
        "SELECT * FROM employees WHERE employee_id = ?",
        [claim.employee_id]
      );
      console.log("\nMatching employee for first claim:");
      console.log(emp);

      const [deps] = await db.promise().query(
        "SELECT * FROM dependents WHERE employee_id = ?",
        [claim.employee_id]
      );
      console.log("\nMatching dependents for first claim:");
      console.log(deps);
    }
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}

main();
