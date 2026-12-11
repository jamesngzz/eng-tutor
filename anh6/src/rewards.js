
/* ============ SAO & QUÀ QUA SERVER (mới) ============
   Khi mở bằng link: số sao, quà, đổi quà do database quyết định; máy em chỉ "xin".
   Không có link: các hàm bản cũ chạy nguyên như trước. */
function pendingClaims(){return SYNC.q.filter(x=>x.type==="claim");}
const CAPPED_KINDS=["kp_mastered","exam_set"];   // luật 160: chỉ thạo + bộ đề tính trần ngày; dò/CLC/nhớ lâu không
hook("ledger",function(o,a){
 const d=a[0];
 if(!SYNC.on||!SYNC.srv||d!==S)return o.apply(this,a);
 const st=SYNC.srv.stars,pend=pendingClaims();
 const ev=st.recent.filter(x=>x.kind!=="class_start").map(x=>({t:Date.parse(x.at),n:x.delta,why:x.reason,cap:false}))
   .concat(pend.map(c=>({t:c.t,n:c.n,why:c.why+" (đang chờ mạng)",cap:true})));
 const ps=pend.reduce((s,c)=>s+c.n,0);
 return{ev:ev.sort((x,y)=>y.t-x.t),earned:st.earned-st.start+ps,spent:st.held+st.spent,start:st.start,total:st.balance+ps};
});
hook("giveStars",function(o,a){
 if(!SYNC.on)return o.apply(this,a);
 const [n,why,key]=a;
 ensure();if(key&&S.starLog.some(e=>e.key===key))return;   // chống trùng theo key, như bản cũ
 const ev=evidenceFor(key,S,false);if(!ev)return o.apply(this,a);
 const cap=STAR_RULES.dailyCap,used=(SYNC.srv.stars.today_practice||0)+pendingClaims().filter(c=>CAPPED_KINDS.includes(c.kind)).reduce((s,c)=>s+c.n,0);
 const got=n<0?n:CAPPED_KINDS.includes(ev.claim)?Math.max(0,Math.min(n,cap-used)):n;   // luật 180: bộ làm vội có thể âm, không tính trần
 S.starLog.push({t:now(),n,why,key});save();
 emit(ev.kind,ev.p,"ev:"+key);if(SYNC.evEmitted)SYNC.evEmitted.add(ev.kind);
 claimQ(ev.claim,key,"ev:"+key,got,why);
 if(got<0)toast(`⚠️ <b>${got} ★</b> · ${esc(why)}`,5000);else if(got>0)starToast(got,why);else if(n>0)toast("Hôm nay em đã đủ "+STAR_RULES.dailyCap+" sao luyện tập. Ôn lại mục đến hạn vẫn được sao, còn luyện mới thì mai làm tiếp nhé!",4000);
});
async function giftCall(fn,args){
 try{const r=await rpc(fn,Object.assign({p_token:SYNC.token},args));await refreshSrv();return r;}
 catch(e){alert(errVI(e));if(e.code==="insufficient_stars"||e.code==="gift_not_found"||e.code==="not_pending")refreshSrv().then(()=>giftsPage(),()=>{});return null;}
}
hook("redeem",async function(o,a){
 if(!SYNC.on)return o.apply(this,a);
 const id=a[0],g=allGifts().find(x=>x.id===id);if(!g||g.stars==null||stars()<g.stars)return;
 if(!confirm(`Đổi ★ ${g.stars} lấy "${g.name}"? Chị sẽ trao quà trên lớp.`))return;
 if(!await giftCall("anh_request_redeem",{p_gift_id:id}))return;
 document.querySelectorAll(".sheet").forEach(x=>x.remove());
 toast(`🎁 Đã gửi yêu cầu đổi "${esc(g.name)}". Chị Trúc sẽ trao quà trên lớp.`,3800);giftsPage();
});
hook("cancelRedeem",async function(o,a){
 if(!SYNC.on)return o.apply(this,a);
 ensure();const r=S.redeem[a[0]];
 if(r&&r.status==="cho"&&confirm("Huỷ yêu cầu này và nhận lại sao?")){if(await giftCall("anh_cancel_redeem",{p_id:r.id}))giftsPage();}
});
hook("saveGift",async function(o,a){
 if(!SYNC.on)return o.apply(this,a);
 const link=($("#gl1").value||"").trim(),price=parseInt(($("#gl3").value||"").replace(/\D/g,""),10);
 let name=($("#gl2").value||"").trim()||nameFromLink(link);
 if(!(price>0))return alert("Em điền giá món quà nhé (chỉ ghi số, ví dụ 85000).");
 if(link&&!/^https:\/\//i.test(link))return alert("Link cần bắt đầu bằng https://");
 if(!name)name="Quà em chọn";
 const g=await giftCall("anh_add_gift",{p_name:name,p_url:link||null,p_price_vnd:price});if(!g)return;
 document.querySelectorAll(".sheet").forEach(x=>x.remove());toast(`🎁 Đã thêm "${esc(g.name)}" · ★ ${g.stars}`);giftsPage();
});
hook("delGift",async function(o,a){
 if(!SYNC.on)return o.apply(this,a);
 if(!confirm("Xoá món quà này?"))return;
 if(await giftCall("anh_delete_gift",{p_gift_id:a[0]}))null;
 document.querySelectorAll(".sheet").forEach(x=>x.remove());giftsPage();
});
