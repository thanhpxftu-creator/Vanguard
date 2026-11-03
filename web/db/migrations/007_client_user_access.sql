-- Customer logins belong to exactly one Client and have no write role.
alter table app.users
  add column client_id text references app.clients(id) on delete cascade,
  add column is_active boolean not null default true,
  add column session_version integer not null default 0 check(session_version>=0);
-- Old placeholder customer users had no owner; keep them disabled until assigned.
update app.users set is_active=false where role='customer';
alter table app.users add constraint users_client_role_check check (
  (role='admin' and client_id is null) or
  (role='customer' and (client_id is not null or not is_active))
);
create index users_client_idx on app.users(client_id);
