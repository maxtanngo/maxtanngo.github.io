# PDF to Word MaxNgo

Trang tĩnh độc lập cho GitHub Pages. Chạy thử từ gốc repository bằng
`python3 -m http.server 8765 --bind 127.0.0.1`, rồi mở `/tools/pdf-to-word/`.

PDF.js đọc tệp từ File API. Tesseract.js đọc ảnh trang qua worker, nhận diện
tiếng Việt và tiếng Anh. Bộ phân tích trang trả về kích thước, chữ, bảng,
ảnh gốc và cảnh báo. Worker xuất DOCX nhận cấu trúc này mà không cần đọc PDF.
Có thể thay bộ OCR qua giao diện `recognize(canvas, handwriting)` trong
`engine.mjs`. Bản hiện tại chỉ có bộ OCR chạy cục bộ.

Các tệp trong `vendor/` là bản đóng gói nguyên gốc từ npm. Giữ nguyên thông
báo bản quyền và các giấy phép kèm theo khi phân phối.

| Gói | Phiên bản | Giấy phép |
|---|---|---|
| pdfjs-dist | 6.5.438 | Apache-2.0. Xem thêm giấy phép font và CMaps bên cạnh tài nguyên |
| docx | 9.16.2 | MIT |
| pdf-lib | 1.17.1 | MIT |
| @pdf-lib/fontkit | 1.1.1 | MIT |

| tesseract.js | 7.0.0 | Apache-2.0 |
| tesseract.js-core | 7.0.0 | Apache-2.0 |
| @tesseract.js-data/vie, @tesseract.js-data/eng | 1.0.0, 4.0.0_best_int | MIT cho gói phân phối theo metadata npm. Dữ liệu nguồn tessdata_best dùng Apache-2.0 |

Không gửi tệp, ảnh hoặc văn bản tới dịch vụ OCR. CSP giới hạn kết nối cùng nguồn.
Mỗi lượt chuyển tuần tự tối đa 40 trang, 1 triệu ký tự và 30 MiB ảnh mã hóa. PNG vùng chọn lấy trực tiếp từ ảnh
trang, giữ màu gốc và gồm mọi nội dung chồng lên vùng. Ảnh đối chiếu toàn
trang giảm kích thước khi xuất. Bản DOCX chỉnh sửa được không mang chữ ký số
hoặc trạng thái xác thực mật mã của PDF nguồn.

Sau khi mở PDF, ứng dụng phân tích các tệp nằm trong giới hạn mỗi lượt và hiển
thị bản chỉnh sửa bên cạnh ảnh gốc. Nội dung nhập vào dòng chữ hoặc ô bảng được
dùng cho cả Xuất Word và Xuất PDF. Word chứa đoạn chữ và bảng thực. PDF chứa
chữ có thể chọn/tìm kiếm và các vùng ảnh gốc. Chế độ giữ nguyên khổ xuất ảnh
toàn trang. PDF chỉnh sửa dùng DejaVu Sans và phông được nhúng theo tập ký tự.

Dùng “Chỉ sửa trang này” khi xem trang muốn chỉnh. Khi bật giữ trang gốc,
bản PDF lấy các trang chưa sửa trực tiếp từ đầu vào; trang có sửa là bản
tái tạo. Mục lục, biểu mẫu liên trang và chữ ký số của toàn tài liệu có thể
không được chuyển sang PDF mới. Word xuất các trang đã phân tích.
