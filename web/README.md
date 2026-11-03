# Web: bảng điều khiển danh mục cổ phiếu

Next.js 16 + Postgres (schema `app`). Có hai quyền đăng nhập: admin quản lý toàn bộ; tài khoản Client chỉ xem Client/SMA và PDF được gán. Các tab của admin:

- **Tổng quan**: AUM, NAV, Margin, số Client / SMA và thẻ từng Client (biểu đồ so với benchmark gốc 100, lợi suất 1M/3M/6M/YTD/SI, rủi ro theo tháng).
- **Danh mục / SMA**: chọn Client (và SMA hoặc gộp tất cả SMA), KPI, hiệu suất so với VNINDEX/VN30/VN100, nắm giữ, giao dịch, rủi ro, dòng vốn, lịch sử theo tháng.
- **Cơ sở dữ liệu cổ phiếu**: 33 mã, các nhóm cột, bộ lọc và ngăn kéo hồ sơ cổ phiếu (giá và khối lượng crawl).
- **Báo cáo PDF theo Client**: tại Danh mục / SMA → Nhập báo cáo PDF; chọn tháng để upload, xem, tải xuống, thay thế hoặc xoá. Tối đa 20 MB/file; PDF lưu trong Postgres, giữ nguyên bố cục và không tự cập nhật số liệu danh mục.
- **INPUT DATA**: Khởi tạo Client / SMA (kể cả thêm SMA cho Client đã có) và Cập nhật sao kê tháng (cơ cấu tài khoản, vị thế, góp/rút vốn, giao dịch).
- **Tài khoản**: tạo tài khoản Client chỉ xem, gán Client, khoá hoặc đổi mật khẩu. Client không có quyền ghi ở trang/API và không truy cập được dữ liệu của Client khác.
- **Từ điển chỉ số**: nút ⓘ ở header và ở từng chỉ số. Giao diện VI/EN và chế độ sáng/tối.

## Chạy local

Postgres lấy từ `docker compose up -d db` ở thư mục gốc (cổng 5433).

```bash
cd web
npm install --include=dev
export DATABASE_URL=postgresql://stocks:stocks@localhost:5433/stocks
export AUTH_SECRET=... ADMIN_EMAIL=... ADMIN_PASSWORD=...
npm run db:migrate          # tạo schema app (web cũng tự migrate khi khởi động)
npm run db:seed             # cổ phiếu, Client C001 từ Excel Tracking; chỉ thêm phần còn thiếu, --reset xoá client/SMA rồi seed lại
npm test                    # kiểm chứng tính toán và kiểm tra đầu vào
npm run test:integration     # tự tạo database tạm riêng, kiểm tra lưu/sửa/xoá rồi xoá DB tạm
npm run build && npm run test:access  # kiểm tra phân quyền qua HTTP production và DB tạm
npm run dev                 # http://localhost:3000
```

`npm run db:seed` dùng `tsx` từ devDependencies. Giá và chỉ số do `fetcher/` crawl (xem README gốc), seed không tạo dữ liệu giá.

## Cấu trúc

- `db/migrations/`: SQL của schema `app`. Thêm file mới theo `NNN_mo_ta.sql`, không sửa file đã chạy.
- `db/seed-data/`: JSON từ mockup (cổ phiếu, định nghĩa chỉ số, lịch sử C001 từ Excel Tracking).
- `scripts/`: `migrate.ts`, `seed.ts`.
- `src/lib/engine.ts`: tính toán thuần: AUM/NAV, Modified Dietz, lợi suất nối chuỗi, lãi/lỗ theo kỳ, rủi ro theo tháng, gộp SMA. Có test (`engine.test.ts`) đối chiếu với số của mockup.
- `src/lib/clients.ts`: ghi Client, SMA và sao kê tháng, cùng toàn bộ quy tắc kiểm tra.
- `src/lib/portfolio.ts`: mô hình đọc cho Tổng quan và Danh mục / SMA.
- `src/lib/data/`: từ điển chỉ số và cấu hình cột, sinh từ mockup.
- `src/proxy.ts`: chặn trang/API chưa đăng nhập và mặc định chặn mọi yêu cầu ghi của Client. `src/lib/session-user.ts`/`auth.ts`: đọc quyền hiện tại từ DB, giới hạn Client/SMA và kiểm tra phiên bị thu hồi.

## Quy tắc nghiệp vụ

- Client có một hoặc nhiều SMA. Client ID dạng `C001`, SMA ID thêm sau dạng `C001-SMA02`. Benchmark lưu ở cấp Client.
- Mỗi kỳ là snapshot cuối tháng: AUM = Cash + giá trị cổ phiếu, NAV = AUM − Margin principal. Cash là một số tổng (số dư tiền + tiền bán chờ về).
- Return tháng = Modified Dietz từ NAV đầu/cuối kỳ và góp/rút vốn theo ngày; các cửa sổ 3M/6M/YTD/SI nối chuỗi các tháng. Lãi/lỗ = thay đổi NAV trừ dòng vốn ròng.
- Mã cổ phiếu chỉ lấy từ Stock Master. Góp/rút vốn phải nằm trong tháng của kỳ báo cáo. Lưu lại cùng kỳ sẽ ghi đè snapshot cũ.
- Beta, độ biến động, Tracking Error và Max Drawdown tính từ lợi suất tháng. VaR hiển thị theo tháng; Sharpe dùng Rf giả định mặc định 4,5%/năm có thể chỉnh tại màn hình. VaR 1 ngày chưa tính do thiếu NAV ngày. Benchmark thiếu dữ liệu thì để trống, không tự điền.

## Docker

`Dockerfile` đóng gói bản `standalone` và kèm `db/migrations`. Khi khởi động, web tự migrate và đồng bộ admin từ `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

Các kiểm tra integration cần quyền tạo database trên Postgres local; `.env.local` cung cấp `DATABASE_URL`. Test không ghi dữ liệu vào database đang dùng.
