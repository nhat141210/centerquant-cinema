# CenterQuant Cinema

Mã dựng video phân tích tài chính tiếng Việt cho CenterQuant. Tập mẫu hiện tại là [câu chuyện giá vàng](episodes/gold-story-3m-20261208/KICH_BAN.md), thời lượng khoảng 3 phút 08 giây. Video được dựng bằng dữ liệu Vibe, HyperFrames và VieNeu.

**Đọc [hướng dẫn cho máy công ty](docs/HUONG_DAN_MAY_CONG_TY.md)** để clone hai repo, cài công cụ, dựng lại tập mẫu và bắt đầu tập mới.

## Trong repo

- `episodes/gold-story-3m-20261208/`: kịch bản, mã dựng, dữ liệu và lời đọc của tập vàng. Các tệp WAV được quản lý bằng **Git LFS**.
- `setup/hyperframes/`: package và lockfile HyperFrames **0.10.23**, độc lập với lockfile của repo CenterQuant chính.
- `setup/dukascopy/`: adapter Node và lockfile được dùng cho dữ liệu mẫu.
- `setup/requirements-vieneu-windows.txt`: phiên bản Python dùng để tạo giọng VieNeu **3.8.7** trên Windows.
- `setup/centerquant-video-local.patch`: ba thay đổi cục bộ cho công cụ video chung của repo CenterQuant; áp dụng tùy chọn theo hướng dẫn.
- `AGENTS.md`: nhận diện, nguyên tắc kể chuyện và quy tắc dựng.

Tệp MP4, các video tham khảo, model, môi trường cài đặt, khóa truy cập và cache không nằm trong repo. Tập mẫu đã có file phối âm; VieNeu chỉ cần thiết khi thu lại hoặc viết tập mới. Khi thu giọng lần đầu, model được tải về máy theo hướng dẫn.

Giá và lịch sự kiện trong tập mẫu được chốt vào ngày **08/12/2026**. Kịch bản, nhãn biểu đồ và các điều kiện trong mã gắn với snapshot đó; cần nghiên cứu và biên tập lại khi tạo tập mới.
