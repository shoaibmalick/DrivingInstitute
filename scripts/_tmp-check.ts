import { prisma } from "@/lib/prisma";

async function main() {
  const rows = await prisma.enrolmentEnquiry.findMany({
    orderBy: { createdAt: "desc" },
    take: 5,
    select: { id: true, name: true, email: true, packageTier: true, serviceSlug: true },
  });
  console.log("rows:", JSON.stringify(rows, null, 1));
  console.log("total:", await prisma.enrolmentEnquiry.count());
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
