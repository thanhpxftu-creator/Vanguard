import { hashPassword } from "./password";
import { query } from "./db";

// Tạo/đồng bộ tài khoản admin từ ADMIN_EMAIL / ADMIN_PASSWORD mỗi lần web khởi động
export async function syncAdminAccount() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.warn("[auth] ADMIN_EMAIL/ADMIN_PASSWORD chưa đặt, bỏ qua tạo admin");
    return;
  }
  const hash = await hashPassword(password);
  await query(
    `insert into app.users (email, password_hash, role)
     values ($1, $2, 'admin')
     on conflict (email) do update set password_hash = excluded.password_hash, role = 'admin', client_id=null, is_active=true,
       session_version=app.users.session_version+case when app.users.role<>'admin' then 1 else 0 end`,
    [email.trim().toLowerCase(), hash],
  );
  console.log(`[auth] đã đồng bộ admin ${email}`);
}
