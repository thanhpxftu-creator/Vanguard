---
name: spec
description: Viết spec high level (file md) cho một tính năng sắp làm, lưu vào docs/specs/. Dùng khi user mô tả feature mới muốn ghi lại làm tài liệu cho AI/người đọc sau này.
---

# /spec

Biến mô tả feature thô của user thành một spec ngắn trong `docs/specs/`.

## Các bước
1. Đọc `docs/specs/README.md` và `docs/specs/_template.md`. Lướt các spec liên quan để tránh trùng/mâu thuẫn.
2. Nếu mô tả còn mơ hồ, hỏi lại tối đa 3-5 câu (mục tiêu, phạm vi làm/không làm, business rule). Không hỏi thứ đọc code là biết.
3. Đọc nhanh code liên quan (`fetcher/`, `web/src/`, schema DB) để điền đúng mục "Dữ liệu / API / Module liên quan".
4. Chọn số `NNN` tiếp theo (3 chữ số) và ghi `docs/specs/NNN-ten-feature.md` (kebab-case, không dấu) theo template, status `planned`.
5. Thêm một dòng vào bảng trong `docs/specs/README.md`.
6. Báo lại đường dẫn file và các "Câu hỏi còn mở".

## Quy tắc
- Viết tiếng Việt, tối đa khoảng 1 trang.
- High level: mô tả cái gì và vì sao, không viết chi tiết implementation hay code.
- Ưu tiên nội dung code không thể hiện: "Không làm", quyết định và lý do, rule nghiệp vụ.
- Không tự bịa yêu cầu; chỗ chưa rõ đưa vào "Câu hỏi còn mở".
