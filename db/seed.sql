-- Dữ liệu demo cho master data (tài sản nắm giữ tự tính từ giao dịch + giá nên không seed). Chạy sau khi web đã khởi động (để tạo bảng) và fetcher đã có giá:
--   docker compose exec -T db psql -U stocks -d stocks -v ON_ERROR_STOP=1 < db/seed.sql
-- An toàn khi chạy lại: không ghi đè dữ liệu hiện có; giao dịch chỉ sinh ở lần chạy đầu.
-- Giá giao dịch và giá thị trường lấy theo bảng stock_prices, nên chỉ sinh cho mã fetcher đã có giá.
BEGIN;

CREATE TEMP TABLE seed_flag AS
  SELECT NOT EXISTS (SELECT 1 FROM customers WHERE name = 'Nguyễn Văn An') AS fresh;

-- Khách hàng (khách hàng cũ chỉ có email tạm customerN@example.com thì được cập nhật email/sđt thật)
CREATE TEMP TABLE seed_customers (name TEXT, email TEXT, phone TEXT);
INSERT INTO seed_customers VALUES
  ('Thành', 'thanh@example.com', '0901000001'),
  ('Minh', 'minh@example.com', '0901000002'),
  ('Khang', 'khang@example.com', NULL),
  ('Nguyễn Văn An', 'an.nguyen@example.com', '0912345678'),
  ('Trần Thị Bình', 'binh.tran@example.com', '0923456789'),
  ('Lê Hoàng Cường', 'cuong.le@example.com', NULL),
  ('Phạm Minh Đức', 'duc.pham@example.com', '0934567890'),
  ('Hoàng Thu Hà', 'ha.hoang@example.com', '0945678901'),
  ('Vũ Quang Huy', 'huy.vu@example.com', NULL),
  ('Đặng Thị Lan', 'lan.dang@example.com', '0956789012'),
  ('Bùi Anh Tuấn', 'tuan.bui@example.com', '0967890123'),
  ('Ngô Thanh Mai', 'mai.ngo@example.com', NULL),
  ('Đỗ Gia Bảo', 'bao.do@example.com', '0978901234'),
  ('Lý Hải Yến', 'yen.ly@example.com', '0989012345'),
  ('Phan Quốc Việt', 'viet.phan@example.com', '0990123456');

UPDATE customers c SET email = sc.email, phone = COALESCE(c.phone, sc.phone)
FROM seed_customers sc
WHERE c.name = sc.name AND c.email ~ '^customer[0-9]+@example\.com$';

INSERT INTO customers (name, email, phone)
SELECT name, email, phone FROM seed_customers sc
WHERE NOT EXISTS (SELECT 1 FROM customers c WHERE c.name = sc.name);

-- Danh mục
INSERT INTO categories (name)
SELECT n FROM unnest(ARRAY['Ngân hàng', 'Thép', 'Tiêu dùng', 'Công nghệ', 'Bất động sản', 'Chứng khoán', 'Blue-chip']) AS n
WHERE NOT EXISTS (SELECT 1 FROM categories c WHERE c.name = n);

-- Cổ phiếu (15 mã fetcher tải)
INSERT INTO securities (name)
SELECT unnest(ARRAY['ACB','BID','FPT','GAS','HPG','MBB','MSN','MWG','SSI','TCB','VCB','VHM','VIC','VNM','VPB'])
ON CONFLICT (name) DO NOTHING;

-- Danh mục - Cổ phiếu
INSERT INTO category_securities (category_id, security_id)
SELECT c.id, s.id
FROM (VALUES
  ('Ngân hàng', 'ACB'), ('Ngân hàng', 'BID'), ('Ngân hàng', 'MBB'), ('Ngân hàng', 'TCB'), ('Ngân hàng', 'VCB'), ('Ngân hàng', 'VPB'),
  ('Thép', 'HPG'),
  ('Tiêu dùng', 'MSN'), ('Tiêu dùng', 'MWG'), ('Tiêu dùng', 'VNM'),
  ('Công nghệ', 'FPT'), ('Công nghệ', 'MWG'),
  ('Bất động sản', 'VHM'), ('Bất động sản', 'VIC'),
  ('Chứng khoán', 'SSI'),
  ('Blue-chip', 'VCB'), ('Blue-chip', 'FPT'), ('Blue-chip', 'VNM'), ('Blue-chip', 'HPG'), ('Blue-chip', 'GAS'), ('Blue-chip', 'VIC')
) AS m(cat, sec)
JOIN categories c ON c.name = m.cat
JOIN securities s ON s.name = m.sec
ON CONFLICT DO NOTHING;

-- Danh mục - Khách hàng: mỗi khách hàng tham gia 3 danh mục (chọn xác định theo hash)
INSERT INTO category_customers (category_id, customer_id)
SELECT category_id, customer_id FROM (
  SELECT c.id AS category_id, cu.id AS customer_id,
         row_number() OVER (PARTITION BY cu.id ORDER BY hashtext(cu.id || '-' || c.id)) AS rn
  FROM customers cu CROSS JOIN categories c
) t WHERE rn <= 3
ON CONFLICT DO NOTHING;

-- Giao dịch: mỗi khách hàng với từng cổ phiếu thuộc các danh mục của họ, 3-8 lệnh trong 60 ngày gần nhất
INSERT INTO transactions (customer_id, security_id, trade_date, quantity, type, price, status)
SELECT p.customer_id, p.security_id, d.day, (1 + hh.h % 20) * 100,
       CASE WHEN hh.h % 100 < 65 THEN 'BUY' ELSE 'SELL' END,
       round(px.close * (1 + ((hh.h / 100) % 101 - 50) / 10000.0)),
       CASE WHEN (hh.h / 7) % 100 < 92 THEN 'SUCCESS' ELSE 'CANCELLED' END
FROM (
  SELECT DISTINCT cc.customer_id, cs.security_id
  FROM category_customers cc JOIN category_securities cs ON cs.category_id = cc.category_id
) p
JOIN securities s ON s.id = p.security_id
CROSS JOIN LATERAL generate_series(1, 3 + abs(hashtext(p.customer_id || '/' || p.security_id)) % 6) AS g
CROSS JOIN LATERAL (SELECT abs(hashtext(p.customer_id || '/' || p.security_id || '/' || g)) AS h) hh
CROSS JOIN LATERAL (
  -- lùi về thứ Sáu nếu rơi vào cuối tuần
  SELECT b.day - CASE extract(isodow FROM b.day)::int WHEN 6 THEN 1 WHEN 7 THEN 2 ELSE 0 END AS day
  FROM (SELECT current_date - (hh.h % 60) AS day) b
) d
CROSS JOIN LATERAL (
  SELECT close FROM stock_prices sp WHERE sp.symbol = upper(s.name)
  ORDER BY (sp.date <= d.day) DESC, abs(sp.date - d.day) LIMIT 1
) px
WHERE (SELECT fresh FROM seed_flag);

COMMIT;
