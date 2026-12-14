"""Bộ dò câu lặp (10/12) — dùng chung cho test_dedup.py và khi soát tay.

Hai câu bị coi là lặp nếu em sẽ thấy là cùng một câu / cùng một bài:
- đoạn văn gần trùng (Jaccard từ ≥ PAS_J) mà cả hai còn câu hiện;
- câu chỉ có lệnh chung (phát âm, trọng âm, khác nhóm, sắp xếp…): so bộ lựa chọn / bộ thẻ (≥ 3/4 từ trùng);
- câu có nội dung riêng: so câu (bỏ lệnh tiếng Việt, hoa/thường, dấu câu, gạch chân) — Jaccard ≥ BODY_J;
- cùng hỏi một điểm với cùng từ đích: "Viết dạng so sánh hơn" mỗi tính từ ≤ 1 câu; hỏi nghĩa/gần nghĩa/trái nghĩa cùng một từ;
- biển báo cùng chữ trên biển.
Không xét cặp hai câu luyện kiến thức (kind:"kp") với nhau (bài dò cần đủ câu mỗi mục)."""
import itertools
import re

PAS_J = 0.5
BODY_J = 0.7
OPT_SHARE = 3
VN = re.compile(r"[ạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹđơưăâêô]", re.I)
BARE = "Viết dạng so sánh hơn của tính từ: "
CTX = "Viết dạng so sánh hơn của tính từ trong ngoặc"

# Cặp bộ dò bắt nhưng đã đọc tay: KHÔNG phải lặp (khác điểm hỏi / khác câu).
NOT_DUP = {
    ("COMP2-01", "W_RW-61"): "cùng khung 'Living in a city … than living in the countryside' nhưng khác tính từ, khác điểm hỏi (convenient → more convenient / viết lại đảo vế noisier → quieter)",
    ("G_PS-25", "G_PS-33"): "Do you speak English? / Do you like this film? — khác câu, chỉ giống khung câu hỏi",
    ("SIGN-09", "SIGN-18"): "biển cấm rẽ trái / biển cấm rẽ trái và phải — khác biển",
}


def norm(s):
    s = str(s).lower().replace("’", "'")
    s = re.sub(r"\{[A-D]\|", "", s)
    s = re.sub(r"[\[\]{}]", "", s).replace("_", " ")
    s = re.sub(r"[^\w' ]+", " ", s).replace("'", "")
    return re.sub(r"\s+", " ", s).strip()


def toks(s):
    return set(norm(s).split())


def jac(a, b):
    return len(a & b) / max(1, len(a | b))


def body(it):
    if it.get("sign"):
        return it["sign"]
    if it["t"] == "err":
        return it["sent"]
    if it.get("pas") and it["q"].startswith("Chỗ trống"):
        return ""
    lines = it["q"].split("\n")
    if VN.search(lines[0]):
        lines[0] = lines[0].split(":", 1)[1] if ":" in lines[0] else ""
    return "\n".join(lines).strip()


def opt_words(it):
    xs = it.get("opts") or it.get("tiles") or []
    return [norm(x) for x in xs]


def target(it):
    """(loại, từ đích) cho câu hỏi một điểm với một từ: so sánh hơn, nghĩa của từ."""
    q = it["q"]
    if q.startswith(BARE):
        return ("comp", norm(q[len(BARE):]))
    if q.startswith(CTX):
        m = re.search(r"\((\w+)\)", q)
        return ("comp", m.group(1).lower()) if m else None
    m = re.match(r"Chọn nghĩa đúng của (?:từ/cụm từ|cụm động từ): (.*)", q)
    if m:
        return ("mean", norm(m.group(1)))
    if "NGHĨA" in q:
        w = re.findall(r"\[([^\]]+)\]", q)
        if w:
            return ("syn" if "GẦN" in q else "ant", norm(w[0]))
    return None


def find_dups(items, passages):
    """items: các câu còn hiện. Trả về danh sách (mã 1, mã 2, lý do)."""
    out = []
    # câu Nghe (14/12): "đoạn văn" chỉ là lệnh chung của đề ("Listen and choose True or False.") — bài nghe khác nhau ở file
    # âm thanh, không ở lệnh; trùng bài nghe kiểm ở test_listen.py (mỗi file âm thanh một đề nguồn)
    used_pas = sorted({it["pas"] for it in items if it.get("pas") and not it.get("audio")})
    pt = {k: toks(passages[k]) for k in used_pas}
    for a, b in itertools.combinations(used_pas, 2):
        if jac(pt[a], pt[b]) >= PAS_J:
            out.append((a, b, "đoạn văn gần trùng"))
    B = {it["id"]: toks(body(it)) for it in items}
    O = {it["id"]: opt_words(it) for it in items}
    T = {it["id"]: target(it) for it in items}
    seen_t = {}
    for it in items:
        t = T[it["id"]]
        if t:
            if t in seen_t:
                out.append((seen_t[t], it["id"], f"cùng hỏi {t[0]} của '{t[1]}'"))
            else:
                seen_t[t] = it["id"]
    for x, y in itertools.combinations(items, 2):
        if x.get("kind") and y.get("kind"):
            continue
        if x.get("pas") and y.get("pas"):
            continue  # câu đọc: xét ở mức đoạn văn
        pair = (x["id"], y["id"])
        if pair in NOT_DUP or pair[::-1] in NOT_DUP:
            continue
        bx, by = B[x["id"]], B[y["id"]]
        if bx and by:
            if len(bx) >= 3 and len(by) >= 3 and jac(bx, by) >= BODY_J:
                out.append((x["id"], y["id"], "cùng câu"))
        elif not bx and not by and x["t"] == y["t"]:
            ox, oy = O[x["id"]], O[y["id"]]
            if len(ox) >= 4 and len(oy) >= 4 and x["t"] == "mcq" and len(set(ox) & set(oy)) >= OPT_SHARE:
                out.append((x["id"], y["id"], "cùng bộ lựa chọn"))
            elif x["t"] == "ord" and jac(set(" ".join(ox).split()), set(" ".join(oy).split())) >= 0.8:
                out.append((x["id"], y["id"], "cùng bộ thẻ từ"))
    return out


def bare_comp(items):
    return [it for it in items if it["q"].startswith(BARE)]


def comp_form(it):
    return norm(it["ans"][0] if isinstance(it["ans"], list) else it["ans"])


def bare_covered(bare, items):
    """Câu trơ trọi 'so sánh hơn của X' mà X đã được hỏi trong câu có ngữ cảnh (chỗ trống có đáp án đúng dạng so sánh của X,
    có gợi ý (X) hoặc lựa chọn chứa X; không tính câu đọc điền từ) → trả về mã câu có ngữ cảnh đó."""
    adj = norm(bare["q"][len(BARE):])
    form = comp_form(bare)
    for it in items:
        if it is bare or it["q"].startswith(BARE):
            continue
        ans = it.get("fix") if it["t"] == "err" else it["ans"]
        ans = [ans] if isinstance(ans, str) else ans
        if not ans or norm(ans[0]) != form:
            continue
        cue = re.search(r"\(" + re.escape(adj) + r"\)", it["q"], re.I)
        opt = not it.get("pas") and any(adj in norm(o).split() for o in it.get("opts", []))
        if cue or opt:
            return it["id"]
    return None
