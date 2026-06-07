const { Pool } = require('pg');
const { databaseUrl } = require('../config');

const pool = new Pool({ connectionString: databaseUrl, idleTimeoutMillis: 30000, max: 20 });

pool.on('error', (error) => {
  console.error('Postgres connection error', error);
});

async function query(text, params) {
  const start = Date.now();
  const result = await pool.query(text, params);
  const duration = Date.now() - start;
  console.debug('PG QUERY', { text, duration, rows: result.rowCount });
  return result;
}

async function getClient() {
  const client = await pool.connect();
  const query = client.query;
  const release = client.release;
  client.query = (...args) => {
    const start = Date.now();
    return query.apply(client, args).then((res) => {
      const duration = Date.now() - start;
      console.debug('PG CLIENT QUERY', { text: args[0], duration, rows: res.rowCount });
      return res;
    });
  };
  client.release = () => {
    client.query = query;
    client.release = release;
    return release.apply(client);
  };
  return client;
}

module.exports = {
  query,
  getClient,
  pool,
};
