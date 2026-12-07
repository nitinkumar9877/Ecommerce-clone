const pg = require("pg");
const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_SUPABSE_URL,
  ssl: {
    rejectUnauthorized: false, // Set to true in production for security
  },
});

async function testDatabase() {
  const result = await pool.query("SELECT NOW()");
  console.log("Database connected:", result.rows[0]);
}

module.exports = {
  query: (text, params) => pool.query(text, params),
  testDatabase,
};