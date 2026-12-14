/* ============ GAMIFICATION: sao, quà, điểm dự đoán, sổ kiến thức, sổ từ ============
   Chị chỉnh các con số ở đây. Sao tính lại từ lịch sử bài làm, nên đổi luật thì sao tự tính lại. */
let STAR_VND=4000;                         // 1 sao = 4.000đ; bản 3: bản em lấy theo app_settings.star_vnd (v3.js)
// Luật 160 (07/12 tối): thạo trong phiên +1; nhớ lâu (ôn đúng khi đến hạn) +2, không tính trần; quên khi ôn −2 (server ghi);
// bộ đề chỉ tính câu mới (chưa làm trong 3 ngày) và không làm vội. Server là nơi quyết định, số ở đây chỉ để hiện chữ.
const STAR_RULES={diag:5,clc:5,kpMastered:1,examSet:2,examSetBonus:1,review:2,lapse:2,dailyCap:15};
