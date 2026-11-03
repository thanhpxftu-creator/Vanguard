-- Original PDFs are kept in Postgres so backups and client deletion include the files.
create table app.client_reports (
  id uuid primary key default gen_random_uuid(),
  client_id text not null references app.clients(id) on delete cascade,
  report_month date not null check (extract(day from report_month)=1),
  filename text not null,
  file_size integer not null check (file_size > 0 and file_size <= 20971520),
  content bytea not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(client_id, report_month),
  check (octet_length(content)=file_size)
);
