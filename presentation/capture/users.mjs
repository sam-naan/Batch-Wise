const URL='http://127.0.0.1:54321', KEY=process.env.SR;
const people = [
 ['aarav@demo.jce','Aarav Kulkarni','2JI25CS014'],
 ['ananya@demo.jce','Ananya Shetty','2JI25CS021'],
 ['rohan@demo.jce','Rohan Desai','2JI23CS045'],
 ['priya@demo.jce','Priya Hegde','2JI24CS032'],
 ['karthik@demo.jce','Karthik Joshi','2JI23CI011'],
 ['sneha@demo.jce','Sneha Patil','2JI24CS058'],
 ['vikram@demo.jce','Vikram Naik','2JI23CS007'],
 ['meera@demo.jce','Prof. Meera Rao','FAC-CS-01'],
];
const out=[];
for (const [email,name,usn] of people){
  const r=await fetch(URL+'/auth/v1/admin/users',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+KEY,'content-type':'application/json'},body:JSON.stringify({email,password:'DemoPass#2026',email_confirm:true})});
  const j=await r.json(); out.push({email,name,usn,id:j.id}); if(!j.id) console.error(j);
}
console.log(JSON.stringify(out));
