"""e2e đề thi thử có giờ (M2_CONTRACT §3–5) trên Supabase local (migration 187) + build/local/index.html, em E2E mới (không dùng chung A6-99):
bắt đầu → server ghi giờ; làm 36/40 câu, giả "đã làm 40 phút" bằng cách lùi giờ server của event mock_start; nộp → answer mode mock,
mock_submit, sao chờ 5 (chưa có rương); đề thứ hai nộp ngay → không sao (rush); điểm dự đoán + view trang chị.
Chờ bằng vòng lặp Python (CSP chặn eval nên không dùng wait_for_function với chuỗi phức tạp)."""
import pytest

from test_online import site, browser, page, chi, db, login  # noqa: F401  (fixture dùng chung)
from test_v4_online import poll, sync_now

SETUP = """()=>{S.onboarded=true;S.rulesAck=4;const res={};activeKPs().forEach(k=>res[k]={probes:[],status:'VUNG'});
 S.kd={queue:[],pos:0,res,used:{},cur:null,done:true,started:0,mainAt:1};save();home();}"""
# trả lời k câu đầu đúng (câu còn lại bỏ trống)
FILL = """(k)=>{MK.items.slice(0,k).forEach(id=>{const it=BYID[id];MK.ans[id]=it.t==='mcq'||it.t==='err'?it.ans:it.ans[0];});mkSave();mkShow();}"""


@pytest.fixture
def need187():
    try:
        db("select 1")
    except Exception:
        pytest.skip("Supabase local chưa chạy")
    if not db("select 1 from pg_proc where proname='anh_mock_start'"):
        pytest.skip("migration 187 chưa chạy ở local")


def start(pg):
    pg.evaluate("mockIntro()")
    pg.click("#mkStart")
    poll(pg, "!!document.getElementById('mkQ')")
    return pg.evaluate("MK.mock_id")


def test_de_thi_thu_sao_cho_rush_va_trang_chi(page, site, chi, need187):
    code, pw = chi.new_student()
    pg = page()
    login(pg, site, code, pw)
    pg.evaluate(SETUP)
    poll(pg, "!!document.getElementById('mockCard')")
    assert "hôm nay đã làm 0/2 đề" in pg.inner_text("#mockCard")
    assert "Điểm tạm tính" in pg.inner_text("#predCard")   # home2: chưa có đề thi thử → điểm tạm tính từ bài dò + bộ đề

    # ---- đề 1: server ghi giờ bắt đầu; gọi lại cùng mã không đặt lại giờ ----
    mid = start(pg)
    # 189: đề mở đầu bằng phần Nghe, có trình phát (tối đa 2 lượt), file âm thanh tải được qua HTTP
    assert pg.evaluate("BYID[MK.items[0]].s") == "LISTEN" and pg.locator("#mkQ .lp").count() == 1
    assert "còn 2 lượt nghe" in pg.inner_text("#mkQ .lp")
    pg.click("#mkQ .lp-play")
    poll(pg, "Object.values(LP.plays).some(n=>n>=1)")
    row = db("select ts, received_at, jsonb_array_length(payload->'items'), payload->>'minutes' from events where student_code=%s and cid=%s and kind='mock_start'", code, mid)
    assert row and row[0][0] == row[0][1] and row[0][2] == pg.evaluate("MK.items.length") and row[0][3] == "60"
    n = row[0][2]
    again = pg.evaluate("(m)=>rpc('anh_mock_start',{p_token:SYNC.token,p_mock:{mock_id:m,items:['X']}})", mid)
    assert again["again"] is True and len(again["items"]) == n, "gọi lại cùng mã đề: trả bản cũ, không đặt lại giờ"
    # em làm 40 phút (giả: lùi giờ server lúc bắt đầu)
    db("update events set ts = ts - interval '40 minutes', received_at = received_at - interval '40 minutes' where student_code=%s and cid=%s", code, mid)
    k = int(n * 0.9)
    pg.evaluate(FILL, k)
    assert pg.locator(".lp").count() == 0 or pg.evaluate("BYID[MK.items[MK.i]].s") == "LISTEN"
    assert pg.locator("#fb").count() == 0
    pg.click("#mkSubmitBtn"); pg.click("#mkConfirm")
    assert "Kết quả đề thi thử" in pg.inner_text("#app")
    sync_now(pg)
    poll(pg, "/chờ: xong nhiệm vụ/.test((document.getElementById('mkStar')||{}).innerText||'')")
    ans = db("select count(*), count(*) filter (where (payload->>'blank')::boolean), count(*) filter (where (payload->>'ok')::boolean) "
             "from events where student_code=%s and kind='answer' and payload->>'mode'='mock' and payload->>'mock_id'=%s", code, mid)[0]
    assert ans == (n, n - k, k)
    assert db("select payload->>'answered' from events where student_code=%s and cid=%s and kind='mock_submit'", code, "ev:" + mid)[0][0] == str(k)
    plays = db("select payload->'plays' from events where student_code=%s and cid=%s", code, "ev:" + mid)[0][0]
    assert list(plays.values()) == [1], plays
    assert db("select count(*) from events where student_code=%s and kind='audio_play' and payload->>'ctx'='mock'", code)[0][0] == 1
    assert db("select delta, requested, pending from star_ledger where student_code=%s and reason_key=%s", code, mid)[0] == (0, 5, True)

    # ---- đề 2: nộp ngay (chưa dùng nửa thời gian) → không sao ----
    pg.evaluate("home()")
    mid2 = start(pg)
    assert mid2 != mid
    pg.evaluate(FILL, n)
    pg.click("#mkSubmitBtn"); pg.click("#mkConfirm")
    sync_now(pg)
    poll(pg, "/sớm quá/.test((document.getElementById('mkStar')||{}).innerText||'')")
    assert not db("select 1 from star_ledger where student_code=%s and reason_key=%s", code, mid2)

    # ---- trang chủ: điểm dự đoán = trung bình 2 đề; anh_mocks của server ----
    pg.evaluate("MKS.at=0;home()")
    poll(pg, "MKS.data&&MKS.data.mocks&&MKS.data.mocks.filter(m=>m.submitted_at).length===2")
    pg.evaluate("home()")
    assert "Dựa trên 2 đề" in pg.inner_text("#predCard")
    assert pg.locator("#weakCard").count() == 1 and "Để lên 9 điểm" not in pg.inner_text("#app")
    card = pg.inner_text("#mockCard")
    assert pg.evaluate("mkStartedToday()") == 2 and pg.evaluate("mkTodayCount()") == 1
    assert "Sao chờ hôm nay: +5" in pg.inner_text("#mockPend"), card
    # 190: đủ 2 đề hôm nay → không còn nút làm đề; server cũng chặn đề thứ 3
    assert "đã làm đủ 2 đề thi thử" in card and pg.locator("#mockBtn").count() == 0

    # ---- trang chị: view đề thi thử ----
    rows = chi.get(f"v_anh_mocks_chi?student_code=eq.{code}&select=mock_id,n,answered,stars,pending,score&order=started_at")
    assert [r["mock_id"] for r in rows] == [mid, mid2]
    assert rows[0]["answered"] == k and rows[0]["pending"] is True and rows[1]["stars"] is None
