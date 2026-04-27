/**
 * Script pour créer un utilisateur admin avec un mot de passe hashé en bcrypt.
 * Usage (depuis packages/web) : node scripts/create-user.mjs
 */
import { PrismaClient } from '../src/generated/prisma/index.js';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const username = 'tchamabeparfait274@gmail.com';
const password = 'Parfait';

const password_hash = await bcrypt.hash(password, 10);

const user = await prisma.user.upsert({
  where: { username },
  update: { password_hash },
  create: { username, password_hash },
});

console.log('✅ Utilisateur créé/mis à jour :');
console.log(`   ID       : ${user.id}`);
console.log(`   Username : ${user.username}`);
console.log(`   Hash     : ${user.password_hash.substring(0, 30)}...`);

await prisma.$disconnect();
