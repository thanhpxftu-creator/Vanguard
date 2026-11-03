import { migrate } from "../src/lib/migrate";
import { pool } from "../src/lib/db";

migrate()
  .then(() => console.log("[migrate] xong"))
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
