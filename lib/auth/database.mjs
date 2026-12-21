import { Pool, neon } from "@neondatabase/serverless";

// Use HTTP for single queries (including middleware), a dedicated connection for transactions.
export const database = {
  query(text, params = []) {
    return neon(process.env.DATABASE_URL).query(text, params, { fullResults: true });
  },
  async transaction(work) {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await work(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
      await pool.end();
    }
  },
};
