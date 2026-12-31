const required = ['IG_ACCESS_TOKEN', 'IG_USER_ID'];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) throw new Error(`Missing in .env: ${missing.join(', ')}`);

module.exports = {
  token: process.env.IG_ACCESS_TOKEN,
  version: process.env.IG_API_VERSION || 'v26.0',
  apiKey: process.env.API_KEY || '',
  port: Number(process.env.PORT) || 3000,
  apiId: process.env.APIID,
  appSecret: process.env.APPSECRET,
  userId: process.env.IG_USER_ID,
  caption: `Another space transformed by MRV Constructions and Interiors.

Planning to build or renovate? Send us a message.

#MRVConstructions #InteriorDesign #Construction #HomeInteriors #Bengaluru`,
};
