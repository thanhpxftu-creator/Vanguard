---
name: spec-sync
description: Đối chiếu spec trong docs/specs/ với code thực tế sau khi implement, cập nhật status và các quyết định đã đổi. Dùng sau khi hoàn thành hoặc thay đổi một feature.
---

# /spec-sync

Giữ `docs/specs/` khớp với code.

## Các bước
1. Xác định spec cần đồng bộ (theo tham số user đưa, hoặc theo feature vừa sửa). Nếu không rõ, xem `docs/specs/README.md`.
2. Đọc spec, rồi đọc code liên quan để kiểm tra từng mục: hành vi chính, module/bảng/API, ràng buộc.
3. Cập nhật spec: sửa chỗ lệch, ghi quyết định mới cùng lý do, xóa câu hỏi đã có đáp án, cập nhật status (`in-progress` / `done`).
4. Cập nhật status tương ứng trong bảng ở `docs/specs/README.md`.
5. Tóm tắt cho user những gì đã đổi. Nếu code làm khác spec mà không rõ lý do, hỏi user thay vì tự chọn bên nào đúng.

## Quy tắc
- Giữ spec ngắn và high level, không chép code vào spec.
- Chỉ sửa spec, không sửa code trừ khi user yêu cầu.
