-- Thay mô hình "danh mục tỷ trọng + giao dịch BUY/SELL" bằng mô hình của mockup Vanguard:
-- Client -> nhiều SMA -> snapshot theo kỳ sao kê tháng. Chưa có dữ liệu thật ở các bảng cũ.

drop table app.transaction_lines;
drop table app.transactions;
alter table app.users drop column customer_id;
drop table app.customers;
drop table app.portfolio_items;
drop table app.portfolios;

-- Hồ sơ khách hàng và tài khoản chứng khoán. id dạng C001, C002...
create table app.clients (
  id            text primary key,
  name          text not null,
  broker        text not null,
  account_no    text not null,
  account_type  text not null default 'Margin' check (account_type in ('Margin', 'Cash')),
  joined        date not null,
  currency      text not null default 'VND' check (currency in ('VND', 'USD')),
  benchmark     text not null references app.indices(code),
  created_at    timestamptz not null default now()
);

-- Một client có một hoặc nhiều SMA
create table app.smas (
  id              text primary key,
  client_id       text not null references app.clients(id) on delete restrict,
  name            text not null,
  strategy        text not null default 'Value' check (strategy in ('Value', 'Growth', 'Balanced', 'Other')),
  margin_allowed  boolean not null default true,
  -- Danh sách mã thuộc SMA và vị thế mở đầu, dùng điền sẵn form cập nhật sao kê tháng
  tickers            text[] not null default '{}',
  opening_positions  jsonb  not null default '[]',
  created_at      timestamptz not null default now()
);
create index smas_client_idx on app.smas (client_id);

-- Một dòng mỗi kỳ báo cáo (cuối tháng) của mỗi SMA.
-- cash: số dư tiền + tiền bán chờ về. nav = aum - margin. aum, nav, ret tính khi lưu.
-- ret null khi kỳ chưa đủ dữ liệu để tính (nguồn Excel Tracking kỳ đầu).
create table app.sma_periods (
  sma_id          text not null references app.smas(id) on delete cascade,
  as_of           date not null,
  statement_name  text,
  source          text not null check (source in ('statement', 'excel_tracking')),
  cash            numeric(24,2) not null default 0,
  margin          numeric(24,2) not null default 0,
  beginning_nav   numeric(24,2) not null default 0,
  aum             numeric(24,2) not null,
  nav             numeric(24,2) not null,
  ret             numeric(12,8),
  updated_at      timestamptz not null default now(),
  primary key (sma_id, as_of)
);

-- Vị thế cuối kỳ. Lịch sử từ Excel Tracking chỉ có giá trị theo mã nên quantity, price cho phép null.
create table app.period_positions (
  sma_id        text not null,
  as_of         date not null,
  symbol        text not null references app.stocks(symbol),
  quantity      numeric(20,4),
  price         numeric(18,2),
  market_value  numeric(24,2) not null check (market_value >= 0),
  primary key (sma_id, as_of, symbol),
  foreign key (sma_id, as_of) references app.sma_periods(sma_id, as_of) on delete cascade
);

-- Dòng vốn ngoài trong kỳ (góp vốn / rút vốn), dùng cho Modified Dietz
create table app.period_cash_flows (
  id         serial primary key,
  sma_id     text not null,
  as_of      date not null,
  flow_date  date not null,
  type       text not null check (type in ('Contribution', 'Withdrawal')),
  amount     numeric(24,2) not null check (amount > 0),
  foreign key (sma_id, as_of) references app.sma_periods(sma_id, as_of) on delete cascade
);
create index period_cash_flows_idx on app.period_cash_flows (sma_id, as_of);

-- Giao dịch chứng khoán trong kỳ
create table app.period_trades (
  id          serial primary key,
  sma_id      text not null,
  as_of       date not null,
  trade_date  date not null,
  symbol      text not null references app.stocks(symbol),
  side        text not null check (side in ('MUA', 'BÁN', 'QUYỀN')),
  quantity    numeric(20,4) not null check (quantity > 0),
  price       numeric(18,2) not null check (price >= 0),
  value       numeric(24,2) not null,
  foreign key (sma_id, as_of) references app.sma_periods(sma_id, as_of) on delete cascade
);
create index period_trades_idx on app.period_trades (sma_id, as_of);
