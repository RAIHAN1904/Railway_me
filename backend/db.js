import { Pool } from 'pg';

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'railway',
  password: 'postgres', // << The password you are testing
  port: 5432,
});

export default pool;