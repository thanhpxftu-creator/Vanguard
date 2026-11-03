# Thiết kế database (web)

Web dùng schema `app` trong cùng Postgres với fetcher. Nguồn định nghĩa: `web/db/migrations/001_init.sql`.

Quy ước:
- Tiền tính bằng VND, `numeric`.
- Ngày dạng `date`, lịch phiên chỉ gồm ngày có dữ liệu giá.
- `updated_at` và `source` ở các bảng dữ liệu thị trường để fetcher ghi nguồn và thời điểm cập nhật.

## Sơ đồ quan hệ

```mermaid
erDiagram
    stocks ||--o{ stock_daily : "có giá theo ngày"
    stocks ||--o{ stock_fundamentals : "có nền cơ bản theo kỳ"
    stocks ||--o{ period_positions : "được nắm giữ"
    stocks ||--o{ period_trades : "được khớp lệnh"
    indices ||--o{ index_daily : "có điểm đóng cửa theo ngày"
    indices ||--o{ clients : "là benchmark của"
    clients ||--|{ smas : "có một hoặc nhiều"
    smas ||--o{ sma_periods : "có snapshot theo kỳ"
    sma_periods ||--o{ period_positions : "gồm vị thế cuối kỳ"
    sma_periods ||--o{ period_cash_flows : "gồm góp/rút vốn"
    sma_periods ||--o{ period_trades : "gồm giao dịch chứng khoán"

    stocks {
        text symbol PK
        text company_name
        text industry
        int sort_order
        numeric target_price
        numeric expected_dps_2026f
        numeric pe_5y_median
        numeric pb_5y_median
        text investment_thesis
    }
    stock_daily {
        text symbol PK,FK
        date trade_date PK
        numeric open
        numeric high
        numeric low
        numeric close
        bigint volume
        numeric trading_value
        bigint avg_volume_3m
        numeric avg_trading_value_3m
        text source
    }
    stock_fundamentals {
        text symbol PK,FK
        text period PK
        bool is_forecast
        numeric revenue
        numeric npat
        numeric eps
    }
    indices {
        text code PK
        text name_vi
        text name_en
    }
    index_daily {
        text index_code PK,FK
        date trade_date PK
        numeric value
        text source
    }
    clients {
        text id PK
        text name
        text broker
        text account_no
        text account_type
        date joined
        text currency
        text benchmark FK
    }
    smas {
        text id PK
        text client_id FK
        text name
        text strategy
        bool margin_allowed
        text[] tickers
        jsonb opening_positions
    }
    sma_periods {
        text sma_id PK,FK
        date as_of PK
        text source
        numeric cash
        numeric margin
        numeric beginning_nav
        numeric aum
        numeric nav
        numeric ret
    }
    period_positions {
        text sma_id PK,FK
        date as_of PK,FK
        text symbol PK,FK
        numeric quantity
        numeric price
        numeric market_value
    }
    period_cash_flows {
        serial id PK
        date flow_date
        text type
        numeric amount
    }
    period_trades {
        serial id PK
        date trade_date
        text symbol FK
        text side
        numeric quantity
        numeric price
        numeric value
    }
    users {
        serial id PK
        text email UK
        text password_hash
        text role
    }
    crawl_runs {
        bigserial id PK
        text job
        timestamptz started_at
        text status
        int rows_written
    }
```

`schema_migrations` do runner migrate tạo, không liên quan quan hệ nghiệp vụ.

## Chi tiết bảng

### stocks, stock_fundamentals: danh mục cổ phiếu
Khoá `symbol`. Phân loại, định tính, giá mục tiêu, trung vị / độ lệch chuẩn 5 năm và nền cơ bản theo kỳ là số cố định nạp từ PM Tracking File bằng seed. Các trường này không được crawl.

### stock_daily: giá hằng ngày (fetcher ghi)
Khoá `(symbol, trade_date)`.
- `close` là giá đóng cửa **đã điều chỉnh theo quyền**: cả VNDirect lẫn SSI đều không trả giá gốc. Giá cuối kỳ trong sao kê (giá gốc) do người dùng nhập ở INPUT DATA, không lấy từ bảng này.
- `trading_value` xấp xỉ `close × volume` vì nguồn không trả giá trị khớp.
- `avg_volume_3m`, `avg_trading_value_3m`: trung bình 63 phiên, chỉ ghi khi đủ 63 phiên lịch sử.
- Đã bỏ vốn hoá, số cổ phiếu, free float, P/E, P/B, EV/EBITDA, PEG vì không có nguồn free ổn định.

### indices, index_daily: chỉ số tham chiếu
VNINDEX, VN30, VN100. `index_daily.value` là điểm đóng cửa. Không còn chỉ số mô phỏng.

