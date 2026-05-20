const pool = require('../config/db');

// ==================== 管理员统计 ====================

const getAdminOverview = async (req, res) => {
  try {
    const [[a]] = await pool.promise().query("SELECT COUNT(*) as totalStudents FROM students");
    const [[b]] = await pool.promise().query("SELECT COUNT(*) as totalTeachers FROM teachers");
    const [[c]] = await pool.promise().query("SELECT COUNT(*) as totalCheckins FROM checkins");
    const [[d]] = await pool.promise().query("SELECT COUNT(*) as totalDocuments FROM internship_documents");
    const [[e]] = await pool.promise().query("SELECT COUNT(*) as totalNotifications FROM notifications");
    const [[f]] = await pool.promise().query("SELECT COUNT(DISTINCT student_id) as cnt FROM internships");
    const [[g]] = await pool.promise().query("SELECT COUNT(*) as cnt FROM checkins WHERE DATE(checkin_time) = CURDATE()");
    let readNotif = 0;
    try { const [[r]] = await pool.promise().query("SELECT COUNT(*) as cnt FROM user_notifications WHERE is_read = 1"); readNotif = r.cnt; } catch(_) {}
    res.status(200).json({code:200, message:"ok", data:{
      totalStudents: a.totalStudents, totalTeachers: b.totalTeachers,
      totalCheckins: c.totalCheckins, totalDocuments: d.totalDocuments,
      totalNotifications: e.totalNotifications, readNotifications: readNotif,
      studentsWithInternship: f.cnt, todayCheckins: g.cnt,
      internshipCoverageRate: a.totalStudents>0?((f.cnt/a.totalStudents)*100).toFixed(1):0,
      notificationReadRate: e.totalNotifications>0?((readNotif/e.totalNotifications)*100).toFixed(1):0
    }});
  } catch(e) { console.error(e); res.status(500).json({code:500, message:"fail", error:e.message}); }
};

const getAdminCheckinTrend = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const [[s]] = await pool.promise().query("SELECT COUNT(*) as totalStudents FROM students");
    const [data] = await pool.promise().query(
      "SELECT DATE(checkin_time) as date, COUNT(DISTINCT student_id) as cnt, COUNT(*) as total FROM checkins WHERE checkin_time >= DATE_SUB(CURDATE(), INTERVAL ? DAY) GROUP BY DATE(checkin_time) ORDER BY date ASC",
      [parseInt(days)]
    );
    const list = data.map(r=>({date: r.date, checkinStudents: r.cnt, checkins: r.total, rate: s.totalStudents>0?((r.cnt/s.totalStudents)*100).toFixed(1):0}));
    res.status(200).json({code:200, message:"ok", data:{list, totalStudents: s.totalStudents}});
  } catch(e) { console.error(e); res.status(500).json({code:500, message:"fail", error:e.message}); }
};

const getAdminMajorCoverage = async (req, res) => {
  try {
    const [data] = await pool.promise().query(
      "SELECT s.major, COUNT(DISTINCT s.id) as total, COUNT(DISTINCT i.student_id) as intern FROM students s LEFT JOIN internships i ON s.id = i.student_id GROUP BY s.major ORDER BY total DESC"
    );
    const list = data.map(r=>({major: r.major||"UNKNOWN", totalStudents: r.total, internStudents: r.intern, coverageRate: r.total>0?((r.intern/r.total)*100).toFixed(1):0}));
    res.status(200).json({code:200, message:"ok", data:{list}});
  } catch(e) { console.error(e); res.status(500).json({code:500, message:"fail", error:e.message}); }
};

const getAdminDocumentCompletion = async (req, res) => {
  try {
    const [[s]] = await pool.promise().query("SELECT COUNT(*) as totalStudents FROM students");
    const [data] = await pool.promise().query("SELECT type, COUNT(DISTINCT student_id) as cnt FROM internship_documents GROUP BY type");
    const typeMap = {agreement:"agreement", appraisal:"appraisal", summary:"summary"};
    const list = data.map(r=>({type: r.type, typeName: typeMap[r.type]||r.type, submittedCount: r.cnt, completionRate: s.totalStudents>0?((r.cnt/s.totalStudents)*100).toFixed(1):0}));
    res.status(200).json({code:200, message:"ok", data:{list, totalStudents: s.totalStudents}});
  } catch(e) { console.error(e); res.status(500).json({code:500, message:"fail", error:e.message}); }
};

