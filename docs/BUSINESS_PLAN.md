# Business Plan — Etsy Seller OS (tên công khai tạm: Seller Studio)

> Tóm tắt từ trao đổi với ChatGPT + các quyết định trong `DECISIONS.md`. Mọi con số là **giả thuyết để thử nghiệm**, không phải dự báo.

## 1. Tóm tắt
- **Sứ mệnh**: giúp người bán Etsy tạo sản phẩm số nhanh hơn, đơn giản hơn, chuyên nghiệp hơn trong một workspace thống nhất.
- **Thông điệp**: One Account. Six Apps. One Workflow. — "From product ideas to a profitable shop."
- **Vấn đề**: người bán phải dùng rời rạc nhiều công cụ (research, keyword, Canva, viết nội dung, mockup, PDF), nhập lại dữ liệu nhiều lần, tốn thời gian và chi phí.
- **Giải pháp**: 6 app liên hoàn dùng chung dữ liệu: Research → Create → Education → Listing → Planner → Art.

## 2. Khách hàng mục tiêu (US/UK/CA/AU)
| Nhóm | Nhu cầu | App vào |
|---|---|---|
| Beginner sellers | Không biết bán gì | App 01 |
| Digital creators | Tạo sản phẩm nhanh | App 02 |
| Education sellers | Tài liệu trẻ em | App 03 |
| Existing sellers | Tối ưu listing | App 04 |
| Planner sellers | Mở rộng danh mục | App 05 |
| Wall art sellers | Bộ tranh in | App 06 |

Ưu tiên: người mới bắt đầu; người đã có shop nhưng ít sản phẩm; người muốn mở rộng danh mục.

## 3. Định vị cạnh tranh
Không sao chép eRank/EverBee (research), Canva/Kittl (thiết kế), Creative Fabrica (tài nguyên). Khác biệt: **workflow liền mạch từ insight → sản phẩm → listing**, template chuyên biệt, nhập dữ liệu một lần dùng xuyên 6 app, tự đề xuất module tiếp theo, kiểm soát chi phí AI bằng credit.

## 4. Mô hình doanh thu
Hybrid, toàn bộ dựa trên subscription (không bán lifetime giai đoạn đầu).

**Bán ở R1.0 (D-12):** Free ($0, 3 credit Lite/tháng) · Research $9.99/tháng hoặc $79/năm (60 credit) · Founding Member $29/tháng (150 credit, khóa giá, tự có app mới).

**Ladder tương lai:** Creator (01+02) $19.99 · Education (01+02+03) $24.99 · Seller Pro (01+02+04) $29.99 · All-in-One $49.99/tháng hoặc $399/năm. Nâng cấp prorate theo Paddle; hủy giữ quyền tới hết chu kỳ.

## 5. Unit economics — KPI quản trị ban đầu
| KPI | Mục tiêu thử nghiệm |
|---|---|
| Free → paid | 3–5% |
| Paid upgrade | 15–25% |
| Monthly churn | < 7% |
| Gross margin | > 70% |
| AI cost / revenue | < 15% |
| CAC payback | < 3 tháng |

Chi phí phải tính: AI text/image, hosting/DB, phí Paddle (MoR), affiliate, support, refund/chargeback, marketing.

## 6. Phễu bán hàng
**Acquisition**: Pinterest · Facebook Groups · YouTube Shorts · SEO → Free Etsy Research Tool → email → Free account → Research $9.99.
**Expansion**: lưu ý tưởng → App 02; chọn Kids niche → App 03; xong sản phẩm → App 04; nhiều planner/wall art → App 05/06; dùng ≥ 2 app → All-in-One. Offer theo hành vi, không lặp offer đã mua, cho phép tắt.
**Email theo hành vi (R1.1)**: welcome, giải thích báo cáo đầu tiên, giới thiệu App 02, sắp hết credit, thanh toán lỗi, re-engagement sau 7 ngày.
**Affiliate (sau R1.0)**: 30% recurring 12 tháng, cookie 30 ngày, tính trên tiền thực thu sau refund.

## 7. Rủi ro chính
| Rủi ro | Kiểm soát |
|---|---|
| Trademark "Etsy" trong tên | Tên công khai không chứa "Etsy" (D-01) |
| Dữ liệu research thiếu chính xác / bị coi như hỏi ChatGPT | Provenance labels, dữ liệu người dùng, nguồn hợp lệ (D-04, D-19) |
| Paddle không nhận seller cá nhân VN | Xác minh trước Sprint 5, adapter đổi provider (D-20) |
| Chi phí AI cao | Credit, Haiku cho free, đo chi phí Sprint 7 |
| Chính sách AI của Etsy thay đổi | Nhắc AI disclosure, human review, theo dõi chính sách |
| Ôm quá nhiều module làm chậm MVP | Chỉ App 01 ở R1.0 |
| Rò rỉ dữ liệu | RLS + pgTAP + security review |

## 8. Những việc KHÔNG làm
Scraping Etsy · cam kết sản phẩm bán chạy · tự động đăng hàng loạt listing · mockup gây hiểu nhầm · marketplace template riêng · mobile app native · AI generation không giới hạn.
