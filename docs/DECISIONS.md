# Nhật ký quyết định (Decision Log)

Chốt ngày 2026-11-29 qua phiên phỏng vấn (grilling) dựa trên trao đổi với ChatGPT "Nghiên cứu giải pháp Etsy".
Quy ước: thêm quyết định mới ở cuối, không sửa quyết định cũ mà ghi "Thay thế D-xx".

## Nền tảng (từ ChatGPT, đã xác nhận)
- **D-00a** Hệ sinh thái 6 app liên hoàn, mô hình bán **hybrid** (lẻ + combo + All-in-One), thu phí **subscription**, ra mắt **App 01** trước, **một thương hiệu**, MVP tiết kiệm, Claude Code + React + Supabase.
- **D-00b** Kiến trúc Modular Monolith, 1 repo, 1 domain, 1 tài khoản.

## Vòng 1
| ID | Quyết định |
|---|---|
| D-01 | "Etsy Seller OS" chỉ là codename. Tên công khai không chứa "Etsy" (rủi ro trademark/API terms), cấu hình trong `src/config/brand.ts`. |
| D-02 | Solo dev + Claude Code, mục tiêu ~60 ngày (8 sprint), chi phí hạ tầng tối thiểu (< ~$50/tháng trước doanh thu). |
| D-03 | Phạm vi R1.0 gọn; R1.1 gồm PDF export, so sánh ý tưởng, email theo hành vi, upsell rule-based, admin tối thiểu, Google OAuth; affiliate/teams/A-B test để sau. |
| D-04 | Dữ liệu App 01: AI + dữ liệu người dùng dán/upload (CSV từ eRank/EverBee, listing đối thủ). Interface `ResearchDataSource` để R1.1 cắm Google Trends/API khác. **Không scraping Etsy.** |
| D-05 | AI: Claude Haiku 5.5 (lite, free tool) và Sonnet 5.5 (deep, trả phí), qua AI Gateway Edge Function; JSON schema + Zod; prompt versioning. Chưa có fallback provider ở R1.0. |
| D-06 | Thanh toán: **Paddle** (Merchant of Record) qua `PaymentAdapter`; dev trên Paddle Sandbox; Lemon Squeezy dự phòng. |
| D-07 | UI tiếng Anh, thị trường US/UK/CA/AU, USD; chưa i18n nhưng toàn bộ chuỗi gom ở `src/strings/en.ts`. |
| D-08 | Supabase Cloud (free → Pro trước launch) + Cloudflare Pages + GitHub private + Supabase CLI local (Docker). |
| D-09 | Free tier vĩnh viễn có quota, không trial. |
| D-10 | CLAUDE.md và docs kỹ thuật bằng tiếng Anh; BUSINESS_PLAN và DECISIONS bằng tiếng Việt; Claude trả lời bằng tiếng Việt. |

## Vòng 2
| ID | Quyết định |
|---|---|
| D-11 | Tên công khai tạm: **Seller Studio**. Chốt tên thật + domain trước Sprint 8 (kiểm tra domain & trademark). |
| D-12 | R1.0 chỉ bán: **Free**, **Research $9.99/tháng hoặc $79/năm**, **Founding Member $29/tháng** (khóa giá, tự động có app mới). Các gói Creator/Education/Seller Pro/All-in-One seed sẵn với `active=false`. |
| D-13 | Credit: 1 ví/user, cấp lại mỗi chu kỳ tháng, **không cộng dồn**. Lite = 1, Deep = 3. Quota: Free 3 (chỉ Lite), Research 60, Founding 150. Reserve → giữ khi thành công → refund khi lỗi, qua hàm `SECURITY DEFINER` + `idempotency_key`. Hiệu chỉnh sau Sprint 7. |
| D-14 | Free Tool: khách ẩn danh chạy Lite → hiện một phần (2 ý tưởng) → nhập email → magic link → tài khoản Free, báo cáo lưu vào workspace. Chống lạm dụng: Turnstile + 1 lần/IP/ngày. |
| D-15 | Auth R1.0: email/password + magic link, bắt buộc xác minh email. Google OAuth ở R1.1. |
| D-16 | Job AI: bảng `ai_jobs` + `EdgeRuntime.waitUntil`; client theo dõi qua Realtime (polling fallback). Chưa dùng Queues/worker. |
| D-17 | Resend (email), PostHog Cloud free (funnel), Sentry free (lỗi); `user_events` trong DB cho cross-sell engine. |
| D-18 | Test: Vitest (logic), pgTAP (RLS, credit, webhook), Playwright (3 smoke flow), CI GitHub Actions. |
| D-19 | Tuân thủ: nhãn provenance từng trường, disclaimer "không đảm bảo doanh số", giải thích Opportunity Score, cảnh báo trademark/bản quyền. |
| D-20 | Pháp nhân nhận tiền: **cá nhân / hộ kinh doanh**. ⚠️ Cần xác minh Paddle chấp nhận seller cá nhân tại Việt Nam và phương thức payout trước Sprint 5; nếu không, chuyển Lemon Squeezy (đổi adapter). |
| D-21 | Phiên đầu: viết CLAUDE.md + docs, `git init`, scaffold React/Vite/TS/Tailwind, `supabase init` + migration lõi (schema, RLS, credit ledger, seed modules/plans). |

