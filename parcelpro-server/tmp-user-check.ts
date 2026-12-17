import dotenv from "dotenv";
import mongoose, { Types } from "mongoose";

dotenv.config();

async function main() {
  await mongoose.connect(process.env.DATABASE_URL!);
  const db = mongoose.connection.db!;
  const users = await db
    .collection("user")
    .find({})
    .project({ _id: 1, email: 1, role: 1, branchId: 1 })
    .limit(10)
    .toArray();

  for (const user of users) {
    console.log(
      typeof user._id,
      String(user._id),
      "isObjectIdHex:",
      Types.ObjectId.isValid(String(user._id)),
      "role:",
      user.role
    );
  }

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
