/* ============ Gắn thêm câu dạng đề vào mục kiến thức + unit còn thiếu (10/12) ============
   Chị: kho Luyện kiến thức chỉ 6–11 câu/mục nên em làm vài câu là hết. Câu dạng đề (nhập 09/12) hỏi đúng điểm
   của một mục thì được dùng thêm khi luyện mục đó. Câu giữ nguyên mã và vẫn nằm ở dạng đề của nó;
   lịch sử chống lặp tính theo mã câu nên một câu làm ở chế độ này thì chế độ kia cũng không ra lại trong 3 ngày.
   Không dùng cho bài dò (bài dò chỉ lấy câu kind:"kp"). Gắn tay (ngữ pháp) + theo luật (PRON→PODD/PRS, STRESS 2 âm tiết→STR). */
const KP_EXTRA={
 V3:["G_PS-01", "G_PS-07", "G_PS-11", "G_PS-14", "G_PS-23", "G_PS-29", "G_PS-31", "ERR-47"],
 DO:["G_PS-02", "G_PS-04", "G_PS-08", "G_PS-12", "G_PS-15", "G_PS-18", "G_PS-22", "G_PS-24", "G_PS-25", "G_PS-26", "G_PS-28", "G_PS-33", "ERR-08"],
 BE:["G_PS-05", "G_PS-10", "G_PS-13"],
 ADV:["G_PS-03", "G_PS-20", "G_PS-34", "G_PS-35", "G_PS-36", "G_PS-38", "ERR-01"],
 FREQ:["W_RW-57"],
 SVA:["G_PS-06", "ERR-39", "ERR-50"],
 PCF:["G_PC-01", "G_PC-02", "G_PC-03", "G_PC-08", "G_PC-10", "G_PC-11", "G_PC-12", "G_PC-13", "G_PC-14", "G_PC-17", "G_PC-18", "G_PC-20", "G_PC-21", "G_PC-22", "G_PC-24", "G_PC-25", "G_PC-26", "G_PC-27", "W_RW-66", "W_RW-68", "ERR-04", "ERR-45"],
 ING:["G_PC-06", "G_PC-07", "G_PC-09", "G_PC-15", "G_PC-16", "G_PC-19"],
 PSPC:["G_PS-17", "G_PC-04"],
 THERE:["G_THERE-01", "G_THERE-02", "G_THERE-03", "G_THERE-04", "G_THERE-05", "G_THERE-06", "G_THERE-07", "G_THERE-08", "W_RW-04", "W_RW-40", "W_RW-46", "W_RW-58", "W_RW-59", "W_RW-62", "W_RW-65", "W_RW-67", "W_RW-91", "ERR-28"],
 PREP1:["G_PREP-02", "G_PREP-03", "G_PREP-04", "G_PREP-05", "W_RW-38", "W_RW-64", "W_RW-72", "W_RW-77", "W_RW-90", "W_RW-100"],
 PREP2:["G_PREP-01", "G_PREP-06", "G_PREP-07", "G_PREP-08", "G_PREP-09", "G_PREP-12", "ERR-11", "ERR-42"],
 COMP1:["G_COMP-03", "G_COMP-04", "G_COMP-06", "G_COMP-08", "G_COMP-09", "G_COMP-23", "G_COMP-35", "G_COMP-36", "G_COMP-43", "G_COMP-44", "G_COMP-47", "G_COMP-52", "G_COMP-56", "G_COMP-57", "G_COMP-59", "G_COMP-72", "G_COMP-74", "G_COMP-75", "G_COMP-79", "G_COMP-80", "G_COMP-83", "G_COMP-86", "G_COMP-87", "G_COMP-89", "G_COMP-90", "G_COMP-98", "G_COMP-104", "G_COMP-105", "G_COMP-109", "G_COMP-116", "G_COMP-121", "G_COMP-125", "G_COMP-127", "G_COMP-128", "G_COMP-129", "G_COMP-130", "G_COMP-131", "G_COMP-134", "G_COMP-135", "ERR-14", "ERR-15", "ERR-16", "ERR-19", "ERR-21"],
 COMP2:["G_COMP-05", "G_COMP-13", "G_COMP-14", "G_COMP-16", "G_COMP-22", "G_COMP-30", "G_COMP-38", "G_COMP-42", "G_COMP-46", "G_COMP-48", "G_COMP-49", "G_COMP-54", "G_COMP-55", "G_COMP-58", "G_COMP-61", "G_COMP-73", "G_COMP-76", "G_COMP-77", "G_COMP-82", "G_COMP-85", "G_COMP-88", "G_COMP-100", "G_COMP-101", "G_COMP-108", "G_COMP-110", "G_COMP-111", "G_COMP-114", "G_COMP-115", "G_COMP-117", "G_COMP-118", "G_COMP-120", "G_COMP-122", "G_COMP-123", "G_COMP-126", "G_COMP-132", "G_COMP-136", "ERR-17", "ERR-18", "ERR-20", "ERR-22"],
 DIR1:["W_RW-49"],
 DIR2:["W_RW-51"],
 PLUR2:["G_QTY-33"],
 AAS:["G_QTY-05", "G_QTY-18", "G_QTY-20", "G_QTY-23", "G_QTY-24", "G_QTY-25", "G_QTY-27", "G_QTY-28", "G_QTY-30", "G_QTY-32"],
 HOW:["G_QTY-08", "G_QTY-09", "G_QTY-10", "G_QTY-11", "G_QTY-14", "G_QTY-16", "G_QTY-36", "ERR-40"],
 SOME:["G_QTY-03", "G_QTY-06", "G_QTY-12", "G_QTY-17", "G_QTY-26", "G_QTY-29", "G_QTY-31", "G_QTY-38", "ERR-02", "ERR-34"],
 MUST:["G_MOD-11", "G_MOD-13", "G_MOD-15", "G_MOD-19", "G_MOD-22", "G_MOD-23", "G_MOD-24", "G_MOD-25", "G_MOD-26", "G_MOD-27", "G_MOD-28", "G_MOD-29", "G_MOD-30", "G_MOD-31", "G_MOD-32", "G_MOD-33", "G_MOD-34", "G_MOD-35", "W_RW-02", "W_RW-41", "W_RW-55", "W_RW-71", "W_RW-80", "W_RW-97", "W_RW-99", "W_RW-104"],
 SHOULD:["G_MOD-03", "G_MOD-09", "G_MOD-14", "G_MOD-16", "G_MOD-17", "G_MOD-20", "G_MOD-21", "G_MOD-36", "W_RW-01", "W_RW-05", "W_RW-37", "W_RW-44", "W_RW-48", "W_RW-52", "W_RW-60", "W_RW-82", "W_RW-86", "W_RW-88", "ERR-35", "ERR-36"],
 MODV:["G_MOD-07", "G_MOD-08", "G_MOD-10", "G_MOD-12", "G_MOD-18", "G_MOD-37", "ERR-41"],
 WILL:["G_WILL-01", "G_WILL-02", "G_WILL-03", "G_WILL-04", "G_WILL-05", "G_WILL-06"],
 ADJ:["WF-02", "WF-04", "WF-14", "WF-29", "ERR-10"],
 PRS:["PRON-03", "PRON-04", "PRON-05", "PRON-10", "PRON-17", "PRON-18", "PRON-19", "PRON-29", "PRON-33", "PRON-42", "PRON-46", "PRON-53", "PRON-58", "PRON-67", "PRON-78", "PRON-79", "PRON-83", "PRON-92", "PRON-94"],
 PODD:["PRON-01", "PRON-02", "PRON-06", "PRON-07", "PRON-08", "PRON-09", "PRON-11", "PRON-12", "PRON-13", "PRON-14", "PRON-15", "PRON-16", "PRON-20", "PRON-21", "PRON-22", "PRON-23", "PRON-24", "PRON-25", "PRON-26", "PRON-27", "PRON-28", "PRON-30", "PRON-31", "PRON-32", "PRON-34", "PRON-35", "PRON-36", "PRON-37", "PRON-38", "PRON-39", "PRON-40", "PRON-43", "PRON-44", "PRON-45", "PRON-47", "PRON-48", "PRON-50", "PRON-51", "PRON-52", "PRON-54", "PRON-55", "PRON-56", "PRON-57", "PRON-59", "PRON-60", "PRON-61", "PRON-62", "PRON-63", "PRON-64", "PRON-65", "PRON-66", "PRON-68", "PRON-69", "PRON-70", "PRON-71", "PRON-72", "PRON-73", "PRON-74", "PRON-75", "PRON-76", "PRON-77", "PRON-80", "PRON-81", "PRON-82", "PRON-84", "PRON-85", "PRON-87", "PRON-89", "PRON-90", "PRON-91", "PRON-93"],
 STR:["STRESS-02", "STRESS-03", "STRESS-04", "STRESS-06", "STRESS-07", "STRESS-08", "STRESS-09", "STRESS-11", "STRESS-13", "STRESS-17", "STRESS-18", "STRESS-24", "STRESS-27", "STRESS-28", "STRESS-32", "STRESS-34", "STRESS-35", "STRESS-42", "STRESS-43", "STRESS-45"],
 SUP:["G_COMP-95", "G_COMP-119", "ERR-23", "ERR-32"],
 LESS:["G_COMP-97", "G_COMP-103"],
 INT:["G_COMP-91"],
 WF4:["WF-05", "WF-12", "WF-18", "WF-19", "WF-20", "WF-21", "WF-23", "WF-24", "WF-25", "WF-26", "WF-28", "WF-32"],
 DBL:["W_RW-22", "W_RW-26", "W_RW-29"],
 RWC:["W_RW-03", "W_RW-08", "W_RW-09", "W_RW-10", "W_RW-11", "W_RW-12", "W_RW-13", "W_RW-14", "W_RW-15", "W_RW-16", "W_RW-19", "W_RW-20", "W_RW-21", "W_RW-23", "W_RW-25", "W_RW-27", "W_RW-30", "W_RW-39", "W_RW-42", "W_RW-50", "W_RW-56", "W_RW-61", "W_RW-69", "W_RW-70", "W_RW-78", "W_RW-79", "W_RW-81", "W_RW-83", "W_RW-84", "W_RW-87", "W_RW-93", "W_RW-98", "W_RW-101", "W_RW-102", "W_RW-105"],
 CONJ:["W_RW-31", "W_RW-32", "W_RW-33", "W_RW-35", "W_RW-63"],
};
/* Unit cho câu mới nguồn không ghi unit (để hạn mức Unit 4 trong bộ đề tính đúng). Gắn theo chủ điểm Global Success 6. */
const UNIT_EXTRA={"G_PS-11":1,"G_PS-16":1,"G_PS-17":1,"G_PS-18":1,"G_PS-20":1,"G_PC-11":1,"G_PC-13":1,"COMM-11":1,"W_RW-57":1,"VOC-160":1,"VOC-164":1,"G_THERE-07":2,"W_CUE-59":2,"W_RW-38":2,"W_RW-64":2,"W_RW-58":2,"W_RW-67":2,"W_RW-76":2,"VOC-122":2,"VOC-159":2,"VOC-161":2,"VOC-172":2,"G_PC-12":3,"G_PC-14":3,"WF-27":3,"WF-30":3,"W_RW-63":3,"W_RW-66":3,"W_RW-68":3,"VOC-143":3,"WF-28":4,"WF-32":4,"W_CUE-40":4,"W_CUE-41":4,"W_RW-39":4,"W_RW-42":4,"W_RW-50":4,"W_RW-61":4,"W_RW-70":4,"W_RW-47":4,"W_RW-49":4,"VOC-125":4,"VOC-166":4,"VOC-197":4,"VOC-51":4,"VOC-52":4,"VOC-53":4,"VOC-54":4,"VOC-55":4,"VOC-56":4,"VOC-57":4,"VOC-58":4,"VOC-59":4,"VOC-60":4,"VOC-64":4,"VOC-65":4,"VOC-66":4,"VOC-67":4,"VOC-69":4,"G_QTY-10":5,"G_QTY-11":5,"G_QTY-13":5,"G_QTY-14":5,"G_QTY-16":5,"G_QTY-18":5,"G_QTY-19":5,"G_QTY-33":5,"G_MOD-11":5,"G_MOD-15":5,"W_RW-55":5,"W_RW-99":5,"G_QTY-12":6,"G_QTY-17":6,"G_MOD-12":6,"G_MOD-18":6,"WF-36":6,"W_RW-48":6,"W_RW-60":6};
for(const id in UNIT_EXTRA)if(BYID[id]&&!BYID[id].u)BYID[id].u=UNIT_EXTRA[id];