const getAdminNotificationReadRate = async (req, res) => {
  try {
    const [data] = await pool.promise().query(
      "SELECT n.id, n.title, n.type, COUNT(un.user_id) as totalRecipients, SUM(CASE WHEN un.is_read = 1 THEN 1 ELSE 0 END) as readCount FROM notifications n LEFT JOIN user_notifications un ON n.id = un.notification_id GROUP BY n.id, n.title, n.type ORDER BY n.id DESC LIMIT 20"
    );
    const list = data.map(r=>({id: r.id, title: r.title, type: r.type, totalRecipients: r.totalRecipients, readCount: r.readCount, readRate: r.totalRecipients>0?((r.readCount/r.totalRecipients)*100).toFixed(1):0}));
    res.status(200).json({code:200, message:"ok", data:{list}});
  } catch(e) { console.error(e); res.status(500).json({code:500, message:"fail", error:e.message}); }
};

// ==================== 教师统计 ====================

const getTeacherOverview = async (req, res) => {
  try {
    const { userId } = req.user;
    const [[t]] = await pool.promise().query("SELECT id FROM teachers WHERE user_id = ?", [userId]);
    if (!t) return res.status(404).json({code:404, message:"not found"});
    const tid = t.id;
    const [[a]] = await pool.promise().query("SELECT COUNT(*) as cnt FROM student_teacher WHERE teacher_id = ?", [tid]);
    const [[b]] = await pool.promise().query("SELECT COUNT(*) as cnt FROM checkins c JOIN student_teacher st ON c.student_id=st.student_id WHERE st.teacher_id=?", [tid]);
    const [[c]] = await pool.promise().query("SELECT COUNT(*) as cnt FROM internship_documents d JOIN student_teacher st ON d.student_id=st.student_id WHERE st.teacher_id=?", [tid]);
    const [[d]] = await pool.promise().query("SELECT COUNT(*) as cnt FROM internship_documents d JOIN student_teacher st ON d.student_id=st.student_id WHERE st.teacher_id=? AND d.status!='pending'", [tid]);
    const [[e]] = await pool.promise().query("SELECT COUNT(*) as cnt FROM checkins c JOIN student_teacher st ON c.student_id=st.student_id WHERE st.teacher_id=? AND DATE(c.checkin_time)=CURDATE()", [tid]);
    res.status(200).json({code:200, message:"ok", data:{totalAssignedStudents: a.cnt, totalCheckins: b.cnt, totalDocuments: c.cnt, appraisedDocs: d.cnt, todayCheckins: e.cnt}});
  } catch(e) { console.error(e); res.status(500).json({code:500, message:"fail", error:e.message}); }
};

const getTeacherCheckinStats = async (req, res) => {
  try {
    const { userId } = req.user;
    const { period = "day", days = 30 } = req.query;
    const [[t]] = await pool.promise().query("SELECT id FROM teachers WHERE user_id = ?", [userId]);
    if (!t) return res.status(404).json({code:404, message:"not found"});
    const tid = t.id;
    let gf, df;
    if (period === "week") { gf = "YEARWEEK(checkin_time, 1)"; df = 'CONCAT(YEAR(checkin_time), "-W", LPAD(WEEK(checkin_time, 1), 2, "0"))'; }
    else if (period === "month") { gf = "DATE_FORMAT(checkin_time, '%Y-%m')"; df = "DATE_FORMAT(checkin_time, '%Y-%m')"; }
    else { gf = "DATE(checkin_time)"; df = "DATE(checkin_time)"; }
    const [data] = await pool.promise().query(
      "SELECT " + df + " as date, COUNT(DISTINCT c.student_id) as cnt, COUNT(*) as total FROM checkins c JOIN student_teacher st ON c.student_id=st.student_id WHERE st.teacher_id=? AND c.checkin_time >= DATE_SUB(CURDATE(), INTERVAL ? DAY) GROUP BY " + gf + " ORDER BY date ASC",
      [tid, parseInt(days)]
    );
    const [[s]] = await pool.promise().query("SELECT COUNT(*) as cnt FROM student_teacher WHERE teacher_id=?", [tid]);
    const list = data.map(r=>({date: r.date, checkinStudents: r.cnt, checkins: r.total, rate: s.cnt>0?((r.cnt/s.cnt)*100).toFixed(1):0}));
    res.status(200).json({code:200, message:"ok", data:{list, totalAssignedStudents: s.cnt}});
  } catch(e) { console.error(e); res.status(500).json({code:500, message:"fail", error:e.message}); }
};

