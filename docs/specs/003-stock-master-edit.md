# 003 · Sửa thông tin Stock Master

**Trạng thái:** Implemented · `/stocks`, `PATCH /api/stocks/[symbol]`, migration `004`/`005`.

- Mỗi dòng Cơ sở dữ liệu cổ phiếu có nút **Sửa** ở cột Thao tác cố định bên phải, mở popup nền mờ.
- Sửa trực tiếp No./STT, Industry, Stock, PM 25.10, Strategy 1/2/3, Categorize và Materialization. Ngành/phân loại/thời gian có gợi ý từ dữ liệu hiện có, cho phép nhập giá trị mới. Checkbox lưu boolean, hiển thị x khi được chọn.
- Lưu vào `app.stocks`, cập nhật `updated_at`, làm mới bảng và bộ lọc, hiện thông báo thành công. Huỷ/Escape không lưu; trong lúc lưu khoá form và nút. Lỗi giữ nguyên form để sửa/thử lại.
- API yêu cầu quyền admin; kiểm tra kiểu đầu vào, STT nguyên dương, mã 2–10 ký tự chữ/số bắt đầu bằng chữ, chuẩn hoá mã in hoa. Trường văn bản tối đa 160 ký tự, chuỗi rỗng thành null. Mã không tồn tại trả 404; trùng mã trả 409. Giá thị trường và dữ liệu tài chính không sửa qua API này.
- Đổi mã là sửa định danh của **cùng cổ phiếu**, không thay bằng công ty khác. Popup giải thích phạm vi khi mã thay đổi. Transaction và FK ON UPDATE CASCADE đồng bộ giá, nền cơ bản, vị thế/giao dịch sao kê; cập nhật tickers và opening_positions của SMA cùng transaction.
- Seed hiện tại chỉ thêm dữ liệu còn thiếu, không ghi đè thông tin đã sửa. `seed_symbol` giữ định danh nguồn qua lần đổi mã; seed lại không tạo mã cũ và ánh xạ cả dữ liệu tài chính/sao kê mẫu sang mã mới.
