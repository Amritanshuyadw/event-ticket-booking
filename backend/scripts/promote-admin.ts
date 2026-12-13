
import { prisma } from "../src/config/prisma.js";

async function main() {
  const email = process.argv[2];

  if (!email) {
    throw new Error("Please provide the user's email address.");
  }

  const user = await prisma.user.update({
    where: { email },
    data: { role: "ADMIN" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  console.log("User successfully promoted to admin:");
  console.log(user);
}

main()
  .catch((error) => {
    console.error("Failed to promote user:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
