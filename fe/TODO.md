# TODO - Đấu Hạng (Ranked Mode)

## Phase 1: Thiết kế & chuẩn bị BE
- [ ] Xác nhận “điểm chạm” EXP Ranked: +EXP từ practice mini-game `/games/complete` và SRS review (đã chốt phương án 2).
- [ ] Tạo module BE mới `ranked/` (entities: ranked_bots, ranked_weekly_entries, ranked_sessions).
- [ ] Tạo `ranked.controller.ts` + `ranked.service.ts` cho API:
  - [ ] GET `/ranked/me`
  - [ ] GET `/ranked/weekly`
- [ ] Tạo cron scheduler:
  - [ ] Interval: bot auto-increase tuần hiện tại
  - [ ] Weekly reset: reset exp tuần của user và 10 bot + rebuild leaderboard

## Phase 2: Chèn “điểm chạm” cộng EXP (không sửa công thức cũ)
- [ ] Tạo phương thức trong `ranked.service.ts`: `awardExp({ userId, sourceType, sourceId, exp })`
- [ ] Cắm 1 call duy nhất sau khi user hoàn thành game SRS/practice:
  - [ ] `GamesService.completeGame()` → call awardExp với sourceType `practice`
  - [ ] `VocabulariesService.submitSrsReview()` → call awardExp với sourceType `srs`
  - [ ] `VocabulariesService.submitEarlyReview()` → call awardExp với sourceType `srs_early`
- [ ] Chống cộng lặp: dùng `ranked_sessions` với unique(weekKey, sourceType, sourceId)

## Phase 3: FE Ranked UI & routing
- [ ] Tạo route/page `src/pages/RankedMode.jsx` (dark mode).
- [ ] Tạo `src/services/rankedApi.js` (fetch `/ranked/me`, `/ranked/weekly`).
- [ ] Hiển thị:
  - [ ] Rank tier (FC Mobile)
  - [ ] Sub rank III/II/I
  - [ ] Weekly top list
- [ ] Thêm menu item “Đấu Hạng” thông qua điểm chạm UI (cần đụng Sidebar/Navbar tối thiểu).

## Phase 4: Test & chạy
- [ ] Migrate DB (synchronize hoặc migration tùy cấu hình).
- [ ] Chạy `npm run start:dev` ở BE và `npm run dev` ở FE.
- [ ] Kiểm tra flow:
  - [ ] Hoàn thành game → EXP Ranked tăng
  - [ ] Hoàn thành SRS → EXP Ranked tăng
  - [ ] Weekly leaderboard reset đúng cuối tuần

