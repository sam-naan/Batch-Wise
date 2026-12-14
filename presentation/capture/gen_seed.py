import json
U={u['email'].split('@')[0]:u for u in json.load(open('users.json'))}
def q(s): return "'"+s.replace("'","''")+"'"
L=["begin;","create temp table cx as select id from public.colleges where slug='jce';"]
meta={'aarav':('CS',2025,'student','2nd year CSE. Learning DSA and web development, one bug at a time.'),
'ananya':('CS',2025,'student','2nd year CSE. Coding club member. Always up for a hackathon.'),
'rohan':('CS',2023,'student','Final year CSE. Full-stack web developer, ex-intern at a Bengaluru startup. Ask me about internships.'),
'priya':('CS',2024,'student','3rd year CSE. OS and Data Structures nerd. Topper in BCS303.'),
'karthik':('CI',2023,'student','Final year AI & ML. Working on computer-vision research. Happy to talk ML careers.'),
'sneha':('CS',2024,'student','3rd year CSE. DBMS, SQL and placement aptitude prep.'),
'vikram':('CS',2023,'moderator','Final year CSE. Placed at a product company. Competitive programmer.'),
'meera':('CS',2015,'faculty','Associate Professor, Department of CSE. Data Structures and Operating Systems.')}
for k,(d,y,r,bio) in meta.items():
  u=U[k]
  L.append(f"insert into public.profiles (id,college_id,roll_no,display_name,department_id,join_year,role,bio,last_active_at) select {q(u['id'])},(select id from cx),{q(u['usn'])},{q(u['name'])},(select id from public.departments where code={q(d)} and college_id=(select id from cx)),{y},{q(r)},{q(bio)},now();")
subj={'priya':[('Operating Systems',1),('Data Structures and Applications',1)],
'rohan':[('Web Technology Lab',1),('Internships',1),('Placements',1)],
'vikram':[('Data Structures and Applications',1),('Analysis and Design of Algorithms',1),('Placements',1)],
'karthik':[('Machine Learning',1),('Artificial Intelligence',1),('Higher Studies',1)],
'sneha':[('Database Management Systems',1),('Operating Systems',1),('Placements',1)],
'meera':[('Data Structures and Applications',1),('Operating Systems',1)],
'aarav':[('Operating Systems',0),('Data Structures and Applications',0),('Internships',0)],
'ananya':[('Data Structures and Applications',0),('Clubs and Events',1)]}
for k,lst in subj.items():
  for n,h in lst:
    L.append(f"insert into public.profile_subjects select {q(U[k]['id'])}, id, {'true' if h else 'false'} from public.subjects where name={q(n)} and college_id=(select id from cx);")
# questions: key, author, subject, title, body, anon, hours ago
Q=[('dsq','ananya','Data Structures and Applications','How do I prepare for the Data Structures IA test in one week?','Our IA-2 is next Monday and covers stacks, queues and linked lists. What should I focus on first, and which programs are usually asked?',True,70),
('pyq','sneha','Operating Systems','Which Operating Systems modules carry the most weight in the VTU exam?','Looking at previous question papers, modules 2 and 3 seem repeated a lot. Can seniors confirm what to prioritise?',False,52),
('plc','aarav','Placements','How should I start placement preparation from 2nd year?','I keep hearing it is never too early. What should a 2nd-year student actually do each week?',False,40),
('ml','sneha','Machine Learning','Is the ML elective a good choice for an AI career?','Choosing my 6th-semester elective. Does Machine Learning help for AI roles, or should I learn it on my own?',False,30),
('ll','aarav','Data Structures and Applications','How do I approach linked list problems without getting confused?','I understand the theory but get lost with pointers when I write the code for insertion and deletion.',False,20),
('web','aarav','Internships','What skills should I learn to get a Web Development internship?','I am in 2nd year CSE and want a web development internship next summer. Where should I start?',False,6),
('os','aarav','Operating Systems','Can someone explain the OS scheduling algorithms? I am preparing for my exams.','Our Operating Systems exam is in two weeks. I get confused between the CPU scheduling algorithms and the numerical problems on them.',False,3)]
for key,a,s,t,b,anon,h in Q:
  L.append(f"insert into public.questions (college_id,author_id,is_anonymous,title,body,subject_id,created_at) select (select id from cx),{q(U[a]['id'])},{str(anon).lower()},{q(t)},{q(b)},(select id from public.subjects where name={q(s)} and college_id=(select id from cx)),now()-interval '{h} hours';")
  L.append(f"create temp table q_{key} as select max(id) id from public.questions;")
