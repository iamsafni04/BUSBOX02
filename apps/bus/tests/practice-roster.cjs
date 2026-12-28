// Check every local depot can select its own practice conductor for dispatch.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { initialize } = require("./local.cjs");
const { asUser, id } = require("./database.cjs");
const depots = require("../src/services/depots.json");

async function test() {
  const db = await initialize();
  try {
    const roster = () => db.query(`
      SELECT d.code, d.operator_id, s.profile_id, s.name
      FROM bus_depots d JOIN bus_staff s USING (operator_id)
      WHERE s.email LIKE 'practice.conductor.%@example.test'
      ORDER BY d.code
    `);
    const { rows } = await roster();
    assert.deepEqual(rows.map(row => row.code), depots.map(depot => depot.code).sort());
    assert.equal(new Set(rows.map(row => row.name)).size, depots.length);
    const practiceIds = new Set(rows.map(row => row.profile_id));

    for (const staff of rows) {
      const operator = Number(staff.operator_id.slice(-12));
      const [{ result }] = await asUser(db, operator, "SELECT bus_operations() AS result");
      assert.deepEqual(
        result.conductors.filter(person => practiceIds.has(person.id)).map(person => person.id),
        [staff.profile_id],
        staff.code
      );
    }
    await db.exec(readFileSync(path.join(__dirname, "practice-roster.sql"), "utf8"));
    assert.deepEqual((await roster()).rows, rows);

    const colombo = rows.find(row => row.code === "MK");
    const { rows: [route] } = await db.query("SELECT id FROM routes WHERE name LIKE '1 Colombo%Kandy'");
    const [{ trip_id }] = await asUser(db, 2, `
      SELECT bus_assign($1,$2,$3,now()+interval '1 hour',now()+interval '5 hours',$4) AS trip_id
    `, [id(12), route.id, colombo.profile_id, id(9)]);
    const assignment = await db.query("SELECT conductor_id FROM trip_assignments WHERE trip_id=$1", [trip_id]);
    assert.equal(assignment.rows[0].conductor_id, colombo.profile_id);
    console.log(`PASS ${rows.length} depot rosters, repeat seed and Colombo–Kandy trip assignment`);
  } finally {
    await db.close();
  }
}

test().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
