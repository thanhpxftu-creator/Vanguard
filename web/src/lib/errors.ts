// Lỗi nghiệp vụ: có mã trạng thái HTTP để API trả về cho người dùng
export class DomainError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}
