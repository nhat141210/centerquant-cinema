# Hướng dẫn tiếp tục dựng video trên máy công ty

Hướng dẫn này dành cho Windows và PowerShell. Hai repo nên đặt cạnh nhau trong một thư mục làm việc. Bạn có thể chọn ổ đĩa khác; các lệnh dưới đây dùng `C:\CenterQuantWork` làm ví dụ.

## 1. Cài công cụ trên máy

- Git và **Git LFS**; cần chạy `git lfs install` trước khi clone để nhận các tệp âm thanh thật.
- Node.js từ **22.19** trở lên, Python **3.11**, Google Chrome hoặc Chromium và FFmpeg trên PATH.
- Internet để clone, cài gói Node/Python và tải model lần đầu. Repo Cinema ghim HyperFrames **0.10.23**; tập mẫu dùng VieNeu **3.8.7**.
- Nếu cần nghiên cứu dữ liệu mới qua Vibe, chuẩn bị môi trường Vibe theo README của repo CenterQuant. Luồng API Vibe mặc định trong `tools/financial-video` dùng Docker và cấu hình dịch vụ tương ứng; clone code riêng chưa tự khởi động các dịch vụ này.

## 2. Clone hai repo

```powershell
git lfs install
New-Item -ItemType Directory -Force 'C:\CenterQuantWork' | Out-Null
Set-Location 'C:\CenterQuantWork'
git clone https://github.com/nhat141210/centerquant.git CenterQuant
git clone https://github.com/nhat141210/centerquant-cinema.git centerquant-cinema
Set-Location .\centerquant-cinema
git lfs pull
```

Truy cập CenterQuant theo quyền được cấp trên máy đó. Video Cinema kiểm tra logo từ repo CenterQuant: nếu bạn đổi vị trí clone, đặt biến môi trường `CENTERQUANT_REPO` ở bước dưới cho đúng. Không cần sửa hoặc commit file logo.

## 3. Cài HyperFrames và dựng lại video mẫu

Lệnh trong phần này giữ nguyên dữ liệu và giọng đọc có sẵn; chưa cần cài VieNeu.

```powershell
Set-Location 'C:\CenterQuantWork\centerquant-cinema'
$env:CENTERQUANT_REPO = (Resolve-Path '..\CenterQuant').Path
npm ci --prefix .\setup\hyperframes

$hf = (Resolve-Path '.\setup\hyperframes\node_modules\.bin\hyperframes.cmd').Path
$env:HYPERFRAMES_BROWSER_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
Set-Location '.\episodes\gold-story-3m-20261208'
node .\build.mjs
New-Item -ItemType Directory -Force .\exports | Out-Null
& $hf render .\composition --output '.\exports\VANG_RENDER_MAY_CONG_TY.mp4' --quality high --workers 3 --fps 30
```

Nếu Chrome nằm ở vị trí khác, đặt `HYPERFRAMES_BROWSER_PATH` thành đúng đường dẫn `chrome.exe`. Bản xuất nằm trong `episodes/gold-story-3m-20261208/exports/`. Đường dẫn `composition/`, `runtime/`, `exports/` và `node_modules/` là dữ liệu cục bộ, được Git bỏ qua.

## 4. Thu lại lời dẫn bằng VieNeu

Quay về thư mục repo Cinema, cài môi trường Python riêng cho giọng đọc:

```powershell
Set-Location 'C:\CenterQuantWork\centerquant-cinema'
py -3.11 -m venv .\.venv\vieneu
$py = (Resolve-Path '.\.venv\vieneu\Scripts\python.exe').Path
& $py -m pip install -r .\setup\requirements-vieneu-windows.txt

$env:PYTHONUTF8 = '1'
$env:HF_HOME = Join-Path (Get-Location).Path 'runtime\huggingface'
$env:HF_HUB_OFFLINE = '0'
Set-Location '.\episodes\gold-story-3m-20261208'
& $py .\voice\synthesize.py .\voice\lines.json .\audio --voice 'Thiện Minh'
& $py .\voice\mix.py .\audio\voice-receipt.json .\audio
& $py .\voice\score.py
node .\build.mjs
```

VieNeu sẽ tải model lần đầu nếu chưa có trong `HF_HOME`. Sau đó chạy lại lệnh render ở bước 3. Chỉnh lời và phụ đề trong `voice/lines.json`; mỗi lần thu lại, thời lượng và mốc cảnh được tạo từ WAV thực tế. Nếu đổi số lượng hoặc ID cảnh, cần đồng thời cập nhật `build.mjs`, các hàm trong `film.js` và `voice/score.py`.

Model dùng cho bản mẫu: `pnnbao-ump/VieNeu-TTS-v3-Turbo` và `OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX`. Việc tải model và dùng giọng mới có thể cho ra tệp âm thanh khác; giữ nguyên `audio/final-mix.wav` khi cần dựng lại bản đang lưu.

## 5. Làm tập phân tích mới

1. Nhân bản thư mục tập mẫu ra một thư mục làm việc mới ngoài Git hoặc tạo một tập mới trong `episodes/` theo quy trình dự án.
2. Đọc `AGENTS.md` của cả hai repo và `tools/financial-video/README.md` của CenterQuant. Dùng Vibe lấy nến đã đóng, phương pháp và nguồn phù hợp với chủ đề; lưu nguồn, thời điểm, đơn vị và những giới hạn ảnh hưởng đến phân tích.
3. Viết một câu chuyện dễ hiểu bằng tiếng Việt, cập nhật `voice/lines.json`, `KICH_BAN.md`, thiết kế trong `film.js`, dữ liệu và các kiểm tra snapshot trong `build.mjs`. Các script lấy dữ liệu trong `research/` có ngày và tham số cố định của tập mẫu; không dùng nguyên trạng để khẳng định dữ liệu mới.
4. Thu giọng, dựng, xem lại trên điện thoại và gửi chủ sở hữu duyệt trước khi đăng.

Đây là bộ mã của một tập cụ thể, chưa phải công cụ tự động nhận chủ đề bất kỳ và xuất video hoàn chỉnh. Việc thay snapshot mà không sửa lời thoại, biểu đồ và kiểm tra dữ liệu sẽ làm chúng lệch nhau.

## 6. Thay đổi chưa có trong repo CenterQuant chính

Bản ở máy dựng có ba chỉnh sửa cục bộ cho logo và hướng dẫn của công cụ video chung. File `setup/centerquant-video-local.patch` lưu diff đó; video mẫu trong repo Cinema vẫn dựng được mà không cần áp dụng patch. Nếu muốn áp dụng vào bản CenterQuant clone tại commit nền được ghi trong `setup/repo-base.txt`, hãy đọc patch rồi chạy `git apply --check` trước khi `git apply`. Nếu repo đã thay đổi hoặc đã có các chỉnh sửa này, đối chiếu thủ công để tránh ghi đè công việc khác.

## 7. Tư liệu tham khảo

Repo chứa mã dựng, snapshot và giọng để dựng lại tập vàng; MP4 đã xuất và các video tham khảo không nằm trong repo. Nếu cần xem lại tư liệu tham khảo gốc trên máy mới, có thể sao chép riêng từ máy dựng. Không thay logo chính thức hoặc chọn sách làm concept; xem nguyên tắc hình ảnh tại `AGENTS.md`.