A=[('os','priya',"Start with **FCFS, SJF, Priority Scheduling and Round Robin**. Understand how each one works with an example, then practise the numerical problems.\n\n1. **FCFS**: run in order of arrival. Simple, but short jobs wait behind long ones.\n2. **SJF**: shortest burst first. Lowest average waiting time; know both preemptive (SRTF) and non-preemptive.\n3. **Priority**: highest priority first. Mention *starvation* and *aging* in the exam.\n4. **Round Robin**: fixed time quantum, best for time sharing.\n\nFor every numerical, draw the **Gantt chart** first, then compute waiting time and turnaround time. Module 2 previous papers have 4 to 5 of these.",1,2,14),
('os','sneha',"Adding to Priya's answer: make a small table with *arrival, burst, completion, turnaround, waiting* for every problem. Examiners give marks for the table even if one value is off.",0,1,6),
('web','rohan',"Start with **HTML, CSS and JavaScript**. Then learn **React**, build projects, and create a **GitHub portfolio**.\n\n- Month 1: HTML, CSS (Flexbox, Grid), responsive layouts\n- Month 2: JavaScript fundamentals, DOM, fetch and APIs\n- Month 3: React, components, state, routing\n- Then: 2 or 3 real projects (a portfolio, a clone, one app that solves a campus problem)\n\nPut everything on GitHub with a clean README and deploy it. Recruiters open your links before your resume.",1,5,21),
('web','vikram',"Also practise basic DSA alongside. Most web internship interviews still have one easy coding round.",0,3,9),
('ll','vikram',"Draw it before you code it. For every insertion or deletion, draw boxes and arrows for *before* and *after*, then write one line of code per arrow that changes. Handle the empty list and the single-node list first.",1,19,12),
('dsq','priya',"Day 1-2: stacks (infix to postfix, evaluation). Day 3-4: queues and circular queues. Day 5-6: singly and doubly linked lists. Day 7: write all lab programs once by hand. These appear almost every year.",1,60,17),
('pyq','meera',"Modules 2 (CPU scheduling) and 3 (synchronization, deadlocks) are the most frequently examined. Practise Banker's algorithm and scheduling numericals thoroughly.",1,48,11),
('plc','rohan',"One hour a day: DSA on alternate days, one project feature on the others. Join the coding club contests, and keep your GitHub active. By 3rd year you'll be ahead.",0,30,8),
('ml','karthik',"Yes, take it. The elective gives you the maths foundation. Pair it with one Kaggle project and you will have a strong story for AI internships.",1,24,10)]
for key,a,body,acc,h,up in A:
  L.append(f"insert into public.answers (question_id,author_id,body,created_at,upvotes) select (select id from q_{key}),{q(U[a]['id'])},{q(body)},now()-interval '{h} hours',{up};")
  if acc:
    L.append(f"update public.answers set is_accepted=true where id=(select max(id) from public.answers);")
    L.append(f"update public.questions set accepted_answer_id=(select max(id) from public.answers), status='solved' where id=(select id from q_{key});")
    L.append(f"insert into public.point_events (college_id,profile_id,kind,points,answer_id,semester_key) select (select id from cx),{q(U[a]['id'])},'accepted',10,(select max(id) from public.answers),private.semester_key();")
  L.append(f"insert into public.point_events (college_id,profile_id,kind,points,answer_id,semester_key) select (select id from cx),{q(U[a]['id'])},'upvote',{up*2},(select max(id) from public.answers),private.semester_key();")
L.append(f"update public.answers set is_faculty_verified=true where body like 'Start with **FCFS%';")
L.append("update public.questions set view_count = 40 + (id*17 % 90);")
O=[('rohan','internship_referral','Frontend Developer Intern referral, Bengaluru startup','My team is hiring 2 frontend interns for summer. React + Git basics needed. I can refer juniors who have one deployed project.','https://example.com/careers/frontend-intern',20),
('karthik','hackathon_team','Smart India Hackathon team: need a UI designer and a backend dev','We are building an AI tool for crop disease detection. Looking for 2 more members from any branch.',None,12),
('vikram','club_recruitment','Coding Club: DSA bootcamp for 2nd years','8-week weekend bootcamp run by final years. Arrays to graphs, with weekly contests.',None,25),
('sneha','project_help','Need testers for a DBMS mini project (library system)','Looking for 5 juniors to try our library management system and give feedback.',None,8)]
for a,t,ti,b,url,dl in O:
  L.append(f"insert into public.opportunities (college_id,author_id,type,title,body,apply_url,deadline,department_id) select (select id from cx),{q(U[a]['id'])},{q(t)},{q(ti)},{q(b)},{q(url) if url else 'null'},current_date+{dl},null;")
C=[('aarav','rohan','accepted'),('aarav','priya','accepted'),('ananya','aarav','accepted'),('vikram','aarav','pending'),('aarav','karthik','pending')]
for r,a,s in C:
  L.append(f"insert into public.connections (requester_id,addressee_id,status,responded_at) values ({q(U[r]['id'])},{q(U[a]['id'])},{q(s)},{'now()' if s=='accepted' else 'null'});")
L.append("commit;")
open('seed_demo.sql','w').write("\n".join(L))
