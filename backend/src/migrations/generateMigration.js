const fs = require('fs');
const path = require('path');

const rawName = process.argv[2];
if (!rawName) {
  console.error('Usage: npm run migrate:generate <migration_name>');
  process.exit(1);
}

const slug = rawName
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '_')
  .replace(/^_+|_+$/g, '');

const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const timestamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(
  now.getHours()
)}${pad(now.getMinutes())}${pad(now.getSeconds())}`;

const migrationName = `${timestamp}_${slug}`;
const targetPath = path.join(__dirname, `${migrationName}.js`);

const template = `module.exports = {
  name: '${migrationName}',
  version: 1,
  description: 'Describe schema changes for ${slug}',

  async up() {
    // Implement idempotent Mongoose schema updates & index sync here
    return { status: 'completed' };
  },
};
`;

fs.writeFileSync(targetPath, template, 'utf8');
console.log(`Generated migration: ${targetPath}`);
