-- Batch Wise seed: one demo college with departments and subjects. No students; the college admin
-- uploads the real roster from the admin console. Safe to re-run.

insert into public.colleges (name, slug, email_domain, roll_pattern)
values ('Demo Institute of Technology', 'demo', 'demo.edu.in', '^[0-9A-Z]{6,16}$')
on conflict (slug) do nothing;

with c as (select id from public.colleges where slug = 'demo')
insert into public.departments (college_id, code, name)
select c.id, d.code, d.name from c, (values
  ('CSE', 'Computer Science and Engineering'),
  ('ECE', 'Electronics and Communication Engineering'),
  ('ME',  'Mechanical Engineering'),
  ('CV',  'Civil Engineering'),
  ('ISE', 'Information Science and Engineering')
) as d(code, name)
on conflict (college_id, code) do nothing;

with c as (select id from public.colleges where slug = 'demo')
insert into public.subjects (college_id, department_id, code, name, semester, kind)
select c.id, (select id from public.departments where college_id = c.id and code = s.dept), s.code, s.name, s.sem, s.kind
from c, (values
  ('CSE', 'CS31', 'Data Structures', 3, 'course'),
  ('CSE', 'CS32', 'Digital Logic Design', 3, 'course'),
  ('CSE', 'CS41', 'Design and Analysis of Algorithms', 4, 'course'),
  ('CSE', 'CS42', 'Operating Systems', 4, 'course'),
  ('CSE', 'CS51', 'Database Management Systems', 5, 'course'),
  ('CSE', 'CS52', 'Computer Networks', 5, 'course'),
  ('CSE', 'CS61', 'Compiler Design', 6, 'course'),
  ('CSE', 'CS62', 'Machine Learning', 6, 'course'),
  ('ECE', 'EC31', 'Analog Electronics', 3, 'course'),
  ('ECE', 'EC41', 'Signals and Systems', 4, 'course'),
  ('ECE', 'EC51', 'Digital Signal Processing', 5, 'course'),
  ('ME',  'ME31', 'Thermodynamics', 3, 'course'),
  ('ME',  'ME41', 'Fluid Mechanics', 4, 'course'),
  ('CV',  'CV31', 'Strength of Materials', 3, 'course'),
  (null,  'MA11', 'Engineering Mathematics I', 1, 'course'),
  (null,  'PH11', 'Engineering Physics', 1, 'course'),
  (null,  null,   'Placements', null, 'topic'),
  (null,  null,   'Internships', null, 'topic'),
  (null,  null,   'Electives', null, 'topic'),
  (null,  null,   'Exams and Evaluation', null, 'topic'),
  (null,  null,   'Hostel and Campus Life', null, 'topic'),
  (null,  null,   'Clubs and Events', null, 'topic'),
  (null,  null,   'Higher Studies', null, 'topic')
) as s(dept, code, name, sem, kind)
on conflict (college_id, name) do nothing;
