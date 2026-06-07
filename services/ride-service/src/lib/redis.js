const { createClient } = require('redis');
const { redisUrl } = require('../config');

const client = createClient({ url: redisUrl });
client.on('error', (error) => console.error('Redis error', error));
client.on('connect', () => console.debug('Redis connected')); 

async function connectRedis() {
  if (!client.isOpen) {
    await client.connect();
  }
  return client;
}

module.exports = {
  client,
  connectRedis,
};
