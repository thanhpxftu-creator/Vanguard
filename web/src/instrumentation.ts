// Chạy một lần khi server Node khởi động: migrate schema và đồng bộ admin
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { migrate } = await import("./lib/migrate");
  const { syncAdminAccount } = await import("./lib/admin-account");
  await migrate();
  await syncAdminAccount();
}
