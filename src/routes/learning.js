const { safeJsonParse } = require('../auth');

function registerLearningRoutes({ router, db }) {
  // GET /api/v1/mentors
  router.add('GET', '/api/v1/mentors', ({ query }) => {
    const domain = (query.get('domain') || '').trim();
    const rows = domain && domain !== 'All'
      ? db.prepare(`SELECT * FROM mentors WHERE domain LIKE ? ORDER BY rating DESC`).all(`%${domain}%`)
      : db.prepare(`SELECT * FROM mentors ORDER BY rating DESC`).all();

    return {
      body: {
        mentors: rows.map((m) => ({
          ...m,
          availability: safeJsonParse(m.availability_json, []),
          skills: safeJsonParse(m.skills_json, [])
        }))
      }
    };
  });

  // POST /api/v1/mentors/:id/book
  router.add('POST', '/api/v1/mentors/:id/book', ({ params, body, user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required to book mentorship.' } };
    const mentorId = Number(params.id);
    const mentor = db.prepare(`SELECT * FROM mentors WHERE id = ?`).get(mentorId);
    if (!mentor) return { status: 404, body: { error: 'Mentor not found.' } };

    const slot = String(body.slot || '').trim();
    const topic = String(body.topic || 'Career Guidance & Mock Review').trim();
    const notes = String(body.notes || '').trim();
    if (!slot) return { status: 400, body: { error: 'Please choose an available slot.' } };

    const res = db.prepare(`
      INSERT INTO mentorship_bookings (mentor_id, user_id, slot, topic, notes, status)
      VALUES (?, ?, ?, ?, ?, 'confirmed')
    `).run(mentorId, user.id, slot, topic, notes);

    db.prepare(`
      INSERT INTO notifications (user_id, title, body, link_route)
      VALUES (?, ?, ?, '#/mentorships')
    `).run(user.id, `Mentorship Booked: ${mentor.name}`, `Confirmed for ${slot} (${topic}).`);

    return {
      status: 201,
      body: {
        booking: db.prepare(`SELECT * FROM mentorship_bookings WHERE id = ?`).get(Number(res.lastInsertRowid))
      }
    };
  });

  // GET /api/v1/my/mentorships
  router.add('GET', '/api/v1/my/mentorships', ({ user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required.' } };
    const bookings = db.prepare(`
      SELECT b.*, m.name AS mentor_name, m.title AS mentor_title, m.company AS mentor_company
      FROM mentorship_bookings b
      JOIN mentors m ON m.id = b.mentor_id
      WHERE b.user_id = ?
      ORDER BY b.id DESC
    `).all(user.id);
    return { body: { bookings } };
  });

  // GET /api/v1/courses
  router.add('GET', '/api/v1/courses', ({ user }) => {
    const courses = db.prepare(`SELECT * FROM courses ORDER BY id ASC`).all();
    const enrollMap = new Map();
    if (user) {
      const rows = db.prepare(`SELECT * FROM course_enrollments WHERE user_id = ?`).all(user.id);
      for (const r of rows) {
        enrollMap.set(r.course_id, {
          enrolled: true,
          completedModules: safeJsonParse(r.completed_modules_json, []),
          progressPct: r.progress_pct
        });
      }
    }

    return {
      body: {
        courses: courses.map((c) => {
          const syllabus = safeJsonParse(c.syllabus_json, []);
          const e = enrollMap.get(c.id) || { enrolled: false, completedModules: [], progressPct: 0 };
          return {
            id: c.id,
            slug: c.slug,
            title: c.title,
            track: c.track,
            level: c.level,
            instructor: c.instructor,
            durationHours: c.duration_hours,
            enrolledCount: c.enrolled_count,
            isPro: Boolean(c.is_pro),
            syllabus,
            enrollment: e
          };
        })
      }
    };
  });

  // POST /api/v1/courses/:slug/enroll
  router.add('POST', '/api/v1/courses/:slug/enroll', ({ params, user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required to enroll.' } };
    const course = db.prepare(`SELECT * FROM courses WHERE slug = ?`).get(params.slug);
    if (!course) return { status: 404, body: { error: 'Course not found.' } };

    db.prepare(`
      INSERT OR IGNORE INTO course_enrollments (user_id, course_id, completed_modules_json, progress_pct)
      VALUES (?, ?, '[]', 0)
    `).run(user.id, course.id);
    db.prepare(`UPDATE courses SET enrolled_count = enrolled_count + 1 WHERE id = ?`).run(course.id);

    return { status: 201, body: { enrolled: true } };
  });

  // POST /api/v1/courses/:slug/progress — Toggle Module Completion
  router.add('POST', '/api/v1/courses/:slug/progress', ({ params, body, user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required.' } };
    const course = db.prepare(`SELECT * FROM courses WHERE slug = ?`).get(params.slug);
    if (!course) return { status: 404, body: { error: 'Course not found.' } };

    const moduleId = String(body.moduleId || '').trim();
    const syllabus = safeJsonParse(course.syllabus_json, []);
    if (!syllabus.some((m) => m.id === moduleId)) {
      return { status: 400, body: { error: 'Invalid module ID.' } };
    }

    db.prepare(`
      INSERT OR IGNORE INTO course_enrollments (user_id, course_id, completed_modules_json, progress_pct)
      VALUES (?, ?, '[]', 0)
    `).run(user.id, course.id);

    const row = db.prepare(`SELECT * FROM course_enrollments WHERE user_id = ? AND course_id = ?`).get(user.id, course.id);
    const completed = new Set(safeJsonParse(row.completed_modules_json, []));
    if (completed.has(moduleId)) completed.delete(moduleId);
    else completed.add(moduleId);

    const completedArr = [...completed];
    const progressPct = syllabus.length > 0 ? Math.round((completedArr.length / syllabus.length) * 100) : 0;

    db.prepare(`
      UPDATE course_enrollments
      SET completed_modules_json = ?, progress_pct = ?, updated_at = datetime('now')
      WHERE user_id = ? AND course_id = ?
    `).run(JSON.stringify(completedArr), progressPct, user.id, course.id);

    return { body: { completedModules: completedArr, progressPct } };
  });

  // GET /api/v1/notifications & POST /api/v1/notifications/read
  router.add('GET', '/api/v1/notifications', ({ user }) => {
    if (!user) return { body: { notifications: [], unreadCount: 0 } };
    const rows = db.prepare(`
      SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 20
    `).all(user.id);
    const unreadCount = rows.filter((r) => !r.is_read).length;
    return { body: { notifications: rows, unreadCount } };
  });

  router.add('POST', '/api/v1/notifications/read', ({ user }) => {
    if (!user) return { status: 401, body: { error: 'Sign in required.' } };
    db.prepare(`UPDATE notifications SET is_read = 1 WHERE user_id = ?`).run(user.id);
    return { body: { ok: true } };
  });

  // POST /api/v1/newsletter
  router.add('POST', '/api/v1/newsletter', ({ body }) => {
    const email = String(body.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return { status: 400, body: { error: 'Please provide a valid email address.' } };
    }
    db.prepare(`INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)`).run(email);
    return { status: 201, body: { subscribed: true, email } };
  });
}

module.exports = { registerLearningRoutes };