## Cập nhật
| ID | Quyết định |
|---|---|
| D-22 | Repo: `github.com/Donglak/Seller-Studio`. |
| D-23 | **Paddle triển khai sau** (thay đổi lịch D-06/D-20). Sprint 5 vẫn xây `PaymentAdapter` + provider `dev` (cấp gói thủ công ở local/test) để luồng subscription/credit chạy được; tích hợp Paddle thật khi chủ dự án sẵn sàng, trước launch. |

## Số liệu đo thực tế
| Ngày | Tác vụ | Model | Token vào / ra | Chi phí | Thời gian |
|---|---|---|---|---|---|
| 2026-11-30 | Research Lite ("homeschool nature journal", không dán dữ liệu) | claude-haiku-5-5 | 2,844 / 2,360 | $0.0015 | 16.5 s |

| 2026-11-30 | Research Deep (cùng keyword) | claude-sonnet-5-5 | 2,863 / 5,589 | $0.0616 | 45 s (47 s end-to-end) |
| 2026-11-30 | Research Lite, prompt **v2** ("wedding seating chart template") | claude-haiku-5-5 | 3,092 / 4,035 | $0.0023 | 23 s |
| 2026-12-01 | **Free Tool** (ẩn danh, Lite v2, "kindergarten sight word worksheets") | claude-haiku-5-5 | 3,094 / 3,594 | $0.0021 | 18.3 s (18.8 s end-to-end) |

Nhận xét:
- Lite: 1 credit ≈ $0.0015. Deep: 3 credit ≈ $0.062 (≈ $0.02/credit).
- Trường hợp xấu nhất (user dùng toàn bộ credit cho Deep): Research 60 credit = 20 Deep ≈ $1.23 AI/tháng ≈ **12% doanh thu $9.99**; Founding 150 credit = 50 Deep ≈ $3.08 ≈ 10.6% của $29. Cả hai dưới mục tiêu AI cost/revenue < 15%, nhưng Research sát ngưỡng → theo dõi ở Sprint 7, cân nhắc Deep = 4 credit nếu thực tế vượt.
- Chất lượng: không bịa số liệu, provenance đúng (không có dữ liệu → không có "verified"), ý tưởng cụ thể, có cảnh báo bản quyền/chính sách. Deep cho 8 ý tưởng, 6 phân khúc, 7 cụm keyword, checklist 9 bước.
- Lỗi nhỏ ở v1 (Lite): tiêu chí "competition" gắn "unavailable" nhưng vẫn có điểm 40 → sửa ở prompt v2.
- Lỗi phát hiện khi test UI Sprint 4: phần lớn keyword v1 dài 21–30 ký tự, vượt giới hạn tag Etsy (20) → prompt v2 thêm luật ≤ 20 ký tự, 8–13 keyword/ý tưởng.
- Free Tool: trần 300 lượt/ngày ⇒ tối đa ≈ $0.63/ngày (~$19/tháng) chi phí AI nếu bị dùng hết; thực tế phụ thuộc traffic. Xem trước có điểm 56.5, 2 ý tưởng cụ thể, cảnh báo bản quyền (Dolch/Fry), keyword ≤ 20 ký tự; không lộ dữ liệu bị khóa.
- **Prompt v2 đã kiểm chứng**: chỉ 1/47 keyword > 20 ký tự (21 ký tự); tiêu chí không có dữ liệu = 50 + "unavailable". Lite v2 tốn hơn v1 (~$0.0023, nhiều keyword hơn) — vẫn không đáng kể.

