# Thư mục dữ liệu Avionics JSON (`public/avionics-data`)

Chỉ cần upload file `.json` hoặc `.json.gz` của bạn vào thư mục này trên GitHub (bất kỳ tên file nào), web app sẽ **tự động quét và nạp toàn bộ dữ liệu** khi chạy mà không cần sửa code.

## Hướng dẫn nhanh
1. **File nặng (~50MB)**: Nên nén thành `.json.gz` (còn ~3–6MB) để upload trực tiếp trên web GitHub (giới hạn 25MB/file) và tải vào trình duyệt nhanh gấp ~10 lần:
   - macOS / Linux: `gzip -k ten_file.json`
   - Windows (7-Zip): Chuột phải file `.json` → *7-Zip* → *Add to archive...* → chọn *Archive format: `gzip`*.
2. **Hoặc tách nhiều file**: Bạn có thể đặt nhiều file (ví dụ `ata_31.json`, `ata_34.json`, hoặc `nodes.json` + `links_part1.json`) vào chung thư mục này — web app sẽ tự động ghép toàn bộ vào sơ đồ.
3. **Cache tự động**: Lần mở sau trình duyệt sẽ tự lấy từ bộ nhớ đệm IndexedDB cục bộ; khi bạn cập nhật file mới trong thư mục này, web tự động tải bản mới.
