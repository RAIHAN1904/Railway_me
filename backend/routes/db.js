import { Pool } from 'pg';

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'project',
  password: 'postgres', 
  port: 5432

  // user: 'neondb_owner',
  // host: 'ep-lucky-dust-a8hjq8lu-pooler.eastus2.azure.neon.tech',
  // database: 'neondb',
  // password: 'npg_WtQwDS1o6Hyb',
  // port: 5432,
  // ssl: {
  //   rejectUnauthorized: false
  // }

});

export default pool;