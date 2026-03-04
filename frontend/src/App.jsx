import { useState, useEffect, useCallback } from "react";
import * as api from "./api";

/* ─── Global Styles ─────────────────────────────────────────────────────── */
const G = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Nunito+Sans:wght@400;500;600;700&display=swap');
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Nunito Sans',sans-serif;background:#f5f7fa;color:#212529}
    input,select,textarea,button{font-family:'Nunito Sans',sans-serif}
    input:focus,select:focus,textarea:focus{outline:2px solid #2d8a4e;outline-offset:-1px}
    ::-webkit-scrollbar{width:5px;height:5px}
    ::-webkit-scrollbar-thumb{background:#b2d8b8;border-radius:10px}
    @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
    @keyframes spin{to{transform:rotate(360deg)}}
    .fade{animation:fadeUp .3s ease both}
    table{border-collapse:collapse;width:100%}
    th,td{text-align:left;padding:9px 12px}
    th{font-size:12px;color:#6c757d;font-weight:700;border-bottom:2px solid #e9ecef}
    tr{border-bottom:1px solid #f1f3f5}
  `}</style>
);

/* ─── Departments ─────────────────────────────────────────────────────────── */
const DEPTS = {
  "College of Nursing":["BS Nursing"],
  "College of Computing Sciences and Engineering":["BS Information Technology","BS Computer Science","BS Computer Engineering"],
  "College of Business Administration":["BS Accountancy","BSBA Marketing Management","BSBA Financial Management"],
  "College of Teacher Education":["BEED","BSED Mathematics","BSED Science"],
  "College of Arts and Sciences":["AB Communication","BS Psychology","BS Biology"],
};

/* ─── Tiny UI Atoms ───────────────────────────────────────────────────────── */
const Logo = ({sm}) => (
  <div style={{display:"flex",alignItems:"center",gap:8}}>
    <div style={{width:sm?32:40,height:sm?32:40,borderRadius:9,border:"2.5px solid #2d8a4e",background:"#fff",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
      <svg viewBox="0 0 24 24" width={sm?17:22} height={sm?17:22} fill="none"><path d="M12 2v20M2 12h20" stroke="#2d8a4e" strokeWidth="3" strokeLinecap="round"/></svg>
    </div>
    <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:900,lineHeight:1.1}}>
      <span style={{fontSize:sm?12:14,color:"#1a5c33"}}>PLSP</span><br/>
      <span style={{fontSize:sm?12:14,color:"#2d8a4e"}}>MED</span>
    </div>
  </div>
);

const Bdg = ({s}) => {
  const m={Pending:["#fff3cd","#856404"],Completed:["#d4edda","#155724"],Active:["#d4edda","#155724"],Offline:["#e2e3e5","#495057"],Doctor:["#cce5ff","#004085"],Admin:["#e2d9f3","#4a235a"],student:["#fce8ff","#6f1fa0"]};
  const [bg,c]=m[s]||["#e9ecef","#495057"];
  return <span style={{padding:"2px 10px",borderRadius:20,fontSize:11,fontWeight:700,background:bg,color:c,whiteSpace:"nowrap"}}>{s}</span>;
};

const FBox=({label,val,flex=1})=>(
  <div style={{flex,minWidth:100}}>
    <div style={{fontSize:11,color:"#6c757d",marginBottom:3,fontWeight:600}}>{label}</div>
    <div style={{padding:"7px 10px",border:"1px solid #dee2e6",borderRadius:6,fontSize:13,background:"#fff",minHeight:34}}>{val||""}</div>
  </div>
);
const Row=({children,mb=12})=><div style={{display:"flex",gap:12,marginBottom:mb,flexWrap:"wrap"}}>{children}</div>;
const FW=({label,children,flex=1})=>(
  <div style={{flex,minWidth:110}}>
    <label style={{display:"block",fontSize:11,color:"#6c757d",marginBottom:4,fontWeight:600}}>{label}</label>
    {children}
  </div>
);
const iSx={width:"100%",padding:"8px 10px",border:"1px solid #dee2e6",borderRadius:6,fontSize:13};
const tSx={...iSx,minHeight:64,resize:"vertical"};

const Btn=({children,onClick,v="green",sm,disabled,style:sx})=>{
  const vs={green:{background:"#2d8a4e",color:"#fff",border:"none"},outline:{background:"#fff",color:"#495057",border:"1px solid #dee2e6"},blue:{background:"#cce5ff",color:"#004085",border:"none"},yellow:{background:"#fff3cd",color:"#856404",border:"none"},red:{background:"#f8d7da",color:"#721c24",border:"none"}};
  return <button onClick={onClick} disabled={disabled} style={{padding:sm?"3px 10px":"7px 16px",borderRadius:6,fontSize:sm?11:13,fontWeight:700,cursor:disabled?"not-allowed":"pointer",opacity:disabled?0.6:1,...vs[v],...sx}}>{children}</button>;
};

const PBtn=({children,onClick,loading,full})=>(
  <button onClick={onClick} disabled={loading} style={{width:full?"100%":undefined,padding:"10px 24px",borderRadius:8,border:"none",background:"#2d8a4e",color:"#fff",fontWeight:700,fontSize:14,cursor:loading?"not-allowed":"pointer",opacity:loading?0.7:1,marginTop:4}}>
    {loading?"Please wait…":children}
  </button>
);

const Alrt=({text,type="error",onClose})=>{
  if(!text)return null;
  const cols={error:["#f8d7da","#721c24"],success:["#d4edda","#155724"],info:["#cce5ff","#004085"]};
  const [bg,c]=cols[type]||cols.error;
  return <div style={{padding:"10px 14px",borderRadius:8,background:bg,color:c,fontSize:13,marginBottom:12,display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}><span>{text}</span>{onClose&&<button onClick={onClose} style={{background:"none",border:"none",cursor:"pointer",fontSize:18,color:c,lineHeight:1,marginLeft:8}}>×</button>}</div>;
};

const Spin=()=><div style={{display:"flex",justifyContent:"center",padding:48}}><div style={{width:36,height:36,border:"3px solid #e9ecef",borderTopColor:"#2d8a4e",borderRadius:"50%",animation:"spin .7s linear infinite"}}/></div>;

const Pager=({total,page,perPage,onChange})=>{
  const pages=Math.max(1,Math.ceil(total/perPage));
  const from=total===0?0:(page-1)*perPage+1;
  const to=Math.min(page*perPage,total);
  return(
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:12}}>
      <span style={{fontSize:12,color:"#6c757d"}}>Showing {from}–{to} of {total} entries</span>
      <div style={{display:"flex",gap:4}}>
        <button onClick={()=>onChange(page-1)} disabled={page===1} style={{padding:"3px 10px",borderRadius:4,border:"1px solid #dee2e6",background:"#fff",cursor:"pointer",fontSize:12,opacity:page===1?0.4:1}}>Previous</button>
        {Array.from({length:pages},(_,i)=>i+1).map(p=>(
          <button key={p} onClick={()=>onChange(p)} style={{padding:"3px 10px",borderRadius:4,fontSize:12,fontWeight:p===page?700:400,border:"1px solid",borderColor:p===page?"#2d8a4e":"#dee2e6",background:p===page?"#2d8a4e":"#fff",color:p===page?"#fff":"#333",cursor:"pointer"}}>{p}</button>
        ))}
        <button onClick={()=>onChange(page+1)} disabled={page===pages} style={{padding:"3px 10px",borderRadius:4,border:"1px solid #dee2e6",background:"#fff",cursor:"pointer",fontSize:12,opacity:page===pages?0.4:1}}>Next</button>
      </div>
    </div>
  );
};

/* ─── Login BG + Card ────────────────────────────────────────────────────── */
const LBG=({children})=>(
  <div style={{minHeight:"100vh",background:"linear-gradient(145deg,#0d3b22 0%,#1a5c33 30%,#2d8a4e 65%,#55b07a 100%)",display:"flex",alignItems:"center",justifyContent:"center",position:"relative",overflow:"hidden"}}>
    <div style={{position:"absolute",inset:0,background:"rgba(0,0,0,0.22)",pointerEvents:"none"}}/>
    <div style={{position:"absolute",bottom:-80,right:-80,width:340,height:340,borderRadius:"50%",border:"60px solid rgba(255,255,255,0.05)",pointerEvents:"none"}}/>
    <div style={{position:"absolute",top:-50,left:-50,width:250,height:250,borderRadius:"50%",border:"40px solid rgba(0,0,0,0.06)",pointerEvents:"none"}}/>
    <div style={{position:"relative",zIndex:1}}>{children}</div>
  </div>
);

const LCard=({children,title,subtitle})=>(
  <div style={{background:"#fff",borderRadius:18,padding:"40px 34px",width:340,boxShadow:"0 24px 80px rgba(0,0,0,0.35)"}} className="fade">
    <div style={{textAlign:"center",marginBottom:24}}>
      <div style={{width:66,height:66,borderRadius:"50%",border:"3px solid #2d8a4e",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 12px",background:"#f4fff7"}}>
        <svg viewBox="0 0 24 24" width="32" height="32" fill="none"><path d="M12 2v20M2 12h20" stroke="#2d8a4e" strokeWidth="3" strokeLinecap="round"/></svg>
      </div>
      <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:16}}><span style={{color:"#1a5c33"}}>PLSP</span><span style={{color:"#2d8a4e"}}>MED</span></div>
    </div>
    <h3 style={{textAlign:"center",fontFamily:"'Nunito',sans-serif",fontWeight:800,color:"#2d8a4e",fontSize:21,marginBottom:3}}>{title}</h3>
    <p style={{textAlign:"center",fontSize:11,color:"#6c757d",marginBottom:22}}>{subtitle}</p>
    {children}
  </div>
);

const LInp=({placeholder,icon,type="text",value,onChange})=>(
  <div style={{position:"relative",marginBottom:12}}>
    {icon&&<span style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",fontSize:13,pointerEvents:"none"}}>{icon}</span>}
    <input type={type} placeholder={placeholder} value={value} onChange={onChange} style={{width:"100%",padding:icon?"9px 12px 9px 32px":"9px 12px",border:"1px solid #ced4da",borderRadius:7,fontSize:13}}/>
  </div>
);

/* ─── Sidebar + TopBar ───────────────────────────────────────────────────── */
const Sidebar=({items,active,onNav,onLogout})=>(
  <div style={{width:178,background:"#fff",borderRight:"1px solid #e9ecef",display:"flex",flexDirection:"column",flexShrink:0,height:"100vh",position:"sticky",top:0,zIndex:20}}>
    <div style={{padding:"16px 14px 14px",borderBottom:"1px solid #e9ecef"}}><Logo sm/></div>
    <nav style={{flex:1,padding:"10px 8px"}}>
      {items.map(it=>(
        <button key={it.id} onClick={()=>onNav(it.id)} style={{width:"100%",padding:"9px 12px",display:"flex",alignItems:"center",gap:9,borderRadius:8,border:"none",background:active===it.id?"#e8f5ee":"transparent",color:active===it.id?"#2d8a4e":"#555",fontSize:13,fontWeight:active===it.id?700:500,cursor:"pointer",marginBottom:2,textAlign:"left"}}>
          <span style={{fontSize:15}}>{it.icon}</span>{it.label}
        </button>
      ))}
    </nav>
    <div style={{padding:"10px 8px",borderTop:"1px solid #e9ecef"}}>
      <button onClick={onLogout} style={{width:"100%",padding:"9px 12px",display:"flex",alignItems:"center",gap:9,borderRadius:8,border:"none",background:"transparent",color:"#dc3545",fontSize:13,fontWeight:600,cursor:"pointer"}}><span>⏻</span>Log Out</button>
    </div>
  </div>
);

const TBar=({title,sub,name,role,init})=>(
  <div style={{padding:"13px 28px",background:"#fff",borderBottom:"1px solid #e9ecef",display:"flex",justifyContent:"space-between",alignItems:"center",position:"sticky",top:0,zIndex:10}}>
    <div>
      <h2 style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:19,margin:0}}>{title}</h2>
      {sub&&<p style={{fontSize:12,color:"#6c757d",margin:0}}>{sub}</p>}
    </div>
    <div style={{display:"flex",alignItems:"center",gap:10}}>
      <div style={{textAlign:"right"}}><div style={{fontSize:13,fontWeight:700}}>{name}</div><div style={{fontSize:11,color:"#6c757d"}}>{role}</div></div>
      <div style={{width:36,height:36,borderRadius:"50%",background:"#2d8a4e",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:13,flexShrink:0}}>{init||"?"}</div>
    </div>
  </div>
);

const StatCard=({label,val,icon})=>(
  <div style={{flex:1,minWidth:140,background:"#fff",borderRadius:12,padding:"18px 20px",border:"1px solid #e9ecef",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
    <div><div style={{fontSize:11,color:"#6c757d",marginBottom:4}}>{label}</div><div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:26}}>{val??"-"}</div></div>
    <div style={{width:44,height:44,borderRadius:12,background:"#e8f5ee",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>{icon}</div>
  </div>
);

/* ─── Student Records Table ───────────────────────────────────────────────── */
const StuTable=({data,onView,extraCol})=>{
  const [f,setF]=useState({search:"",dept:"",year:"",status:"All Status"});
  const [page,setPage]=useState(1);const PER=5;
  const filtered=data.filter(s=>
    (!f.search||s.name.toLowerCase().includes(f.search.toLowerCase())||s.id.includes(f.search))&&
    (!f.dept||s.dept===f.dept)&&(!f.year||s.year===f.year)&&
    (f.status==="All Status"||s.status===f.status)
  );
  const paged=filtered.slice((page-1)*PER,page*PER);
  const depts=[...new Set(data.map(s=>s.dept))];
  const Sel=({value,onChange:oc,children})=><select value={value} onChange={e=>{oc(e.target.value);setPage(1);}} style={{padding:"6px 10px",border:"1px solid #dee2e6",borderRadius:6,fontSize:13,background:"#fff"}}>{children}</select>;
  return(
    <>
      <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap"}}>
        <input placeholder="Search by ID or Name…" value={f.search} onChange={e=>{setF(p=>({...p,search:e.target.value}));setPage(1);}} style={{flex:2,minWidth:160,padding:"6px 10px",border:"1px solid #dee2e6",borderRadius:6,fontSize:13}}/>
        <Sel value={f.dept} onChange={v=>setF(p=>({...p,dept:v}))}><option value="">Department</option>{depts.map(d=><option key={d}>{d}</option>)}</Sel>
        <Sel value={f.year} onChange={v=>setF(p=>({...p,year:v}))}><option value="">Year Level</option>{["1st Year","2nd Year","3rd Year","4th Year"].map(y=><option key={y}>{y}</option>)}</Sel>
        <Sel value={f.status} onChange={v=>setF(p=>({...p,status:v}))}><option>All Status</option><option>Pending</option><option>Completed</option></Sel>
      </div>
      <div style={{overflowX:"auto"}}>
        <table>
          <thead><tr><th>Student No.</th><th>Name</th><th>Department</th><th>Course</th><th>Year Level</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {paged.map(s=>(
              <tr key={s.id}>
                <td style={{fontSize:13}}>{s.id}</td><td style={{fontSize:13}}>{s.name}</td>
                <td style={{fontSize:13}}>{s.dept}</td><td style={{fontSize:13}}>{s.course}</td><td style={{fontSize:13}}>{s.year}</td>
                <td><Bdg s={s.status}/></td>
                <td style={{display:"flex",gap:6,alignItems:"center"}}>
                  <button onClick={()=>onView(s)} style={{padding:"4px 12px",borderRadius:5,border:"none",background:"#2d8a4e",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer"}}>View</button>
                  {extraCol&&extraCol(s)}
                </td>
              </tr>
            ))}
            {paged.length===0&&<tr><td colSpan={7} style={{textAlign:"center",padding:28,color:"#aaa",fontSize:13}}>No records found.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager total={filtered.length} page={page} perPage={PER} onChange={setPage}/>
    </>
  );
};

/* ─── Medical Record Panel ────────────────────────────────────────────────── */
const MedPanel=({student,onBack,onSaved,user})=>{
  const [edit,setEdit]=useState(false);
  const [m,setM]=useState({bp:student.bp,height:student.height,weight:student.weight,history:student.history,allergies:student.allergies,diagnosis:student.diagnosis,status:student.status});
  const [saving,setSaving]=useState(false);
  const [msg,setMsg]=useState({text:"",type:""});
  const save=async()=>{
    setSaving(true);
    try{await api.updateMedical(student.id,m);setMsg({text:"Medical record updated!",type:"success"});setEdit(false);onSaved({...student,...m});}
    catch(e){setMsg({text:e.message,type:"error"});}
    finally{setSaving(false);}
  };
  return(
    <div style={{flex:1,overflowY:"auto",background:"#f5f7fa"}}>
      <TBar title="Medical Record" sub={`Student No. ${student.id}`} name={user.name} role={user.title} init={user.initials}/>
      <div style={{padding:"24px 28px"}} className="fade">
        <button onClick={onBack} style={{fontSize:13,color:"#2d8a4e",background:"none",border:"none",cursor:"pointer",fontWeight:700,marginBottom:16}}>‹ Back</button>
        {msg.text&&<Alrt text={msg.text} type={msg.type} onClose={()=>setMsg({text:"",type:""})}/>}
        <div style={{background:"#fff",borderRadius:12,border:"1px solid #e9ecef",padding:"20px 24px",marginBottom:18}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:16}}>
            <div style={{fontFamily:"'Nunito'",fontWeight:800,fontSize:15}}>Student Basic Information</div>
            <button style={{padding:"5px 14px",borderRadius:6,border:"none",background:"#d4edda",color:"#155724",fontWeight:700,fontSize:12,cursor:"pointer"}}>Export PDF</button>
          </div>
          <Row><FBox label="Student No." val={student.id}/><FBox label="Full Name" val={student.name} flex={2}/><FBox label="Date of Birth" val={student.dob}/><FBox label="Gender" val={student.gender}/></Row>
          <Row><FBox label="Department" val={student.dept} flex={2}/><FBox label="Course" val={student.course} flex={2}/><FBox label="Year Level" val={student.year}/></Row>
          <Row mb={12}><FBox label="Address" val={student.address} flex={4}/></Row>
          <Row mb={0}><FBox label="Emergency Contact Name" val={student.ecName} flex={2}/><FBox label="Emergency Contact Number" val={student.ecNumber} flex={2}/></Row>
        </div>
        <div style={{background:"#fff",borderRadius:12,border:"1px solid #e9ecef",padding:"20px 24px"}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:16}}>
            <div style={{fontFamily:"'Nunito'",fontWeight:800,fontSize:15}}>Medical Information</div>
            {!edit?<Btn onClick={()=>setEdit(true)} v="green">Edit Record</Btn>:<div style={{display:"flex",gap:8}}><Btn onClick={save} v="green" disabled={saving}>{saving?"Saving…":"Save"}</Btn><Btn onClick={()=>setEdit(false)} v="outline">Cancel</Btn></div>}
          </div>
          <Row>{[["bp","Blood Pressure (B/P)"],["height","Height"],["weight","Weight"]].map(([k,l])=>(
            <div key={k} style={{flex:1}}><div style={{fontSize:11,color:"#6c757d",marginBottom:3,fontWeight:600}}>{l}</div>
              {edit?<input style={iSx} value={m[k]} onChange={e=>setM(p=>({...p,[k]:e.target.value}))}/>:<div style={{padding:"7px 10px",border:"1px solid #dee2e6",borderRadius:6,fontSize:13,minHeight:34}}>{m[k]}</div>}
            </div>
          ))}</Row>
          <Row>{[["history","Medical History"],["allergies","Allergies"]].map(([k,l])=>(
            <div key={k} style={{flex:1}}><div style={{fontSize:11,color:"#6c757d",marginBottom:3,fontWeight:600}}>{l}</div>
              {edit?<textarea style={tSx} value={m[k]} onChange={e=>setM(p=>({...p,[k]:e.target.value}))}/>:<div style={{padding:"8px 10px",border:"1px solid #dee2e6",borderRadius:6,fontSize:13,minHeight:64}}>{m[k]}</div>}
            </div>
          ))}</Row>
          <div style={{marginBottom:14}}><div style={{fontSize:11,color:"#6c757d",marginBottom:3,fontWeight:600}}>Diagnosis</div>
            {edit?<textarea style={tSx} value={m.diagnosis} onChange={e=>setM(p=>({...p,diagnosis:e.target.value}))}/>:<div style={{padding:"8px 10px",border:"1px solid #dee2e6",borderRadius:6,fontSize:13,minHeight:50}}>{m.diagnosis}</div>}
          </div>
          <div><div style={{fontSize:11,color:"#6c757d",marginBottom:5,fontWeight:600}}>Checkup Status</div>
            {edit?<select style={{...iSx,width:"auto"}} value={m.status} onChange={e=>setM(p=>({...p,status:e.target.value}))}><option>Pending</option><option>Completed</option></select>:<Bdg s={m.status}/>}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ══════════════════════ STUDENT SCREENS ══════════════════════════════════ */
const StuLogin=({onLogin,onRegister})=>{
  const [f,setF]=useState({email:"",pw:""});
  const [err,setErr]=useState("");const [loading,setLoading]=useState(false);
  const validate=()=>{
    if(!f.email)return "Email is required.";
    if(!/^[^\s@]+@plsp\.edu\.ph$/.test(f.email))return "Email must use the @plsp.edu.ph domain.";
    if(!f.pw)return "Password is required.";
    return null;
  };
  const go=async()=>{const e=validate();if(e){setErr(e);return;}setLoading(true);setErr("");try{const u=await api.login(f.email,f.pw);onLogin(u);}catch(e){setErr(e.message);}finally{setLoading(false);}};
  return(<LBG><LCard title="Welcome!" subtitle="Medical Record Management System">
    {err&&<Alrt text={err} onClose={()=>setErr("")}/>}
    <LInp placeholder="e.g. 2024-00001@plsp.edu.ph" icon="✉" value={f.email} onChange={e=>setF(p=>({...p,email:e.target.value}))}/>
    <p style={{fontSize:10,color:"#6c757d",marginTop:-8,marginBottom:10,paddingLeft:4}}>Must use @plsp.edu.ph domain</p>
    <LInp placeholder="Enter your password…" icon="🔒" type="password" value={f.pw} onChange={e=>setF(p=>({...p,pw:e.target.value}))}/>
    <PBtn onClick={go} loading={loading} full>Login</PBtn>
    <div style={{display:"flex",justifyContent:"space-between",marginTop:14}}>
      <button onClick={onRegister} style={{fontSize:11,color:"#2d8a4e",background:"none",border:"none",cursor:"pointer"}}>Register Here</button>
      <button style={{fontSize:11,color:"#2d8a4e",background:"none",border:"none",cursor:"pointer"}}>Forgot Password?</button>
    </div>
  </LCard></LBG>);
};

const StuRegister=({onBack})=>{
  const [f,setF]=useState({no:"",email:"",pw:"",cpw:"",agree:false});
  const [err,setErr]=useState("");const [ok,setOk]=useState(false);const [loading,setLoading]=useState(false);
  const go=async()=>{
    if(!f.no){setErr("Student number is required.");return;}
    if(!f.email){setErr("Email is required.");return;}
    if(!/^[^\s@]+@plsp\.edu\.ph$/.test(f.email)){setErr("Email must use the @plsp.edu.ph domain (e.g. 2024-00001@plsp.edu.ph).");return;}
    if(!f.pw||f.pw.length<6){setErr("Password must be at least 6 characters.");return;}
    if(f.pw!==f.cpw){setErr("Passwords do not match.");return;}
    if(!f.agree){setErr("Please agree to Terms and Conditions.");return;}
    setLoading(true);setErr("");
    try{await api.register(f.no,f.email,f.pw);setOk(true);setTimeout(onBack,1800);}
    catch(e){setErr(e.message);}finally{setLoading(false);}
  };
  return(<LBG><LCard title="Create account" subtitle="Medical Record Management System">
    {err&&<Alrt text={err} onClose={()=>setErr("")}/>}
    {ok&&<Alrt text="Account created! Redirecting to login…" type="success"/>}
    <LInp placeholder="Student No. (e.g. 2024-00001)" icon="🎓" value={f.no} onChange={e=>setF(p=>({...p,no:e.target.value}))}/>
    <LInp placeholder="e.g. 2024-00001@plsp.edu.ph" icon="✉" value={f.email} onChange={e=>setF(p=>({...p,email:e.target.value}))}/>
    <p style={{fontSize:10,color:"#6c757d",marginTop:-8,marginBottom:10,paddingLeft:4}}>Must use @plsp.edu.ph domain</p>    <LInp placeholder="Password" icon="🔒" type="password" value={f.pw} onChange={e=>setF(p=>({...p,pw:e.target.value}))}/>
    <LInp placeholder="Confirm password" icon="🔒" type="password" value={f.cpw} onChange={e=>setF(p=>({...p,cpw:e.target.value}))}/>
    <label style={{display:"flex",alignItems:"center",gap:8,fontSize:12,marginBottom:14,cursor:"pointer"}}>
      <input type="checkbox" checked={f.agree} onChange={e=>setF(p=>({...p,agree:e.target.checked}))}/>
      Agree with <span style={{color:"#2d8a4e",textDecoration:"underline"}}>Terms and Conditions</span>
    </label>
    <PBtn onClick={go} loading={loading} full>Register</PBtn>
    <p style={{textAlign:"center",fontSize:12,color:"#6c757d",marginTop:14}}>Already have an account?{" "}
      <button onClick={onBack} style={{color:"#2d8a4e",fontWeight:700,background:"none",border:"none",cursor:"pointer"}}>Sign In</button></p>
  </LCard></LBG>);
};

const StuForm=({user,onSubmit,onCancel})=>{
  const [f,setF]=useState({name:"",dob:"",gender:"",contact:"",address:"",dept:"",year:"",course:"",ecName:"",ecNumber:"",consent:false});
  const [loading,setLoading]=useState(true);const [saving,setSaving]=useState(false);const [err,setErr]=useState("");
  useEffect(()=>{api.getMyRecord().then(s=>{if(s)setF(p=>({...p,name:s.name||"",gender:s.gender||"",address:s.address||"",dept:s.dept||"",year:s.year||"",course:s.course||"",ecName:s.ecName||"",ecNumber:s.ecNumber||""}));}).catch(()=>{}).finally(()=>setLoading(false));},[]);
  const courses=DEPTS[f.dept]||[];
  const go=async()=>{
    if(!f.consent){setErr("Please certify the information.");return;}
    if(!f.name||!f.dept||!f.course||!f.year||!f.gender||!f.address){setErr("Please fill in all required fields.");return;}
    if(f.contact&&!/^(\+63|0)[0-9]{9,10}$/.test(f.contact.replace(/\s/g,""))){setErr("Contact number must be a valid PH number (e.g. +63 912 345 6789 or 09123456789).");return;}
    if(f.ecNumber&&!/^(\+63|0)[0-9]{9,10}$/.test(f.ecNumber.replace(/\s/g,""))){setErr("Emergency contact number must be a valid PH number.");return;}
    setSaving(true);setErr("");
    try{await api.submitForm(f);onSubmit();}catch(e){setErr(e.message);}finally{setSaving(false);}
  };
  if(loading)return <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f5f7fa"}}><Spin/></div>;
  return(
    <div style={{minHeight:"100vh",background:"#f5f7fa"}}>
      <div style={{padding:"12px 28px",background:"#fff",borderBottom:"1px solid #e9ecef"}}><Logo sm/></div>
      <div style={{maxWidth:700,margin:"24px auto",background:"#fff",borderRadius:14,border:"1px solid #e9ecef",padding:"28px 32px"}} className="fade">
        <h2 style={{fontFamily:"'Nunito'",fontWeight:800,fontSize:18,marginBottom:4}}>Student Digital Medical Form</h2>
        <p style={{fontSize:12,color:"#6c757d",marginBottom:24}}>Please fill out all fields accurately. This information is confidential.</p>
        {err&&<Alrt text={err} onClose={()=>setErr("")}/>}
        <div style={{fontWeight:700,fontSize:13,color:"#2d8a4e",marginBottom:12}}>👤 Personal Information</div>
        <Row><FW label="Full Name"><input style={iSx} placeholder="Your complete name" value={f.name} onChange={e=>setF(p=>({...p,name:e.target.value}))}/></FW>
             <FW label="Date of Birth"><input type="date" style={iSx} value={f.dob} onChange={e=>setF(p=>({...p,dob:e.target.value}))}/></FW></Row>
        <Row><FW label="Gender"><select style={iSx} value={f.gender} onChange={e=>setF(p=>({...p,gender:e.target.value}))}><option value="">Select Gender</option><option>Male</option><option>Female</option><option>Other</option></select></FW>
             <FW label="Contact Number">
               <input style={iSx} placeholder="+63 912 345 6789 or 09123456789" value={f.contact} onChange={e=>setF(p=>({...p,contact:e.target.value}))}/>
               <p style={{fontSize:10,color:"#6c757d",marginTop:3}}>Philippine number format (+63 or 09...)</p>
             </FW></Row>
        <Row mb={18}><FW label="Address"><input style={iSx} placeholder="Complete address" value={f.address} onChange={e=>setF(p=>({...p,address:e.target.value}))}/></FW></Row>
        <Row><FW label="Department"><select style={iSx} value={f.dept} onChange={e=>setF(p=>({...p,dept:e.target.value,course:""}))}>
          <option value="">Select Department</option>{Object.keys(DEPTS).map(d=><option key={d}>{d}</option>)}</select></FW>
             <FW label="Year Level"><select style={iSx} value={f.year} onChange={e=>setF(p=>({...p,year:e.target.value}))}>
          <option value="">Select Year Level</option>{["1st Year","2nd Year","3rd Year","4th Year"].map(y=><option key={y}>{y}</option>)}</select></FW></Row>
        <Row mb={22}><FW label="Course"><select style={iSx} value={f.course} onChange={e=>setF(p=>({...p,course:e.target.value}))}>
          <option value="">Select Course</option>{courses.map(c=><option key={c}>{c}</option>)}</select></FW></Row>
        <div style={{fontWeight:700,fontSize:13,color:"#2d8a4e",marginBottom:12}}>📞 Emergency Contact</div>
        <Row mb={22}>
          <FW label="Contact Name"><input style={iSx} placeholder="Emergency contact name" value={f.ecName} onChange={e=>setF(p=>({...p,ecName:e.target.value}))}/></FW>
          <FW label="Contact Number">
            <input style={iSx} placeholder="+63 912 345 6789 or 09123456789" value={f.ecNumber} onChange={e=>setF(p=>({...p,ecNumber:e.target.value}))}/>
            <p style={{fontSize:10,color:"#6c757d",marginTop:3}}>Philippine number format (+63 or 09...)</p>
          </FW>
        </Row>
        <label style={{display:"flex",gap:10,alignItems:"flex-start",background:"#f4fff7",border:"1px solid #c3e6cb",borderRadius:10,padding:"14px",marginBottom:22,cursor:"pointer",fontSize:12,lineHeight:1.6}}>
          <input type="checkbox" style={{marginTop:2,flexShrink:0}} checked={f.consent} onChange={e=>setF(p=>({...p,consent:e.target.checked}))}/>
          I hereby certify that the information provided is true and accurate. I give consent to PLSP Medical Clinic to collect, store, and use this information for medical purposes in compliance with RA 10173 (Data Privacy Act of 2012).
        </label>
        <div style={{display:"flex",gap:12}}>
          <PBtn onClick={go} loading={saving} full>Submit Medical Form</PBtn>
          <button onClick={onCancel} style={{flex:1,padding:"10px",borderRadius:8,border:"1px solid #dee2e6",background:"#fff",fontWeight:600,fontSize:14,cursor:"pointer"}}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

const StuDash=({user,onLogout})=>{
  const [s,setS]=useState(null);const [loading,setLoading]=useState(true);const [err,setErr]=useState("");
  useEffect(()=>{api.getMyRecord().then(setS).catch(e=>setErr(e.message)).finally(()=>setLoading(false));},[]);
  return(
    <div style={{display:"flex",height:"100vh"}}>
      <Sidebar items={[{id:"dash",icon:"☰",label:"Dashboard"}]} active="dash" onNav={()=>{}} onLogout={onLogout}/>
      <div style={{flex:1,overflowY:"auto",background:"#f5f7fa"}}>
        <TBar title="Dashboard" sub={`Welcome, ${user.name}!`} name={user.name} role="Student" init={user.initials}/>
        {loading?<Spin/>:err?<div style={{padding:28}}><Alrt text={err} type="error"/></div>:(
          <div style={{padding:"24px 28px"}} className="fade">
            <div style={{background:"#fff",borderRadius:12,border:"1px solid #e9ecef",padding:"20px 24px",marginBottom:18}}>
              <div style={{fontFamily:"'Nunito'",fontWeight:800,fontSize:15,marginBottom:16}}>Student Basic Information</div>
              <Row><FBox label="Student No." val={s?.id}/><FBox label="Full Name" val={s?.name} flex={2}/><FBox label="Date of Birth" val={s?.dob}/><FBox label="Gender" val={s?.gender}/></Row>
              <Row><FBox label="Department" val={s?.dept} flex={2}/><FBox label="Course" val={s?.course} flex={2}/><FBox label="Year Level" val={s?.year}/></Row>
              <Row mb={12}><FBox label="Address" val={s?.address} flex={4}/></Row>
              <Row mb={0}><FBox label="Emergency Contact Name" val={s?.ecName} flex={2}/><FBox label="Emergency Contact Number" val={s?.ecNumber} flex={2}/></Row>
            </div>
            <div style={{background:"#fff",borderRadius:12,border:"1px solid #e9ecef",padding:"20px 24px"}}>
              <div style={{fontFamily:"'Nunito'",fontWeight:800,fontSize:15,marginBottom:16}}>Medical Information</div>
              <Row><FBox label="Blood Pressure (B/P)" val={s?.bp}/><FBox label="Height" val={s?.height}/><FBox label="Weight" val={s?.weight}/></Row>
              <Row>
                <div style={{flex:1}}><div style={{fontSize:11,color:"#6c757d",marginBottom:3,fontWeight:600}}>Medical History</div><div style={{padding:"8px 10px",border:"1px solid #dee2e6",borderRadius:6,fontSize:13,minHeight:64}}>{s?.history}</div></div>
                <div style={{flex:1}}><div style={{fontSize:11,color:"#6c757d",marginBottom:3,fontWeight:600}}>Allergies</div><div style={{padding:"8px 10px",border:"1px solid #dee2e6",borderRadius:6,fontSize:13,minHeight:64}}>{s?.allergies}</div></div>
              </Row>
              <div style={{marginBottom:14}}><div style={{fontSize:11,color:"#6c757d",marginBottom:3,fontWeight:600}}>Diagnosis</div><div style={{padding:"8px 10px",border:"1px solid #dee2e6",borderRadius:6,fontSize:13,minHeight:50}}>{s?.diagnosis}</div></div>
              <div><div style={{fontSize:11,color:"#6c757d",marginBottom:6,fontWeight:600}}>Checkup Status</div><Bdg s={s?.status||"Pending"}/></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ══════════════════════ DOCTOR DASHBOARD ═════════════════════════════════ */
const DocDash=({user,onLogout})=>{
  const [tab,setTab]=useState("dash");const [students,setStudents]=useState([]);const [stats,setStats]=useState({});const [view,setView]=useState(null);const [loading,setLoading]=useState(true);
  const load=useCallback(async()=>{setLoading(true);try{const[s,st]=await Promise.all([api.getAllStudents(),api.getStats()]);setStudents(s);setStats(st);}catch(e){console.error(e);}finally{setLoading(false);};},[]);
  useEffect(()=>{load();},[load]);
  const nav=[{id:"dash",icon:"☰",label:"Dashboard"},{id:"records",icon:"📋",label:"All Records"},{id:"archived",icon:"🗄",label:"Archived"}];
  const active=students.filter(s=>!s.archived);const arch=students.filter(s=>s.archived);
  if(view)return(<div style={{display:"flex",height:"100vh"}}><Sidebar items={nav} active={tab} onNav={id=>{setTab(id);setView(null);}} onLogout={onLogout}/><MedPanel student={view} onBack={()=>{setView(null);load();}} onSaved={s=>setView(s)} user={user}/></div>);
  const Panel=({title,data})=>(<div style={{background:"#fff",borderRadius:12,border:"1px solid #e9ecef",padding:"20px 24px"}}><div style={{fontFamily:"'Nunito'",fontWeight:800,fontSize:15,marginBottom:16}}>{title}</div><StuTable data={data} onView={setView}/></div>);
  return(
    <div style={{display:"flex",height:"100vh"}}>
      <Sidebar items={nav} active={tab} onNav={id=>{setTab(id);setView(null);}} onLogout={onLogout}/>
      <div style={{flex:1,overflowY:"auto",background:"#f5f7fa"}}>
        <TBar title="Dashboard" sub={`Welcome back, ${user.name.split(" ")[0]}!`} name={user.name} role={user.title} init={user.initials}/>
        {loading?<Spin/>:(
          <div style={{padding:"24px 28px"}} className="fade">
            {tab==="dash"&&<><div style={{display:"flex",gap:16,marginBottom:22,flexWrap:"wrap"}}><StatCard label="Total Students" val={stats.totalStudents} icon="👥"/><StatCard label="Completed Records" val={stats.completedRecords} icon="📄"/><StatCard label="Pending Checkups" val={stats.pendingCheckups} icon="⏳"/></div><Panel title="Recent Submissions" data={active}/></>}
            {tab==="records"&&<Panel title="All Medical Records" data={active}/>}
            {tab==="archived"&&<Panel title="Archived Records" data={arch}/>}
          </div>
        )}
      </div>
    </div>
  );
};

/* ══════════════════════ ADMIN DASHBOARD ══════════════════════════════════ */
const AdminDash=({user,onLogout})=>{
  const [tab,setTab]=useState("dash");const [students,setStudents]=useState([]);const [doctors,setDoctors]=useState([]);const [logs,setLogs]=useState([]);const [stats,setStats]=useState({});const [view,setView]=useState(null);const [loading,setLoading]=useState(true);
  const [msg,setMsg]=useState({text:"",type:""});const [showAdd,setShowAdd]=useState(false);const [newDoc,setNewDoc]=useState({name:"",email:""});const [docPage,setDocPage]=useState(1);const DPER=5;
  const load=useCallback(async()=>{setLoading(true);try{const[s,d,l,st]=await Promise.all([api.getAllStudents(),api.getDoctors(),api.getLogs(),api.getStats()]);setStudents(s);setDoctors(d);setLogs(l);setStats(st);}catch(e){console.error(e);}finally{setLoading(false);};},[]);
  useEffect(()=>{load();},[load]);
  const nav=[{id:"dash",icon:"☰",label:"Dashboard"},{id:"users",icon:"👥",label:"Users"},{id:"logs",icon:"📋",label:"Logs"},{id:"archived",icon:"🗄",label:"Archived"}];
  const title={dash:"Admin Dashboard",users:"User Management",logs:"Logs",archived:"Archived"};
  const sub={dash:"User management and system oversight",users:"Manage the list of users",logs:"System activity logs",archived:"List of archived users"};
  const active=students.filter(s=>!s.archived);const arch=students.filter(s=>s.archived);
  const pagedDocs=doctors.slice((docPage-1)*DPER,docPage*DPER);
  const flash=(text,type="success")=>setMsg({text,type});

  if(view)return(
    <div style={{display:"flex",height:"100vh"}}>
      <Sidebar items={nav} active={tab} onNav={id=>{setTab(id);setView(null);}} onLogout={onLogout}/>
      <div style={{flex:1,overflowY:"auto",background:"#f5f7fa"}}>
        <TBar title={title[tab]} sub={sub[tab]} name={user.name} role={user.title} init={user.initials}/>
        <div style={{padding:"24px 28px"}} className="fade">
          <button onClick={()=>setView(null)} style={{fontSize:13,color:"#2d8a4e",background:"none",border:"none",cursor:"pointer",fontWeight:700,marginBottom:16}}>‹ Back</button>
          <div style={{background:"#fff",borderRadius:12,border:"1px solid #e9ecef",padding:"20px 24px",marginBottom:18}}>
            <div style={{fontFamily:"'Nunito'",fontWeight:800,fontSize:15,marginBottom:16}}>Student Basic Information</div>
            <Row><FBox label="Student No." val={view.id}/><FBox label="Full Name" val={view.name} flex={2}/><FBox label="Date of Birth" val={view.dob}/><FBox label="Gender" val={view.gender}/></Row>
            <Row><FBox label="Department" val={view.dept} flex={2}/><FBox label="Course" val={view.course} flex={2}/><FBox label="Year Level" val={view.year}/></Row>
            <Row mb={12}><FBox label="Address" val={view.address} flex={4}/></Row>
            <Row mb={0}><FBox label="Emergency Contact Name" val={view.ecName} flex={2}/><FBox label="Emergency Contact Number" val={view.ecNumber} flex={2}/></Row>
          </div>
          <div style={{background:"#fff",borderRadius:12,border:"1px solid #e9ecef",padding:"20px 24px"}}>
            <div style={{fontFamily:"'Nunito'",fontWeight:800,fontSize:15,marginBottom:16}}>Medical Information</div>
            <Row><FBox label="Blood Pressure (B/P)" val={view.bp}/><FBox label="Height" val={view.height}/><FBox label="Weight" val={view.weight}/></Row>
            <Row>
              <div style={{flex:1}}><div style={{fontSize:11,color:"#6c757d",marginBottom:3,fontWeight:600}}>Medical History</div><div style={{padding:"8px 10px",border:"1px solid #dee2e6",borderRadius:6,fontSize:13,minHeight:64}}>{view.history}</div></div>
              <div style={{flex:1}}><div style={{fontSize:11,color:"#6c757d",marginBottom:3,fontWeight:600}}>Allergies</div><div style={{padding:"8px 10px",border:"1px solid #dee2e6",borderRadius:6,fontSize:13,minHeight:64}}>{view.allergies}</div></div>
            </Row>
            <div style={{marginBottom:14}}><div style={{fontSize:11,color:"#6c757d",marginBottom:3,fontWeight:600}}>Diagnosis</div><div style={{padding:"8px 10px",border:"1px solid #dee2e6",borderRadius:6,fontSize:13,minHeight:50}}>{view.diagnosis}</div></div>
            <div><div style={{fontSize:11,color:"#6c757d",marginBottom:6,fontWeight:600}}>Checkup Status</div><Bdg s={view.status}/></div>
          </div>
        </div>
      </div>
    </div>
  );

  return(
    <div style={{display:"flex",height:"100vh"}}>
      <Sidebar items={nav} active={tab} onNav={id=>{setTab(id);setView(null);}} onLogout={onLogout}/>
      <div style={{flex:1,overflowY:"auto",background:"#f5f7fa"}}>
        <TBar title={title[tab]} sub={sub[tab]} name={user.name} role={user.title} init={user.initials}/>
        {loading?<Spin/>:(
          <div style={{padding:"24px 28px"}} className="fade">
            {msg.text&&<Alrt text={msg.text} type={msg.type} onClose={()=>setMsg({text:"",type:""})}/>}

            {tab==="dash"&&<>
              <div style={{display:"flex",gap:16,marginBottom:22,flexWrap:"wrap"}}>
                <StatCard label="Total Students" val={stats.totalStudents} icon="👥"/>
                <StatCard label="Total Admins" val={stats.totalAdmins} icon="🛡"/>
                <StatCard label="Total Doctors" val={stats.totalDoctors} icon="👨‍⚕️"/>
                <StatCard label="Active Staff" val={stats.activeStaff} icon="✅"/>
              </div>
              <div style={{background:"#fff",borderRadius:12,border:"1px solid #e9ecef",padding:"20px 24px"}}>
                <div style={{fontFamily:"'Nunito'",fontWeight:800,fontSize:15,marginBottom:16}}>Recent System Activities</div>
                <table><thead><tr><th>ID</th><th>Name</th><th>Role</th><th>Activity</th><th>Date</th><th>Time</th></tr></thead>
                  <tbody>{logs.slice(0,8).map(l=><tr key={l.id}><td style={{fontSize:13}}>{l.id}</td><td style={{fontSize:13}}>{l.name}</td><td><Bdg s={l.role}/></td><td style={{fontSize:13}}>{l.activity}</td><td style={{fontSize:13,color:"#6c757d"}}>{l.date}</td><td style={{fontSize:13,color:"#6c757d"}}>{l.time}</td></tr>)}</tbody>
                </table>
              </div>
            </>}

            {tab==="users"&&<>
              <div style={{background:"#fff",borderRadius:12,border:"1px solid #e9ecef",padding:"20px 24px",marginBottom:20}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                  <div style={{fontFamily:"'Nunito'",fontWeight:800,fontSize:15}}>Doctors</div>
                  <Btn onClick={()=>setShowAdd(true)} v="green">+ Add New User</Btn>
                </div>
                {showAdd&&<div style={{background:"#f4fff7",border:"1px solid #c3e6cb",borderRadius:10,padding:16,marginBottom:16}}>
                  <div style={{fontWeight:700,marginBottom:12}}>Add New Doctor</div>
                  <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                    <input placeholder="Full Name" value={newDoc.name} onChange={e=>setNewDoc(p=>({...p,name:e.target.value}))} style={{flex:1,minWidth:140,padding:"7px 10px",border:"1px solid #dee2e6",borderRadius:6,fontSize:13}}/>
                    <input placeholder="e.g. dr.name@plsp.edu.ph" value={newDoc.email} onChange={e=>setNewDoc(p=>({...p,email:e.target.value}))} style={{flex:1,minWidth:160,padding:"7px 10px",border:"1px solid #dee2e6",borderRadius:6,fontSize:13}}/>
                    <Btn onClick={async()=>{
                      if(!newDoc.name||!newDoc.email){flash("Name and email required","error");return;}
                      if(!/^[^\s@]+@plsp\.edu\.ph$/.test(newDoc.email)){flash("Doctor email must use the @plsp.edu.ph domain","error");return;}
                      try{await api.addDoctor(newDoc);setNewDoc({name:"",email:""});setShowAdd(false);load();flash("Doctor added successfully.");}catch(e){flash(e.message,"error");}
                    }} v="green">Add</Btn>
                    <Btn onClick={()=>setShowAdd(false)} v="outline">Cancel</Btn>
                  </div>
                </div>}
                <table><thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>{pagedDocs.map(d=><tr key={d.id}><td style={{fontSize:13}}>{d.id}</td><td style={{fontSize:13}}>{d.name}</td><td style={{fontSize:13,color:"#6c757d"}}>{d.email}</td><td><Bdg s="Doctor"/></td><td><Bdg s={d.status||"Active"}/></td>
                    <td style={{display:"flex",gap:6}}><Btn sm v="blue">Edit</Btn><Btn sm v="red" onClick={async()=>{if(!window.confirm(`Remove ${d.name}?`))return;try{await api.deleteDoctor(d.id);load();flash("Doctor removed.");}catch(e){flash(e.message,"error");}}}>Remove</Btn></td>
                  </tr>)}</tbody>
                </table>
                <Pager total={doctors.length} page={docPage} perPage={DPER} onChange={setDocPage}/>
              </div>
              <div style={{background:"#fff",borderRadius:12,border:"1px solid #e9ecef",padding:"20px 24px"}}>
                <div style={{fontFamily:"'Nunito'",fontWeight:800,fontSize:15,marginBottom:14}}>Students</div>
                <StuTable data={active} onView={setView} extraCol={s=>(
                  <Btn sm v="yellow" onClick={async()=>{try{await api.archiveStudent(s.id);load();flash(`Student ${s.id} archived.`);}catch(e){flash(e.message,"error");}}}>Archive</Btn>
                )}/>
              </div>
            </>}

            {tab==="logs"&&<div style={{background:"#fff",borderRadius:12,border:"1px solid #e9ecef",padding:"20px 24px"}}>
              <div style={{fontFamily:"'Nunito'",fontWeight:800,fontSize:15,marginBottom:16}}>System Activity Logs</div>
              <table><thead><tr><th>ID</th><th>Name</th><th>Role</th><th>Activity</th><th>Date</th><th>Time</th></tr></thead>
                <tbody>{logs.map(l=><tr key={l.id}><td style={{fontSize:13}}>{l.id}</td><td style={{fontSize:13}}>{l.name}</td><td><Bdg s={l.role}/></td><td style={{fontSize:13}}>{l.activity}</td><td style={{fontSize:13,color:"#6c757d"}}>{l.date}</td><td style={{fontSize:13,color:"#6c757d"}}>{l.time}</td></tr>)}</tbody>
              </table>
            </div>}

            {tab==="archived"&&<div style={{background:"#fff",borderRadius:12,border:"1px solid #e9ecef",padding:"20px 24px"}}>
              <div style={{fontFamily:"'Nunito'",fontWeight:800,fontSize:15,marginBottom:14}}>Archived Students</div>
              <StuTable data={arch} onView={setView} extraCol={s=>(
                <>
                  <Btn sm v="green" onClick={async()=>{try{await api.unarchiveStudent(s.id);load();flash(`Student ${s.id} restored.`);}catch(e){flash(e.message,"error");}}}>Unarchive</Btn>
                  <Btn sm v="red" onClick={async()=>{if(!window.confirm("Permanently delete?"))return;try{await api.deleteStudent(s.id);load();flash("Student deleted.");}catch(e){flash(e.message,"error");}}}>Delete</Btn>
                </>
              )}/>
            </div>}
          </div>
        )}
      </div>
    </div>
  );
};

/* ══════════════════════ ROLE SELECT ══════════════════════════════════════ */
const RoleSelect=({onSelect})=>(
  <LBG>
    <div style={{textAlign:"center",color:"#fff"}} className="fade">
      <div style={{marginBottom:32}}>
        <div style={{width:76,height:76,borderRadius:"50%",border:"4px solid rgba(255,255,255,0.55)",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 14px",background:"rgba(255,255,255,0.1)"}}>
          <svg viewBox="0 0 24 24" width="38" height="38" fill="none"><path d="M12 2v20M2 12h20" stroke="#fff" strokeWidth="3" strokeLinecap="round"/></svg>
        </div>
        <h1 style={{fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:28,margin:0}}>PLSP<span style={{color:"#a8e6c1"}}>MED</span></h1>
        <p style={{fontSize:12,opacity:.7,marginTop:5}}>Medical Record Management System</p>
      </div>
      <p style={{fontSize:13,opacity:.85,marginBottom:24,fontWeight:600}}>Select your role to continue</p>
      <div style={{display:"flex",gap:16,justifyContent:"center",flexWrap:"wrap"}}>
        {[["🎓","Student","student"],["🩺","Clinic Staff","doctor"],["🛡","Administrator","admin"]].map(([icon,label,role])=>(
          <button key={role} onClick={()=>onSelect(role)}
            style={{padding:"20px 26px",borderRadius:14,border:"2px solid rgba(255,255,255,0.3)",background:"rgba(255,255,255,0.1)",color:"#fff",cursor:"pointer",fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:13,minWidth:136}}
            onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.22)"}
            onMouseLeave={e=>e.currentTarget.style.background="rgba(255,255,255,0.1)"}>
            <div style={{fontSize:30,marginBottom:10}}>{icon}</div>{label}
          </button>
        ))}
      </div>
      <p style={{marginTop:30,fontSize:11,opacity:.5,lineHeight:1.8}}>
        Pamantasan ng Lungsod ng San Pablo<br/>Medical Record Management System
      </p>
    </div>
  </LBG>
);

const GenLogin=({expectedRole,onLogin})=>{
  const [f,setF]=useState({email:"",pw:""});const [err,setErr]=useState("");const [loading,setLoading]=useState(false);
  const validate=()=>{
    if(!f.email)return "Email is required.";
    if(!/^[^\s@]+@plsp\.edu\.ph$/.test(f.email))return "Email must use the @plsp.edu.ph domain.";
    if(!f.pw)return "Password is required.";
    return null;
  };
  const go=async()=>{const e=validate();if(e){setErr(e);return;}setLoading(true);setErr("");try{const u=await api.login(f.email,f.pw);if(u.role!==expectedRole)throw new Error("Wrong role for this portal.");onLogin(u);}catch(e){setErr(e.message);}finally{setLoading(false);} };
  return(<LBG><LCard title="Welcome!" subtitle="Medical Record Management System">
    {err&&<Alrt text={err} onClose={()=>setErr("")}/>}
    <LInp placeholder="e.g. name@plsp.edu.ph" icon="✉" value={f.email} onChange={e=>setF(p=>({...p,email:e.target.value}))}/>
    <p style={{fontSize:10,color:"#6c757d",marginTop:-8,marginBottom:10,paddingLeft:4}}>Must use @plsp.edu.ph domain</p>
    <LInp placeholder="Enter your password…" icon="🔒" type="password" value={f.pw} onChange={e=>setF(p=>({...p,pw:e.target.value}))}/>
    <PBtn onClick={go} loading={loading} full>Login</PBtn>
    <div style={{textAlign:"center",marginTop:14}}><button style={{fontSize:11,color:"#2d8a4e",background:"none",border:"none",cursor:"pointer"}}>Forgot Password?</button></div>
  </LCard></LBG>);
};

/* ══════════════════════ APP ROOT ═════════════════════════════════════════ */
export default function App(){
  const [screen,setScreen]=useState("role");const [user,setUser]=useState(null);

  // Restore session from localStorage
  useEffect(()=>{
    const tok=api.getToken();if(!tok)return;
    api.getMe().then(u=>{setUser(u);setScreen(u.role==="student"?"stuDash":u.role==="doctor"?"docDash":"adminDash");}).catch(()=>{api.clearToken();});
  },[]);

  const login=(role)=>(u)=>{setUser(u);setScreen(role==="student"?"stuForm":role==="doctor"?"docDash":"adminDash");};
  const logout=async()=>{await api.logout();setUser(null);setScreen("role");};

  return(<>
    <G/>
    {screen==="role"     &&<RoleSelect onSelect={r=>setScreen(r==="student"?"stuLogin":r==="doctor"?"docLogin":"adminLogin")}/>}
    {screen==="stuLogin" &&<StuLogin onLogin={login("student")} onRegister={()=>setScreen("stuReg")}/>}
    {screen==="stuReg"   &&<StuRegister onBack={()=>setScreen("stuLogin")}/>}
    {screen==="stuForm"  &&user&&<StuForm user={user} onSubmit={()=>setScreen("stuDash")} onCancel={()=>{api.logout();setUser(null);setScreen("role");}}/>}
    {screen==="stuDash"  &&user&&<StuDash user={user} onLogout={logout}/>}
    {screen==="docLogin" &&<GenLogin expectedRole="doctor" onLogin={login("doctor")}/>}
    {screen==="docDash"  &&user&&<DocDash user={user} onLogout={logout}/>}
    {screen==="adminLogin"&&<GenLogin expectedRole="admin" onLogin={login("admin")}/>}
    {screen==="adminDash"&&user&&<AdminDash user={user} onLogout={logout}/>}
  </>);
}
