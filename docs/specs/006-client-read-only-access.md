# 006 · Tài khoản Client chỉ xem

**Trạng thái:** Implemented · migration `007`, `/accounts`, `session-user.ts`, `auth.ts`, `proxy.ts`.

## Mô hình
- `app.users.role`: `admin` hoặc `customer`. UI gọi `customer` là tài khoản Client, luôn chỉ xem.
- `client_id` FK tới `app.clients`, xoá cascade. Mỗi user Client được gán một Client, có thể xem tất cả SMA thuộc Client đó. Nhiều user có thể thuộc cùng một Client.
- `is_active` cho phép khoá đăng nhập; tài khoản customer cũ chưa có Client được tắt khi migrate.
- `session_version` thu hồi phiên. Gán lại Client, đổi mật khẩu, khoá/mở khoá đều tăng version. Cookie giữ uid/version/expiry và HMAC; server đọc quyền và Client hiện tại từ DB, không tin role/Client do request gửi.

## Quyền
| Chức năng | Admin | Client |
|---|---|---|
| Tổng quan toàn bộ, Stock Database, INPUT DATA, Tài khoản | Có | Chặn và chuyển về danh mục riêng |
| Danh mục / SMA | Mọi Client | Chỉ Client được gán và các SMA thuộc Client đó |
| Sao kê GET | Mọi SMA | Chỉ SMA của Client được gán |
| Báo cáo PDF GET/xem/tải | Mọi Client | Chỉ báo cáo của Client được gán |
| Stock research API GET | Có | Chặn |
| Thêm/sửa/xoá/upload/thay thế và quản lý tài khoản | Có | Chặn 403 ở Proxy và route handler |

Proxy mặc định chặn mọi POST/PUT/PATCH/DELETE và phương thức ghi khác trên đường dẫn được bảo vệ khi user không phải admin, kể cả route/action mới. Đăng nhập và đăng xuất là ngoại lệ xác thực; không ghi dữ liệu danh mục. Từng GET lấy dữ liệu riêng vẫn phải kiểm tra phạm vi Client/SMA ở máy chủ. GET không được có hành vi ghi dữ liệu nghiệp vụ.

Trang portfolio chỉ query Client được phép, không gửi tên/ID/dữ liệu của Client khác trong HTML/RSC. Thay query `client` hoặc `sma` sang đối tượng không thuộc quyền trả not-found. API kiểm tra cả chủ sở hữu và ID báo cáo; tráo report UUID không mở được file khác. Mọi trang admin có guard riêng trước khi query vì layout và page có thể chạy song song.

## Quản lý tài khoản
Admin vào **Tài khoản** → chọn rõ Client, email và mật khẩu (10–128 ký tự). Không tự chọn Client mặc định để tránh gán nhầm. Mật khẩu băm scrypt, API/danh sách không trả hash hoặc mật khẩu. Form không có lựa chọn nâng role lên admin. Sửa quyền/mật khẩu cho phép gán lại Client hoặc khoá đăng nhập, luôn giữ role customer; không sửa được admin qua API này.

Client đăng nhập vào `/portfolio`, chỉ có điều hướng tới danh mục riêng và các mục trong trang; ẩn các điều khiển ghi dữ liệu, upload/xoá PDF và nghiên cứu cổ phiếu; Rf hiển thị dạng thông tin, không có ô nhập. Chọn SMA/benchmark/kỳ để xem và tải PDF vẫn được phép. Phiên bị thu hồi có thể vào lại trang login, không mắc vòng lặp redirect.

## Kiểm chứng
- `npm test`: phạm vi Client, HMAC/cookie, expiry và version; các test tài chính cũ.
- `npm run test:integration`: DB tạm, role không thể bị nâng qua input, user gắn đúng Client, hash không bị lộ, đổi quyền/version, không sửa admin và FK cascade.
- `npm run build && npm run test:access`: server production trên cổng tạm và database tạm riêng; đọc đúng dữ liệu, URL/UUID/Client/SMA chéo, query lặp và RSC, mọi API ghi (kể cả route/action chưa tồn tại), thay đổi quyền/mật khẩu/khoá, cookie giả và phiên bị thu hồi. Tự dọn DB/server, không dùng dữ liệu thật.
- Chrome: hai tài khoản demo, mỗi tài khoản xem đúng dữ liệu, không có nút ghi; thử trực tiếp API trái quyền và so sánh dấu vân tay database trước/sau; kiểm tra admin vẫn quản lý được. Thông tin đăng nhập demo nằm ngoài Git.
