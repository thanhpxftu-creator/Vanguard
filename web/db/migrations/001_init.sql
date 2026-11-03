create schema if not exists app;

-- Danh mục cổ phiếu: các trường phân loại, định tính, số cố định (set cứng)
create table app.stocks (
  symbol              text primary key,
  company_name        text not null,
  industry            text,
  sort_order          int  not null,
  pm_25_10            boolean not null default false,
  strategy_1          boolean not null default false,
  strategy_2          boolean not null default false,
  strategy_3          boolean not null default false,
  categorize          text,
  materialization     text,
  target_price        numeric(18,2),
  expected_dps_2026f  numeric(18,2),
  pe_5y_median        numeric(12,4),
  pe_5y_stdev         numeric(12,4),
  pb_5y_median        numeric(12,4),
  pb_5y_stdev         numeric(12,4),
  ev_ebitda_5y_median numeric(12,4),
  investment_thesis   text,
  risk_assessment     text,
  other_notes         text,
  updated_at          timestamptz not null default now()
);

-- Dữ liệu cổ phiếu hằng ngày (fetcher ghi vào đây)
create table app.stock_daily (
  symbol               text not null references app.stocks(symbol),
  trade_date           date not null,
  open                 numeric(18,2),
  high                 numeric(18,2),
  low                  numeric(18,2),
  close                numeric(18,2) not null,          -- Current price
  volume               bigint,
  trading_value        numeric(24,2),
  avg_volume_3m        bigint,
  avg_trading_value_3m numeric(24,2),
  market_cap           numeric(24,2),
  shares_outstanding   bigint,
  free_float           numeric(8,4),
  pe_current           numeric(12,4),
  pe_2026f             numeric(12,4),
  pb_current           numeric(12,4),
  pb_2026f             numeric(12,4),
  ev_ebitda_current    numeric(12,4),
  ev_ebitda_2026f      numeric(12,4),
  peg_forward          numeric(12,4),
  source               text,
  updated_at           timestamptz not null default now(),
  primary key (symbol, trade_date)
);
create index stock_daily_date_idx on app.stock_daily (trade_date);

-- Chỉ số cơ sở và dữ liệu chỉ số hằng ngày
create table app.indices (
  code        text primary key,
  name_vi     text not null,
  name_en     text not null,
  note_vi     text,
  note_en     text,
  sort_order  int not null
);

create table app.index_daily (
  index_code  text not null references app.indices(code),
  trade_date  date not null,
  value       numeric(18,4) not null,
  source      text,
  updated_at  timestamptz not null default now(),
  primary key (index_code, trade_date)
);

-- Dữ liệu cơ bản theo kỳ (năm, TTM, nửa năm). is_forecast = true cho kỳ dự phóng
create table app.stock_fundamentals (
  symbol        text not null references app.stocks(symbol),
  period        text not null,
  is_forecast   boolean not null,
  revenue       numeric(24,2),
  npat          numeric(24,2),
  eps           numeric(18,4),
  dps           numeric(18,2),
  roa           numeric(10,6),
  roe           numeric(10,6),
  total_assets  numeric(24,2),
  total_equity  numeric(24,2),
  updated_at    timestamptz not null default now(),
  primary key (symbol, period)
);

-- Danh mục đầu tư (tỷ trọng cố định sau khi tạo)
create table app.portfolios (
  id          serial primary key,
  name        text not null unique,
  created_at  timestamptz not null default now()
);

create table app.portfolio_items (
  portfolio_id int not null references app.portfolios(id) on delete restrict,
  symbol       text not null references app.stocks(symbol),
  weight       numeric(7,4) not null check (weight > 0 and weight <= 100),
  primary key (portfolio_id, symbol)
);

-- Khách hàng (một khách nối với tối đa một danh mục)
create table app.customers (
  id            serial primary key,
  name          text not null,
  portfolio_id  int unique references app.portfolios(id) on delete restrict,
  created_at    timestamptz not null default now()
);

-- Giao dịch của khách. BUY: amount = số tiền mua. SELL: sell_percent = % tổng tài sản bán ra
create table app.transactions (
  id            serial primary key,
  customer_id   int not null references app.customers(id) on delete restrict,
  trade_date    date not null,
  type          text not null check (type in ('BUY','SELL')),
  amount        numeric(24,2),
  sell_percent  numeric(7,4),
  note          text,
  created_at    timestamptz not null default now(),
  check ((type = 'BUY' and amount > 0 and sell_percent is null)
      or (type = 'SELL' and sell_percent > 0 and sell_percent <= 100 and amount is null))
);
create index transactions_customer_idx on app.transactions (customer_id, trade_date, id);

-- Dòng khớp lệnh của từng giao dịch, theo từng mã
create table app.transaction_lines (
  id                 serial primary key,
  transaction_id     int not null references app.transactions(id) on delete cascade,
  symbol             text not null references app.stocks(symbol),
  quantity           numeric(20,6) not null check (quantity > 0),
  price              numeric(18,2) not null check (price > 0),
  amount             numeric(24,2) not null,
  avg_cost_before    numeric(18,4),   -- giá vốn bình quân trước khi bán (chỉ SELL)
  realized_pnl       numeric(24,2)    -- lãi/lỗ thực hiện (chỉ SELL)
);
create index transaction_lines_tx_idx on app.transaction_lines (transaction_id);

-- Tài khoản đăng nhập. role: admin (nội bộ) | customer (dự phòng cho sau này)
create table app.users (
  id             serial primary key,
  email          text not null unique,
  password_hash  text not null,
  role           text not null check (role in ('admin','customer')),
  customer_id    int unique references app.customers(id) on delete set null,
  created_at     timestamptz not null default now()
);
