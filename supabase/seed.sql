-- Batch Wise seed: Jain College of Engineering, Belagavi (slug `jce`) and its demo twin (slug `demo`).
-- Branch codes follow the VTU USN (2JI24CS109 -> 2024 batch, CS). Subjects follow the VTU 2022 scheme;
-- admins can add or edit subjects in the admin console. Safe to re-run.

insert into public.colleges (name, slug, email_domain, roll_pattern, settings)
values
  ('Jain College of Engineering', 'jce', 'gmail.com', '^2JI[0-9]{2}[A-Z]{2}[0-9]{3}$',
   '{"city": "Belagavi", "university": "VTU"}'),
  ('Jain College of Engineering (Demo)', 'demo', 'example.com', '^2JI[0-9]{2}[A-Z]{2}[0-9]{3}$',
   '{"city": "Belagavi", "university": "VTU", "demo": true}')
on conflict (slug) do update
  set name = excluded.name, email_domain = excluded.email_domain, roll_pattern = excluded.roll_pattern,
      settings = excluded.settings;

-- Older demo databases used CSE/ECE/ISE codes; move them to VTU branch codes.
update public.departments d set code = m.new_code, name = m.new_name
from (values ('CSE', 'CS', 'Computer Science and Engineering'),
             ('ECE', 'EC', 'Electronics and Communication Engineering'),
             ('ISE', 'CI', 'Computer Science and Engineering (AI & ML)')) as m(old_code, new_code, new_name)
where d.code = m.old_code
  and not exists (select 1 from public.departments x where x.college_id = d.college_id and x.code = m.new_code);

insert into public.departments (college_id, code, name)
select c.id, d.code, d.name
from public.colleges c, (values
  ('CS', 'Computer Science and Engineering'),
  ('CI', 'Computer Science and Engineering (AI & ML)'),
  ('CV', 'Civil Engineering'),
  ('ME', 'Mechanical Engineering'),
  ('EC', 'Electronics and Communication Engineering'),
  ('EE', 'Electrical and Electronics Engineering')
) as d(code, name)
where c.slug in ('jce', 'demo')
on conflict (college_id, code) do update set name = excluded.name;

-- Old generic demo subject names -> VTU 2022 names (keeps existing questions linked).
update public.subjects s set name = m.new_name
from (values
  ('Data Structures', 'Data Structures and Applications'),
  ('Digital Logic Design', 'Digital Design and Computer Organization'),
  ('Design and Analysis of Algorithms', 'Analysis and Design of Algorithms'),
  ('Compiler Design', 'Theory of Computation'),
  ('Engineering Mathematics I', 'Mathematics-I for CSE Stream'),
  ('Engineering Physics', 'Applied Physics for CSE Stream'),
  ('Thermodynamics', 'Applied Thermodynamics'),
  ('Strength of Materials', 'Strength of Materials')
) as m(old_name, new_name)
where s.name = m.old_name and m.old_name <> m.new_name
  and not exists (select 1 from public.subjects x where x.college_id = s.college_id and x.name = m.new_name);

