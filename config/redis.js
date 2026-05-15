const memoryStore = new Map();

let redisEnabled = false;
let client = null;
let isConnected = false;
let errorLogged = false;

const initRedis = async () => {
  try {
    const redis = require('redis');
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    console.log('尝试连接Redis:', redisUrl);

    client = redis.createClient({ url: redisUrl });
    
    client.on('error', (err) => {
      if (!errorLogged) {
    console.warn('Redis连接失败，已切换到内存存储');
        errorLogged = true;
      }
      isConnected = false;
    });

    client.on('connect', () => {
      console.log('Redis连接成功');
      isConnected = true;
      redisEnabled = true;
});
    
    client.on('end', () => {
      isConnected = false;
    });
    
    await client.connect();
    isConnected = true;
    redisEnabled = true;
  } catch (err) {
    if (!errorLogged) {
      console.warn('Redis不可用，使用内存存储');
      errorLogged = true;
    }
    isConnected = false;
    redisEnabled = false;
    client = null;
  }
};

initRedis().catch(() => {
  if (!errorLogged) {
    console.warn('Redis初始化失败，使用内存存储');
    errorLogged = true;
  }
});

const get = async (key) => {
  if (redisEnabled && isConnected && client) {
    try {
      return await client.get(key);
    } catch (err) {
    }
  }
  return memoryStore.get(key) || null;
};

const set = async (key, value, options = {}) => {
  if (redisEnabled && isConnected && client) {
    try {
      return await client.set(key, value, options);
    } catch (err) {
    }
  }
  memoryStore.set(key, value);
  if (options.EX) {
    setTimeout(() => {
      memoryStore.delete(key);
    }, options.EX * 1000);
  }
  return 'OK';
};

const del = async (key) => {
  if (redisEnabled && isConnected && client) {
    try {
      return await client.del(key);
    } catch (err) {
    }
  }
  return memoryStore.delete(key) ? 1 : 0;
};

module.exports = {
  get,
  set,
  del,
  isConnected: () => isConnected && redisEnabled
};
