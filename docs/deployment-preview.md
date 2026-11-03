# Chạy thử bản Client portal và quay lại bản cũ

## Các mốc Git

- Bản trước thay đổi: `98e1089`.
- Tag giữ bản cũ: `backup/pre-client-portal-20261030`.
- Nhánh thử nghiệm: `version_4`.
- Giữ nguyên `main`; chỉ push nhánh thử nghiệm và tag backup. Không force-push.

Commit chỉ lưu code. Thay đổi Client/tài khoản/mật khẩu/PDF trong database local không tự xuất hiện trên server. `.env`, `.env.local`, `.env.preview`, SSH key và database dump không được commit.

## Kiểm tra trước khi phát hành

```bash
cd web
npm ci --include=dev
npm audit
npm test
npm run test:integration
npm run build
npm run test:access
```

Bản release nâng Next.js từ 16.3.6 lên 16.4.3 và cập nhật dependency gián tiếp qua lockfile. Các advisory liên quan: [Next.js typed-array cache](https://github.com/advisories/GHSA-673q-mjm6-r5xr), [Next.js image optimization](https://github.com/advisories/GHSA-2464-fhr4-w9xw). Build và kiểm tra phân quyền phải chạy lại sau cập nhật; test integration/HTTP dùng database tạm riêng.

## Chạy production build trong môi trường riêng

`docker-compose.preview.yml` là một stack độc lập, tên project `vanguard-preview`. Database không mở cổng host, có volume riêng và không kết nối database của stack cũ. Không chạy fetcher trong bản thử. Web chỉ lắng nghe ở `127.0.0.1:3002`.

```bash
cp .env.preview.example .env.preview
chmod 600 .env.preview
# Điền bí mật riêng; PREVIEW_DB_PASSWORD dùng chuỗi hex (openssl rand -hex 24).
# PREVIEW_AUTH_SECRET dùng openssl rand -hex 32.
# PREVIEW_ADMIN_EMAIL và PREVIEW_ADMIN_PASSWORD là admin của bản thử.

docker compose --env-file .env.preview -f docker-compose.preview.yml build preview-web
docker compose --env-file .env.preview -f docker-compose.preview.yml up -d preview-db
```

Muốn xem dữ liệu hiện có, tạo dump nhất quán từ database nguồn, rồi restore vào **database preview còn trống trước khi khởi động preview-web**. Thay đường dẫn dump trong lệnh dưới; không nhập dump vào database gốc.

```bash
# Chạy ở thư mục stack nguồn; chỉ đọc database nguồn.
umask 077
mkdir -p backups
docker compose exec -T db sh -c 'exec pg_dump -Fc --no-owner --no-privileges -U "$POSTGRES_USER" "$POSTGRES_DB"' > backups/before-preview.dump

# Chạy ở thư mục bản thử. Chỉ dành cho database preview mới tạo, chưa migrate.
docker compose --env-file .env.preview -f docker-compose.preview.yml exec -T preview-db \
  pg_restore --exit-on-error --no-owner --no-privileges -U preview -d vanguard_preview < backups/before-preview.dump

docker compose --env-file .env.preview -f docker-compose.preview.yml up -d --wait preview-web
```

Preview-web tự áp dụng migrations 004–007 trên bản sao. Nếu bắt đầu từ database trống, web tạo schema nhưng không tự seed danh mục mẫu. Dữ liệu trong hai database độc lập sau khi sao chép, không tự đồng bộ.

## Đưa bản thử lên EC2 hiện tại

Server cấu hình hiện tại: `3.107.73.231`. Dùng SSH key của EC2, khác với SSH key GitHub.

1. Kiểm tra RAM/disk và container đang chạy trước khi build. Giữ nguyên thư mục `/opt/thanh_be`, container, image và volume cũ. Không dùng `./deploy.sh` cho bản thử: script đó đồng bộ đè thư mục production.
2. Chép code đã commit vào một thư mục mới, ví dụ `~/vanguard-preview/releases/<commit>`. Có thể chuyển một Git bundle chứa nhánh release/tag backup rồi clone bundle vào thư mục mới. Không cần thay quyền truy cập GitHub trên server.
3. Tạo `.env.preview` riêng có quyền `600` tại thư mục mới, rồi làm theo phần chạy production build phía trên. Nếu cần dữ liệu production, dump từ stack cũ và restore vào preview; không trỏ `DATABASE_URL` về database production.
4. Không đổi domain, reverse proxy hoặc port của bản đang phục vụ người dùng. Truy cập bản thử qua SSH tunnel từ máy cá nhân:

```bash
ssh -i /path/to/ec2-key.pem -N -L 3002:127.0.0.1:3002 ubuntu@3.107.73.231
# Mở http://127.0.0.1:3002/login trên máy cá nhân.
```

## Quay lại và dữ liệu

Trong cách triển khai song song này, bản cũ vẫn chạy và database gốc không bị migrate. Muốn dừng thử nghiệm:

```bash
docker compose --env-file .env.preview -f docker-compose.preview.yml stop preview-web preview-db
```

Lệnh giữ lại volume preview để kiểm tra tiếp. Không dùng `down -v` hoặc image/volume prune. Thay đổi nhập vào bản thử sẽ không có ở bản cũ.

Muốn xem code cũ mà giữ nguyên checkout đang làm:

```bash
git worktree add ../vanguard-old-version backup/pre-client-portal-20261030
```

Nếu sau này thay thế production thật, cần backup database production và giữ image/code cũ trước khi chuyển. Rollback code không hoàn tác migrations hoặc dữ liệu đã sửa/xoá. Chỉ restore database khi đã xác định bản backup và chấp nhận mất các cập nhật sau thời điểm backup. Không tự chạy migrations ngược.
