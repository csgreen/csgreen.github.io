"use client"
import {useState,useEffect,useRef} from 'react'
import {MapPin,LayoutGrid,BookOpen,History,MessagesSquare,Lightbulb,Images,ListChecks,Plus,Search,X,Ruler,TreeDeciduous,ChevronRight,Landmark,Map as MapIcon,FileText,HelpCircle,Camera,Link2,Pencil,NotebookPen} from 'lucide-react'
const tabs=['Overview','Research log','Timeline','Outreach','Hypotheses','Gallery','Next steps'],icons=[LayoutGrid,BookOpen,History,MessagesSquare,Lightbulb,Images,ListChecks]
const types=['Evidence','Measurement','Outreach','Campaign','Hypothesis','Photo or sketch','Next step','Question','Note'],glyph=[FileText,Ruler,MessagesSquare,Landmark,Lightbulb,Camera,ListChecks,HelpCircle,NotebookPen]
const both='Both trees'
const seed=[
['Next step','Look up both trees in the SDOT inventory','','SDOT Trees',{url:'https://data.seattle.gov/dataset/SDOT-Trees/gapw-b2rf',notes:'Save each ID and any planting date as a separate evidence entry. Check what each date represents.'}],
['Next step','Check older planting records at the Municipal Archives','','Seattle Municipal Archives',{url:'https://www.seattle.gov/city-archives/about-us'}],
['Next step','Ask longtime neighbors for street photos'],
['Next step','Record trunk measurements for each tree'],
['Question','Were both maples planted in the same year?'],
['Question','What is the earliest photo showing each tree?'],
].map(([type,title,date='',source='',extra={}],i)=>({type,title,date,source,id:'seed'+i,tree:both,confidence:type==='Hypothesis'?'Low':'Unrated',...extra}))
const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Los_Angeles'})
const task=d=>['Next step','Question'].includes(d.type)
const dated=(a,b)=>(b.date||'').localeCompare(a.date||'')
function stamp(date){if(!date)return 'Undated';return date.length===4?date:new Date(date+'-01-01'.slice(0,10-date.length)+'T12:00').toLocaleDateString('en-US',{month:'short',year:'numeric',day:date.length===10?'numeric':undefined})}
export default function Page(){
const [data,set]=useState(seed),[page,P]=useState(0),[tree,T]=useState('All trees'),[query,Q]=useState(''),[kind,K]=useState('All types'),[draft,D]=useState(null),[busy,B]=useState(false),[error,E]=useState(''),[ready,R]=useState(false)
const modal=useRef(),file=useRef()
function merge(old,arr){return [...new Map([...old,...arr].map(d=>[d.id,d])).values()].sort((a,b)=>(b.updated||0)-(a.updated||0))}
useEffect(()=>{records().then(a=>{set(merge(seed,a));R(true)}).catch(()=>E('Could not load the journal. Refresh to retry.'))},[])
useEffect(()=>{if(draft)modal.current.showModal();else modal.current.close()},[!!draft])
const names=['Tree A','Tree B'],profile=n=>data.find(d=>d.id===n)||{id:n,title:n,type:'Profile',tree:n,species:'Norway maple'},label=n=>names.includes(n)?profile(n).title:n
const all=data.filter(d=>!d.deleted&&d.type!=='Profile'),rows=all.filter(d=>(tree==='All trees'||tree===d.tree||d.tree===both)&&JSON.stringify({...d,image:null}).toLowerCase().includes(query.toLowerCase()))
const log=rows.filter(d=>!task(d)&&d.type!=='Hypothesis'),tasks=rows.filter(task).sort((a,b)=>Number(!!a.done)-Number(!!b.done))
const lists=[[],rows.filter(d=>kind==='All types'||kind===d.type),log.slice().sort(dated),rows.filter(d=>d.type==='Outreach'),rows.filter(d=>d.type==='Hypothesis'),rows.filter(d=>d.image||d.type==='Photo or sketch'),tasks]
function go(i,n='All trees'){P(i);T(n);Q('');K('All types');window.scrollTo(0,0)}
function add(type){D({type,id:crypto.randomUUID(),tree:tree==='All trees'?(type==='Measurement'?names[0]:both):tree,date:['Measurement','Note','Outreach'].includes(type)?day():'',confidence:'Unrated',status:'Planned'})}
async function save(d,upload){
 B(true);E('')
 try{
 const item={...d,updated:Date.now()}
 if(upload){
 if(!/^image\/(png|jpeg|webp|gif)$/.test(upload.type)||upload.size>15000000)throw Error("Use a JPG, PNG, GIF or WebP under 15 MB.")
 item.image=await new Promise((ok,fail)=>{let fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=()=>fail(Error("Image could not be read"));fr.readAsDataURL(upload)})
 }
 await records(item);set(a=>merge(a,[item]));D(null)
 }catch(e){E(e.message)}finally{B(false)}
}
function render(d){
 const Icon=glyph[types.indexOf(d.type)]||MapIcon
 return <article key={d.id} className={(d.done?'done ':'')+(page===4||page===5?'box ':'')+'row'}>
 {task(d)?<input aria-label={'Complete '+d.title} disabled={busy||!ready} type="checkbox" checked={!!d.done} onChange={()=>save({...d,done:!d.done})}/>:page===2?<time>{stamp(d.date)}</time>:page!==5&&<span className={'symbol s'+types.indexOf(d.type)}><Icon/></span>}
 <button className="detail" onClick={()=>D(d)}>
 {page===5&&d.image&&<img src={d.image} alt={d.title}/>}
 <strong>{d.title}</strong>
 {(!task(d)||page!==0)&&<small>{d.type} · {label(d.tree)}{d.type==='Outreach'?' · '+d.status:d.confidence&&d.confidence!=='Unrated'?' · '+d.confidence+' confidence':''}</small>}
 {page!==0&&<>{d.source&&<small>{d.source}</small>}{d.type==='Measurement'&&<p>{metrics(d)}</p>}{d.period&&<p>{d.period}</p>}<p>{d.notes}</p>{d.support&&<p><b>Supporting evidence</b><br/>{d.support}</p>}{d.against&&<p><b>Gaps & counterevidence</b><br/>{d.against}</p>}</>}
 </button>
 {page!==2&&page!==4&&page!==5&&!task(d)&&<time>{stamp(d.date)}</time>}
 {page!==0&&/^https?:\/\//i.test(d.url)&&<a href={d.url} target="_blank" rel="noreferrer" aria-label="Open source"><Link2/></a>}
 </article>
}
function diameter(d){return d.diameter||(d.circ?(d.circ/Math.PI).toFixed(1):'')}
function metrics(d){return [diameter(d)&&diameter(d)+' in diameter',d.circ&&d.circ+' in around',d.age&&d.age+' yrs'].filter(Boolean).join(' · ')}
function card(n,i){
 const p=profile(n),ms=all.filter(d=>d.tree===n&&d.type==='Measurement').sort(dated),dia=diameter(ms.find(d=>diameter(d))||{}),age=ms.find(d=>d.age)?.age
 return <section className={'tree box t'+i} key={n}><img alt="" src={'./'+n.slice(-1)+'.webp'}/><div><button className="edit" aria-label={'Edit '+n} onClick={()=>D(p)}><Pencil size={16}/></button><h2>{p.title}</h2><div className="species">{p.species}</div>
 <div className="stat"><Ruler/>Trunk diameter<b>{dia?dia+' in':'—'}</b></div><div className="stat"><History/>Estimated age<b>{age?age+' yrs':'—'}</b></div>
 <button className="view" onClick={()=>go(7,n)}>View tree <ChevronRight size={16}/></button></div></section>
}
function select(value,opts,fn){return <select aria-label={opts[0]} value={value} onChange={e=>fn(e.target.value)}>{opts.map(o=><option key={o} value={o}>{label(o)}</option>)}</select>}
const d=draft||{},update=(k,v)=>D({...d,[k]:v})
function field(k,l,opt,wide=false){const props={value:d[k]||'',onChange:e=>update(k,e.target.value),required:k==='title'}
return <label className={wide?'wide':''}>{l}{Array.isArray(opt)?select(d[k]||opt[0],opt,v=>D({...d,[k]:v,...(v==='Measurement'&&d.tree===both?{tree:names[0]}:{})})):opt==='area'?<textarea {...props}/>:<input {...props} type={opt||'text'} min="0" step="any" pattern={k==='date'?'[0-9]{4}(-[0-9]{2}(-[0-9]{2})?)?':undefined}/>}</label>}
const defaultType=['Evidence','Evidence','Evidence','Outreach','Hypothesis','Photo or sketch','Next step','Measurement'][page]
return <><header><div className="wrap top"><div className="brand"><svg width="40" height="40" viewBox="0 0 40 40">{[4,8,12,16,19].map((r,i)=><ellipse key={r} cx={18+i*.5} cy={20} rx={r*.91} ry={r} transform={'rotate('+i*13+' 20 20)'} fill="none" stroke="currentColor" strokeWidth="1.6"/>)}</svg>Two Maples</div><span className="place"><MapPin/>Seattle, WA</span><button className="search" aria-label="Search journal" onClick={()=>{go(1);setTimeout(()=>document.querySelector('input[type=search]')?.focus(),50)}}><Search/></button><button className="primary" onClick={()=>add(defaultType)}><Plus/>Add entry</button></div>
<nav className="wrap">{tabs.map((t,i)=>{const I=icons[i];return <button key={t} className={page===i?'active':''} onClick={()=>go(i)}><I/>{t}</button>})}</nav></header>
<main className="wrap"><div className="bar"><small>Saved in this browser only. Clearing site data removes your journal.</small><button onClick={()=>{let a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(all.concat(data.filter(x=>x.type==='Profile')))],{type:"application/json"}));a.download="my-tree-notes.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}} disabled={!ready}>Export notes</button></div>{error&&<p role="alert">{error}</p>}
{page===7&&<button onClick={()=>go(0)}>Back to overview</button>}
<div className="head"><h1>{page===7?label(tree):page?tabs[page]:'Research overview'}</h1>{page>0&&page!==7&&select(tree,['All trees',...names,both],T)}{page===7&&<button onClick={()=>D(profile(tree))}><Pencil/>Edit profile</button>}</div>
{(!page||page===7)&&<div className="pair">{page===7?<>{card(tree,names.indexOf(tree))}<section className="box panel"><h2>Field notes</h2><p>{profile(tree).notes||'Add the exact location and identifying features in the tree profile.'}</p><button className="primary" onClick={()=>add('Measurement')}><Plus/>Add measurement</button></section></>:names.map(card)}</div>}
{!page?<div className="columns">{[log,tasks].map((list,i)=><section className="box panel" key={i}><div className="bar"><h2>{i?'Next steps':'Recent entries'}</h2><button onClick={()=>go(i?6:1)}>View all <ChevronRight size={16}/></button></div>
{list.filter(d=>!d.done).slice(0,4).map(render)}{!list.filter(d=>!d.done).length&&<p>No open entries.</p>}{i===1&&<button className="view" onClick={()=>add('Next step')}><Plus/>Add next step</button>}</section>)}</div>:<>
{page===1&&<div className="filters"><input type="search" placeholder="Search entries, notes or sources" value={query} onChange={e=>Q(e.target.value)}/>{select(kind,['All types',...types],K)}</div>}
{page===6&&<button className="view" onClick={()=>add('Question')}><Plus/>Add question</button>}
{page===7&&<h2>Individual & shared entries</h2>}
{page===2&&<p>Newest first by event date. Undated records appear last. Hypotheses stay separate.</p>}
{page===5&&<p>Upload photos or sketches to any entry. Open an image to view its source and notes.</p>}
<div className={page===4||page===5?'grid':'box panel list'}>{(lists[page]||rows).map(render)}{!(lists[page]||rows).length&&<button className="view" onClick={()=>add(defaultType)}><Plus/>Add {defaultType.toLowerCase()}</button>}</div></>}
</main>
<dialog ref={modal} onCancel={()=>D(null)}>{draft&&<form onSubmit={e=>{e.preventDefault();if(d.date&&(!Number.isFinite(Date.parse(d.date))||!new Date(d.date).toISOString().startsWith(d.date))){E('Check the date. Use YYYY, YYYY-MM or YYYY-MM-DD.');return}save(d,file.current?.files[0])}}>
<div className="bar wide"><h2>{d.type==='Profile'?'Tree profile':data.some(a=>a.id===d.id)?'Edit entry':'Add entry'}</h2><button type="button" aria-label="Close" onClick={()=>D(null)}><X/></button></div>
{d.type==='Profile'?<>{field('title','Tree name')}{field('species','Species')}</>:<>
{field('type','Entry type',types)}{field('tree','Applies to',d.type==='Measurement'?names:[both,...names])}
{field('title','Title',null,true)}
{field('date','Date (YYYY, YYYY-MM or YYYY-MM-DD)')}{field('confidence','Confidence',['Unrated','Low','Medium','High'])}
{field('source','Source or contact')}{field('url','Source link','url')}
{d.type==='Measurement'&&<>{field('circ','Circumference (in)','number')}{field('diameter','Diameter (in)','number')}{field('height','Measurement height (in)','number')}{field('age','Estimated age (years or range)')}<small className="wide">Leave diameter blank to calculate it from circumference. Record the estimation method below.</small></>}
{d.type==='Outreach'&&<>{field('status','Status',['Planned','Awaiting reply','Replied','Closed'])}{field('follow','Follow-up','date')}</>}
{['Hypothesis','Campaign'].includes(d.type)&&field('period','Possible planting period',null,true)}
{d.type==='Hypothesis'&&<>{field('support','Supporting evidence','area')}{field('against','Gaps & counterevidence','area')}</>}
</>}
{field('notes',d.type==='Hypothesis'?'Who planted the trees and why?':'Notes','area',true)}
{d.image&&<a className="wide" href={d.image} target="_blank"><img style={{width:'100%'}} src={d.image} alt={d.title}/></a>}
{d.type!=='Profile'&&<label className="wide">{d.image?'Replace image':'Photo or sketch'}<input type="file" ref={file} accept="image/jpeg,image/png,image/webp,image/gif"/></label>}
{error&&<p className="wide" role="alert">{error}</p>}
<div className="wide bar">{d.type!=='Profile'&&data.some(a=>a.id===d.id)&&<button disabled={busy||!ready} style={{color:'#963828'}} type="button" onClick={()=>confirm('Delete this entry and any attached image?')&&save({id:d.id,deleted:true})}>Delete</button>}<button className="primary" style={{marginLeft:'auto'}} disabled={busy||!ready}>{busy?'Saving…':'Save changes'}</button></div>
</form>}</dialog></>}

import {createRoot} from 'react-dom/client'
function records(item){
 return new Promise((resolve,reject)=>{
 const req=indexedDB.open('maple-journal-'+location.pathname.replace(/index\.html$/, ''),1)
 req.onupgradeneeded=()=>req.result.createObjectStore('entries',{keyPath:'id'})
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>{
 const db=req.result,tx=db.transaction('entries',item?'readwrite':'readonly'),table=tx.objectStore('entries')
 const query=item?table.put(item):table.getAll()
 tx.oncomplete=()=>{db.close();resolve(query.result)}
 tx.onabort=()=>{db.close();reject(tx.error)}
 }
 })
}
createRoot(document.getElementById('root')).render(<Page/>)