const getTeacherStudentCheckinDetail = async (req, res) => {
  try {
    const { userId } = req.user;
    const [[t]] = await pool.promise().query("SELECT id FROM teachers WHERE user_id = ?", [userId]);
    if (!t) return res.status(404).json({code:404, message:"not found"});
    const tid = t.id;
    const [students] = await pool.promise().query(
      "SELECT s.id, s.student_id, u.name, s.major, s.class, (SELECT COUNT(*) FROM checkins WHERE student_id=s.id) as cc, (SELECT MAX(checkin_time) FROM checkins WHERE student_id=s.id) as lc FROM student_teacher st JOIN students s ON st.student_id=s.id JOIN users u ON s.user_id=u.id WHERE st.teacher_id=? ORDER BY u.name",
      [tid]
    );
    res.status(200).json({code:200, message:"ok", data: students.map(s=>({id:s.id, studentId:s.student_id, name:s.name, major:s.major, className:s.class, checkinCount:s.cc, lastCheckin:s.lc}))});
  } catch(e) { console.error(e); res.status(500).json({code:500, message:"fail", error:e.message}); }
};

const getTeacherDocumentProgress = async (req, res) => {
  try {
    const { userId } = req.user;
    const [[t]] = await pool.promise().query("SELECT id FROM teachers WHERE user_id = ?", [userId]);
    if (!t) return res.status(404).json({code:404, message:"not found"});
    const tid = t.id;
    const [students] = await pool.promise().query("SELECT s.id, s.student_id, u.name FROM student_teacher st JOIN students s ON st.student_id=s.id JOIN users u ON s.user_id=u.id WHERE st.teacher_id=?", [tid]);
    const list = [];
    for (const s of students) {
      const [docs] = await pool.promise().query("SELECT type, status, score FROM internship_documents WHERE student_id=?", [s.id]);
      const dm = {}; docs.forEach(d=>{dm[d.type]={status:d.status,score:d.score};});
      list.push({studentId:s.student_id, name:s.name, agreement:dm.agreement||null, appraisal:dm.appraisal||null, summary:dm.summary||null, totalSubmitted:docs.length, completionRate:((docs.length/3)*100).toFixed(0)});
    }
    res.status(200).json({code:200, message:"ok", data:{list}});
  } catch(e) { console.error(e); res.status(500).json({code:500, message:"fail", error:e.message}); }
};

const getTeacherScoreDistribution = async (req, res) => {
  try {
    const { userId } = req.user;
    const [[t]] = await pool.promise().query("SELECT id FROM teachers WHERE user_id = ?", [userId]);
    if (!t) return res.status(404).json({code:404, message:"not found"});
    const tid = t.id;
    const [data] = await pool.promise().query(
      'SELECT CASE WHEN score>=90 THEN "90-100" WHEN score>=80 THEN "80-89" WHEN score>=70 THEN "70-79" WHEN score>=60 THEN "60-69" ELSE "<60" END as sr, COUNT(*) as cnt FROM internship_documents d JOIN student_teacher st ON d.student_id=st.student_id WHERE st.teacher_id=? AND d.score IS NOT NULL GROUP BY sr ORDER BY MIN(score) DESC',
      [tid]
    );
    res.status(200).json({code:200, message:"ok", data:{list:data}});
  } catch(e) { console.error(e); res.status(500).json({code:500, message:"fail", error:e.message}); }
};

// ==================== 学生统计 ====================

const getStudentOverview = async (req, res) => {
  try {
    const { userId } = req.user;
    const [[s]] = await pool.promise().query("SELECT id FROM students WHERE user_id = ?", [userId]);
    if (!s) return res.status(404).json({code:404, message:"not found"});
    const sid = s.id;
    const [[a]] = await pool.promise().query("SELECT COUNT(*) as cnt FROM checkins WHERE student_id=?", [sid]);
    const [[b]] = await pool.promise().query("SELECT COUNT(DISTINCT DATE(checkin_time)) as cnt FROM checkins WHERE student_id=?", [sid]);
    const [[c]] = await pool.promise().query("SELECT COUNT(*) as cnt FROM internship_documents WHERE student_id=?", [sid]);
    const [[d]] = await pool.promise().query("SELECT ROUND(AVG(score),1) as cnt FROM internship_documents WHERE student_id=? AND score IS NOT NULL", [sid]);
    res.status(200).json({code:200, message:"ok", data:{totalCheckins: a.cnt, checkinDays: b.cnt, totalDocuments: c.cnt, avgScore: d.cnt||0}});
  } catch(e) { console.error(e); res.status(500).json({code:500, message:"fail", error:e.message}); }
};

