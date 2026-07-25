# Kế Hoạch Phát Triển - FootballVote

Dựa trên việc phân tích mã nguồn hiện tại của dự án `FootballVote` (Next.js 16, Prisma, Tailwind CSS v4), dưới đây là kế hoạch phát triển toàn diện nhằm nâng cấp ứng dụng từ một công cụ cơ bản thành một sản phẩm chuyên nghiệp (Premium).

## 1. Đánh Giá Hiện Trạng
**Điểm mạnh:**
- Kiến trúc hiện đại, sử dụng App Router và Server Actions/API Routes gọn gàng.
- Luồng tính toán tự động chia tiền và sinh mã VietQR rất thực tế và hữu ích.
- Giao diện Dark Mode cơ bản đã được định hình.

**Điểm cần cải thiện:**
- UI/UX có thể làm "mượt" và cao cấp (premium) hơn với các hiệu ứng glassmorphism, micro-animations.
- Thiếu giới hạn số lượng người chơi (dễ dẫn đến quá tải sân).
- Admin hiện phải check thanh toán thủ công bằng tay (tích tick "Đã thu").

---

## 2. Giai Đoạn 1: Tối Ưu Trải Nghiệm & Giao Diện (UI/UX Polish)
*Mục tiêu: Gây ấn tượng với người dùng ngay từ cái nhìn đầu tiên và đảm bảo tính ổn định.*

- **Nâng cấp UI/UX (Premium Design):**
  - Thêm hiệu ứng Glassmorphism (kính mờ) cho các thẻ thông tin.
  - Thêm viền sáng (glowing borders) và hiệu ứng hover sinh động cho các nút bấm.
  - Sử dụng Skeleton Loading thay cho Spinner đơn điệu khi tải dữ liệu trận đấu.
- **Validation chặt chẽ:**
  - Tích hợp `Zod` và `React Hook Form` để validate form tạo/sửa trận đấu bên Admin.
- **Tối ưu hiển thị Mobile:**
  - Đảm bảo trang Vote và Admin Dashboard hiển thị hoàn hảo trên các thiết bị di động (đặc biệt là iOS Safari).

---

## 3. Giai Đoạn 2: Mở Rộng Tính Năng Cốt Lõi (Core Features)
*Mục tiêu: Giải quyết các "pain-points" (điểm đau) thực tế khi tổ chức đá bóng.*

- **Hệ thống Hàng Đợi (Waitlist):**
  - Cho phép thiết lập số lượng người chơi tối đa (VD: 15 người/đội).
  - Người đăng ký sau giới hạn này sẽ tự động được đưa vào danh sách dự bị (Waitlist). Khi có người hủy, người dự bị được đôn lên.
- **Chia Đội Thông Minh (Team Generator):**
  - Admin có thể nhấn 1 nút để chia danh sách thành 2 hoặc 3 đội ngẫu nhiên.
  - (Nâng cao): Cho phép đánh giá trình độ (Level 1-5) lúc đăng ký để thuật toán chia đội cân bằng lực lượng.
- **Quản lý Tiền Thừa (Quỹ Đội):**
  - Trận đấu có thể phát sinh tiền thừa (do làm tròn số) hoặc tiền quỹ. Thêm tính năng lưu trữ "Quỹ Đội" để trừ vào trận sau.

---

## 4. Giai Đoạn 3: Tích Hợp Nâng Cao (Advanced Integrations)
*Mục tiêu: Tự động hóa hoàn toàn quy trình quản lý.*

- **Xác Nhận Thanh Toán Tự Động:**
  - Tích hợp Webhook API của ngân hàng (như SePay, Casso hoặc các cổng thanh toán) để tự động check mã giao dịch.
  - Khi người chơi chuyển khoản đúng nội dung, hệ thống tự động tick ✅ "Đã thu" mà Admin không cần làm gì.
- **Đăng Nhập Người Dùng (User Authentication):**
  - Cho phép người chơi đăng nhập (Google, Zalo) bằng `NextAuth/Auth.js` để lưu lịch sử các trận đã tham gia, số tiền đã đóng, số bàn thắng (nếu có).
- **Hệ Thống Thông Báo (Notifications):**
  - Gửi thông báo qua Bot Telegram hoặc Zalo khi:
    - Trận đấu mới được tạo.
    - Có người vừa đăng ký tham gia.
    - Nhắc nhở những người chưa đóng tiền trước giờ bóng lăn.

---

## Đề Xuất Bắt Đầu
Tôi đề xuất chúng ta sẽ bắt đầu với **Giai Đoạn 1**, cụ thể là:
1. Nâng cấp thiết kế của `VotePage` để trông hiện đại và cao cấp hơn (thêm animation, chỉnh lại màu sắc, hiệu ứng tương tác).
2. Thêm tính năng giới hạn số lượng người chơi tối đa cho một trận đấu.

Bạn muốn bắt đầu từ hạng mục nào trước?