## Sprint 4
| ID | Quyết định |
|---|---|
| D-24 | Nút "Create this product" khi App 02 chưa ra mắt: ghi sự kiện `create_product_clicked` + tham gia waitlist Product Factory, không giả lập chức năng. |
| D-25 | Tag Etsy: giao diện chỉ copy keyword ≤ 20 ký tự (tối đa 13); keyword dài vẫn hiển thị (viền đứt) để người bán tự rút gọn. |
| D-26 | Thứ tự ý tưởng lưu bằng cột `product_ideas.position` (trước đây sắp theo `created_at` nên bị đảo sau khi cập nhật). |

## Sprint 5
| ID | Quyết định |
|---|---|
| D-27 | Chủ dự án đã có tài khoản Paddle (2026-12-01, chưa xác minh, chưa có sản phẩm). Sprint 5 làm **cả provider `dev` lẫn adapter Paddle chạy trên Sandbox**; Paddle Live vẫn để Sprint 8 sau khi tài khoản được duyệt. Webhook local nhận qua Cloudflare quick tunnel. |
| D-28 | Checkout Paddle: server tạo transaction (gắn `custom_data.user_id`) rồi client mở Paddle.js overlay theo `transactionId`. Bảng `billing_customers` (customer Paddle → user) làm đường dự phòng khi event không có `custom_data`. |
| D-29 | Credit cấp theo chu kỳ tháng bằng một hàm duy nhất `credit_grant_for_user()` (webhook + pg_cron mỗi giờ), key `period:<user>:<plan>:<đầu chu kỳ>`. Gói năm nhận 60 credit/tháng; Free nhận lại 3 credit/tháng từ ngày đăng ký; `past_due` không được cấp mới. Đổi gói giữa chu kỳ ⇒ reset theo gói mới. |
| D-30 | Mỗi user tối đa 1 subscription còn hiệu lực (trialing/active/past_due). Nâng/hạ gói trong app chưa làm (webhook đã xử lý đúng khi đổi gói). |
| D-31 | Price ID Paddle nằm trong secret `PADDLE_PRICE_IDS` (khác nhau giữa Sandbox/Live), không ghi vào migration. Cột `plans.provider_price_id` không dùng. |
| D-32 | Kiểm chứng Paddle Sandbox 2026-12-01: mua Research monthly + hủy qua cổng khách hàng (cancel_at_period_end), mua Founding Member bằng tài khoản thứ hai (150 credit). 26 webhook (gồm event không phải subscription, và `subscription.activated` đến trước `subscription.created`) đều xác minh chữ ký và xử lý đúng, 0 lỗi. Destination local đang nhận mọi event — chấp nhận được (lưu + bỏ qua); production chỉ cần `subscription.*` + `transaction.completed`. Paddle tự tính VAT theo nước người mua (VN: $9.99 + $1.11). |

## Sprint 6
| ID | Quyết định |
|---|---|
| D-33 | Free Tool chạy **đồng bộ** (~20 s, không dùng ai_jobs/Realtime vì khách chưa có tài khoản). Giới hạn: Turnstile + 1 lần/IP/24h (lượt lỗi không tính) + trần toàn hệ thống 300 lượt/24h (`FREE_TOOL_DAILY_CAP`). IP chỉ lưu dạng sha256(salt:ip). Báo cáo ẩn danh hết hạn sau 7 ngày, xóa sau 14 ngày nếu không ai nhận. |
| D-34 | Xem trước trước email gate: điểm + tóm tắt + 2 ý tưởng + số mục bị ẩn; cảnh báo trademark/chính sách luôn hiển thị (D-19). Báo cáo đầy đủ chỉ lưu server, gắn với claim token (lưu hash). |
| D-35 | Email gate dùng magic link của Supabase Auth (`signInWithOtp`, `emailRedirectTo=/claim?token=…`); claim chép báo cáo vào workspace, không trừ credit. Chỉ gửi email giao dịch, không newsletter (marketing email là R1.1). |
| D-36 | Welcome email gửi khi user đã xác minh vào app lần đầu (`send-welcome`, chống gửi trùng bằng `email_log`). `EmailProvider`: `resend` (production, cần domain đã xác minh — chờ D-11), `mailpit` (local), `console`. Turnstile local dùng test key công khai của Cloudflare; key thật trước launch. |
| D-37 | Gợi ý nâng cấp R1.0 theo luật đơn giản: Free còn ≤ 1 credit (dashboard), Deep bị khóa, thiếu credit — ghi `upgrade_prompt_viewed/clicked`. Upsell theo hành vi để R1.1. |

