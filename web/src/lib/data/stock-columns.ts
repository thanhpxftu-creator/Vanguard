// Các cột sau đã bị bỏ vì không có nguồn dữ liệu miễn phí ổn định (xem docs/specs): Market cap, # Outstanding Shares,
// Free Float, P/E (Current), P/E (2026F), PEG (Forward), P/B (Current), P/B (2026F), EV/EBITDA (Current),
// EV/EBITDA (2026F), EPS (TTM). Các cột trung vị / độ lệch chuẩn 5 năm là số tĩnh từ Excel, không crawl.
// Sinh từ mockup: 9 nhóm cột của bảng cơ sở dữ liệu cổ phiếu.
export type ColumnFmt = 'int' | 'ticker' | 'text' | 'flag' | 'money' | 'integer' | 'price' | 'percent' | 'percent100' | 'multiple' | 'longtext';
export type StockColumn = { key: string; vi: string; en: string; fmt: ColumnFmt; sticky: string | null };
export type StockColumnGroup = { id: string; vi: string; en: string; cols: StockColumn[] };

export const STOCK_COLUMN_GROUPS: StockColumnGroup[] = [
  {
    "id": "identity",
    "vi": "Nhận diện",
    "en": "Identity",
    "cols": [
      {
        "key": "No.",
        "vi": "STT",
        "en": "No.",
        "fmt": "int",
        "sticky": "st-no"
      },
      {
        "key": "Stock",
        "vi": "Mã cổ phiếu",
        "en": "Ticker",
        "fmt": "ticker",
        "sticky": "st-ticker"
      },
      {
        "key": "Company name",
        "vi": "Tên công ty",
        "en": "Company Name",
        "fmt": "text",
        "sticky": null
      },
      {
        "key": "Industry",
        "vi": "Ngành",
        "en": "Industry",
        "fmt": "text",
        "sticky": null
      }
    ]
  },
  {
    "id": "strategy",
    "vi": "1. Danh sách / thẻ cổ phiếu",
    "en": "1. Stock Lists / Tags",
    "cols": [
      {
        "key": "PM 25.10",
        "vi": "PM 25.10",
        "en": "PM 25.10",
        "fmt": "flag",
        "sticky": null
      },
      {
        "key": "Strategy 1",
        "vi": "Chiến lược 1",
        "en": "Strategy 1",
        "fmt": "flag",
        "sticky": null
      },
      {
        "key": "Strategy 2",
        "vi": "Chiến lược 2",
        "en": "Strategy 2",
        "fmt": "flag",
        "sticky": null
      },
      {
        "key": "Strategy 3",
        "vi": "Chiến lược 3",
        "en": "Strategy 3",
        "fmt": "flag",
        "sticky": null
      }
    ]
  },
  {
    "id": "stock",
    "vi": "2. Thông tin cổ phiếu",
    "en": "2. Stock Information",
    "cols": [
      {
        "key": "Categorize",
        "vi": "Phân loại",
        "en": "Category",
        "fmt": "text",
        "sticky": null
      },
      {
        "key": "Materialization",
        "vi": "Thời gian hiện thực hóa",
        "en": "Materialization Horizon",
        "fmt": "text",
        "sticky": null
      },
      {
        "key": "Average daily trading volume (3M)",
        "vi": "KLGD bình quân ngày 3T",
        "en": "Average Daily Volume (3M)",
        "fmt": "integer",
        "sticky": null
      },
      {
        "key": "Average daily trading value (3M)",
        "vi": "GTGD bình quân ngày 3T",
        "en": "Average Daily Value (3M)",
        "fmt": "money",
        "sticky": null
      }
    ]
  },
  {
    "id": "return",
    "vi": "3. Tổng lợi suất kỳ vọng",
    "en": "3. Total Expected Return",
    "cols": [
      {
        "key": "Current price",
        "vi": "Giá hiện tại",
        "en": "Current Price",
        "fmt": "price",
        "sticky": null
      },
      {
        "key": "Target price",
        "vi": "Giá mục tiêu",
        "en": "Target Price",
        "fmt": "price",
        "sticky": null
      },
      {
        "key": "__MOS__",
        "vi": "Biên an toàn",
        "en": "Margin of Safety",
        "fmt": "percent100",
        "sticky": null
      },
      {
        "key": "Expected dividend per share (2026F)",
        "vi": "DPS kỳ vọng 2026F",
        "en": "Expected DPS 2026F",
        "fmt": "price",
        "sticky": null
      },
      {
        "key": "Expected return from price appreciation",
        "vi": "Lợi suất tăng giá",
        "en": "Price Appreciation Return",
        "fmt": "percent",
        "sticky": null
      },
      {
        "key": "Expected dividend yield",
        "vi": "Lợi suất cổ tức kỳ vọng",
        "en": "Expected Dividend Yield",
        "fmt": "percent",
        "sticky": null
      },
      {
        "key": "Total expected return",
        "vi": "Tổng lợi suất kỳ vọng",
        "en": "Total Expected Return",
        "fmt": "percent",
        "sticky": null
      }
    ]
  },
  {
    "id": "qualitative",
    "vi": "4. Đánh giá định tính",
    "en": "4. Qualitative Assessment",
    "cols": [
      {
        "key": "Investment thesis",
        "vi": "Luận điểm đầu tư",
        "en": "Investment Thesis",
        "fmt": "longtext",
        "sticky": null
      },
      {
        "key": "Risk Assessment & Mitigation",
        "vi": "Rủi ro & biện pháp giảm thiểu",
        "en": "Risk Assessment & Mitigation",
        "fmt": "longtext",
        "sticky": null
      },
      {
        "key": "Other Investment Notes",
        "vi": "Ghi chú đầu tư khác",
        "en": "Other Investment Notes",
        "fmt": "longtext",
        "sticky": null
      }
    ]
  },
  {
    "id": "valuation",
    "vi": "5. Định giá tương đối",
    "en": "5. Relative Valuation",
    "cols": [
      {
        "key": "P/E (5Y Median)",
        "vi": "P/E trung vị 5 năm",
        "en": "5Y Median P/E",
        "fmt": "multiple",
        "sticky": null
      },
      {
        "key": "P/E (5Y Stdev)",
        "vi": "P/E độ lệch chuẩn 5 năm",
        "en": "5Y P/E Std. Dev.",
        "fmt": "multiple",
        "sticky": null
      },
      {
        "key": "P/B (5Y Median)",
        "vi": "P/B trung vị 5 năm",
        "en": "5Y Median P/B",
        "fmt": "multiple",
        "sticky": null
      },
      {
        "key": "P/B (5Y Stdev)",
        "vi": "P/B độ lệch chuẩn 5 năm",
        "en": "5Y P/B Std. Dev.",
        "fmt": "multiple",
        "sticky": null
      },
      {
        "key": "EV/EBITDA \n(5Y Median)",
        "vi": "EV/EBITDA trung vị 5 năm",
        "en": "5Y Median EV/EBITDA",
        "fmt": "multiple",
        "sticky": null
      }
    ]
  },
  {
    "id": "dividend",
    "vi": "6. Cổ tức trên mỗi cổ phiếu",
    "en": "6. Dividends Per Share",
    "cols": [
      {
        "key": "DPS (2023A)",
        "vi": "DPS 2023A",
        "en": "DPS 2023A",
        "fmt": "price",
        "sticky": null
      },
      {
        "key": "DPS (2024A)",
        "vi": "DPS 2024A",
        "en": "DPS 2024A",
        "fmt": "price",
        "sticky": null
      },
      {
        "key": "DPS (2025A)",
        "vi": "DPS 2025A",
        "en": "DPS 2025A",
        "fmt": "price",
        "sticky": null
      },
      {
        "key": "DPS (2026F)",
        "vi": "DPS 2026F",
        "en": "DPS 2026F",
        "fmt": "price",
        "sticky": null
      },
      {
        "key": "DPS (2027F)",
        "vi": "DPS 2027F",
        "en": "DPS 2027F",
        "fmt": "price",
        "sticky": null
      }
    ]
  },
  {
    "id": "financial",
    "vi": "7. Tình hình tài chính",
    "en": "7. Financial Status",
    "cols": [
      {
        "key": "Total assets (1H2026)",
        "vi": "Tổng tài sản 1H2026",
        "en": "Total Assets 1H2026",
        "fmt": "money",
        "sticky": null
      },
      {
        "key": "Total Equity (1H2026)",
        "vi": "Vốn chủ sở hữu 1H2026",
        "en": "Total Equity 1H2026",
        "fmt": "money",
        "sticky": null
      },
      {
        "key": "Revenue (2023A)",
        "vi": "Doanh thu 2023A",
        "en": "Revenue 2023A",
        "fmt": "money",
        "sticky": null
      },
      {
        "key": "Revenue (2024A)",
        "vi": "Doanh thu 2024A",
        "en": "Revenue 2024A",
        "fmt": "money",
        "sticky": null
      },
      {
        "key": "Revenue (2025A)",
        "vi": "Doanh thu 2025A",
        "en": "Revenue 2025A",
        "fmt": "money",
        "sticky": null
      },
      {
        "key": "Revenue (2026F)",
        "vi": "Doanh thu 2026F",
        "en": "Revenue 2026F",
        "fmt": "money",
        "sticky": null
      },
      {
        "key": "Revenue (2027F)",
        "vi": "Doanh thu 2027F",
        "en": "Revenue 2027F",
        "fmt": "money",
        "sticky": null
      },
      {
        "key": "Revenue (3Y CAGR)",
        "vi": "CAGR doanh thu 3 năm",
        "en": "Revenue 3Y CAGR",
        "fmt": "percent",
        "sticky": null
      },
      {
        "key": "NPAT (2023A)",
        "vi": "LNST 2023A",
        "en": "NPAT 2023A",
        "fmt": "money",
        "sticky": null
      },
      {
        "key": "NPAT (2024A)",
        "vi": "LNST 2024A",
        "en": "NPAT 2024A",
        "fmt": "money",
        "sticky": null
      },
      {
        "key": "NPAT (2025A)",
        "vi": "LNST 2025A",
        "en": "NPAT 2025A",
        "fmt": "money",
        "sticky": null
      },
      {
        "key": "NPAT (2026A)",
        "vi": "LNST 2026F",
        "en": "NPAT 2026F",
        "fmt": "money",
        "sticky": null
      },
      {
        "key": "NPAT (2027A)",
        "vi": "LNST 2027F",
        "en": "NPAT 2027F",
        "fmt": "money",
        "sticky": null
      },
      {
        "key": "NPAT (3Y CAGR)",
        "vi": "CAGR LNST 3 năm",
        "en": "NPAT 3Y CAGR",
        "fmt": "percent",
        "sticky": null
      },
      {
        "key": "EPS (2023A)",
        "vi": "EPS 2023A",
        "en": "EPS 2023A",
        "fmt": "price",
        "sticky": null
      },
      {
        "key": "EPS (2024A)",
        "vi": "EPS 2024A",
        "en": "EPS 2024A",
        "fmt": "price",
        "sticky": null
      },
      {
        "key": "EPS (2025A)",
        "vi": "EPS 2025A",
        "en": "EPS 2025A",
        "fmt": "price",
        "sticky": null
      },
      {
        "key": "EPS (2026F)",
        "vi": "EPS 2026F",
        "en": "EPS 2026F",
        "fmt": "price",
        "sticky": null
      },
      {
        "key": "EPS (2027F)",
        "vi": "EPS 2027F",
        "en": "EPS 2027F",
        "fmt": "price",
        "sticky": null
      },
      {
        "key": "EPS (3Y CAGR)",
        "vi": "CAGR EPS 3 năm",
        "en": "EPS 3Y CAGR",
        "fmt": "percent",
        "sticky": null
      }
    ]
  },
  {
    "id": "profitability",
    "vi": "8. Khả năng sinh lời",
    "en": "8. Profitability",
    "cols": [
      {
        "key": "ROA (2023A)",
        "vi": "ROA 2023A",
        "en": "ROA 2023A",
        "fmt": "percent",
        "sticky": null
      },
      {
        "key": "ROA (2024A)",
        "vi": "ROA 2024A",
        "en": "ROA 2024A",
        "fmt": "percent",
        "sticky": null
      },
      {
        "key": "ROA (2025A)",
        "vi": "ROA 2025A",
        "en": "ROA 2025A",
        "fmt": "percent",
        "sticky": null
      },
      {
        "key": "ROA (2026F)",
        "vi": "ROA 2026F",
        "en": "ROA 2026F",
        "fmt": "percent",
        "sticky": null
      },
      {
        "key": "ROA (2027F)",
        "vi": "ROA 2027F",
        "en": "ROA 2027F",
        "fmt": "percent",
        "sticky": null
      },
      {
        "key": "ROE (2023A)",
        "vi": "ROE 2023A",
        "en": "ROE 2023A",
        "fmt": "percent",
        "sticky": null
      },
      {
        "key": "ROE (2024A)",
        "vi": "ROE 2024A",
        "en": "ROE 2024A",
        "fmt": "percent",
        "sticky": null
      },
      {
        "key": "ROE (2025A)",
        "vi": "ROE 2025A",
        "en": "ROE 2025A",
        "fmt": "percent",
        "sticky": null
      },
      {
        "key": "ROE (2026F)",
        "vi": "ROE 2026F",
        "en": "ROE 2026F",
        "fmt": "percent",
        "sticky": null
      },
      {
        "key": "ROE (2027F)",
        "vi": "ROE 2027F",
        "en": "ROE 2027F",
        "fmt": "percent",
        "sticky": null
      }
    ]
  }
];
