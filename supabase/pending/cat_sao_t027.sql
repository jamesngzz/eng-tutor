-- CHƯA CHẠY. Phần cắt sao luyện web của gói T-027 (bản 1: 180, bản 2: 182), tách ra ngày 14/12 vì chị đang soạn luật sao mới.
-- Bản 1: kp_mastered 1, exam_set 1, exam_set_bonus 0.  Bản 2 (dưới đây):
update reward_rules set amount = 0 where app = 'anh6-hk1' and kind in ('kp_mastered', 'exam_set', 'exam_set_bonus', 'review');