insert into public.subjects (college_id, department_id, code, name, semester, kind)
select c.id, (select d.id from public.departments d where d.college_id = c.id and d.code = v.dept), v.code, v.name, v.sem, v.kind
from public.colleges c, (values
  -- First year (2022 scheme), CSE stream; common courses are college-wide
  ('CS', 'BMATS101', 'Mathematics-I for CSE Stream', 1, 'course'),
  ('CS', 'BPHYS102', 'Applied Physics for CSE Stream', 1, 'course'),
  ('CS', 'BCHES102', 'Applied Chemistry for CSE Stream', 1, 'course'),
  (null, 'BPOPS103', 'Principles of Programming Using C', 1, 'course'),
  (null, 'BENGK106', 'Communicative English', 1, 'course'),
  (null, 'BICOK107', 'Indian Constitution', 1, 'course'),
  (null, 'BIDTK158', 'Innovation and Design Thinking', 1, 'course'),
  ('CS', 'BMATS201', 'Mathematics-II for CSE Stream', 2, 'course'),
  (null, 'BPWSK206', 'Professional Writing Skills in English', 2, 'course'),
  (null, 'BSFHK258', 'Scientific Foundations of Health', 2, 'course'),
  ('ME', 'BMATM101', 'Mathematics-I for Mechanical Engineering Stream', 1, 'course'),
  ('CV', 'BMATC101', 'Mathematics-I for Civil Engineering Stream', 1, 'course'),
  -- Computer Science and Engineering (shared with CSE (AI & ML) where the course is common)
  ('CS', 'BCS301', 'Mathematics for Computer Science', 3, 'course'),
  ('CS', 'BCS302', 'Digital Design and Computer Organization', 3, 'course'),
  ('CS', 'BCS303', 'Operating Systems', 3, 'course'),
  ('CS', 'BCS304', 'Data Structures and Applications', 3, 'course'),
  ('CS', 'BCSL305', 'Data Structures Lab', 3, 'course'),
  ('CS', 'BCS306A', 'Object Oriented Programming with Java', 3, 'course'),
  (null, 'BSCK307', 'Social Connect and Responsibility', 3, 'course'),
  ('CS', 'BCS401', 'Analysis and Design of Algorithms', 4, 'course'),
  ('CS', 'BCS402', 'Microcontrollers', 4, 'course'),
  ('CS', 'BCS403', 'Database Management Systems', 4, 'course'),
  ('CS', 'BCSL404', 'Analysis and Design of Algorithms Lab', 4, 'course'),
  (null, 'BBOC407', 'Biology for Engineers', 4, 'course'),
  (null, 'BUHK408', 'Universal Human Values', 4, 'course'),
  ('CS', 'BCS501', 'Software Engineering and Project Management', 5, 'course'),
  ('CS', 'BCS502', 'Computer Networks', 5, 'course'),
  ('CS', 'BCS503', 'Theory of Computation', 5, 'course'),
  ('CS', 'BCSL504', 'Web Technology Lab', 5, 'course'),
  ('CS', 'BCS515A', 'Computer Graphics', 5, 'course'),
  ('CS', 'BCS515B', 'Artificial Intelligence', 5, 'course'),
  ('CS', 'BCS515C', 'Unix System Programming', 5, 'course'),
  ('CS', 'BCS515D', 'Distributed Systems', 5, 'course'),
  (null, 'BRMK557', 'Research Methodology and IPR', 5, 'course'),
  (null, 'BCS508', 'Environmental Studies', 5, 'course'),
  ('CS', 'BCS601', 'Cloud Computing', 6, 'course'),
  ('CS', 'BCS602', 'Machine Learning', 6, 'course'),
  -- Civil Engineering
  ('CV', 'BCV301', 'Strength of Materials', 3, 'course'),
  ('CV', 'BCV302', 'Engineering Survey', 3, 'course'),
  ('CV', 'BCV303', 'Earth Resources and Engineering', 3, 'course'),
  ('CV', 'BCV401', 'Analysis of Structures', 4, 'course'),
  ('CV', 'BCV402', 'Fluid Mechanics and Hydraulics', 4, 'course'),
  ('CV', 'BCV403', 'Transportation Engineering', 4, 'course'),
  -- Mechanical Engineering
  ('ME', 'BME301', 'Mechanics of Materials', 3, 'course'),
  ('ME', 'BME302', 'Manufacturing Process', 3, 'course'),
  ('ME', 'BME303', 'Material Science and Engineering', 3, 'course'),
  ('ME', 'BME401', 'Applied Thermodynamics', 4, 'course'),
  ('ME', 'BME402', 'Machining Science and Metrology', 4, 'course'),
  ('ME', 'BME403', 'Fluid Mechanics', 4, 'course'),
  -- College-wide topics
  (null, null, 'Placements', null, 'topic'),
  (null, null, 'Internships', null, 'topic'),
  (null, null, 'Electives', null, 'topic'),
  (null, null, 'Exams and Evaluation', null, 'topic'),
  (null, null, 'Hostel and Campus Life', null, 'topic'),
  (null, null, 'Clubs and Events', null, 'topic'),
  (null, null, 'Higher Studies', null, 'topic')
) as v(dept, code, name, sem, kind)
where c.slug in ('jce', 'demo')
on conflict (college_id, name) do update
  set code = excluded.code, semester = excluded.semester, department_id = excluded.department_id, kind = excluded.kind;
