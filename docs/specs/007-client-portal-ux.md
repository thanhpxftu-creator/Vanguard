# 007 · Trải nghiệm xem danh mục của Client

**Trạng thái:** Implemented · `InternalShell`, portfolio page, `ClientPortfolioNav`, scoped CSS `.client-shell`.

## Thanh điều hướng
Bỏ tiêu đề hệ thống dài và dòng mô tả luồng dữ liệu. Header gọn một hàng: liên kết Danh mục / SMA, từ điển chỉ số, VI/EN, giao diện sáng/tối và menu tài khoản. Email đầy đủ, quyền và đăng xuất nằm trong menu; hỗ trợ bàn phím, Escape và đóng khi click ngoài. Admin giữ đủ các tab quản lý trong header; Client có lối tắt tới danh mục riêng.

## Trang Client
- Tiêu đề trang `Danh mục của tôi`, tên chủ tài khoản, broker/số tài khoản, ngày tham gia và nhãn chỉ xem. Không lặp lại thẻ chọn Client duy nhất.
- Thanh SMA hiện tên/mã của danh mục đang xem và ngày dữ liệu. Nếu có nhiều SMA, dropdown chỉ gồm các SMA đã được server cấp quyền và lựa chọn gộp.
- Điều hướng theo mục: Tổng quan, Hiệu suất, Nắm giữ, Rủi ro, Dòng vốn, Báo cáo. Sticky dưới header, bấm cuộn đến đúng mục và hiển thị vị trí đang xem. Mobile cuộn ngang trong thanh, không làm tràn trang.
- Bốn chỉ tiêu tài sản: NAV, Margin, AUM và số mã nắm giữ. Ngày tham gia ở phần đầu trang. Ưu tiên NAV, giảm số nhãn và tiêu đề lặp.
- Phần rủi ro có Rf dạng thông tin chỉ đọc; phương pháp tính thu gọn mặc định, cảnh báo mẫu ngắn vẫn hiện. Không hiển thị tham chiếu kỹ thuật tới mock trong nội dung Client.
- Báo cáo có lối tắt ở đầu trang; Client chỉ được chọn, xem và tải PDF. Trạng thái trống không hướng dẫn Client dùng INPUT DATA hoặc upload.
- Đổi SMA/benchmark/kỳ bằng dropdown giữ vị trí cuộn. Bảng rộng cuộn trong khung riêng; chart giới hạn chiều rộng và lấy màu từ theme của portal.

## Bố cục
Nền slate nhạt, card trắng, đường viền nhẹ, màu xanh nhất quán cho NAV và điều hướng; số liệu lãi/lỗ vẫn dùng màu theo dấu. Dark mode dùng palette tương ứng. Mobile 320–390 px dùng KPI 2 cột và thanh công cụ thu gọn, các bảng/PDF cuộn trong khung.

## Kiểm chứng
Chrome: desktop, tablet, 390/320 px, không tràn ngang, menu tài khoản, anchors, lối tắt PDF, VI/EN và dark mode. Giữ kiểm tra phân quyền HTTP production và các thử nghiệm đọc chéo/ghi trái quyền của hai tài khoản test.
