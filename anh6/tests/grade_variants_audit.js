()=>{
 const R={};const add=(k,id,v,a)=>{(R[k]=R[k]||[]).push(id+" | gõ: "+v+" | đáp án: "+a);};
 const txt=Object.values(BYID).filter(i=>i.t==="txt");
 const BR=[["colour","color"],["neighbour","neighbor"],["favourite","favorite"],["centre","center"],["theatre","theater"],["travelling","traveling"],["programme","program"],["grey","gray"],["metre","meter"],["litre","liter"],["realise","realize"],["organise","organize"],["behaviour","behavior"],["cancelled","canceled"],["jewellery","jewelry"]];
 const NUM=[["two","2"],["three","3"],["four","4"],["five","5"],["six","6"],["ten","10"],["twenty","20"]];
 const CON=[["do not","don't"],["does not","doesn't"],["is not","isn't"],["are not","aren't"],["will not","won't"],["cannot","can't"],["must not","mustn't"],["should not","shouldn't"],["I am","I'm"],["it is","it's"],["they are","they're"],["we are","we're"],["you are","you're"],["there is","there's"],["have not","haven't"],["has not","hasn't"],["did not","didn't"]];
 for(const it of txt){
  const a=it.ans[0];
  // 1. tách nhiều chỗ trống bằng phẩy / khoảng trắng
  if(a.includes("/")){for(const v of [a.replace(/\s*\/\s*/g,", "),a.replace(/\s*\/\s*/g," ")])if(!grade(it,v).ok)add("nhieu_cho_trong_khong_dung_dau_gach",it.id,v,a);}
  // 2. Anh-Mỹ
  for(const [b,m] of BR){const re=new RegExp("\\b"+b,"i");if(re.test(a)){const v=a.replace(re,m);if(!grade(it,v).ok)add("chinh_ta_my",it.id,v,a);}}
  // 3. số
  for(const [w,d] of NUM){const re=new RegExp("\\b"+w+"\\b","i");if(re.test(a)){const v=a.replace(re,d);if(!grade(it,v).ok)add("so_bang_chu_so",it.id,v,a);}
   const re2=new RegExp("\\b"+d+"\\b");if(re2.test(a)){const v=a.replace(re2,w);if(!grade(it,v).ok)add("so_bang_chu_so",it.id,v,a);}}
  // 4. viết tắt hai chiều
  for(const [f,c] of CON){const rf=new RegExp("\\b"+f+"\\b","i"),rc=new RegExp("\\b"+c.replace("'","['’]")+"\\b","i");
   if(rf.test(a)){const v=a.replace(rf,c);if(!grade(it,v).ok)add("viet_tat",it.id,v,a);}
   if(rc.test(a)){const v=a.replace(rc,f);if(!grade(it,v).ok)add("viet_tat",it.id,v,a);}}
  // 5. chép thêm ngữ cảnh quanh chỗ trống (1 từ trước / 1 từ sau)
  const q=(it.q.split("\n")[0]).replace(/^.*?:\s/,"");
  if(q.includes("____")&&!a.includes("/")&&!it.pre){
   const [b,af]=q.split("____");const bw=b.replace(/\(.*?\)/g,"").trim().split(/\s+/).filter(Boolean),aw=af.replace(/\(.*?\)/g,"").trim().split(/\s+/).filter(Boolean);
   const after=aw[0]?aw[0].replace(/[.,!?]$/,""):"";const before=bw.length?bw[bw.length-1]:"";
   if(after&&!grade(it,a+" "+after).ok)add("chep_them_tu_sau",it.id,a+" "+after,a);
   if(before&&/^[A-Za-z']+$/.test(before)&&!grade(it,before+" "+a).ok)add("chep_them_tu_truoc",it.id,before+" "+a,a);
   // 6. viết cả câu
   const full=(b+a+af).replace(/\(.*?\)/g,"").replace(/\s+/g," ").trim();
   if(!grade(it,full).ok)add("viet_ca_cau",it.id,full,a);
  }
  // 7. dấu nháy ngược / gõ thừa khoảng
  if(a.includes("'")){const v=a.replace(/'/g,"’");if(!grade(it,v).ok)add("dau_nhay_cong",it.id,v,a);}
  if(!grade(it,"  "+a.toUpperCase()+"  ").ok)add("hoa_khoang_trang",it.id,a.toUpperCase(),a);
 }
 const out={};for(const k in R)out[k]={n:R[k].length,kp:R[k].filter(x=>BYID[x.split(" | ")[0]].kind==="kp").length,ex:R[k].slice(0,6)};
 return{txt:txt.length,out};
}
