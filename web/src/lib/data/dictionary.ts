// Từ điển từ mockup, cập nhật theo phương pháp tính đang dùng trong ứng dụng.
export type DictEntry = { title: string; meaning: string; formula: string };
export type RiskDetail = { read: string; inputs: string; caveat: string };

export const METRIC_DICTIONARY: Record<string, { vi: DictEntry; en: DictEntry }> = {
  "TOTAL_AUM": {
    "vi": {
      "title": "Tổng AUM",
      "meaning": "Tổng quy mô tài sản/exposure đang quản lý trên tất cả danh mục.",
      "formula": "Σ AUM của các danh mục đang hoạt động."
    },
    "en": {
      "title": "Total AUM",
      "meaning": "Total asset/exposure value managed across all portfolios.",
      "formula": "Σ AUM across active portfolios."
    }
  },
  "AVG_RETURN": {
    "vi": {
      "title": "Lợi suất bình quân",
      "meaning": "Lợi suất tổng hợp của toàn bộ book, được gia quyền theo NAV trong prototype.",
      "formula": "Σ(Lợi suất từ khi tham gia × NAV) / Σ NAV. Đây là cách tổng hợp của prototype."
    },
    "en": {
      "title": "Average Return",
      "meaning": "Aggregate portfolio-book return, NAV-weighted in the prototype.",
      "formula": "Σ(Since-Inception Return × NAV) / Σ NAV. This is the prototype aggregation."
    }
  },
  "CLIENT_COUNT": {
    "vi": {
      "title": "Số lượng khách hàng",
      "meaning": "Số tài khoản khách hàng đang hoạt động.",
      "formula": "Đếm số tài khoản khách hàng đang hoạt động."
    },
    "en": {
      "title": "Client Count",
      "meaning": "Number of active client accounts.",
      "formula": "Count active client accounts."
    }
  },
  "PORT_COUNT": {
    "vi": {
      "title": "Số lượng danh mục",
      "meaning": "Số danh mục/SMA đang hoạt động.",
      "formula": "Đếm số danh mục / SMA đang hoạt động."
    },
    "en": {
      "title": "Portfolio Count",
      "meaning": "Number of active portfolios/SMAs.",
      "formula": "Count active portfolios / SMAs."
    }
  },
  "AVG_VAR": {
    "vi": {
      "title": "VaR bình quân",
      "meaning": "VaR tổng hợp của toàn bộ book, được gia quyền theo NAV trong prototype.",
      "formula": "Σ(VaR × NAV) / Σ NAV. Đây là cách tổng hợp của prototype."
    },
    "en": {
      "title": "Average VaR",
      "meaning": "Aggregate book-level VaR, NAV-weighted in the prototype.",
      "formula": "Σ(VaR × NAV) / Σ NAV. This is the prototype aggregation."
    }
  },
  "AUM": {
    "vi": {
      "title": "AUM",
      "meaning": "Tổng quy mô tài sản/exposure của danh mục, bao gồm phần vốn ròng và phần tài trợ margin.",
      "formula": "Prototype: NAV + Dư nợ margin."
    },
    "en": {
      "title": "AUM",
      "meaning": "Total portfolio exposure, including net capital and margin financing.",
      "formula": "Prototype: NAV + Margin Financing."
    }
  },
  "NAV": {
    "vi": {
      "title": "NAV",
      "meaning": "Giá trị tài sản ròng thuộc về khách hàng sau khi loại phần tài trợ vay.",
      "formula": "Prototype: AUM - Dư nợ margin."
    },
    "en": {
      "title": "NAV",
      "meaning": "Net asset value attributable to the client after financing.",
      "formula": "Prototype: AUM - Margin Financing."
    }
  },
  "MARGIN": {
    "vi": {
      "title": "Dư nợ vay ký quỹ",
      "meaning": "Phần vốn vay/margin đang dùng để tài trợ vị thế.",
      "formula": "Prototype: AUM - NAV."
    },
    "en": {
      "title": "Margin Financing",
      "meaning": "Borrowed/margin financing used to fund positions.",
      "formula": "Prototype: AUM - NAV."
    }
  },
  "RET1M": {
    "vi": {
      "title": "Lợi suất 1 tháng",
      "meaning": "Hiệu suất của danh mục trong 1 tháng gần nhất.",
      "formula": "NAV cuối kỳ / NAV đầu kỳ - 1; bản production cần điều chỉnh dòng tiền nạp/rút."
    },
    "en": {
      "title": "1M Return",
      "meaning": "Portfolio performance over the latest 1 month.",
      "formula": "Ending NAV / Beginning NAV - 1; production should adjust for external cash flows."
    }
  },
  "RET6M": {
    "vi": {
      "title": "Lợi suất 6 tháng",
      "meaning": "Hiệu suất của danh mục trong 6 tháng gần nhất.",
      "formula": "NAV cuối kỳ / NAV đầu kỳ - 1; bản production cần điều chỉnh dòng tiền nạp/rút."
    },
    "en": {
      "title": "6M Return",
      "meaning": "Portfolio performance over the latest 6 months.",
      "formula": "Ending NAV / Beginning NAV - 1; production should adjust for external cash flows."
    }
  },
  "RET1Y": {
    "vi": {
      "title": "Lợi suất 1 năm",
      "meaning": "Hiệu suất của danh mục trong 1 năm gần nhất.",
      "formula": "NAV cuối kỳ / NAV đầu kỳ - 1; bản production cần điều chỉnh dòng tiền nạp/rút."
    },
    "en": {
      "title": "1Y Return",
      "meaning": "Portfolio performance over the latest 1 year.",
      "formula": "Ending NAV / Beginning NAV - 1; production should adjust for external cash flows."
    }
  },
  "RETSI": {
    "vi": {
      "title": "Lợi suất từ khi tham gia",
      "meaning": "Hiệu suất từ thời điểm danh mục bắt đầu hoạt động đến hiện tại.",
      "formula": "NAV hiện tại / NAV tại ngày bắt đầu - 1; bản production cần điều chỉnh dòng tiền nạp/rút."
    },
    "en": {
      "title": "Since-Inception Return",
      "meaning": "Performance from portfolio inception to the current date.",
      "formula": "Current NAV / Inception NAV - 1; production should adjust for external cash flows."
    }
  },
  "VAR": {
    "vi": {
      "title": "VaR (95% · 1D)",
      "meaning": "Ước lượng mức lỗ một ngày tại độ tin cậy 95% theo phương pháp prototype.",
      "formula": "Historical Simulation, độ tin cậy 95%, kỳ hạn 1 ngày: VaR = - phân vị 5% của chuỗi lợi suất ngày."
    },
    "en": {
      "title": "VaR (95% · 1D)",
      "meaning": "Estimated one-day loss at 95% confidence under the prototype methodology.",
      "formula": "Historical Simulation, 95% confidence, 1-day horizon: VaR = negative 5th percentile of daily returns."
    }
  },
  "COUNT": {
    "vi": {
      "title": "Số cổ phiếu nắm giữ",
      "meaning": "Số mã cổ phiếu đang có vị thế trong danh mục.",
      "formula": "Đếm số mã có vị thế > 0."
    },
    "en": {
      "title": "Holdings Count",
      "meaning": "Number of stock tickers with active positions.",
      "formula": "Count distinct tickers with position > 0."
    }
  },
  "MAXDD": {
    "vi": {
      "title": "Mức sụt giảm tối đa",
      "meaning": "Mức sụt giảm lớn nhất từ một đỉnh NAV đến đáy tiếp theo.",
      "formula": "min(chỉ số lợi suất cuối tháng / đỉnh luỹ kế của chỉ số − 1), trên chuỗi liên tục đã điều chỉnh góp/rút vốn; hiển thị tháng đỉnh và đáy tương ứng."
    },
    "en": {
      "title": "Maximum Drawdown",
      "meaning": "Largest peak-to-trough NAV decline.",
      "formula": "min(month-end return index / its running peak − 1), on a continuous cash-flow-adjusted series; displays the corresponding peak and trough months."
    }
  },
  "SHARPE": {
    "vi": {
      "title": "Sharpe Ratio",
      "meaning": "Lợi suất vượt trội trên mỗi đơn vị rủi ro tổng thể. Sharpe cao hơn thường nghĩa là danh mục được bù đắp tốt hơn cho mức biến động đã chịu.",
      "formula": "Rf tháng = (1 + Rf năm)^(1/12) − 1. Sharpe quy năm = √12 × [mean(lợi suất tháng) − Rf tháng] / STDEV.S(lợi suất tháng). Cần ≥3 lợi suất tháng, độ lệch chuẩn >0. Rf giả định mặc định 4,5%/năm, có thể chỉnh để so sánh."
    },
    "en": {
      "title": "Sharpe Ratio",
      "meaning": "Excess return earned per unit of total risk. A higher Sharpe generally means better compensation for volatility taken.",
      "formula": "Monthly Rf = (1 + annual Rf)^(1/12) − 1. Annualized Sharpe = √12 × [mean(monthly returns) − monthly Rf] / STDEV.S(monthly returns). Requires ≥3 monthly returns and non-zero volatility. Default assumed Rf is 4.5%/year; editable for comparison."
    }
  },
  "BETA": {
    "vi": {
      "title": "Beta",
      "meaning": "Độ nhạy của lợi suất danh mục so với benchmark. Beta > 1 nghĩa là danh mục có xu hướng biến động mạnh hơn benchmark; Beta < 1 là thấp hơn.",
      "formula": "Beta = Cov(rₚ, rᵦ) / Var(rᵦ), trong đó rᵦ là lợi suất benchmark trên cùng tần suất dữ liệu."
    },
    "en": {
      "title": "Beta",
      "meaning": "Sensitivity of portfolio returns to benchmark returns. Beta > 1 indicates greater market sensitivity; Beta < 1 indicates lower sensitivity.",
      "formula": "Beta = Cov(rₚ, rᵦ) / Var(rᵦ), where rᵦ is benchmark return measured at the same frequency."
    }
  },
  "VOL": {
    "vi": {
      "title": "Độ biến động",
      "meaning": "Độ lệch chuẩn annualized của lợi suất danh mục, phản ánh mức dao động tổng thể của lợi suất.",
      "formula": "STDEV.S(lợi suất tháng đã điều chỉnh dòng vốn) × √12; cần ít nhất 3 lợi suất tháng."
    },
    "en": {
      "title": "Volatility",
      "meaning": "Annualized standard deviation of portfolio returns, measuring total return variability.",
      "formula": "STDEV.S(cash-flow-adjusted monthly returns) × √12; at least 3 monthly returns."
    }
  },
  "TRACK": {
    "vi": {
      "title": "Tracking Error",
      "meaning": "Độ lệch chuẩn annualized của active return (lợi suất danh mục trừ benchmark), phản ánh mức bám lệch so với benchmark.",
      "formula": "STDEV.S(lợi suất tháng danh mục − lợi suất tháng benchmark) × √12, chỉ ghép các kỳ có đủ cả hai; ít nhất 3 cặp."
    },
    "en": {
      "title": "Tracking Error",
      "meaning": "Annualized standard deviation of active return (portfolio return minus benchmark), measuring deviation from the benchmark.",
      "formula": "STDEV.S(monthly portfolio returns − monthly benchmark returns) × √12, using at least 3 date-aligned pairs."
    }
  },
  "JOINED": {
    "vi": {
      "title": "Thời gian tham gia",
      "meaning": "Thời điểm khách hàng bắt đầu tham gia / SMA được mở.",
      "formula": "Ngày/tháng mở tài khoản SMA; không có phép tính."
    },
    "en": {
      "title": "Joined Date",
      "meaning": "Client onboarding / SMA start date.",
      "formula": "SMA onboarding/start date; no calculation."
    }
  },
  "__MOS__": {
    "vi": {
      "title": "Biên an toàn",
      "meaning": "Khoảng chênh lệch giữa giá mục tiêu và giá hiện tại, thể hiện mức upside/downside theo %.",
      "formula": "(Giá mục tiêu / Giá hiện tại) - 1"
    },
    "en": {
      "title": "Margin of Safety",
      "meaning": "Percentage gap between target price and current price, showing upside/downside.",
      "formula": "(Target Price / Current Price) - 1"
    }
  },
  "No.": {
    "vi": {
      "title": "STT",
      "meaning": "Số thứ tự của cổ phiếu trong PM Tracking File.",
      "formula": "Không có công thức: trường định danh / phân loại / nội dung định tính được lấy trực tiếp từ nguồn hoặc nhập thủ công."
    },
    "en": {
      "title": "No.",
      "meaning": "Row sequence number in the PM Tracking File.",
      "formula": "No formula: identifier, classification or qualitative field sourced directly or entered manually."
    }
  },
  "Stock": {
    "vi": {
      "title": "Mã cổ phiếu",
      "meaning": "Mã giao dịch của cổ phiếu.",
      "formula": "Không có công thức: trường định danh / phân loại / nội dung định tính được lấy trực tiếp từ nguồn hoặc nhập thủ công."
    },
    "en": {
      "title": "Ticker",
      "meaning": "Stock trading ticker.",
      "formula": "No formula: identifier, classification or qualitative field sourced directly or entered manually."
    }
  },
  "Company name": {
    "vi": {
      "title": "Tên công ty",
      "meaning": "Tên doanh nghiệp được bổ sung để người dùng đọc bảng dễ hơn.",
      "formula": "Không có công thức: trường định danh / phân loại / nội dung định tính được lấy trực tiếp từ nguồn hoặc nhập thủ công."
    },
    "en": {
      "title": "Company Name",
      "meaning": "Company name added for readability.",
      "formula": "No formula: identifier, classification or qualitative field sourced directly or entered manually."
    }
  },
  "Industry": {
    "vi": {
      "title": "Ngành",
      "meaning": "Ngành kinh doanh chính dùng để phân nhóm và lọc cổ phiếu.",
      "formula": "Không có công thức: trường định danh / phân loại / nội dung định tính được lấy trực tiếp từ nguồn hoặc nhập thủ công."
    },
    "en": {
      "title": "Industry",
      "meaning": "Primary industry used for grouping and filtering.",
      "formula": "No formula: identifier, classification or qualitative field sourced directly or entered manually."
    }
  },
  "PM 25.10": {
    "vi": {
      "title": "PM 25.10",
      "meaning": "Cờ x/trống cho biết cổ phiếu có nằm trong danh sách tương ứng hay không; đây không phải chiến lược của danh mục khách hàng.",
      "formula": "Không có công thức: trường định danh / phân loại / nội dung định tính được lấy trực tiếp từ nguồn hoặc nhập thủ công."
    },
    "en": {
      "title": "PM 25.10",
      "meaning": "x/blank membership flag for the corresponding stock list; not a client-portfolio strategy.",
      "formula": "No formula: identifier, classification or qualitative field sourced directly or entered manually."
    }
  },
  "Strategy 1": {
    "vi": {
      "title": "Chiến lược 1",
      "meaning": "Cờ x/trống cho biết cổ phiếu có nằm trong danh sách tương ứng hay không; đây không phải chiến lược của danh mục khách hàng.",
      "formula": "Không có công thức: trường định danh / phân loại / nội dung định tính được lấy trực tiếp từ nguồn hoặc nhập thủ công."
    },
    "en": {
      "title": "Strategy 1",
      "meaning": "x/blank membership flag for the corresponding stock list; not a client-portfolio strategy.",
      "formula": "No formula: identifier, classification or qualitative field sourced directly or entered manually."
    }
  },
  "Strategy 2": {
    "vi": {
      "title": "Chiến lược 2",
      "meaning": "Cờ x/trống cho biết cổ phiếu có nằm trong danh sách tương ứng hay không; đây không phải chiến lược của danh mục khách hàng.",
      "formula": "Không có công thức: trường định danh / phân loại / nội dung định tính được lấy trực tiếp từ nguồn hoặc nhập thủ công."
    },
    "en": {
      "title": "Strategy 2",
      "meaning": "x/blank membership flag for the corresponding stock list; not a client-portfolio strategy.",
      "formula": "No formula: identifier, classification or qualitative field sourced directly or entered manually."
    }
  },
  "Strategy 3": {
    "vi": {
      "title": "Chiến lược 3",
      "meaning": "Cờ x/trống cho biết cổ phiếu có nằm trong danh sách tương ứng hay không; đây không phải chiến lược của danh mục khách hàng.",
      "formula": "Không có công thức: trường định danh / phân loại / nội dung định tính được lấy trực tiếp từ nguồn hoặc nhập thủ công."
    },
    "en": {
      "title": "Strategy 3",
      "meaning": "x/blank membership flag for the corresponding stock list; not a client-portfolio strategy.",
      "formula": "No formula: identifier, classification or qualitative field sourced directly or entered manually."
    }
  },
  "Categorize": {
    "vi": {
      "title": "Phân loại",
      "meaning": "Phân loại khẩu vị cổ phiếu: Tấn công / Trung lập / Phòng thủ.",
      "formula": "Không có công thức: trường định danh / phân loại / nội dung định tính được lấy trực tiếp từ nguồn hoặc nhập thủ công."
    },
    "en": {
      "title": "Category",
      "meaning": "Stock profile classification: Aggressive / Neutral / Defensive.",
      "formula": "No formula: identifier, classification or qualitative field sourced directly or entered manually."
    }
  },
  "Materialization": {
    "vi": {
      "title": "Thời gian hiện thực hóa",
      "meaning": "Khung thời gian kỳ vọng để luận điểm đầu tư hiện thực hóa.",
      "formula": "Không có công thức: trường định danh / phân loại / nội dung định tính được lấy trực tiếp từ nguồn hoặc nhập thủ công."
    },
    "en": {
      "title": "Materialization Horizon",
      "meaning": "Expected horizon for the investment thesis to materialize.",
      "formula": "No formula: identifier, classification or qualitative field sourced directly or entered manually."
    }
  },
  "Market cap": {
    "vi": {
      "title": "Vốn hóa thị trường",
      "meaning": "Tổng giá trị thị trường của vốn cổ phần doanh nghiệp tại giá hiện tại.",
      "formula": "Công thức kinh tế: Giá thị trường × Số cổ phiếu lưu hành. Workbook không tính lại; lấy trực tiếp market_cap từ FiinProX."
    },
    "en": {
      "title": "Market Capitalization",
      "meaning": "Total market value of the company’s equity at the current share price.",
      "formula": "Economic formula: Market Price × Outstanding Shares. The workbook does not recalculate it; market_cap is sourced directly from FiinProX."
    }
  },
  "# Outstanding Shares": {
    "vi": {
      "title": "Số cổ phiếu lưu hành",
      "meaning": "Tổng số cổ phiếu đang lưu hành của doanh nghiệp.",
      "formula": "Không tính lại trên dashboard; số cổ phiếu đang lưu hành lấy trực tiếp từ nguồn dữ liệu thị trường."
    },
    "en": {
      "title": "Outstanding Shares",
      "meaning": "Total shares currently outstanding.",
      "formula": "Not recalculated in the dashboard; outstanding shares are sourced directly from market data."
    }
  },
  "Average daily trading volume (3M)": {
    "vi": {
      "title": "KLGD bình quân ngày 3T",
      "meaning": "Khối lượng cổ phiếu giao dịch bình quân mỗi ngày trong 3 tháng gần nhất.",
      "formula": "Σ Khối lượng giao dịch ngày trong cửa sổ 3 tháng / Số phiên giao dịch trong cửa sổ. Workbook lấy trực tiếp trường avg_volume_3m từ FiinProX."
    },
    "en": {
      "title": "Average Daily Volume (3M)",
      "meaning": "Average shares traded per day over the latest 3 months.",
      "formula": "Sum of daily traded shares over the trailing 3-month window / number of trading sessions. The workbook sources avg_volume_3m directly from FiinProX."
    }
  },
  "Average daily trading value (3M)": {
    "vi": {
      "title": "GTGD bình quân ngày 3T",
      "meaning": "Giá trị giao dịch bình quân mỗi ngày trong 3 tháng gần nhất.",
      "formula": "Σ Giá trị giao dịch ngày trong cửa sổ 3 tháng / Số phiên giao dịch trong cửa sổ. Workbook lấy trực tiếp trường avg_value_3m từ FiinProX."
    },
    "en": {
      "title": "Average Daily Value (3M)",
      "meaning": "Average trading value per day over the latest 3 months.",
      "formula": "Sum of daily traded value over the trailing 3-month window / number of trading sessions. The workbook sources avg_value_3m directly from FiinProX."
    }
  },
  "Free Float": {
    "vi": {
      "title": "Tỷ lệ tự do chuyển nhượng",
      "meaning": "Tỷ lệ cổ phiếu có thể tự do giao dịch trên thị trường so với tổng cổ phiếu lưu hành.",
      "formula": "Khái niệm: Số cổ phiếu tự do chuyển nhượng / Tổng số cổ phiếu lưu hành. Workbook lấy trực tiếp free_float_rate từ FiinProX."
    },
    "en": {
      "title": "Free Float",
      "meaning": "Percentage of shares freely tradable relative to total shares outstanding.",
      "formula": "Concept: freely tradable shares / total outstanding shares. The workbook sources free_float_rate directly from FiinProX."
    }
  },
  "Current price": {
    "vi": {
      "title": "Giá hiện tại",
      "meaning": "Giá đóng cửa/giá thị trường hiện tại của một cổ phiếu.",
      "formula": "Không tính: giá đóng cửa/giá thị trường hiện tại được lấy trực tiếp từ FiinProX (close_price)."
    },
    "en": {
      "title": "Current Price",
      "meaning": "Current/closing market price per share.",
      "formula": "No formula: current/close price is sourced directly from FiinProX (close_price)."
    }
  },
  "Target price": {
    "vi": {
      "title": "Giá mục tiêu",
      "meaning": "Mức giá mục tiêu của cổ phiếu từ mô hình/báo cáo dự phóng được chọn.",
      "formula": "Không có một công thức chung cho toàn bộ 33 mã. Giá mục tiêu là kết quả của mô hình định giá/báo cáo CTCK của từng mã (ví dụ SoTP, Residual Income, relative valuation...). Nguồn cụ thể được ghi ở mục Nguồn dữ liệu khi mở từng cổ phiếu."
    },
    "en": {
      "title": "Target Price",
      "meaning": "Target share price from the selected forecast/model report.",
      "formula": "There is no single formula across all 33 tickers. Target Price is the output of each ticker’s valuation model/broker report (e.g. SoTP, Residual Income, relative valuation). The stock-specific source is shown under Data Source."
    }
  },
  "Expected dividend per share (2026F)": {
    "vi": {
      "title": "DPS kỳ vọng 2026F",
      "meaning": "Cổ tức tiền mặt dự kiến trên mỗi cổ phiếu cho năm 2026F.",
      "formula": "= DPS 2026F. Công thức Excel tại cột R: =Table1[[#This Row],[DPS (2026F)]]"
    },
    "en": {
      "title": "Expected DPS 2026F",
      "meaning": "Expected cash dividend per share for 2026F.",
      "formula": "= DPS 2026F. Excel formula in column R: =Table1[[#This Row],[DPS (2026F)]]"
    }
  },
  "Expected return from price appreciation": {
    "vi": {
      "title": "Lợi suất tăng giá",
      "meaning": "Lợi suất kỳ vọng chỉ đến từ việc giá cổ phiếu tăng/giảm từ giá hiện tại lên giá mục tiêu.",
      "formula": "(Giá mục tiêu / Giá hiện tại) - 1. Excel cột S: =IFERROR(Target price / Current price - 1,\"-\")"
    },
    "en": {
      "title": "Price Appreciation Return",
      "meaning": "Expected return solely from the price moving from current price to target price.",
      "formula": "(Target Price / Current Price) - 1. Excel column S: =IFERROR(Target price / Current price - 1,\"-\")"
    }
  },
  "Expected dividend yield": {
    "vi": {
      "title": "Lợi suất cổ tức kỳ vọng",
      "meaning": "Lợi suất cổ tức dự kiến so với giá cổ phiếu hiện tại.",
      "formula": "DPS kỳ vọng 2026F / Giá hiện tại. Excel cột T: =IFERROR(Expected DPS 2026F / Current price,\"-\")"
    },
    "en": {
      "title": "Expected Dividend Yield",
      "meaning": "Expected dividend return relative to the current share price.",
      "formula": "Expected DPS 2026F / Current Price. Excel column T: =IFERROR(Expected DPS 2026F / Current price,\"-\")"
    }
  },
  "Total expected return": {
    "vi": {
      "title": "Tổng lợi suất kỳ vọng",
      "meaning": "Tổng lợi suất kỳ vọng gồm tăng giá và cổ tức.",
      "formula": "Lợi suất tăng giá + Lợi suất cổ tức kỳ vọng. Excel cột U: =SUM(Price appreciation return, Dividend yield)"
    },
    "en": {
      "title": "Total Expected Return",
      "meaning": "Total expected return combining price appreciation and dividends.",
      "formula": "Price Appreciation Return + Expected Dividend Yield. Excel column U: =SUM(Price appreciation return, Dividend yield)"
    }
  },
  "Investment thesis": {
    "vi": {
      "title": "Luận điểm đầu tư",
      "meaning": "Các luận điểm chính giải thích vì sao cổ phiếu có thể tạo lợi nhuận.",
      "formula": "Không có công thức: trường định danh / phân loại / nội dung định tính được lấy trực tiếp từ nguồn hoặc nhập thủ công."
    },
    "en": {
      "title": "Investment Thesis",
      "meaning": "Core arguments explaining why the stock may generate returns.",
      "formula": "No formula: identifier, classification or qualitative field sourced directly or entered manually."
    }
  },
  "Risk Assessment & Mitigation": {
    "vi": {
      "title": "Rủi ro & biện pháp giảm thiểu",
      "meaning": "Các rủi ro trọng yếu của luận điểm đầu tư và các yếu tố/biện pháp giúp giảm thiểu rủi ro.",
      "formula": "Không có công thức: trường định danh / phân loại / nội dung định tính được lấy trực tiếp từ nguồn hoặc nhập thủ công."
    },
    "en": {
      "title": "Risk Assessment & Mitigation",
      "meaning": "Key investment-case risks and the factors/mitigants that may reduce them.",
      "formula": "No formula: identifier, classification or qualitative field sourced directly or entered manually."
    }
  },
  "Other Investment Notes": {
    "vi": {
      "title": "Ghi chú đầu tư khác",
      "meaning": "Ghi chú phân tích bổ sung ngoài luận điểm và rủi ro chính.",
      "formula": "Không có công thức: trường định danh / phân loại / nội dung định tính được lấy trực tiếp từ nguồn hoặc nhập thủ công."
    },
    "en": {
      "title": "Other Investment Notes",
      "meaning": "Additional analyst notes beyond the main thesis and risks.",
      "formula": "No formula: identifier, classification or qualitative field sourced directly or entered manually."
    }
  },
  "P/E (Current)": {
    "vi": {
      "title": "P/E hiện tại",
      "meaning": "Hệ số giá trên lợi nhuận, cho biết nhà đầu tư đang trả bao nhiêu lần lợi nhuận cho cổ phiếu.",
      "formula": "Khái niệm: Giá / EPS TTM = Vốn hóa / LNST TTM. Workbook dùng P/E do FiinProX cung cấp, không tính lại."
    },
    "en": {
      "title": "Current P/E",
      "meaning": "Price-to-earnings multiple, showing how many times earnings investors pay for the equity.",
      "formula": "Concept: Price / TTM EPS = Market Cap / TTM Earnings. The workbook uses FiinProX P/E directly rather than recalculating it."
    }
  },
  "P/E (2026F)": {
    "vi": {
      "title": "P/E dự phóng 2026F",
      "meaning": "Hệ số giá trên lợi nhuận, cho biết nhà đầu tư đang trả bao nhiêu lần lợi nhuận cho cổ phiếu.",
      "formula": "Vốn hóa thị trường / LNST 2026F. Excel cột Z: =IFERROR(K / BA,\"\"). Lưu ý: khóa BA trong sheet được ghi “NPAT (2026A)” nhưng Data Source Guide xếp vào forecast 2026F."
    },
    "en": {
      "title": "2026F P/E",
      "meaning": "Price-to-earnings multiple, showing how many times earnings investors pay for the equity.",
      "formula": "Market Capitalization / 2026F NPAT. Excel column Z: =IFERROR(K / BA,\"\"). Note: source key BA is labeled “NPAT (2026A)” although the Data Source Guide classifies it as 2026F forecast."
    }
  },
  "P/E (5Y Median)": {
    "vi": {
      "title": "P/E trung vị 5 năm",
      "meaning": "Hệ số giá trên lợi nhuận, cho biết nhà đầu tư đang trả bao nhiêu lần lợi nhuận cho cổ phiếu.",
      "formula": "MEDIAN(chuỗi P/E lịch sử 5 năm). Workbook lấy thống kê 5 năm trực tiếp từ FiinProX."
    },
    "en": {
      "title": "5Y Median P/E",
      "meaning": "Price-to-earnings multiple, showing how many times earnings investors pay for the equity.",
      "formula": "MEDIAN(5-year historical P/E series). The workbook sources the 5-year statistic directly from FiinProX."
    }
  },
  "P/E (5Y Stdev)": {
    "vi": {
      "title": "P/E độ lệch chuẩn 5 năm",
      "meaning": "Hệ số giá trên lợi nhuận, cho biết nhà đầu tư đang trả bao nhiêu lần lợi nhuận cho cổ phiếu.",
      "formula": "Độ lệch chuẩn của chuỗi P/E lịch sử 5 năm theo phương pháp của FiinProX; workbook không tự tính lại nên không giả định STDEV.S hay STDEV.P."
    },
    "en": {
      "title": "5Y P/E Std. Dev.",
      "meaning": "Price-to-earnings multiple, showing how many times earnings investors pay for the equity.",
      "formula": "Standard deviation of the 5-year historical P/E series as calculated by FiinProX; the workbook does not recalculate it, so no STDEV.S/STDEV.P assumption is introduced."
    }
  },
  "PEG (Forward)": {
    "vi": {
      "title": "PEG dự phóng",
      "meaning": "P/E được điều chỉnh theo tốc độ tăng trưởng lợi nhuận dự phóng, dùng để đặt định giá trong bối cảnh tăng trưởng.",
      "formula": "P/E hiện tại / [((LNST 2026F / LNST 2025A) - 1) × 100]. Excel cột AC: =IFERROR(Y / (((BA/AZ)-1)*100),\"\"). Tốc độ tăng trưởng được dùng theo điểm phần trăm."
    },
    "en": {
      "title": "Forward PEG",
      "meaning": "P/E adjusted for forecast earnings growth, placing valuation in a growth context.",
      "formula": "Current P/E / [((2026F NPAT / 2025A NPAT) - 1) × 100]. Excel column AC: =IFERROR(Y / (((BA/AZ)-1)*100),\"\"). Growth is used in percentage points."
    }
  },
  "P/B (Current)": {
    "vi": {
      "title": "P/B hiện tại",
      "meaning": "Hệ số giá trên giá trị sổ sách, so sánh giá trị thị trường với vốn chủ sở hữu kế toán.",
      "formula": "Khái niệm: Giá / BVPS = Vốn hóa / Vốn chủ sở hữu. Workbook dùng P/B do FiinProX cung cấp."
    },
    "en": {
      "title": "Current P/B",
      "meaning": "Price-to-book multiple comparing market value with accounting book equity.",
      "formula": "Concept: Price / BVPS = Market Cap / Equity. The workbook uses the FiinProX P/B value."
    }
  },
  "P/B (2026F)": {
    "vi": {
      "title": "P/B dự phóng 2026F",
      "meaning": "Hệ số giá trên giá trị sổ sách, so sánh giá trị thị trường với vốn chủ sở hữu kế toán.",
      "formula": "Workbook không có công thức Excel cho cột này. Data Sources mô tả phần lớn mã theo “Giá mục tiêu / BVPS 2026F dự phóng”; vì vậy dashboard giữ nguyên số nguồn và không tự đổi sang Current Price / BVPS 2026F."
    },
    "en": {
      "title": "2026F P/B",
      "meaning": "Price-to-book multiple comparing market value with accounting book equity.",
      "formula": "The workbook has no Excel formula for this field. Data Sources describes most tickers as “Target Price / forecast 2026F BVPS”; therefore the dashboard preserves the sourced value and does not silently replace it with Current Price / 2026F BVPS."
    }
  },
  "P/B (5Y Median)": {
    "vi": {
      "title": "P/B trung vị 5 năm",
      "meaning": "Hệ số giá trên giá trị sổ sách, so sánh giá trị thị trường với vốn chủ sở hữu kế toán.",
      "formula": "MEDIAN(chuỗi P/B lịch sử 5 năm) theo thống kê FiinProX."
    },
    "en": {
      "title": "5Y Median P/B",
      "meaning": "Price-to-book multiple comparing market value with accounting book equity.",
      "formula": "MEDIAN(5-year historical P/B series) per FiinProX statistics."
    }
  },
  "P/B (5Y Stdev)": {
    "vi": {
      "title": "P/B độ lệch chuẩn 5 năm",
      "meaning": "Hệ số giá trên giá trị sổ sách, so sánh giá trị thị trường với vốn chủ sở hữu kế toán.",
      "formula": "Độ lệch chuẩn của chuỗi P/B lịch sử 5 năm theo FiinProX; workbook không tự tính lại."
    },
    "en": {
      "title": "5Y P/B Std. Dev.",
      "meaning": "Price-to-book multiple comparing market value with accounting book equity.",
      "formula": "Standard deviation of the 5-year historical P/B series as provided by FiinProX; not recalculated in the workbook."
    }
  },
  "EV/EBITDA \n(Current)": {
    "vi": {
      "title": "EV/EBITDA hiện tại",
      "meaning": "Hệ số Giá trị doanh nghiệp / EBITDA, so sánh giá trị doanh nghiệp với EBITDA và ít phụ thuộc hơn vào cấu trúc vốn.",
      "formula": "Khái niệm: Enterprise Value / EBITDA hiện tại hoặc TTM. Workbook lấy trực tiếp từ FiinProX; với ngân hàng chỉ số có thể không áp dụng và để “—”."
    },
    "en": {
      "title": "Current EV/EBITDA",
      "meaning": "Enterprise Value / EBITDA multiple, comparing enterprise value with EBITDA and reducing capital-structure effects.",
      "formula": "Concept: Enterprise Value / current or TTM EBITDA. The workbook sources it directly from FiinProX; for banks the metric may be not applicable and shown as “—”."
    }
  },
  "EV/EBITDA \n(2026F)": {
    "vi": {
      "title": "EV/EBITDA dự phóng 2026F",
      "meaning": "Hệ số Giá trị doanh nghiệp / EBITDA, so sánh giá trị doanh nghiệp với EBITDA và ít phụ thuộc hơn vào cấu trúc vốn.",
      "formula": "Khái niệm: Enterprise Value / EBITDA 2026F. Workbook không có công thức Excel; dùng số dự phóng từ model/consensus của từng mã."
    },
    "en": {
      "title": "2026F EV/EBITDA",
      "meaning": "Enterprise Value / EBITDA multiple, comparing enterprise value with EBITDA and reducing capital-structure effects.",
      "formula": "Concept: Enterprise Value / 2026F EBITDA. The workbook has no Excel formula; it uses the stock-specific forecast/model value."
    }
  },
  "EV/EBITDA \n(5Y Median)": {
    "vi": {
      "title": "EV/EBITDA trung vị 5 năm",
      "meaning": "Hệ số Giá trị doanh nghiệp / EBITDA, so sánh giá trị doanh nghiệp với EBITDA và ít phụ thuộc hơn vào cấu trúc vốn.",
      "formula": "MEDIAN(chuỗi EV/EBITDA lịch sử 5 năm) từ FiinProX."
    },
    "en": {
      "title": "5Y Median EV/EBITDA",
      "meaning": "Enterprise Value / EBITDA multiple, comparing enterprise value with EBITDA and reducing capital-structure effects.",
      "formula": "MEDIAN(5-year historical EV/EBITDA series) from FiinProX."
    }
  },
  "DPS (2023A)": {
    "vi": {
      "title": "DPS 2023A",
      "meaning": "Cổ tức tiền mặt trên mỗi cổ phiếu trong năm tương ứng.",
      "formula": "Không tính: cổ tức tiền mặt trên mỗi cổ phiếu đã chi trả trong năm, lấy từ dữ liệu lịch sử."
    },
    "en": {
      "title": "DPS 2023A",
      "meaning": "Cash dividend per share for the corresponding year.",
      "formula": "No formula: actual cash dividend per share paid for the year, sourced from historical data."
    }
  },
  "DPS (2024A)": {
    "vi": {
      "title": "DPS 2024A",
      "meaning": "Cổ tức tiền mặt trên mỗi cổ phiếu trong năm tương ứng.",
      "formula": "Không tính: cổ tức tiền mặt trên mỗi cổ phiếu đã chi trả trong năm, lấy từ dữ liệu lịch sử."
    },
    "en": {
      "title": "DPS 2024A",
      "meaning": "Cash dividend per share for the corresponding year.",
      "formula": "No formula: actual cash dividend per share paid for the year, sourced from historical data."
    }
  },
  "DPS (2025A)": {
    "vi": {
      "title": "DPS 2025A",
      "meaning": "Cổ tức tiền mặt trên mỗi cổ phiếu trong năm tương ứng.",
      "formula": "Không tính: cổ tức tiền mặt trên mỗi cổ phiếu đã chi trả trong năm, lấy từ dữ liệu lịch sử."
    },
    "en": {
      "title": "DPS 2025A",
      "meaning": "Cash dividend per share for the corresponding year.",
      "formula": "No formula: actual cash dividend per share paid for the year, sourced from historical data."
    }
  },
  "DPS (2026F)": {
    "vi": {
      "title": "DPS 2026F",
      "meaning": "Cổ tức tiền mặt trên mỗi cổ phiếu trong năm tương ứng.",
      "formula": "Không có công thức chung: DPS dự phóng/kế hoạch cổ tức được lấy từ model, kế hoạch ĐHĐCĐ hoặc báo cáo phân tích của từng mã."
    },
    "en": {
      "title": "DPS 2026F",
      "meaning": "Cash dividend per share for the corresponding year.",
      "formula": "No universal formula: forecast/planned DPS is sourced from the stock-specific model, AGM plan or research report."
    }
  },
  "DPS (2027F)": {
    "vi": {
      "title": "DPS 2027F",
      "meaning": "Cổ tức tiền mặt trên mỗi cổ phiếu trong năm tương ứng.",
      "formula": "Không có công thức chung: DPS dự phóng/kế hoạch cổ tức được lấy từ model, kế hoạch ĐHĐCĐ hoặc báo cáo phân tích của từng mã."
    },
    "en": {
      "title": "DPS 2027F",
      "meaning": "Cash dividend per share for the corresponding year.",
      "formula": "No universal formula: forecast/planned DPS is sourced from the stock-specific model, AGM plan or research report."
    }
  },
  "Total assets (1H2026)": {
    "vi": {
      "title": "Tổng tài sản 1H2026",
      "meaning": "Tổng tài sản trên bảng cân đối kế toán tại 1H2026.",
      "formula": "Không tính lại: lấy trực tiếp từ BCTC soát xét 1H2026 / bảng cân đối kế toán."
    },
    "en": {
      "title": "Total Assets 1H2026",
      "meaning": "Total assets on the 1H2026 balance sheet.",
      "formula": "Not recalculated: sourced directly from reviewed 1H2026 financial statements / balance sheet."
    }
  },
  "Total Equity (1H2026)": {
    "vi": {
      "title": "Vốn chủ sở hữu 1H2026",
      "meaning": "Tổng vốn chủ sở hữu trên bảng cân đối kế toán tại 1H2026.",
      "formula": "Không tính lại: lấy trực tiếp từ BCTC soát xét 1H2026 / bảng cân đối kế toán."
    },
    "en": {
      "title": "Total Equity 1H2026",
      "meaning": "Total equity on the 1H2026 balance sheet.",
      "formula": "Not recalculated: sourced directly from reviewed 1H2026 financial statements / balance sheet."
    }
  },
  "Revenue (2023A)": {
    "vi": {
      "title": "Doanh thu 2023A",
      "meaning": "Doanh thu của doanh nghiệp trong năm tương ứng.",
      "formula": "Không tính lại: Doanh thu thuần/TOI theo BCTC kiểm toán năm tương ứng."
    },
    "en": {
      "title": "Revenue 2023A",
      "meaning": "Company revenue for the corresponding year.",
      "formula": "Not recalculated: net revenue/TOI from the corresponding audited annual financial statements."
    }
  },
  "Revenue (2024A)": {
    "vi": {
      "title": "Doanh thu 2024A",
      "meaning": "Doanh thu của doanh nghiệp trong năm tương ứng.",
      "formula": "Không tính lại: Doanh thu thuần/TOI theo BCTC kiểm toán năm tương ứng."
    },
    "en": {
      "title": "Revenue 2024A",
      "meaning": "Company revenue for the corresponding year.",
      "formula": "Not recalculated: net revenue/TOI from the corresponding audited annual financial statements."
    }
  },
  "Revenue (2025A)": {
    "vi": {
      "title": "Doanh thu 2025A",
      "meaning": "Doanh thu của doanh nghiệp trong năm tương ứng.",
      "formula": "Không tính lại: Doanh thu thuần/TOI theo BCTC kiểm toán năm tương ứng."
    },
    "en": {
      "title": "Revenue 2025A",
      "meaning": "Company revenue for the corresponding year.",
      "formula": "Not recalculated: net revenue/TOI from the corresponding audited annual financial statements."
    }
  },
  "Revenue (2026F)": {
    "vi": {
      "title": "Doanh thu 2026F",
      "meaning": "Doanh thu của doanh nghiệp trong năm tương ứng.",
      "formula": "Không có công thức chung: doanh thu dự phóng là đầu ra của cùng một model/báo cáo dự phóng được chọn cho từng mã."
    },
    "en": {
      "title": "Revenue 2026F",
      "meaning": "Company revenue for the corresponding year.",
      "formula": "No universal formula: forecast revenue is an output of the single forecast model/report selected for each ticker."
    }
  },
  "Revenue (2027F)": {
    "vi": {
      "title": "Doanh thu 2027F",
      "meaning": "Doanh thu của doanh nghiệp trong năm tương ứng.",
      "formula": "Không có công thức chung: doanh thu dự phóng là đầu ra của cùng một model/báo cáo dự phóng được chọn cho từng mã."
    },
    "en": {
      "title": "Revenue 2027F",
      "meaning": "Company revenue for the corresponding year.",
      "formula": "No universal formula: forecast revenue is an output of the single forecast model/report selected for each ticker."
    }
  },
  "Revenue (3Y CAGR)": {
    "vi": {
      "title": "CAGR doanh thu 3 năm",
      "meaning": "Tốc độ tăng trưởng kép hàng năm của doanh thu trong giai đoạn workbook quy định.",
      "formula": "(Doanh thu 2027F / Doanh thu 2024A)^(1/3) - 1. Excel cột AW."
    },
    "en": {
      "title": "Revenue 3Y CAGR",
      "meaning": "Compound annual growth rate of revenue over the workbook-defined period.",
      "formula": "(2027F Revenue / 2024A Revenue)^(1/3) - 1. Excel column AW."
    }
  },
  "NPAT (2023A)": {
    "vi": {
      "title": "LNST 2023A",
      "meaning": "Lợi nhuận sau thuế của doanh nghiệp trong năm tương ứng.",
      "formula": "Không tính lại: LNST thuộc cổ đông công ty mẹ theo BCTC kiểm toán năm tương ứng."
    },
    "en": {
      "title": "NPAT 2023A",
      "meaning": "Net profit after tax for the corresponding year.",
      "formula": "Not recalculated: NPAT attributable to parent-company shareholders from the corresponding audited annual financial statements."
    }
  },
  "NPAT (2024A)": {
    "vi": {
      "title": "LNST 2024A",
      "meaning": "Lợi nhuận sau thuế của doanh nghiệp trong năm tương ứng.",
      "formula": "Không tính lại: LNST thuộc cổ đông công ty mẹ theo BCTC kiểm toán năm tương ứng."
    },
    "en": {
      "title": "NPAT 2024A",
      "meaning": "Net profit after tax for the corresponding year.",
      "formula": "Not recalculated: NPAT attributable to parent-company shareholders from the corresponding audited annual financial statements."
    }
  },
  "NPAT (2025A)": {
    "vi": {
      "title": "LNST 2025A",
      "meaning": "Lợi nhuận sau thuế của doanh nghiệp trong năm tương ứng.",
      "formula": "Không tính lại: LNST thuộc cổ đông công ty mẹ theo BCTC kiểm toán năm tương ứng."
    },
    "en": {
      "title": "NPAT 2025A",
      "meaning": "Net profit after tax for the corresponding year.",
      "formula": "Not recalculated: NPAT attributable to parent-company shareholders from the corresponding audited annual financial statements."
    }
  },
  "NPAT (2026A)": {
    "vi": {
      "title": "LNST 2026F",
      "meaning": "Lợi nhuận sau thuế của doanh nghiệp trong năm tương ứng.",
      "formula": "Không có công thức chung: LNST dự phóng là đầu ra của model/báo cáo dự phóng. Lưu ý header nguồn ghi 2026A/2027A nhưng Data Source Guide phân loại là 2026F/2027F."
    },
    "en": {
      "title": "NPAT 2026F",
      "meaning": "Net profit after tax for the corresponding year.",
      "formula": "No universal formula: forecast NPAT is an output of the selected model/report. Note that the source headers say 2026A/2027A while the Data Source Guide classifies them as 2026F/2027F."
    }
  },
  "NPAT (2027A)": {
    "vi": {
      "title": "LNST 2027F",
      "meaning": "Lợi nhuận sau thuế của doanh nghiệp trong năm tương ứng.",
      "formula": "Không có công thức chung: LNST dự phóng là đầu ra của model/báo cáo dự phóng. Lưu ý header nguồn ghi 2026A/2027A nhưng Data Source Guide phân loại là 2026F/2027F."
    },
    "en": {
      "title": "NPAT 2027F",
      "meaning": "Net profit after tax for the corresponding year.",
      "formula": "No universal formula: forecast NPAT is an output of the selected model/report. Note that the source headers say 2026A/2027A while the Data Source Guide classifies them as 2026F/2027F."
    }
  },
  "NPAT (3Y CAGR)": {
    "vi": {
      "title": "CAGR LNST 3 năm",
      "meaning": "Tốc độ tăng trưởng kép hàng năm của lợi nhuận sau thuế trong giai đoạn workbook quy định.",
      "formula": "(LNST 2027F / LNST 2024A)^(1/3) - 1. Excel cột BC; khóa nguồn 2027F được ghi “NPAT (2027A)”."
    },
    "en": {
      "title": "NPAT 3Y CAGR",
      "meaning": "Compound annual growth rate of net profit after tax over the workbook-defined period.",
      "formula": "(2027F NPAT / 2024A NPAT)^(1/3) - 1. Excel column BC; the 2027F source key is labeled “NPAT (2027A)”."
    }
  },
  "EPS (2023A)": {
    "vi": {
      "title": "EPS 2023A",
      "meaning": "Lợi nhuận trên mỗi cổ phiếu trong kỳ tương ứng.",
      "formula": "Khái niệm: LNST thuộc cổ đông phổ thông / Số cổ phiếu bình quân gia quyền. Workbook lấy EPS đã công bố từ nguồn BCTC, không tự tính lại."
    },
    "en": {
      "title": "EPS 2023A",
      "meaning": "Earnings per share for the corresponding period.",
      "formula": "Concept: earnings attributable to common shareholders / weighted-average shares. The workbook sources reported EPS rather than recalculating it."
    }
  },
  "EPS (2024A)": {
    "vi": {
      "title": "EPS 2024A",
      "meaning": "Lợi nhuận trên mỗi cổ phiếu trong kỳ tương ứng.",
      "formula": "Khái niệm: LNST thuộc cổ đông phổ thông / Số cổ phiếu bình quân gia quyền. Workbook lấy EPS đã công bố từ nguồn BCTC, không tự tính lại."
    },
    "en": {
      "title": "EPS 2024A",
      "meaning": "Earnings per share for the corresponding period.",
      "formula": "Concept: earnings attributable to common shareholders / weighted-average shares. The workbook sources reported EPS rather than recalculating it."
    }
  },
  "EPS (2025A)": {
    "vi": {
      "title": "EPS 2025A",
      "meaning": "Lợi nhuận trên mỗi cổ phiếu trong kỳ tương ứng.",
      "formula": "Khái niệm: LNST thuộc cổ đông phổ thông / Số cổ phiếu bình quân gia quyền. Workbook lấy EPS đã công bố từ nguồn BCTC, không tự tính lại."
    },
    "en": {
      "title": "EPS 2025A",
      "meaning": "Earnings per share for the corresponding period.",
      "formula": "Concept: earnings attributable to common shareholders / weighted-average shares. The workbook sources reported EPS rather than recalculating it."
    }
  },
  "EPS (TTM)": {
    "vi": {
      "title": "EPS 12 tháng gần nhất",
      "meaning": "Lợi nhuận trên mỗi cổ phiếu trong kỳ tương ứng.",
      "formula": "EPS của 4 quý gần nhất; lấy trực tiếp basic_eps từ FiinProX."
    },
    "en": {
      "title": "EPS TTM",
      "meaning": "Earnings per share for the corresponding period.",
      "formula": "EPS for the trailing four quarters; sourced directly as basic_eps from FiinProX."
    }
  },
  "EPS (2026F)": {
    "vi": {
      "title": "EPS 2026F",
      "meaning": "Lợi nhuận trên mỗi cổ phiếu trong kỳ tương ứng.",
      "formula": "Không có công thức chung trong workbook: EPS dự phóng lấy từ model/báo cáo của từng mã."
    },
    "en": {
      "title": "EPS 2026F",
      "meaning": "Earnings per share for the corresponding period.",
      "formula": "No universal workbook formula: forecast EPS is sourced from the stock-specific model/report."
    }
  },
  "EPS (2027F)": {
    "vi": {
      "title": "EPS 2027F",
      "meaning": "Lợi nhuận trên mỗi cổ phiếu trong kỳ tương ứng.",
      "formula": "Không có công thức chung trong workbook: EPS dự phóng lấy từ model/báo cáo của từng mã."
    },
    "en": {
      "title": "EPS 2027F",
      "meaning": "Earnings per share for the corresponding period.",
      "formula": "No universal workbook formula: forecast EPS is sourced from the stock-specific model/report."
    }
  },
  "EPS (3Y CAGR)": {
    "vi": {
      "title": "CAGR EPS 3 năm",
      "meaning": "Tốc độ tăng trưởng kép hàng năm của EPS trong giai đoạn workbook quy định.",
      "formula": "(EPS 2027F / EPS 2024A)^(1/3) - 1. Excel cột BJ."
    },
    "en": {
      "title": "EPS 3Y CAGR",
      "meaning": "EPS compound annual growth rate over the workbook-defined period.",
      "formula": "(2027F EPS / 2024A EPS)^(1/3) - 1. Excel column BJ."
    }
  },
  "ROA (2023A)": {
    "vi": {
      "title": "ROA 2023A",
      "meaning": "Tỷ suất sinh lời trên tài sản, phản ánh khả năng tạo lợi nhuận từ cơ sở tài sản.",
      "formula": "Khái niệm: LNST / Tổng tài sản bình quân. Workbook lấy ROA lịch sử/dự phóng trực tiếp từ nguồn tương ứng, không tự tính lại."
    },
    "en": {
      "title": "ROA 2023A",
      "meaning": "Return on assets, measuring profit generation relative to the asset base.",
      "formula": "Concept: NPAT / average total assets. The workbook sources historical/forecast ROA directly rather than recalculating it."
    }
  },
  "ROA (2024A)": {
    "vi": {
      "title": "ROA 2024A",
      "meaning": "Tỷ suất sinh lời trên tài sản, phản ánh khả năng tạo lợi nhuận từ cơ sở tài sản.",
      "formula": "Khái niệm: LNST / Tổng tài sản bình quân. Workbook lấy ROA lịch sử/dự phóng trực tiếp từ nguồn tương ứng, không tự tính lại."
    },
    "en": {
      "title": "ROA 2024A",
      "meaning": "Return on assets, measuring profit generation relative to the asset base.",
      "formula": "Concept: NPAT / average total assets. The workbook sources historical/forecast ROA directly rather than recalculating it."
    }
  },
  "ROA (2025A)": {
    "vi": {
      "title": "ROA 2025A",
      "meaning": "Tỷ suất sinh lời trên tài sản, phản ánh khả năng tạo lợi nhuận từ cơ sở tài sản.",
      "formula": "Khái niệm: LNST / Tổng tài sản bình quân. Workbook lấy ROA lịch sử/dự phóng trực tiếp từ nguồn tương ứng, không tự tính lại."
    },
    "en": {
      "title": "ROA 2025A",
      "meaning": "Return on assets, measuring profit generation relative to the asset base.",
      "formula": "Concept: NPAT / average total assets. The workbook sources historical/forecast ROA directly rather than recalculating it."
    }
  },
  "ROA (2026F)": {
    "vi": {
      "title": "ROA 2026F",
      "meaning": "Tỷ suất sinh lời trên tài sản, phản ánh khả năng tạo lợi nhuận từ cơ sở tài sản.",
      "formula": "Khái niệm: LNST / Tổng tài sản bình quân. Workbook lấy ROA lịch sử/dự phóng trực tiếp từ nguồn tương ứng, không tự tính lại."
    },
    "en": {
      "title": "ROA 2026F",
      "meaning": "Return on assets, measuring profit generation relative to the asset base.",
      "formula": "Concept: NPAT / average total assets. The workbook sources historical/forecast ROA directly rather than recalculating it."
    }
  },
  "ROA (2027F)": {
    "vi": {
      "title": "ROA 2027F",
      "meaning": "Tỷ suất sinh lời trên tài sản, phản ánh khả năng tạo lợi nhuận từ cơ sở tài sản.",
      "formula": "Khái niệm: LNST / Tổng tài sản bình quân. Workbook lấy ROA lịch sử/dự phóng trực tiếp từ nguồn tương ứng, không tự tính lại."
    },
    "en": {
      "title": "ROA 2027F",
      "meaning": "Return on assets, measuring profit generation relative to the asset base.",
      "formula": "Concept: NPAT / average total assets. The workbook sources historical/forecast ROA directly rather than recalculating it."
    }
  },
  "ROE (2023A)": {
    "vi": {
      "title": "ROE 2023A",
      "meaning": "Tỷ suất sinh lời trên vốn chủ sở hữu, phản ánh hiệu quả sử dụng vốn của cổ đông.",
      "formula": "Khái niệm: LNST / Vốn chủ sở hữu bình quân. Workbook lấy ROE lịch sử/dự phóng trực tiếp từ nguồn tương ứng, không tự tính lại."
    },
    "en": {
      "title": "ROE 2023A",
      "meaning": "Return on equity, measuring profitability relative to shareholders’ equity.",
      "formula": "Concept: NPAT / average equity. The workbook sources historical/forecast ROE directly rather than recalculating it."
    }
  },
  "ROE (2024A)": {
    "vi": {
      "title": "ROE 2024A",
      "meaning": "Tỷ suất sinh lời trên vốn chủ sở hữu, phản ánh hiệu quả sử dụng vốn của cổ đông.",
      "formula": "Khái niệm: LNST / Vốn chủ sở hữu bình quân. Workbook lấy ROE lịch sử/dự phóng trực tiếp từ nguồn tương ứng, không tự tính lại."
    },
    "en": {
      "title": "ROE 2024A",
      "meaning": "Return on equity, measuring profitability relative to shareholders’ equity.",
      "formula": "Concept: NPAT / average equity. The workbook sources historical/forecast ROE directly rather than recalculating it."
    }
  },
  "ROE (2025A)": {
    "vi": {
      "title": "ROE 2025A",
      "meaning": "Tỷ suất sinh lời trên vốn chủ sở hữu, phản ánh hiệu quả sử dụng vốn của cổ đông.",
      "formula": "Khái niệm: LNST / Vốn chủ sở hữu bình quân. Workbook lấy ROE lịch sử/dự phóng trực tiếp từ nguồn tương ứng, không tự tính lại."
    },
    "en": {
      "title": "ROE 2025A",
      "meaning": "Return on equity, measuring profitability relative to shareholders’ equity.",
      "formula": "Concept: NPAT / average equity. The workbook sources historical/forecast ROE directly rather than recalculating it."
    }
  },
  "ROE (2026F)": {
    "vi": {
      "title": "ROE 2026F",
      "meaning": "Tỷ suất sinh lời trên vốn chủ sở hữu, phản ánh hiệu quả sử dụng vốn của cổ đông.",
      "formula": "Khái niệm: LNST / Vốn chủ sở hữu bình quân. Workbook lấy ROE lịch sử/dự phóng trực tiếp từ nguồn tương ứng, không tự tính lại."
    },
    "en": {
      "title": "ROE 2026F",
      "meaning": "Return on equity, measuring profitability relative to shareholders’ equity.",
      "formula": "Concept: NPAT / average equity. The workbook sources historical/forecast ROE directly rather than recalculating it."
    }
  },
  "ROE (2027F)": {
    "vi": {
      "title": "ROE 2027F",
      "meaning": "Tỷ suất sinh lời trên vốn chủ sở hữu, phản ánh hiệu quả sử dụng vốn của cổ đông.",
      "formula": "Khái niệm: LNST / Vốn chủ sở hữu bình quân. Workbook lấy ROE lịch sử/dự phóng trực tiếp từ nguồn tương ứng, không tự tính lại."
    },
    "en": {
      "title": "ROE 2027F",
      "meaning": "Return on equity, measuring profitability relative to shareholders’ equity.",
      "formula": "Concept: NPAT / average equity. The workbook sources historical/forecast ROE directly rather than recalculating it."
    }
  },
  "VAR_MONTHLY": {
    "vi": {
      "title": "VaR (95% · 1 tháng)",
      "meaning": "Ngưỡng lỗ tham chiếu ở phân vị 5% của lợi suất tháng đã điều chỉnh dòng vốn. Số hiển thị âm cho biết mức giảm, không phải mức lỗ tối đa.",
      "formula": "min(0, PERCENTILE.INC(lợi suất tháng, 5%)). Nội suy tuyến tính giữa hai quan sát lân cận; tối thiểu 3 tháng. Mức lỗ VND tham chiếu = |VaR| × NAV hiện tại (khi NAV > 0)."
    },
    "en": {
      "title": "VaR (95% · 1 month)",
      "meaning": "An indicative loss threshold at the 5th percentile of cash-flow-adjusted monthly returns. The negative display denotes downside; it is not a maximum loss.",
      "formula": "min(0, PERCENTILE.INC(monthly returns, 5%)), linearly interpolated; at least 3 monthly observations. Indicative VND loss = |VaR| × current NAV (if NAV > 0)."
    }
  }
};