const getStudentCheckinHeatmap = async (req, res) => {
  try {
    const { userId } = req.user;
    const [[s]] = await pool.promise().query("SELECT id FROM students WHERE user_id = ?", [userId]);
    if (!s) return res.status(404).json({code:404, message:"not found"});
    const sid = s.id;
    const [data] = await pool.promise().query("SELECT DATE(checkin_time) as date, COUNT(*) as cnt FROM checkins WHERE student_id=? AND checkin_time >= DATE_SUB(CURDATE(), INTERVAL 90 DAY) GROUP BY DATE(checkin_time) ORDER BY date ASC", [sid]);
    res.status(200).json({code:200, message:"ok", data: data.map(r=>({date: r.date, count: r.cnt}))});
  } catch(e) { console.error(e); res.status(500).json({code:500, message:"fail", error:e.message}); }
};

const getStudentDocumentProgress = async (req, res) => {
  try {
    const { userId } = req.user;
    const [[s]] = await pool.promise().query("SELECT id FROM students WHERE user_id = ?", [userId]);
    if (!s) return res.status(404).json({code:404, message:"not found"});
    const sid = s.id;
    const [docs] = await pool.promise().query("SELECT id, type, file_name, status, score, comment, created_at, appraised_at FROM internship_documents WHERE student_id=? ORDER BY created_at DESC", [sid]);
    const typeMap = {agreement:"agreement", appraisal:"appraisal", summary:"summary"};
    const statusMap = {pending:"pending", approved:"approved", rejected:"rejected"};
    res.status(200).json({code:200, message:"ok", data:{docs: docs.map(d=>({id:d.id, type:d.type, typeName: typeMap[d.type]||d.type, fileName:d.file_name, status:d.status, statusName: statusMap[d.status]||d.status, score:d.score, comment:d.comment, createdAt:d.created_at, appraisedAt:d.appraised_at})), submittedCount: docs.length, completionRate: ((docs.length/3)*100).toFixed(0)}});
  } catch(e) { console.error(e); res.status(500).json({code:500, message:"fail", error:e.message}); }
};

const getStudentScoresSummary = async (req, res) => {
  try {
    const { userId } = req.user;
    const [[s]] = await pool.promise().query("SELECT id FROM students WHERE user_id = ?", [userId]);
    if (!s) return res.status(404).json({code:404, message:"not found"});
    const sid = s.id;
    const [docScores] = await pool.promise().query(
      "SELECT d.type, d.score, d.comment, d.appraised_at, u.name as tn FROM internship_documents d LEFT JOIN teachers t ON d.teacher_id=t.id LEFT JOIN users u ON t.user_id=u.id WHERE d.student_id=? AND d.score IS NOT NULL ORDER BY d.appraised_at DESC",
      [sid]
    );
    const [scores] = await pool.promise().query(
      "SELECT sc.score, sc.comment, sc.created_at, u.name as tn FROM scores sc LEFT JOIN teachers t ON sc.teacher_id=t.id LEFT JOIN users u ON t.user_id=u.id WHERE sc.student_id=? ORDER BY sc.created_at DESC",
      [sid]
    );
    const typeMap = {agreement:"agreement", appraisal:"appraisal", summary:"summary"};
    const all = [
      ...docScores.map(x=>({type:"document", docType:x.type, docTypeName:typeMap[x.type], score:x.score, comment:x.comment, teacherName:x.tn, date:x.appraised_at})),
      ...scores.map(x=>({type:"general", docType:"", docTypeName:"overall", score:x.score, comment:x.comment, teacherName:x.tn, date:x.created_at}))
    ];
    all.sort((a,b)=>new Date(b.date)-new Date(a.date));
    const nums = all.map(x=>x.score).filter(x=>x!==null);
    const avg = nums.length>0?(nums.reduce((a,b)=>a+b,0)/nums.length).toFixed(1):0;
    res.status(200).json({code:200, message:"ok", data:{list:all, avgScore:avg, totalScores:nums.length}});
  } catch(e) { console.error(e); res.status(500).json({code:500, message:"fail", error:e.message}); }
};

module.exports = {
  getAdminOverview, getAdminCheckinTrend, getAdminMajorCoverage, getAdminDocumentCompletion, getAdminNotificationReadRate,
  getTeacherOverview, getTeacherCheckinStats, getTeacherStudentCheckinDetail, getTeacherDocumentProgress, getTeacherScoreDistribution,
  getStudentOverview, getStudentCheckinHeatmap, getStudentDocumentProgress, getStudentScoresSummary
};