### clients, smas: hồ sơ
- `clients.id` dạng `C001`, sinh một lần. Benchmark lưu ở cấp client, không lặp ở từng SMA. Một tài khoản (broker + số tài khoản) chỉ có một hồ sơ.
- Một client có nhiều SMA. `smas.id` của SMA đầu là `<ClientID>-SMA01` (C001 dùng số tài khoản làm ID vì lấy từ dữ liệu gốc), SMA thêm sau là `<ClientID>-SMA02`...
- `tickers`, `opening_positions` chỉ dùng điền sẵn form kỳ sau; kỳ mới nhất được lưu sẽ cập nhật hai trường này.

### sma_periods và bảng con: snapshot theo kỳ
- Mỗi dòng là một kỳ báo cáo (cuối tháng) của một SMA. `cash` là số tổng (số dư tiền + tiền bán chờ về). `aum`, `nav`, `ret` tính khi lưu: AUM = cash + Σ giá trị thị trường, NAV = AUM − margin, `ret` = Modified Dietz.
- `source`: `statement` (nhập từ sao kê) hoặc `excel_tracking` (lịch sử nạp từ Excel). Lịch sử Excel chỉ có giá trị theo mã nên `period_positions.quantity` và `price` là null; `ret` của kỳ đầu là null.
- `period_cash_flows`: chỉ `Contribution` / `Withdrawal`, dùng cho Modified Dietz.
- `period_trades`: MUA / BÁN / QUYỀN, không có phí và thuế.
- Lưu lại cùng `(sma_id, as_of)` xoá kỳ cũ cùng các bảng con rồi ghi lại; xoá kỳ cascade.

### users: tài khoản
`role` là `admin` hoặc `customer` (dự phòng). Mật khẩu băm scrypt. Admin được đồng bộ từ biến môi trường mỗi lần web khởi động.

### crawl_runs: nhật ký crawl
Mỗi lần chạy của mỗi job (`stock_prices`, `index_values`) ghi một dòng: trạng thái `ok` / `partial` / `failed`, số dòng ghi, số mã thành công và lỗi.

## Dữ liệu không lưu, tính khi đọc

- Lợi suất 1M/3M/6M/YTD/SI (nối chuỗi lợi suất tháng), lãi/lỗ theo cửa sổ, chuỗi gốc 100 của danh mục và benchmark.
- Lợi suất benchmark theo tháng: điểm đóng cửa phiên gần nhất không muộn hơn cuối kỳ.
- Max Drawdown, độ biến động, Beta, Tracking Error từ lợi suất tháng.
- Gộp nhiều SMA của một client: cộng NAV/margin/AUM/dòng vốn theo kỳ và tính lại Modified Dietz.
- Chỉ số bảng cổ phiếu: biên an toàn, lợi suất kỳ vọng, CAGR 3 năm (từ giá đóng cửa mới nhất).
- Không tính: VaR 1 ngày và Sharpe (cần NAV theo ngày và lãi suất phi rủi ro).

## Ràng buộc quan trọng

| Quy tắc | Thực thi ở |
|---|---|
| Mã trong vị thế / giao dịch phải có trong `stocks` | FK + kiểm tra ở ứng dụng |
| Một snapshot cho mỗi `(sma_id, as_of)` | khoá chính |
| Góp/rút vốn nằm trong tháng của kỳ, số tiền > 0 | CHECK + kiểm tra ở ứng dụng |
| Cần tài sản cuối kỳ và NAV đầu kỳ (hoặc dòng vốn kỳ đầu) | ứng dụng (`saveStatement`) |
| Một tài khoản một hồ sơ client | ứng dụng (`createClient`) |
| Không xoá client còn SMA | FK `restrict` |

## Báo cáo PDF theo Client

Migration `006`: `app.client_reports(id uuid, client_id, report_month, filename, file_size, content bytea, created_at, updated_at)`. Unique `(client_id,report_month)`; `client_id` FK xoá cascade. File tối đa 20 MiB; metadata và bytes lưu cùng Postgres để xem/tải lại. Không liên kết với snapshot SMA và không tự trích số liệu từ PDF.

## Quyền xem của tài khoản Client

Migration `007` bổ sung `app.users.client_id` (FK tới Client, xoá cascade), `is_active` và `session_version`. Role `customer` là chỉ xem, một user gắn một Client và được đọc các SMA/PDF của Client đó. Role `admin` không có `client_id`. User chưa gán Client không được kích hoạt. Mỗi lần đổi quyền/mật khẩu/trạng thái tăng version để thu hồi cookie cũ; mật khẩu lưu dạng băm scrypt.
