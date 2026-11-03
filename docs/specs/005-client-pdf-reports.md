# 005 · Nhập báo cáo PDF theo Client

**Trạng thái:** Implemented · `ClientReports.tsx`, `/api/clients/[id]/reports`, migration `006`.

## Luồng sử dụng
Ở Danh mục / SMA, chọn Client → **Nhập báo cáo PDF** (đầu trang) hoặc kéo tới **Thông tin hàng tháng** ở cuối trang. Chọn tháng, chọn PDF và tải lên. Có thể chọn tháng đã lưu để xem trực tiếp, mở tab mới, tải xuống hoặc xoá. Phần này có cả khi Client chưa có sao kê; báo cáo thuộc Client và dùng chung khi đổi SMA của Client đó.

Mỗi Client có một file cho mỗi tháng. Tháng khác giữ nguyên lịch sử. Tải trùng tháng cần xác nhận thay thế, giữ nguyên file cũ nếu huỷ hoặc upload lỗi. Xoá PDF có popup **Bạn có chắc chắn muốn xoá không?**, mặc định focus Huỷ, Escape huỷ. Nút và form khoá trong lúc gửi yêu cầu. Xoá Client cũng xoá PDF theo cascade, thông báo xác nhận Client có nêu phạm vi này.

## Nội dung và lưu trữ
- PDF giữ nguyên byte/nội dung/bố cục gốc, hiển thị bằng PDF viewer của trình duyệt. Có nút mở/tải để dùng khi trình duyệt không hỗ trợ nhúng.
- Không OCR, không chuyển thành HTML, không tự sinh nội dung, không trích xuất hoặc ghi đè các số liệu NAV/risk/sao kê từ file. Cấu trúc PDF không bị ép thành template.
- Lưu bytes cùng tên file, dung lượng và thời điểm cập nhật ở `app.client_reports`; danh sách chỉ lấy metadata. File được backup và giữ bền vững cùng Postgres, không phụ thuộc ổ đĩa web container.
- Tối đa 20 MiB/file. Kiểm tra đuôi tên, phần đầu `%PDF-1.x`/`2.x`, kết thúc `%%EOF`, tháng hợp lệ và dung lượng; đây là kiểm tra định dạng cơ bản, không phân tích toàn bộ cấu trúc PDF.
- Quyền admin bắt buộc cho danh sách/upload/xem/tải/xoá; route kiểm tra đồng thời Client ID và report UUID. Nội dung phục vụ `application/pdf`, no-store, nosniff, tên tải xuống hỗ trợ tiếng Việt. Không đặt PDF trong public directory.
- Next proxy được cấu hình buffer 21 MiB để nhận trọn multipart cho file 20 MiB.

## Kiểm chứng
- Unit: tháng, tên file, PDF trống/sai/cụt và giới hạn dung lượng.
- Integration database tạm: lưu/đọc nguyên byte, tách Client, trùng tháng, thay thế, thứ tự danh sách, xoá và cascade.
- Chrome: upload khi chưa có sao kê, xem PDF, tải với tên tiếng Việt, reload vẫn còn, huỷ/thay thế, lỗi file/tháng, upload >10 MiB và từ chối >20 MiB, huỷ/xác nhận xoá, mobile và VI/EN.
