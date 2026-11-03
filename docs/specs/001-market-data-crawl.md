# 001 · Crawl dữ liệu thị trường hằng ngày

**Trạng thái:** Implemented · code ở `fetcher/fetch_stocks.py`, schema ở migration `002`.

## Mục tiêu
Cung cấp giá cổ phiếu và điểm chỉ số đủ để dashboard tính benchmark và hiển thị hồ sơ cổ phiếu, chỉ bằng nguồn miễn phí.

## Dữ liệu crawl
| Dữ liệu | Bảng | Nguồn |
|---|---|---|
| OHLC, khối lượng của mọi mã trong `app.stocks` (33 mã) | `app.stock_daily` | VNDirect dchart, dự phòng SSI iBoard |
| Điểm đóng cửa VNINDEX, VN30, VN100 | `app.index_daily` | như trên |
| `trading_value` | `app.stock_daily` | tính `close × volume` (xấp xỉ) |
| `avg_volume_3m`, `avg_trading_value_3m` | `app.stock_daily` | tính từ 63 phiên gần nhất; null khi chưa đủ 63 phiên |

## Đã bỏ vì không có dữ liệu free ổn định
Vốn hoá, số cổ phiếu lưu hành, free float, P/E, P/B, EV/EBITDA hiện tại, P/E, P/B, EV/EBITDA, PEG dự phóng (phụ thuộc vốn hoá) và EPS TTM. Spike ngày 19/10/2026: TCBS bị Cloudflare chặn, VNDirect finfo không truy cập được, SSI trả `listedShare = 0`. Các cột bị gỡ khỏi `app.stock_daily` và khỏi bảng cơ sở dữ liệu cổ phiếu. Trung vị / độ lệch chuẩn 5 năm giữ làm số tĩnh từ Excel. Lãi suất phi rủi ro không crawl; Sharpe hiện dùng Rf giả định có thể chỉnh tại giao diện, xem spec `004`. Benchmark FUND_A và CUSTOM (mô phỏng) đã bỏ.

## Hành vi
- Upsert theo `(mã, ngày)`; mỗi lần chạy ghi đè `DAYS` ngày gần nhất (mặc định 60) để làm mới giá điều chỉnh. Chỉ số có thể lấy dài hơn bằng `--index-days` (backfill ~430 ngày để có benchmark theo tháng từ 09/2025).
- Giá là **giá đã điều chỉnh theo quyền** ở cả hai nguồn, đơn vị VND (API trả nghìn VND). Dòng có `close ≤ 0`, `high < low` hoặc OHLC mâu thuẫn bị bỏ và cảnh báo.
- Mã lỗi một nguồn thì thử lại 3 lần rồi chuyển nguồn kia.
- Lịch: mỗi ngày làm việc (thứ 2-6) lúc `DAILY_AT` (mặc định 16:00 giờ VN). Chạy ngay khi khởi động sau khi `app.stocks` có dữ liệu.
- Mỗi lần chạy ghi `app.crawl_runs` (job `stock_prices`, `index_values`); cảnh báo nếu dữ liệu mới nhất cũ hơn 4 ngày.

## Kiểm chứng
Điểm VNINDEX crawl khớp Excel của mockup theo tháng, chỉ lệch hằng số ~0,56% do mốc gốc tháng 09/2025 khác nhau.

## Việc chưa làm
- Giá gốc (không điều chỉnh) và các chỉ tiêu định giá hiện tại cần nguồn trả phí hoặc nguồn mới.
- Chưa có cảnh báo chủ động khi job lỗi ngoài log và `crawl_runs`.
