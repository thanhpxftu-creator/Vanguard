-- Chuyển dữ liệu thị trường sang dữ liệu crawl thật (VNDirect, dự phòng SSI).
-- Chỉ giữ các trường có nguồn miễn phí và ổn định: OHLC, khối lượng, giá trị giao dịch,
-- trung bình 3 tháng, và điểm đóng cửa chỉ số.

-- Dữ liệu mô phỏng từ seed không được lẫn với dữ liệu thật
delete from app.stock_daily where source = 'seed';
delete from app.index_daily where source = 'seed';

-- Chỉ số mô phỏng không có dữ liệu thật: bỏ
delete from app.index_daily where index_code in ('FUND_A', 'CUSTOM');
delete from app.indices where code in ('FUND_A', 'CUSTOM');
update app.indices set note_vi = 'Nguồn: VNDirect / SSI', note_en = 'Source: VNDirect / SSI';

-- Các trường không có nguồn free chắc chắn (số cổ phiếu, free float, P/E, P/B, EV/EBITDA, PEG)
-- bị bỏ khỏi dữ liệu hằng ngày. Vốn hoá cũng bỏ vì cần số cổ phiếu lưu hành.
alter table app.stock_daily
  drop column market_cap,
  drop column shares_outstanding,
  drop column free_float,
  drop column pe_current,
  drop column pe_2026f,
  drop column pb_current,
  drop column pb_2026f,
  drop column ev_ebitda_current,
  drop column ev_ebitda_2026f,
  drop column peg_forward;

comment on column app.stock_daily.close is
  'Giá đóng cửa đã điều chỉnh theo quyền (VND). Nguồn không cung cấp giá gốc.';
comment on column app.stock_daily.trading_value is
  'Xấp xỉ close × volume; nguồn không trả giá trị khớp.';
comment on column app.stock_daily.avg_volume_3m is
  'Trung bình 63 phiên gần nhất; để trống khi chưa đủ 63 phiên lịch sử.';

-- Nhật ký các lần chạy job crawl
create table app.crawl_runs (
  id             bigserial primary key,
  job            text not null,
  started_at     timestamptz not null default now(),
  finished_at    timestamptz,
  status         text not null check (status in ('running', 'ok', 'partial', 'failed')),
  rows_written   int,
  symbols_ok     int,
  symbols_failed int,
  detail         text
);
create index crawl_runs_job_idx on app.crawl_runs (job, started_at desc);
