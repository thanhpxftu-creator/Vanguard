# 004 · Risk analytics theo mock.html

**Trạng thái:** Implemented · nguồn giao diện `/Users/thanh/Downloads/mock.html`, `RiskAnalytics.tsx`, engine `monthlyRisk`.

## Giao diện
Sáu ô theo mock: VaR, Maximum Drawdown, Sharpe Ratio, Beta, Volatility và Tracking Error. Số lấy từ chuỗi sao kê đang chọn, không dùng các số mẫu của HTML. Rf mặc định 4,5%/năm là **giả định từ mock**, có thể chỉnh tại màn hình để so sánh Sharpe; không lưu vào database và không phải lãi suất thị trường cập nhật. Thay benchmark giữ Rf đang chọn trong phiên xem; đổi Client/SMA reset về mặc định.

## Phương pháp
- VaR hiển thị **95% · 1M**, do danh mục hiện có lợi suất tháng. `min(0, PERCENTILE.INC(returns, 0.05))`, nội suy tuyến tính, giữ dấu âm. Không quy dữ liệu tháng thành VaR 1D. Mức lỗ VND tham chiếu = `abs(VaR) × NAV hiện tại` khi NAV dương.
- Sharpe quy năm: `sqrt(12) × (mean(monthly_return) − monthly_rf) / sample_stdev(monthly_return)`, `monthly_rf = (1 + annual_rf)^(1/12) − 1`. Tối thiểu 3 lợi suất tháng; Rf phải hữu hạn và >−100%; UI giới hạn ≤100%. Không trả tỷ số khi biến động gần 0 (≤1e−12 quy năm).
- MDD dùng chỉ số lợi suất cuối tháng đã điều chỉnh dòng vốn gốc 100. Hiển thị mốc đỉnh và đáy của sụt giảm sâu nhất. Chuỗi thiếu tháng hoặc return giữa chuỗi không có thì để trống, không tự lấp.
- Beta và Tracking Error dùng ít nhất 3 cặp lợi suất danh mục/benchmark cùng kỳ; hiển thị số cặp thực tế. Benchmark không biến động thì Beta để trống.
- Volatility và Tracking Error quy năm bằng `sqrt(12)`. VaR/Sharpe/Volatility cần tối thiểu 3 lợi suất. Mẫu <20 tháng có ghi chú ngắn vì phân vị đuôi 5% rất nhạy với mẫu ngắn.
- Giá trị thiếu dữ liệu hiển thị `—`, không dùng số mock hoặc 0 để thay thế. Mẫu toàn lợi suất dương cho VaR hiển thị 0%, không tự tạo ngưỡng lỗ.

## Tài liệu phương pháp
- William F. Sharpe, The Sharpe Ratio: https://web.stanford.edu/~wfsharpe/art/sr/sr.htm
- Reserve Bank of Australia, Historical simulation VaR: https://www.rba.gov.au/publications/rdp/1997/9708/value-at-risk.html

## Kiểm chứng
`npm test`: phân vị nội suy, Rf quy tháng, annualization, thiếu mẫu, biến động bằng 0, benchmark thiếu kỳ, mốc đỉnh–đáy và gap dữ liệu. Trình duyệt: 6 ô, Rf cập nhật trực tiếp, ô trống/giá trị sai, nút ⓘ VI/EN và bố cục desktop/mobile.
