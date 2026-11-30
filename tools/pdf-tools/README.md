# PDF Tools MaxNgo

Hai trang tĩnh dùng CSS, bộ đọc PDF và bộ OCR hiện có tại
`../pdf-to-word/`. Có thể phục vụ website bằng `python3 -m http.server 8765
--bind 127.0.0.1` từ thư mục gốc, rồi mở:

- `/tools/word-to-pdf/` để xem trước DOCX và lưu PDF trong hộp thoại in.
- `/tools/pdf-to-excel/` để nhận diện bảng, so với trang gốc, sửa ô và xuất XLSX.

## Xử lý tài liệu

Tệp được đọc từ thiết bị. Script, worker, font ứng dụng và dữ liệu OCR được
phục vụ cùng website. Word to PDF dùng docx-preview để dựng trang trong HTML
và giao việc tạo PDF cho trình duyệt. Với watermark chữ VML thông dụng trong
header, bản dựng lấy chữ và góc xoay từ nguồn rồi đặt ở giữa trang. Đối chiếu
ngắt trang tự động, font thay thế, thông tin lặp ở header/footer và các hình
neo nổi trước khi lưu. Khi trình duyệt tự đẩy nội dung sang trang in mới,
đầu và chân trang có thể không lặp lại. Chỉ nhận DOCX. Kiểm tra LibreOffice headless có thể
chạy riêng trên máy với hồ sơ riêng và các font được cấp phép. Website chưa
có máy chủ chuyển đổi.

PDF to Excel dùng chung engine của PDF to Word với tùy chọn chỉ trả về bảng.
Bộ dò ưu tiên lưới có đường kẻ rõ. Ô gộp cần có đường kẻ đủ để xác định vùng
hình chữ nhật. Bảng không viền, các bảng đặt cạnh nhau, trang xoay và scan
mờ có thể bị bỏ sót hoặc cần sửa. Bảng ở mỗi trang xuất thành sheet riêng.
Ô giữ nguyên dạng chữ cho đến khi người dùng chọn kiểu phù hợp. Ngày nhập
YYYY-MM-DD, số dùng dấu chấm thập phân, phần trăm nhập theo điểm phần trăm.
Mã như 00123 vẫn là chữ. Trình xuất chỉ ghi ô văn bản hoặc giá trị số đã
xác nhận, không ghi công thức. Sheet Nguồn gồm tên PDF, trang, tọa độ tính
từ góc trên trái của trang như trình duyệt hiển thị, điểm OCR thấp nhất trong
ô, cờ cần kiểm tra và chữ nhận diện trước khi sửa. Ô trống cần đối chiếu với
trang gốc vì OCR có thể bỏ sót ký tự. Điểm OCR không phải độ chính xác đã xác
minh. Luồng hiện tại không gộp tiếp các bảng qua nhiều trang.

## Giấy phép

| Thành phần cung cấp cùng website | Phiên bản | Giấy phép |
| --- | --- | --- |
| [docx-preview](https://github.com/VolodymyrBaydalka/docxjs) | 0.4.1 | Apache-2.0 |
| [JSZip](https://github.com/Stuk/jszip) | 3.10.1 | MIT, theo lựa chọn trong giấy phép kép |
| [pako](https://github.com/nodeca/pako) đi cùng JSZip | 1.x | MIT và zlib, xem thông báo kèm theo |
| PDF.js, Tesseract.js và dữ liệu ngôn ngữ | Theo bản PDF to Word | Xem `../pdf-to-word/README.md` và giấy phép đi cùng |

Giữ thông báo và tệp giấy phép trong `vendor/`. LibreOffice chỉ dùng để đối
chiếu đầu ra cục bộ, không phân phối cùng website.
