# Hồ sơ tập: Vàng 30 ngày cho người mới

## Phạm vi và mốc dữ liệu

- Vàng là XAU/USD tham chiếu, giá **bid Dukascopy**, đơn vị USD/troy ounce; không phải giá vàng SJC. Nến ngày gần nhất trong phần chỉ báo mở ngày 07/12/2026 UTC và hoàn tất lúc **07:00 ngày 08/12 giờ Việt Nam**.
- Giá nến giờ 3.786,445 USD được nói trong phần đầu là nến mở 14:00 UTC và đóng **22:00 ngày 08/12 giờ Việt Nam**. Dữ liệu được lấy khoảng 22:44–22:46 ngày 08/12. Giá theo giờ và chỉ báo theo nến ngày là hai mốc khác nhau.
- `gold-snapshot.json`: 916 nến ngày, từ 01/01/2024 đến 07/12/2026 UTC; 915 thay đổi giá đóng–đóng. SHA-256 `ebc6ef1e4f1aae61cdd578102a03801f8ec287e75e59bf7fa06c2292b2531a5f`. Các nến UTC gồm một số nến Chủ nhật ngắn; không gọi chúng là 916 phiên giao dịch tiêu chuẩn. Khối lượng báo giá của nhà cung cấp không được coi là tổng khối lượng giao dịch và không dùng trong các kết luận.
- `hourly-snapshot.json` và `silver-snapshot.json` giữ nến giờ vàng và nến ngày bạc riêng; `dukascopy-raw.json` và `hourly-raw.json` giữ kết quả gốc. Adapter Node của CenterQuant Vibe sử dụng `dukascopy-node 1.52.0`; `analyze_gold.py` dùng lịch và chỉ báo native của Vibe (`vibe-1f6e05d3`). Trên Windows adapter Node được gọi trực tiếp vì một đường Python phụ thuộc `fcntl` của Unix.
- Giá đóng, giá thấp nhất trong nến, ngày mở nến và thời điểm biết giá đóng là các khái niệm khác nhau. Các đường trung bình thay đổi khi có nến mới; video dùng giá trị tại mốc nến ngày đã khóa.

## Các phép phân tích Vibe

Kết quả native, tham số và hash snapshot nằm trong `vibe-method-results.json`; mã chạy là `quant_gold.py`. Tập video giải thích ý nghĩa bằng ngôn ngữ phổ thông thay vì yêu cầu người xem nhớ tên mô hình.

| Phép tính | Kết quả và cách dùng |
|---|---|
| Cấu trúc giá và mức giảm từ đỉnh | Đỉnh đóng 5.512,255 ngày 28/01/2026; đóng 07/12 là 3.777,625, thấp hơn **31,4686%**. Đáy đóng của đợt giảm lớn nhất là 3.538,175 ngày 20/11; mức giảm lớn nhất trong mẫu là 35,8126%. Đáy trong nến 25/11 là 3.426,405, khác đáy tính theo giá đóng. |
| Chỉ báo kỹ thuật native | MA20 tại nến cuối là 3.685,978; EMA50 là 3.873,332, dùng trọng số lớn hơn cho quan sát gần đây. RSI14 hồi từ 30,733 ngày 25/11 lên 50,700 ngày 07/12. MACD và ADX được tính trong hồ sơ, không yêu cầu người xem ghi nhớ tên. |
| So sánh điều kiện lịch sử | Vibe tìm những lần RSI14 cắt từ trên xuống mức hiện tại 50,700, loại các cửa sổ 20 nến chồng lấn và chỉ lấy kết quả hoàn tất: **25 lần**; lợi suất sau 20 nến thấp nhất −12,5325%, cao nhất +14,2934%. Đây là khoảng kết quả đã quan sát trong mẫu, không phải khoảng dự báo hay xác suất cho 30 ngày tới. |
| Dao động và rủi ro lịch sử | Độ lệch chuẩn lợi suất trên 30/90 nến là **1,7218% / 1,3868% mỗi nến**. Hai trong 30 lợi suất gần nhất nhỏ hơn hoặc bằng −2,8%; mức giảm lớn nhất −3,5521%. VaR lịch sử 95% của cửa sổ 30 nến là 2,8188%, với hai quan sát đuôi; kiểm định cuốn chiếu 825 nến cho 47 lần vượt các ngưỡng được tính trước từng nến. Ngưỡng thay đổi theo thời gian, không phải giới hạn lỗ tối đa. |
| Mô hình dao động | Mô hình GARCH native ước tính độ lệch chuẩn lợi suất mỗi nến lần lượt khoảng **1,529%, 1,527%, 1,525%, 1,523%, 1,521%** cho năm nến tới. Đây là ước lượng độ lệch chuẩn có điều kiện theo mô hình, không phải biên độ chắc chắn, mục tiêu giá hay dự báo tăng/giảm. Kiểm định ngoại mẫu cho mô hình này chưa được thực hiện trong tập. |
| Vàng và bạc | Vibe tính tương quan lợi suất **0,8972** trên 90 thay đổi có cùng điểm đầu và cuối quan sát. Từ cùng các giá đóng này, hai kim loại cùng dấu trong **71/90** thay đổi. Đồ thị chuẩn hóa cả hai về 100 ở đầu kỳ; cùng chiều trong lịch sử không đảm bảo cùng chiều về sau. |
| Kịch bản | Đỉnh và đáy trong nến 07/12 lần lượt 3.822,945 và 3.747,265. Kịch bản đóng trên đỉnh và giữ được vùng đó theo dõi EMA50 gần 3.873; kịch bản rơi dưới đáy theo dõi MA20 gần 3.686. Đây là các điều kiện quan sát, không gán xác suất hay khẳng định giá sẽ đạt các mốc tiếp theo. |

