# Website Gia Phả Dòng Tộc (14 Đời)

Ứng dụng web **Gia Phả Điện Tử** thiết kế theo phong cách Á Đông truyền thống, lưu trữ dữ liệu JSON trên **GitHub** và vận hành miễn phí trên **Vercel**.

## Tính năng nổi bật

- **Sơ đồ Cây Gia Phả 14 đời tương tác**: Hỗ trợ zoom, kéo thả, thu gọn/mở rộng nhánh, lọc theo **Chi/Phái**, lọc khoảng đời (Đời 1–5, 6–10, 11–14), chế độ **Xem riêng 1 nhánh**, tìm kiếm tiếng Việt không dấu, **Xuất ảnh PNG** và **In PDF**.
- **Chế độ Danh sách 14 đời (Outline View)**: Hiển thị dạng cây thư mục gọn nhẹ, tối ưu cho điện thoại khi chia sẻ qua Zalo.
- **Lịch Giỗ Âm – Dương lịch tự động**: Quy đổi chính xác ngày giỗ Âm lịch sang Dương lịch của từng năm theo thuật toán lịch Việt Nam (UTC+7).
- **Tra cứu Xưng Hô**: Chọn 2 thành viên bất kỳ để xác định vai vế, cách gọi (Ông/Bà/Bác/Chú/Cô/Anh/Chị/Em/Cháu/Chắt...) và đường nối tới Tổ tiên chung gần nhất.
- **Bảo mật 2 lớp**:
  - Cây gia phả công khai cho con cháu dễ tra cứu.
  - **Số điện thoại, Địa chỉ, Email** bị lọc bỏ ngay tại Server nếu chưa nhập **Mã Dòng Họ** (mặc định: `dongho2026`).
  - Trang **Quản Trị (`/admin`)** bảo vệ bằng mật khẩu riêng (mặc định: `admin2026`).
- **Nhập / Xuất Excel (CSV) & JSON**: Tải file mẫu CSV (hỗ trợ tiếng Việt UTF-8 trên Excel), điền dữ liệu 14 đời và tải lên lại hàng loạt.
- **Đồng bộ trực tiếp lên GitHub**: Khi cấu hình `GITHUB_TOKEN` trên Vercel, mọi thao tác thêm/sửa/xóa trong `/admin` sẽ tự động commit vào file `data/family.json` trên GitHub.

---

## Chạy trên máy cá nhân (Local)

```bash
npm install
npm run dev
```

Mở trình duyệt tại: `http://localhost:3000`

Mật khẩu mặc định khi chưa tạo `.env.local`:
- **Mã Dòng Họ** (xem SĐT/địa chỉ): `dongho2026`
- **Mật khẩu Quản Trị (`/admin`)**: `admin2026`

---

## Triển khai lên GitHub & Vercel

### Bước 1: Đẩy mã nguồn lên GitHub
Tạo 1 repository mới trên GitHub (ví dụ `gia-pha-dong-toc`), sau đó chạy tại thư mục dự án:

```bash
git remote add origin https://github.com/<username>/<repo>.git
git branch -M main
git push -u origin main
```

### Bước 2: Tạo GitHub Personal Access Token (để trang Admin lưu thẳng vào GitHub)
1. Vào **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens**.
2. Chọn Repository gia phả vừa tạo, cấp quyền **Contents: Read and Write**.
3. Copy chuỗi Token (dạng `github_pat_...`).

### Bước 3: Deploy trên Vercel
1. Đăng nhập [Vercel](https://vercel.com), chọn **Add New Project** → Import repository GitHub vừa tạo.
2. Trong mục **Environment Variables**, thêm các biến sau:
   - `ADMIN_PASSWORD`: mật khẩu quản trị của bạn (VD: `MatKhauAdmin@2026`)
   - `FAMILY_ACCESS_CODE`: mã truy cập dòng họ (VD: `HoNguyenTan2026`)
   - `AUTH_SECRET`: chuỗi ký tự ngẫu nhiên dài (VD: `chuoi-bi-mat-bat-ky-32-ky-tu`)
   - `GITHUB_TOKEN`: token vừa tạo ở Bước 2
   - `GITHUB_OWNER`: tên tài khoản GitHub của bạn
   - `GITHUB_REPO`: tên repository (VD: `gia-pha-dong-toc`)
   - `GITHUB_BRANCH`: `main`
3. Bấm **Deploy** và nhận tên miền `.vercel.app` để gửi vào nhóm Zalo dòng họ.