## Sprint 7
| ID | Quyết định |
|---|---|
| D-38 | Free Tool: xem trước hiện **1 ý tưởng đầy đủ**; các ý tưởng còn lại chỉ hiện **tên** (khóa) trong khối email gate kèm hook có số liệu ("N more product ideas are already written for this niche…", số keyword, checklist). Thay đổi D-34. |
| D-39 | Giữ giá credit **Lite = 1, Deep = 3** (D-13) theo số đo thực tế; theo dõi bằng `scripts/ai-cost-report.mjs`. ⚠️ Phát hiện sau khi chốt: gói **Research năm** ($79/năm, 60 credit/tháng) trường hợp xấu nhất = **20%** doanh thu thuần (> mục tiêu 15%); Research tháng 13.8%, Founding 11.5% — cần chủ dự án quyết định (xem Việc còn treo). |
| D-40 | Bảo mật (docs/SECURITY.md): thu hồi TRUNCATE/REFERENCES/TRIGGER và quyền ghi thừa của client, client chỉ ghi được 5 sự kiện UI, CORS theo `ALLOWED_ORIGINS`, chặn open redirect, security headers + CSP report-only cho Cloudflare Pages. Bất biến được kiểm bằng `security.test.sql`. |
| D-42 | Gói Research năm: **giữ nguyên** $79/năm, 60 credit/tháng cho beta dù trường hợp xấu nhất 20% (D-39). Chi phí tuyệt đối thấp (≤ ~$1.24/user/tháng); xem lại bằng `scripts/ai-cost-report.mjs` với số liệu thật sau beta. |
| D-41 | E2E: Playwright 3 smoke flow (funnel, research, billing dev) chạy trên local stack với `supabase/functions/e2e.env` (AI fake, thanh toán dev, Turnstile test) — chạy local (`npm run test:e2e`) và là job CI thứ 3. |

## Sprint 8
| ID | Quyết định |
|---|---|
| D-43 | PostHog chạy **không cookie** (`persistence: 'memory'`, không ghi IP) ⇒ không cần banner đồng ý cookie. Khách ẩn danh không được nhận diện lại giữa các lần ghé; user đăng nhập vẫn identify bằng user id. |
| D-44 | Trang pháp lý **bản nháp** `/terms`, `/privacy`, `/refunds` (Paddle cần khi duyệt website), nội dung trong `src/strings/legal.ts`, banner "Draft" bật bằng `LEGAL_DRAFT`. Thông tin pháp nhân + email hỗ trợ là placeholder trong `_shared/brand.ts`. **Cần luật sư rà soát trước launch.** Đề xuất refund: hoàn tiền 14 ngày cho lần thanh toán đầu; gia hạn hoàn trong 14 ngày nếu đã dùng ≤ 10 credit. |
| D-45 | Góp ý beta qua `submit_feedback()` (tối đa 10/ngày/user), bảng `feedback` chỉ service role đọc. |
| D-46 | Deploy: Cloudflare Pages (Git integration) cho frontend; workflow GitHub `deploy-supabase.yml` chạy tay (gõ "deploy", environment `production` có người duyệt) cho migration + Edge Functions; secret của function đặt bằng `supabase secrets set`, không lưu trong GitHub. `PAYMENT_PROVIDER=off` là công tắc tắt checkout khi có sự cố. Checklist: `docs/LAUNCH.md`. |
| D-47 | Landing page thiết kế lại theo hướng **"Signal Lab"** (thiết bị đo tín hiệu thị trường): hero nền xanh đêm `#0E1A3A` + lưới mảnh, cobalt `#3D5AFE` cho hành động, xanh ngọc `#22D3B6` chỉ dành cho điểm số; font Sora (tiêu đề) + Inter. Free Tool là thanh lệnh quét; kết quả là bảng đo (gauge + 6 thanh tiêu chí — phần xem trước nay có điểm và trọng số từng tiêu chí, không có phần giải thích). Thêm chip ví dụ, CTA dính đáy trên mobile, dải tin cậy (thông tin thật), báo cáo mẫu (gắn nhãn dữ liệu minh họa), bảng Free vs Full, FAQ. Không dùng testimonial/số liệu bịa. |

## Việc còn treo
- Luật sư rà soát trang pháp lý + chốt chính sách hoàn tiền (D-44).
- Tên thương hiệu thật + domain (D-11) — cũng chặn việc gửi email thật qua Resend (D-36).
- Xác minh tài khoản Paddle (cá nhân/hộ kinh doanh Việt Nam, payout) — tài khoản đã có, bước "Verify your account" chưa làm (D-20, D-27).
- Xem lại chi phí AI gói Research năm sau beta (D-42).
