/**
 * Script pour créer un utilisateur admin avec un mot de passe hashé en bcrypt.
 * Usage : npx ts-node scripts/create-user.ts
 */
import { PrismaClient } from '../src/generated/prisma';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const username = 'tchamabeparfait274@gmail.com';
  const password = 'Parfait';

  const password_hash = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { username },
    update: { password_hash },
    create: { username, password_hash },
  });

  console.log(`✅ Utilisateur créé/mis à jour :`);
  console.log(`   ID       : ${user.id}`);
  console.log(`   Username : ${user.username}`);
  console.log(`   Hash     : ${user.password_hash.substring(0, 30)}...`);
}

main()
  .catch((e) => { console.error('❌ Erreur :', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
