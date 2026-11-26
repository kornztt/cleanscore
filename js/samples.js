/* Built-in sample datasets. Same files as data/*.csv — generated, do not hand-edit. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.CleanScoreSamples=factory();})(typeof self!=='undefined'?self:this,function(){'use strict';return {
  "sample-grades.csv": {
    "label": "Grades — class scores",
    "description": "15 students, dirty: duplicate, missing scores, 150/120 out of range, gender spellings",
    "csv": "student_id,name,gender,score,submit_date\n20260101,Alice Chen,female,88,2026-11-02\n20260102,Bob Wang,M,76,2026-11-03\n20260103,Carol Li,F,92,2026-11-04\n20260104,David Zhou,male,,2026-11-05\n20260105,Eva Liu,female,150,2026-11-06\n20260102,Bob Wang,M,76,2026-11-03\n20260107,Frank Wu,男,64,2026/11/07\n20260108,Grace Ho,Female,N/A,2026-11-08\n20260109,Henry Ma,male,81,2026-11-09\n20260110,Ivy Sun,female,95,2026-11-10\n20260111,Jack Lin, male ,58,2026-11-11\n20260112,Karen Xu,F,73,2026-11-12\n20260113,Leo Zhang,male,120,2026-11-13\n20260114,Mia Gu,female,89,2026-11-14\n20260115,Noah He,male,45,2026-11-15\n"
  },
  "sample-survey.csv": {
    "label": "Survey — course feedback",
    "description": "15 responses, dirty: duplicate, missing comments, age 200, date formats, yes/YES/1",
    "csv": "response_id,age,satisfied,feedback_date,comment\n1,21,yes,2026-10-01,Great course\n2,22,Yes,2026-10-02,\n3,19,no,2026-10-02,Too fast\n4,20,YES,2026-10-03,Good\n5,23,1,2026-10-04,Very helpful\n6,21,yes,2026-10-05,\n7,200,no,2026-10-05,Confusing\n8,22,yes,Jan 5,Loved it\n9,20,no,2026-10-07,More examples please\n10,21,yes,2026-10-08,Great course\n10,21,yes,2026-10-08,Great course\n12,19,yes,2026-10-09,\n13,22,N/A,2026-10-10,Okay\n14,21,yes,2026-10-11,Excellent\n15,24,no,2026-10-12,Too much homework\n"
  },
  "sample-sales.csv": {
    "label": "Sales — shop orders",
    "description": "16 orders, dirty: duplicate order, missing quantity, negative quantity, bulk outlier 100 pens",
    "csv": "order_id,product,quantity,price,order_date\nORD-001,Notebook,2,12.5,2026-11-01\nORD-002,Pen,10,1.2,2026-11-01\nORD-003,Backpack,1,45.0,2026-11-02\nORD-004,Notebook,3,12.5,2026-11-03\nORD-005,Pen,,1.2,2026-11-03\nORD-006,Mouse,1,25.0,2026-11-04\nORD-007,Keyboard,1,60.0,2026-11-05\nORD-008,Notebook,2,12.5,2026-11-06\nORD-009,Pen,5,1.2,2026-11-07\nORD-010,Monitor,1,180.0,2026-11-08\nORD-011,Mouse,2,25.0,2026-11-09\nORD-012,Backpack,1,45.0,2026-11-10\nORD-013,Pen,100,1.2,2026-11-11\nORD-014,Notebook,2,12.5,2026-11-12\nORD-015,Keyboard,-1,60.0,2026-11-13\nORD-003,Backpack,1,45.0,2026-11-02\n"
  }
};});
