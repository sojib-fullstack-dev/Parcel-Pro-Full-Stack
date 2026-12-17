import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

async function main() {
  await mongoose.connect(process.env.DATABASE_URL!);
  const db = mongoose.connection.db!;
  const hello = await db.admin().command({ hello: 1 });
  console.log("setName:", hello.setName ?? null);
  console.log("isWritablePrimary:", hello.isWritablePrimary ?? null);

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const col = db.collection("__tmp_tx_check");
      await col.insertOne({ check: true }, { session });
    });
    console.log("transactions: supported");
  } catch (error) {
    console.log(
      "transactions: not supported ->",
      error instanceof Error ? error.message : String(error)
    );
  } finally {
    await session.endSession();
    await db.collection("__tmp_tx_check").drop().catch(() => {});
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
