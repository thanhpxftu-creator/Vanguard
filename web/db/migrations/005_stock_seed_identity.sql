-- Giữ liên kết nguồn seed khi sửa mã; chạy seed lại không tạo lại mã cũ.
alter table app.stocks add column seed_symbol text unique;
update app.stocks set seed_symbol=symbol;