Vibe còn có các phương pháp cần tài sản đối chiếu, khối lượng giao dịch thật, sự kiện, danh mục hoặc kết quả chiến lược riêng. Không suy ra khối lượng khớp lệnh hay chạy những phương pháp thiếu đầu vào chỉ để tăng số lượng phương pháp. Thử nghiệm Kronos của bản trước dùng snapshot ngắn hơn và kiểm định mẫu nhỏ thiếu ổn định, nên không trình bày một mục tiêu giá từ mô hình đó.

## Nguồn tin và dữ liệu nền

- [FRED – lợi suất thực trái phiếu Mỹ 10 năm, DFII10](https://fred.stlouisfed.org/series/DFII10): 2,73% ngày 25/11 và 2,90% ngày 04/12; dữ liệu gốc lưu `DFII10.csv`. Hai ngày này, giá đóng XAU/USD UTC lần lượt là 3.576,035 và 3.792,965, tăng 6,066%. Thời điểm đóng giá của FRED và Dukascopy khác nhau; so sánh mô tả cùng ngày, không chứng minh quan hệ nhân quả.
- [World Gold Council – dữ liệu dòng vốn ETF vàng](https://fsapi.gold.org/api/v11/charts/etfv2/revised/flows-chart2): Vibe đọc dòng ròng toàn cầu **+18,8635 tấn tháng 10** và **−21,4949 tấn tháng 11**. `official-context.json` lưu kết quả lấy lúc 22:43 ngày 08/12 giờ Việt Nam. Ngày tháng là ngày quan sát của dữ liệu WGC; thời điểm công bố chính xác không được xác nhận. Dòng ETF không phải toàn bộ nhu cầu vàng hay trực tiếp là khối lượng bán XAU/USD.
- [CFTC – báo cáo vị thế vàng futures](https://www.cftc.gov/dea/newcot/deafut.txt): Vibe ghi 205.002 vị thế mua và 53.764 vị thế bán phi thương mại tại ngày 01/12, chênh lệch 151.238 hợp đồng, giảm 6.111 so với tuần trước. Đây là thị trường futures, không phải dòng lệnh spot. Dữ liệu này được lưu trong hồ sơ nhưng đã lược khỏi lời dẫn để video dễ theo dõi.
- [BLS – báo cáo việc làm tháng 11](https://www.bls.gov/news.release/empsit.nr0.htm): việc làm phi nông nghiệp giảm 6.000, thất nghiệp 4,0%.
- [Lịch Fed tháng 12](https://www.federalreserve.gov/newsevents/2026-December.htm): thông báo sau cuộc họp dự kiến 14:00 ET ngày 09/12, tương ứng **02:00 ngày 10/12 giờ Việt Nam**. [Lịch BLS](https://www.bls.gov/schedule/2026/) dự kiến CPI tháng 11 lúc 08:30 ET ngày 10/12, tương ứng **20:30 giờ Việt Nam**.

## Phần dựng

HyperFrames 0.10.23, VieNeu Thiện Minh (giọng kể chuyện), GSAP và FFmpeg. Logo là asset gốc `wordmark-alpine-v1.webp` trong repo; `build.mjs` kiểm hash trước khi dựng. `film.js` dùng vùng đệm riêng cho nhãn trục và dữ liệu để thân nến không lấn sát giá. Âm thanh, cue, phụ đề và biểu đồ đều được đóng băng cùng tập.
