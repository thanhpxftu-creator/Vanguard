# 002 · INPUT DATA và mô hình snapshot sao kê tháng

**Trạng thái:** Implemented · code ở `web/src/lib/{engine,clients,portfolio}.ts`, `web/src/components/input/`, migration `003`.

## Mục tiêu
Thay mô hình "danh mục tỷ trọng + giao dịch BUY/SELL" bằng mô hình của mockup Vanguard: **Client → nhiều SMA → snapshot theo kỳ sao kê tháng**. Số liệu danh mục nhập từ sao kê; dashboard tự tính AUM, NAV, return, rủi ro.

## Màn INPUT DATA
Trang chọn tác vụ, hai luồng:
1. **Khởi tạo Client / SMA** (một lần): hồ sơ Client (tên, broker, số tài khoản, loại, ngày mở, tiền tệ, benchmark), SMA (tên, strategy, cho phép margin), chọn mã từ Stock Master và vị thế mở đầu (số lượng, giá ngày chốt). Với Client đã có: sửa hồ sơ và benchmark, sửa SMA hiện có hoặc **thêm SMA mới** (khác mockup, vốn chỉ có một SMA).
2. **Cập nhật sao kê tháng**: tìm Client → xem lịch sử theo tháng → form: kỳ báo cáo, tên file; A. cash (số tổng), margin, NAV đầu kỳ (tự điền từ NAV cuối kỳ trước); B. vị thế cuối kỳ; C. góp/rút vốn; D. giao dịch MUA/BÁN/QUYỀN; E. phần kiểm tra tự tính (AUM, NAV, return).

Sau khi lưu Client/SMA thành công, hiển thị popup giữa màn hình với nền tối mờ, thông tin hồ sơ vừa lưu và nút **Hoàn tất** (về chọn tác vụ). Nếu có SMA, nút **Nhập sao kê** mở form sao kê với SMA vừa lưu được chọn sẵn. Trong lúc gửi yêu cầu, nút lưu bị khoá và hiện **Đang lưu…**. Khi có lỗi, giữ form và hiển thị lỗi, không mở popup thành công.

Mọi thao tác xoá (Client, kỳ sao kê, vị thế, dòng góp/rút vốn và giao dịch), kể cả bỏ chọn mã đang có, đều mở popup nền mờ **Bạn có chắc chắn muốn xoá không?**. Popup nêu rõ đối tượng/phạm vi, mặc định focus **Huỷ**; chỉ thực hiện khi bấm **Xác nhận xoá**. Escape huỷ, không thay đổi dữ liệu. Khi đang xoá, khoá nút để tránh gửi lặp. Xoá dòng trong form chỉ có hiệu lực trong database sau khi lưu sao kê.

## Contribution / Withdrawal
Theo `/Users/thanh/Downloads/mock.html`: bố cục 1,15/0,85, trái là 3 KPI tổng góp/rút/ròng cùng bảng chi tiết và dòng tổng VND; phải là biểu đồ cột Contribution Breakdown theo **từng đợt**, không gộp theo tháng. Dữ liệu thật lấy từ các dòng vốn của Client/SMA đang chọn, sắp theo ngày. Mỗi dòng vốn là một cột (kể cả nhiều đợt cùng ngày); góp vốn dương màu xanh, rút vốn âm màu đỏ. Trục chart quy về tỷ VND, tooltip ghi ngày, loại và số tiền VND chính xác. Trục tự điều chỉnh theo dữ liệu, có mốc 0. Đổi sáng/tối cập nhật màu chart; màn ≤1024px xếp bảng và chart theo chiều dọc. Chưa có dòng vốn thì hiển thị trạng thái trống, không vẽ dữ liệu giả.

