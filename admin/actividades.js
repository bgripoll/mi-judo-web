"use strict";
async function actividadesClub(panel,estado,navegar){
 const rpc=async(n,p)=>resultadoClub(await clienteClub.rpc(n,p));
 const {cursos,hoy}=await rpc("mi_judo_temporadas");
 if(!cursos.length){panel.textContent="Crea primero una temporada en Inicio.";return;}
 const esc=x=>escapeHTML(String(x??"")), fecha=d=>d.split("-").reverse().join("/");
 const eur=n=>(n/100).toLocaleString("es-ES",{style:"currency",currency:"EUR"});
 const tipos=["Campeonato","Curso","Exhibición","Entrenamiento","Otra"];
 const medallas=["Oro","Plata","Bronce"];
 const opt=(lista,valor)=>lista.map(x=>{
  const [v,s]=Array.isArray(x)?x:[x,x];
  return `<option value="${esc(v)}" ${v===valor?"selected":""}>${esc(s)}</option>`;
 }).join("");
 const btn=(k,label,v="")=>`<button type="button" class="text-button" data-act="${k}" data-val="${esc(v)}">${esc(label)}</button>`;
 const guardar=s=>`<button class="button button-dark">${s}</button>`;
 const rango=e=>fecha(e.inicio)+(e.fin!==e.inicio?" – "+fecha(e.fin):"");
 let curso=(cursos.find(t=>t.temporada===+estado.curso)||cursos.find(t=>t.inicio<=hoy&&t.fin>=hoy)||cursos[0]).temporada;
 let datos=await rpc("mi_judo_actividades"),vista="agenda",id=null,persona="",tipo="",mes="",ocupado=false;
 const evento=()=>datos.eventos.find(x=>x.id===id);
 const socio=a=>datos.socios.find(x=>x.id===a)?.nombre||"";
 const periodo=()=>cursos.find(t=>t.temporada===curso);
 const listado=()=>datos.eventos.filter(x=>!curso||x.temporada===curso);
 const selector=()=>`<label>Temporada<select data-f="curso">${opt([[0,"Todo el historial"],...cursos.map(c=>[c.temporada,rango(c)])],curso)}</select></label>`;
 function agenda(){
  const todos=listado(),filas=todos.filter(x=>(!tipo||tipo===x.tipo)&&(!mes||x.inicio.slice(0,7)===mes));
  let ultimo="";
  return selector()+`<div class="par31"><label>Mes de inicio<select data-f="mes">${opt([["","Todos"],...Array.from(new Set(todos.map(x=>x.inicio.slice(0,7)))).map(m=>[m,m.split("-").reverse().join("/")])],mes)}</select></label>
  <label>Tipo<select data-f="tipo">${opt([["","Todos"],...tipos],tipo)}</select></label></div>
  <p>${filas.length} actividades · ${filas.filter(x=>x.estado==="Prevista").length} previstas</p>`+
  filas.map(x=>{
   const m=x.inicio.slice(0,7),cab=m===ultimo?"":`<h3>${new Date(x.inicio+"T12:00").toLocaleDateString("es-ES",{month:"long",year:"numeric"})}</h3>`;
   ultimo=m;
   return cab+`<button class="fila31" data-act="abrir" data-val="${x.id}"><span>${rango(x)} · ${esc(x.estado)}</span><strong>${esc(x.nombre)}</strong>
   ${esc(x.lugar)} · ${esc(x.papel)} · ${x.lista.length} inscritos</button>`;
  }).join("");
 }
 function palmares(){
  const logros=listado().filter(x=>x.estado==="Celebrada").flatMap(x=>x.lista.filter(i=>(!persona||i.alumno===persona)&&(i.medalla||i.logro||i.puesto)).map(i=>({x,i}))).reverse();
  return selector()+`<button type="button" class="button button-dark" data-act="logro">+ Registrar logro</button><label>Palmarés<select data-f="persona">${opt([["","Todo el club"],...datos.socios.map(s=>[s.id,s.nombre])],persona)}</select></label>
  <div class="podio31">${medallas.map(m=>`<div>${m}<strong>${logros.filter(r=>r.i.medalla===m).length}</strong></div>`).join("")}</div>
  <h3>${logros.length} resultados</h3>`+logros.map(({x,i})=>`<button class="fila31" data-act="abrir" data-val="${x.id}"><span>${fecha(x.inicio)} · ${esc(x.nombre)}</span>
  <strong>${esc(socio(i.alumno))}</strong>${esc([i.categoria,i.puesto&&i.puesto+".º",i.medalla,i.logro].filter(Boolean).join(" · "))}</button>`).join("");
 }
 function registrarLogro(){
  const celebradas=listado().filter(x=>x.estado==="Celebrada"&&x.lista.length);
  const candidatas=listado().filter(x=>x.estado!=="Cancelada"&&x.inicio<=hoy);
  return `<h3>Registrar logro</h3>${celebradas.length?`<label>Actividad celebrada<select data-evento-logro>${opt([["","Elige la actividad"],...celebradas.map(x=>[x.id,fecha(x.inicio)+" · "+x.nombre])],"")}</select></label>
  <div data-atleta></div><div data-resultado></div>`:""}
  <details ${celebradas.length?"":"open"}><summary>¿Falta la actividad o el alumno?</summary>
  <p>La actividad debe estar marcada como celebrada y el alumno debe estar inscrito. Abre la ficha para editar el estado o inscribir al socio.</p>
  ${candidatas.map(x=>btn("abrir",x.nombre+" · "+fecha(x.inicio),x.id)).join("")}
  ${btn("nueva","+ Crear actividad")}</details>`;
 }
 function editar(e){
  const c=periodo(),dia=hoy>=c.inicio&&hoy<=c.fin?hoy:c.inicio;
  return `<h3>${e.id?"Editar actividad":"Nueva actividad"}</h3><p>${rango(c)}</p><form data-form="${e.id?"editar":"crear"}">
  <label>Nombre de la actividad<input placeholder="Ej. Copa de Andalucía" name="nombre" required minlength="2" maxlength="100" value="${esc(e.nombre)}"></label>
  <label>Tipo<select name="tipo">${opt(tipos,e.tipo)}</select></label>
  <label>El club<select name="papel">${opt(["Organiza","Participa","Organiza y participa"],e.papel)}</select></label>
  <label>Lugar<input name="lugar" required maxlength="120" value="${esc(e.lugar)}"></label>
  ${["inicio","fin"].map(k=>`<label>${k==="inicio"?"Desde":"Hasta"}<input name="${k}" type="date" min="${c.inicio}" max="${c.fin}" value="${e[k]||dia}" required></label>`).join("")}
  <label>Estado<select name="estado">${opt(["Prevista","Celebrada","Cancelada"],e.estado)}</select></label>
  <label>Derechos de inscripción<select name="tarifa">${opt([["","Sin cargo"],["campeonato","Tarifa de campeonato"],["curso","Tarifa de curso"]],e.tarifa)}</select></label>
  <p>La inscripción no genera un cargo automático. Podrás revisar cada importe antes de emitirlo.</p>
  <label>Notas<textarea name="nota" maxlength="1000">${esc(e.nota)}</textarea></label>${guardar("Guardar actividad")}</form>`;
 }
 function participante(i,e){
  const cargo=i.importe!=null,activa=e.estado!=="Cancelada";
  return `<details><summary>${esc(socio(i.alumno))} · ${esc(i.medalla||i.categoria||"Inscripción")}</summary>
  ${cargo?`<p>Cargo ${eur(i.importe)} · Pendiente ${eur(i.importe-i.pagado)}</p>`+(i.importe>i.pagado?btn("cobros","Ir a cobros",i.alumno):"<strong>Sin saldo pendiente</strong>"):e.tarifa&&activa?btn("simular","Calcular derechos",i.alumno):""}
  ${e.estado==="Celebrada"?`<form data-form="resultado"><input type="hidden" name="alumno" value="${i.alumno}">
  <label>Categoría<input name="categoria" maxlength="80" value="${esc(i.categoria)}"></label>
  <label>Puesto<input type="number" min="1" max="9999" name="puesto" value="${esc(i.puesto)}"></label>
  <label>Medalla<select name="medalla">${opt([["","Sin medalla"],...medallas],i.medalla)}</select></label>
  <label>Logro o reconocimiento<textarea name="logro" maxlength="250">${esc(i.logro)}</textarea></label>${guardar("Guardar resultado")}</form>`:""}
  ${!cargo?btn("baja","Retirar inscripción",i.alumno):""}</details>`;
 }
 function ficha(e){
  const libres=datos.socios.filter(s=>!e.lista.some(i=>i.alumno===s.id));
  return `<h3>${esc(e.nombre)}</h3><p>ACT-${e.numero} · ${esc(e.tipo)} · ${esc(e.estado)}</p><p>${rango(e)}<br>${esc(e.lugar)} · ${esc(e.papel)}</p>
  <p>${esc(e.nota)}</p>${btn("editar","Editar actividad")}
  ${libres.length&&e.estado!=="Cancelada"?`<details><summary>Inscribir socio</summary><form data-form="inscribir"><label>Socio<select required name="alumno">${opt([["","Elige socio"],...libres.map(s=>[s.id,s.nombre])],"")}</select></label>
  <label>Categoría<input name="categoria" maxlength="80"></label>${guardar("Confirmar inscripción")}</form></details>`:""}
  <h3>Inscripciones · ${e.lista.length}</h3>${e.estado==="Prevista"?"<p>Para registrar resultados, edita la actividad y márcala como celebrada.</p>":""}
  ${e.lista.map(i=>participante(i,e)).join("")}
  <details><summary>Documentos y fotografías · ${e.archivos.length}</summary>
  ${e.archivos.map(x=>`<div>${btn("descargar",x.nombre,x.id)} ${btn("retirar","Eliminar",x.id)}</div>`).join("")}
  <form data-form="adjuntar"><label>Archivo privado · PDF, JPG o PNG hasta 2 MiB<input name="archivo" required type="file" accept="image/png,image/jpeg,application/pdf"></label>
  <p>Solo administración. Comprueba los permisos de imagen antes de subir fotografías.</p>${guardar("Adjuntar")}</form></details>`;
 }
 function pintar(aviso=""){
  const e=evento();
  panel.innerHTML=`<section class="eco bf cq cb tes act31"><h2>Actividades</h2>
  ${vista==="agenda"||vista==="palmares"?`<nav class="sc-tabs"><button data-act="agenda" aria-pressed="${vista==="agenda"}">Agenda</button><button data-act="palmares" aria-pressed="${vista==="palmares"}">Palmarés</button><button data-act="nueva">+ Crear actividad</button></nav>`:btn("volver","← Volver")}
  <p role="status">${esc(aviso)}</p>${vista==="agenda"?agenda():vista==="palmares"?palmares():vista==="logro"?registrarLogro():vista==="ficha"?ficha(e):editar(e||{})}</section>`;
 }
 let anterior="agenda",previo=curso;
 if(estado.abrirEvento){
  id=estado.abrirEvento;delete estado.abrirEvento;
  if(evento()){curso=evento().temporada;vista="ficha";}else id=null;
 }
 panel.onchange=ev=>{
  const x=ev.target;
  if(x.name==="inicio"){
   const fin=x.form.elements.fin;
   if(fin.value===x.defaultValue||fin.value<x.value)fin.value=x.value;
   fin.min=x.value;
  }
  if(x.matches("[data-evento-logro]")){
   id=x.value||null;
   panel.querySelector("[data-resultado]").replaceChildren();
   panel.querySelector("[data-atleta]").innerHTML=id?`<label>Alumno inscrito<select data-elegir-logro>${opt([["","Elige al alumno"],...evento().lista.map(i=>[i.alumno,socio(i.alumno)+(i.logro||i.puesto||i.medalla?" · Editar resultado":"")])],"")}</select></label>`:"";
   return;
  }
  if(x.matches("[data-elegir-logro]")){
   const zona=panel.querySelector("[data-resultado]");zona.replaceChildren();
   if(x.value){
    const t=document.createElement("template");
    t.innerHTML=participante(evento().lista.find(i=>i.alumno===x.value),evento());
    zona.append(t.content.querySelector("form"));
   }
   return;
  }
  if(!x.dataset.f)return;
  if(x.dataset.f==="curso"){curso=+x.value;if(curso)estado.curso=String(curso);mes="";}
  if(x.dataset.f==="tipo")tipo=x.value;
  if(x.dataset.f==="persona")persona=x.value;
  if(x.dataset.f==="mes")mes=x.value;
  pintar();
 };
 async function actuar(k,v,f){
  if(ocupado)return;
  ocupado=true;
  const e=evento(),base={id,revision:e?.revision};
  const llamar=(accion,d)=>rpc("mi_judo_evento",{accion,datos:{...base,...d}});
  const zona=panel.querySelector(".act31");
  zona.inert=true;
  try{
   if(k==="agenda"||k==="palmares"){vista=k;id=null;}
   else if(k==="logro"){anterior="palmares";previo=curso;id=null;vista="logro";}
   else if(k==="abrir"||k==="nueva"){
    anterior=vista==="logro"?"palmares":vista;previo=curso;id=v||null;curso=evento()?.temporada||curso||cursos.find(t=>t.inicio<=hoy&&t.fin>=hoy)?.temporada||cursos[0].temporada;vista=id?"ficha":"editar";
   }else if(k==="volver"){
    if(vista==="editar"&&id)vista="ficha";
    else{vista=anterior;curso=previo;id=null;}
   }else if(k==="editar"&&!f)vista="editar";
   else if(k==="cobros"){estado.curso=String(curso);estado.cobrar=v;estado.origen={nombre:e.nombre,actividad:e.id,numero:e.numero,alumno:v,curso:e.temporada};return navegar("cobros");}
   else if(k==="descargar"){
    const r=await llamar(k,{archivo:v}),ext={"application/pdf":"pdf","image/jpeg":"jpg","image/png":"png"}[r.tipo];
    return documentosTes.bajar(Uint8Array.from(atob(r.base64),c=>c.charCodeAt(0)),r.tipo,"ACT-"+e.numero+"-"+v+"."+ext);
   }else{
    let d=f?Object.fromEntries(new FormData(f)):{};
    if(k==="resultado"&&!d.puesto&&!d.medalla&&!d.logro.trim()){
     const antes=e.lista.find(i=>i.alumno===d.alumno);
     if(antes.medalla||antes.puesto||antes.logro){if(!confirm("¿Retirar este resultado del palmarés?"))return;}
     else if(vista==="logro")throw Error("Indica el puesto, una medalla o un reconocimiento.");
    }
    if(k==="adjuntar")d={nombre:d.archivo.name,...await documentosTes.archivo(d.archivo)};
    if(k==="baja"||k==="retirar"){
     if(!confirm(k==="baja"?"¿Retirar la inscripción de "+socio(v)+"?":"¿Eliminar este archivo definitivamente?"))return;
     d=k==="baja"?{alumno:v}:{archivo:v};
    }
    if(k==="simular"){
     const plan=await llamar(k,{alumno:v}),x=plan.filas[0];
     if(!confirm(socio(v)+" · "+x.titulo+"\n"+x.detalle+" · "+eur(x.importe)+"\n¿Emitir el cargo con fecha "+fecha(e.inicio)+"?"))return;
     k="emitir";d={alumno:v,plan};
    }
    const guardado=await llamar(k,{...d,temporada:curso});
    try{datos=await rpc("mi_judo_actividades");}catch{throw Error("Cambio guardado. Vuelve a abrir Actividades para actualizar.");}
    if(k==="resultado"&&vista==="logro"){persona=d.alumno;vista="palmares";id=null;pintar("Palmarés actualizado.");window.scrollTo(0,0);return;}
    id=guardado;vista="ficha";pintar(k==="emitir"?"Cargo emitido. Disponible en Cobros y recibos.":"Cambios guardados.");window.scrollTo(0,0);return;
   }
   pintar();window.scrollTo(0,0);
  }catch(err){const msg=zona.querySelector("[role=status]");msg.textContent=err.message;msg.scrollIntoView();}
  finally{zona.inert=false;ocupado=false;}
 }
 panel.onclick=ev=>{const b=ev.target.closest("[data-act]");if(b)actuar(b.dataset.act,b.dataset.val);};
 panel.onsubmit=ev=>{ev.preventDefault();actuar(ev.target.dataset.form,null,ev.target);};
 pintar();
}
