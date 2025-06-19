const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'railway',
  password: 'postgres',
  port: 5432,
});

pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('Connection failed:', err);
    pool.end();
    return;
  }
  console.log('Connected! Server time:', res.rows[0].now);

  // Now query your table
  pool.query('SELECT * FROM passanger', (err2, res2) => {
    if (err2) {
      console.error('Error querying passanger table:', err2);
    } else {
      console.log('passanger table rows:', res2.rows);
    }
    pool.end();
  });
});