## Quy tắc tính
- AUM = Cash + Σ(số lượng × giá). NAV = AUM − Margin principal. Lãi phải trả và nợ khác không trừ riêng.
- Return tháng = Modified Dietz = (NAV cuối − NAV đầu − Σ dòng vốn) / (NAV đầu + Σ dòng vốn × (số ngày còn lại / số ngày của kỳ)).
- 1M/3M/6M = nối n lợi suất tháng cuối (cần đủ n kỳ có lợi suất); YTD = nối các kỳ trong năm; SI = nối tất cả. Lãi/lỗ cửa sổ = NAV cuối − NAV đầu cửa sổ − Σ dòng vốn.
- Benchmark theo tháng = điểm đóng cửa phiên gần nhất không muộn hơn cuối kỳ; thiếu dữ liệu thì để trống.
- Rủi ro theo tháng: Max Drawdown trên mức luỹ kế cuối tháng; độ biến động và Tracking Error = độ lệch chuẩn × √12; Beta = cov/var với lợi suất tháng của benchmark. **VaR 1 ngày chưa tính** vì thiếu NAV ngày; đã bổ sung VaR tháng và Sharpe dùng Rf giả định chỉnh được, xem spec `004`.
- Nhiều SMA của một Client: gộp theo kỳ, tính lại Modified Dietz; kỳ mà mọi SMA đều chưa có lợi suất giữ null.

## Dữ liệu và ràng buộc
Xem `web/docs/db-design.md`. Điểm đáng chú ý: mã phải có trong Stock Master; góp/rút vốn phải nằm trong tháng của kỳ; lưu lại cùng kỳ ghi đè; Excel Tracking chỉ có giá trị theo mã nên số lượng và giá của lịch sử để trống.

## Ràng buộc và chỉnh sửa
- Báo cáo theo ngày cuối tháng thực tế; ngày không tồn tại, giao dịch/góp rút ngoài tháng và dòng dữ liệu chưa đủ bị từ chối, không bỏ âm thầm. API kiểm tra lại toàn bộ đầu vào.
- Vị thế lịch sử thiếu cả số lượng/giá giữ `market_value` gốc khi mở và lưu; UI hiển thị rõ giá trị từ sao kê cũ. Khi nhập số lượng/giá phải đủ cả hai.
- `opening_positions` chỉ là vị thế khởi tạo, không ghi đè khi lưu/xoá sao kê. Điền sẵn lấy kỳ trước nếu có, kể cả kỳ trước không còn cổ phiếu; không tự hồi sinh vị thế.
- Cho phép tài khoản cuối kỳ về 0 sau khi rút hết tiền. Góp vốn đúng ngày chốt mà chưa có cơ sở tính lợi suất vẫn lưu snapshot, return để trống; mẫu số âm không được dùng tính return.
- Nếu tháng liền trước đã có snapshot, NAV đầu kỳ phải khớp NAV cuối kỳ đó. Sửa NAV tháng cũ tự cập nhật NAV đầu kỳ và return tháng ngay sau trong cùng transaction.
- Lưu hồ sơ Client và cập nhật/thêm SMA trong form dùng chung một transaction, tránh lưu nửa hồ sơ khi SMA lỗi.
- Sao kê hiện chỉ hỗ trợ VND. Không lưu USD vào công thức VND; không đổi nhãn tiền tệ của Client đã có sao kê.
- Gộp SMA phải dùng cùng dữ liệu carry-forward cho cả tổng NAV/AUM và danh sách vị thế; giao dịch không lặp từ tháng cũ. Giá gộp tính lại từ giá trị/số lượng gộp.
- Không hiển thị lợi suất nối chuỗi nếu thiếu tháng ở giữa; không bỏ qua return null ở giữa chuỗi. Benchmark lấy cả phiên gần nhất trước mốc đầu, hỗ trợ cuối tháng rơi vào ngày nghỉ.

## Kiểm chứng
`npm test` (web) tái hiện số của mockup cho C001: 1M +7,38%, 3M −8,40%, 6M −34,23%, YTD −25,96%, SI −22,65%, lãi/lỗ tương ứng, Max Drawdown −38,76%, Beta 1,30, độ biến động 37,16%, Tracking Error 26,32%.

## Việc chưa làm
- Tự đọc PDF sao kê; hiện luồng là PDF → đối chiếu Excel Tracking → nhập tay.
- Giá vốn / P&L theo từng mã và VaR 1 ngày (cần lot cost hoặc NAV theo ngày).
- Chưa có xoá riêng một SMA; đã hỗ trợ sửa hồ sơ/SMA, xoá Client và xoá/sửa kỳ báo cáo.
- Tab Master Dataset chưa bám 100% mockup Vanguard (còn giao diện từ mockup cũ, đã gỡ các cột không có dữ liệu).
