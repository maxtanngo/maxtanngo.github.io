# Tài liệu ôn tập MaxNgo

Trang chính: `/hoc-tap/tai-lieu/`.
Bộ đầu tiên: `/hoc-tap/tai-lieu/toan/hoc-ky-1/`.

18 PDF tuyển chọn V1, 109 trang xem trước, 254 câu tự luyện. Đây là bộ biên soạn tuyển chọn mới, không phải bản sửa đầy đủ toàn bộ 335 trang tài liệu ban đầu. Phạm vi được công khai trong trang và PDF.

## Dùng và mở rộng

Nguồn dữ liệu: `hoc-tap/tai-lieu/library.json`.
- Thêm môn trong `subjects`, học kỳ trong `semesters`, bộ trong `collections`.
- Chỉ đặt `status: published` khi bộ và file đã sẵn sàng. Tên trạng thái là quy ước xuất trang, không phải kết quả triển khai GitHub Pages.
- Mỗi tài liệu khai báo lớp, môn, học kỳ, loại, phiên bản, phạm vi, chủ đề, số trang, số câu, SHA256, dung lượng, đường dẫn PDF và ảnh từng trang.
- Đặt PDF có phiên bản tại `files/`, không ghi đè bản cũ khi cập nhật nội dung. Không dùng tài liệu chưa kiểm tra để thay thế bản đã phát hành.
- Chạy `swift scripts/render-study-previews.swift "$PWD"` trên Mac để tạo ảnh đầy đủ các trang sau khi cập nhật PDF/catalog.
- Chạy `python3 scripts/build-study-library.py` để tạo trang, bìa, gói ZIP, sitemap.
- Chạy `python3 scripts/test-study-library.py` và `node scripts/test-study-library.cjs`.
- Kiểm tra thực tế Safari/iPhone và máy tính trước khi công bố đợt nội dung mới.

Bộ sinh tự lấy danh mục môn/học kỳ từ dữ liệu. Bộ lọc trên trang chính hỗ trợ môn, học kỳ, lớp và tìm kiếm tiếng Việt không dấu. Mỗi bộ có trang riêng, mỗi PDF có trang đọc riêng, có liên kết trực tiếp PDF khi JavaScript hoặc ảnh xem trước gặp lỗi. Gói ZIP theo lớp và trọn bộ chứa PDF và ghi chú phạm vi.

Trang chủ và Học tập chỉ thêm liên kết giới thiệu; các ứng dụng hiện có được giữ nguyên. Không cần dịch vụ ngoài, API key, tài khoản hay thư viện PDF từ CDN.

## Kiểm tra đợt này

- 6 kiểm tra Python: dữ liệu, SHA256 PDF, 109 ảnh JPEG, SVG, liên kết nội bộ, 10 ZIP, sitemap; thử sinh thêm bộ Tiếng Anh học kỳ II trong thư mục tạm.
- 3 kiểm tra Node: lọc/tìm kiếm, giới hạn trang, chuyển trang/phóng to/xử lý ảnh lỗi trong DOM mô phỏng.
- Chưa kiểm tra hiển thị bằng trình duyệt thật trong môi trường này vì trình duyệt không khởi chạy được. Không xem kiểm tra DOM mô phỏng là kiểm tra Safari/iPhone.
- Triển khai trực tiếp bị chặn bởi lỗi phân giải DNS `github.com`. Chỉ xác nhận đã công bố sau khi push và GitHub Pages hoàn tất.