export const RISK_METRIC_DETAILS: Record<string, { vi: RiskDetail; en: RiskDetail }> = {
  "VAR": {
    "vi": {
      "read": "Nếu VaR hiển thị −2,15%, ngưỡng phân vị 5% của lợi suất ngày là khoảng −2,15%: theo mô hình, khoảng 5% số ngày tệ hơn ngưỡng này. Dashboard giữ dấu âm để người dùng nhìn trực tiếp downside return.",
      "inputs": "Chuỗi lợi suất ngày của danh mục; cửa sổ lịch sử phải được cố định trong production. Độ tin cậy 95%, kỳ hạn 1 ngày, historical simulation.",
      "caveat": "VaR không cho biết mức lỗ trung bình khi đã vượt ngưỡng VaR; tail risk nên xem thêm Expected Shortfall/CVaR. Kết quả phụ thuộc mạnh vào cửa sổ dữ liệu và chế độ thị trường."
    },
    "en": {
      "read": "A displayed VaR of −2.15% means the 5th percentile of daily portfolio return is about −2.15%; roughly 5% of observations are worse under the modeled historical distribution.",
      "inputs": "Daily portfolio returns; production must define the lookback window. 95% confidence, 1-day horizon, historical simulation.",
      "caveat": "VaR does not describe the average loss beyond the threshold; pair it with Expected Shortfall/CVaR. Results depend on the lookback window and market regime."
    }
  },
  "MAXDD": {
    "vi": {
      "read": "Mức lỗ lớn nhất quan sát được từ một đỉnh NAV trước đó xuống đáy kế tiếp trong giai đoạn đo. −7,8% nghĩa là tại drawdown tệ nhất, NAV từng thấp hơn đỉnh trước đó 7,8%.",
      "inputs": "Chuỗi NAV đã xử lý đúng dòng tiền và cùng tần suất quan sát. Running peak được cập nhật tại mỗi thời điểm.",
      "caveat": "Max Drawdown phụ thuộc kỳ đo và tần suất dữ liệu; nó mô tả một sự kiện lịch sử, không phải xác suất tổn thất tương lai."
    },
    "en": {
      "read": "The largest observed peak-to-trough loss in the measurement period.",
      "inputs": "Cash-flow-adjusted NAV series at a consistent frequency.",
      "caveat": "Maximum drawdown depends on the measurement window and sampling frequency; it is a historical path statistic, not a loss probability."
    }
  },
  "SHARPE": {
    "vi": {
      "read": "Đo lợi suất vượt mức phi rủi ro trên mỗi đơn vị biến động. Giá trị cao hơn thường cho thấy risk-adjusted return tốt hơn, nhưng không nên dùng một ngưỡng cứng cho mọi chiến lược.",
      "inputs": "Lợi suất tháng và Rf giả định cố định trong toàn bộ kỳ; Rf năm được quy về tháng theo lãi kép, Sharpe quy năm bằng √12.",
      "caveat": "Rf 4,5%/năm là giả định từ mock, không phải lãi suất cập nhật. Quy năm bằng √12 có thể sai lệch nếu lợi suất tự tương quan; mẫu ngắn và tail risk hạn chế ý nghĩa của Sharpe."
    },
    "en": {
      "read": "Excess return earned per unit of total volatility. Higher is generally better on a risk-adjusted basis, but there is no universal threshold for every strategy.",
      "inputs": "Monthly returns and an assumed constant Rf over the whole period; annual Rf is compounded down to a month and Sharpe annualized by √12.",
      "caveat": "4.5%/year is an assumption from the mock, not a live rate. √12 annualization may be misleading under serial correlation; short samples and tail risk limit interpretation."
    }
  },
  "BETA": {
    "vi": {
      "read": "Đo độ nhạy tuyến tính của lợi suất danh mục với benchmark. β = 1: độ nhạy tương đương benchmark; β < 1: thấp hơn; β > 1: cao hơn, trong cùng giai đoạn ước lượng.",
      "inputs": "Chuỗi lợi suất danh mục và benchmark được căn cùng ngày/tần suất. Benchmark ở prototype là VNINDEX.",
      "caveat": "Beta là quan hệ lịch sử và có thể thay đổi theo thời gian; kết quả phụ thuộc benchmark và cửa sổ ước lượng, không đồng nghĩa với toàn bộ rủi ro của danh mục."
    },
    "en": {
      "read": "Linear sensitivity of portfolio returns to the benchmark. β=1 means benchmark-like sensitivity; below 1 lower; above 1 higher over the estimation window.",
      "inputs": "Date-aligned portfolio and benchmark return series. Prototype benchmark: VNINDEX.",
      "caveat": "Beta is historical and benchmark/window dependent; it is not a complete measure of portfolio risk."
    }
  },
  "VOL": {
    "vi": {
      "read": "Độ lệch chuẩn lợi suất tháng quy năm; đo cả biến động tăng và giảm.",
      "inputs": "Lợi suất tháng Modified Dietz; STDEV.S × √12, ít nhất 3 tháng.",
      "caveat": "Volatility giả định tần suất và cơ chế annualization ổn định; nó không phân biệt biến động tăng giá và giảm giá và có thể bỏ sót rủi ro phi tuyến/tail."
    },
    "en": {
      "read": "Annualized standard deviation of returns. It measures total variability, not only downside risk.",
      "inputs": "Monthly Modified Dietz returns; STDEV.S × √12, at least 3 months.",
      "caveat": "Volatility depends on sampling and annualization assumptions and may understate non-linear or tail risks."
    }
  },
  "TRACK": {
    "vi": {
      "read": "Độ biến động của active return = lợi suất danh mục − benchmark. Tracking Error càng cao thì đường đi của danh mục càng lệch benchmark.",
      "inputs": "Các cặp lợi suất tháng danh mục và benchmark cùng kỳ; STDEV.S(active return) × √12, ít nhất 3 cặp.",
      "caveat": "Tracking Error không nói danh mục tốt hay xấu hơn benchmark; nó chỉ đo mức độ khác biệt. Cần đọc cùng active return / Information Ratio."
    },
    "en": {
      "read": "Annualized volatility of active return (portfolio minus benchmark). Higher tracking error means a return path that deviates more from the benchmark.",
      "inputs": "Date-aligned monthly portfolio and benchmark returns; STDEV.S(active return) × √12, at least 3 pairs.",
      "caveat": "Tracking Error measures difference, not whether that difference created value. Read it with active return / Information Ratio."
    }
  },
  "VAR_MONTHLY": {
    "vi": {
      "read": "Ví dụ −10% là ngưỡng lỗ tháng tham chiếu từ phân vị 5% của mẫu lịch sử; không phải mức lỗ tối đa hay cam kết xác suất tương lai.",
      "inputs": "Lợi suất tháng Modified Dietz đã lưu. Nội suy phân vị 5%, tối thiểu 3 tháng; không suy thành VaR 1 ngày.",
      "caveat": "Mẫu dưới 20 tháng rất ngắn để đánh giá đuôi 5%. VaR chỉ tham khảo, không mô tả mức lỗ vượt ngưỡng; cần xem thêm dữ liệu dài hạn."
    },
    "en": {
      "read": "For example, −10% is an indicative monthly loss threshold at the historical sample’s 5th percentile, not a maximum loss or a guarantee of future probability.",
      "inputs": "Saved monthly Modified Dietz returns; linearly interpolated 5th percentile, at least 3 months. Not scaled into daily VaR.",
      "caveat": "A sample below 20 months is very short for the 5% tail. VaR is indicative and does not describe losses beyond the threshold."
    }
  }
};
