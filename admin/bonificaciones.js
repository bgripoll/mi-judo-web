"use strict";
async function beneficiosClub(panel,estado){
 const {cursos,hoy}=resultadoClub(await clienteClub.rpc("mi_judo_temporadas"));
 if(!cursos.length){panel.textContent="Crea primero una temporada en Inicio.";return;}
 const esc=v=>escapeHTML(String(v??""));
 const euros=n=>(n/100).toLocaleString("es-ES",{style:"currency",currency:"EUR"});
 const fecha=d=>d?d.split("-").reverse().join("/"):"Sin fin";
 const opciones=(lista,id)=>lista.map(([k,t])=>`<option value="${esc(k)}" ${id===k?"selected":""}>${esc(t)}</option>`).join("");
 const tipos={exencion:"Exención total",porcentaje:"Descuento en %",descuento:"Descuento en euros",especial:"Precio especial"};
 const criterios={socios:"Socios activos",federados:"Federados",deportistas:"Deportistas federados"};
 let c=cursos.find(t=>t.temporada===+estado.curso)||cursos[0],dia,unidad="",individual=false,turno=0;
 function iniciar(){dia=hoy<c.inicio?c.inicio:hoy>c.fin?c.fin:hoy;}
 iniciar();
 async function abrir(mensaje=""){
  const peticion=++turno,curso=c.temporada;
  panel.innerHTML='<p role="status">Consultando familias…</p>';
  const datos=resultadoClub(await clienteClub.rpc("mi_judo_beneficios",{curso,dia}));
  if(peticion!==turno||!panel.isConnected)return;
  const {socios,miembros,familias,conceptos,ayudas,revisiones}=datos;
  const persona=new Map(socios.map(s=>[s.id,s]));
  const vigente=b=>b.desde<=dia&&(!b.hasta||b.hasta>=dia);
  const lista=f=>miembros.filter(m=>m.unidad===f.id&&vigente(m)).map(m=>persona.get(m.alumno));
  const socio=`<label>Socio<select name="alumno" required><option value="">Selecciona un socio</option>${opciones(socios.map(s=>[s.id,s.nombre]))}</select></label>`;
  const periodo=`<label>Desde<input type="date" name="desde" min="${c.inicio}" max="${c.fin}" value="${dia}" required></label>
   <label>Hasta, incluido · opcional<input type="date" name="hasta"></label><small>Sin fecha final seguirá vigente en las siguientes temporadas.</small>`;
  function formulario(accion,campos,texto){
   return `<form data-beneficio="${accion}">${campos}<button class="button button-dark">${texto}</button><p role="alert"></p></form>`;
  }
  function cerrar(b,accion){
   if(b.hasta&&b.hasta<dia)return "";
   return `<details><summary>${accion==="retirar"?"Retirar miembro":"Finalizar bonificación"}</summary>
    ${formulario(accion,`<input type="hidden" name="id" value="${b.id}"><label>Último día incluido<input name="hasta" type="date" min="${b.desde}" required></label>`,"Confirmar fin")}</details>`;
  }
  function calcular(f){
   const integrantes=lista(f);
   const reglas=conceptos.filter(x=>x.criterio!=="sin").map(x=>{
    const n=integrantes.filter(s=>x.criterio==="socios"?s.activo:x.criterio==="federados"?s.federado:s.federado&&s.deportista).length;
    const dudas=x.criterio==="deportistas"?integrantes.filter(s=>s.federado&&s.deportista==null).length:0;
    return {x,n,aplica:n>=3,duda:n<3&&n+dudas>=3};
   });
   const cruces=ayudas.filter(b=>vigente(b)&&integrantes.some(s=>s.id===b.alumno)&&reglas.some(r=>r.aplica&&r.x.id===b.concepto));
   const firma=JSON.stringify([cruces.map(b=>b.id).sort(),integrantes.map(s=>[s.id,s.activo,s.federado,s.deportista]),reglas.map(r=>[r.x.id,r.x.criterio,r.x.importe,r.x.familiar])]);
   const revision=revisiones.find(r=>r.unidad===f.id);
   const revisada=revision?.firma===firma;
   const pendiente=!revisada&&(reglas.some(r=>r.aplica)||!!revision);
   const resumen=pendiente?"Revisar pagos anteriores":revisada?(revision.decision==="ajustar"?"Ajuste autorizado":"Mantener pagos anteriores"):reglas.some(r=>r.duda)?"Verificar licencias":"Sin ajuste pendiente";
   return {reglas,firma,resumen,pendiente,cruces};
  }
  const f=familias.find(x=>x.id===unidad);
  const ficha=`<label>Nombre de la unidad<input name="nombre" maxlength="90" value="${esc(f?.nombre)}" required></label>
   <label>Responsable económico<input name="responsable" maxlength="160" value="${esc(f?.responsable)}" required></label>`;
  panel.innerHTML=`<section class="eco bf"><h2>Familias y bonificaciones</h2>
   <div class="bf-fechas"><label>Temporada<select data-periodo>${opciones(cursos.map(t=>[t.temporada,t.inicio.slice(0,4)===t.fin.slice(0,4)?t.temporada:t.temporada+"/"+t.fin.slice(2,4)]),curso)}</select></label>
   <label>Fecha de consulta<input data-dia type="date" min="${c.inicio}" max="${c.fin}" value="${dia}"></label></div>
   <div class="sc-tabs"><button data-bf="0" aria-pressed="${!individual}">Unidades familiares</button><button data-bf="1" aria-pressed="${individual}">Individuales</button></div>
   <p role="status">${esc(mensaje)}</p><div data-cuerpo></div></section>`;
  const cuerpo=panel.querySelector("[data-cuerpo]");
  let firma;
  if(individual){
   cuerpo.innerHTML=`<section class="sc-box"><h3>Bonificaciones individuales</h3>
   ${conceptos.length?`<details><summary>＋ Nueva bonificación</summary>${formulario("ayuda",socio+
   `<label>Concepto<select name="concepto">${opciones(conceptos.map(x=>[x.id,x.nombre]))}</select></label>
   <label>Modalidad<select name="tipo">${opciones(Object.entries(tipos))}</select></label>
   <label hidden>Importe o porcentaje<input name="valor" type="number" step="0.01" min="0.01" disabled></label>
   <label>Motivo<input required name="motivo" maxlength="200" placeholder="Ej. Colaboración con el club"></label>`+periodo,"Guardar bonificación")}</details>`:"Guarda primero las tarifas de esta temporada."}</section>
   ${ayudas.map(b=>`<article class="sc-box"><strong>${esc(persona.get(b.alumno).nombre)}</strong> · ${esc(b.nombre)}
     <p>${tipos[b.tipo]} ${b.tipo==="exencion"?"":b.tipo==="porcentaje"?b.valor/100+" %":euros(b.valor)}</p>
     <p>${esc(b.motivo)}</p><small>${vigente(b)?"Vigente":b.desde>dia?"Programada":"Finalizada"} · ${fecha(b.desde)} — ${fecha(b.hasta)}</small>${cerrar(b,"finalizar")}</article>`).join("")||"Sin bonificaciones registradas."}`;
   const filtro=document.createElement("input");
   filtro.type="search";filtro.placeholder="Buscar por socio, concepto o motivo";filtro.setAttribute("aria-label",filtro.placeholder);
   if(ayudas.length)cuerpo.firstElementChild.after(filtro);
   filtro.oninput=()=>cuerpo.querySelectorAll("article").forEach(el=>el.hidden=!normalizar(el.textContent).includes(normalizar(filtro.value)));
   const tipo=cuerpo.querySelector("[name=tipo]");
   if(tipo)tipo.onchange=()=>{
    const v=tipo.form.elements.valor;
    v.parentElement.hidden=v.disabled=tipo.value==="exencion";v.required=!v.disabled;
    v.max=tipo.value==="porcentaje"?100:9999999.99;
   };
  }else if(!f){
   cuerpo.innerHTML=`<details class="sc-box"><summary>＋ Crear unidad familiar</summary>
    <p>La agrupación económica no concede acceso a las fichas.</p>${formulario("crear",ficha,"Crear unidad")}</details>
    <input type="search" placeholder="Buscar familia, responsable o socio" aria-label="Buscar familia">
    ${familias.map(t=>`<button class="sc-socio" data-unidad="${t.id}"><strong>${esc(t.nombre)} · ${lista(t).length} miembros</strong>
    <small>${esc(t.responsable)}</small><span>${calcular(t).resumen}</span></button>`).join("")||"Aún no hay unidades familiares."}`;
   cuerpo.querySelector("input[type=search]").oninput=e=>cuerpo.querySelectorAll("[data-unidad]").forEach((b,i)=>{
    b.hidden=!normalizar([b.textContent,...lista(familias[i]).map(s=>s.nombre)].join(" ")).includes(normalizar(e.target.value));
   });
   cuerpo.querySelectorAll("[data-unidad]").forEach(b=>b.onclick=()=>{unidad=b.dataset.unidad;refrescar();});
  }else{
   const r=calcular(f);firma=r.firma;
   cuerpo.innerHTML=`<button class="text-button" data-volver>← Todas las familias</button>
    <section class="sc-box"><h3>${esc(f.nombre)}</h3>Responsable · ${esc(f.responsable)}
    <details><summary>Editar unidad</summary>${formulario("editar",ficha,"Guardar cambios")}</details>
    <details><summary>＋ Incorporar miembro</summary>${formulario("incorporar",socio+periodo,"Incorporar")}</details></section>
    <section class="sc-box"><h3>Tarifas familiares</h3><small>Tres miembros computables dan acceso a la tarifa para toda la familia. La licencia se consulta por temporada.</small>
    ${r.reglas.map(({x,n,aplica,duda})=>`<div class="eco-fila"><strong>${esc(x.nombre)}</strong><p>${criterios[x.criterio]} · ${n} de 3</p>
    <b>${aplica?euros(x.familiar)+" por persona":duda?"Verificar tipo de licencia":"Sin tarifa familiar aplicable"}</b></div>`).join("")||"<p>No hay tarifas familiares configuradas para esta temporada.</p>"}
    ${r.cruces.map(b=>`<p><b>Revisar compatibilidad</b> · ${esc(persona.get(b.alumno).nombre)} · ${esc(b.nombre)}. También tiene bonificación individual. No se acumulan automáticamente.</p>`).join("")}
    <strong>${r.resumen}</strong>
    ${r.pendiente?`<p>Decide si procede regularizar conceptos ya pagados. Esta decisión no modifica cobros.</p>
    ${formulario("revisar",'<select aria-label="Decisión" required name="decision"><option value="">Selecciona una decisión</option><option value="mantener">Mantener pagos anteriores</option><option value="ajustar">Autorizar regularización</option></select>',"Registrar decisión")}`:""}</section>
    <h3>Miembros e historial</h3>${miembros.filter(m=>m.unidad===unidad).map(m=>{
     const s=persona.get(m.alumno);
     return `<section class="sc-box"><strong>${esc(s.nombre)}</strong><p>${vigente(m)?"Miembro":m.desde>dia?"Programado":"Baja"} · ${fecha(m.desde)} — ${fecha(m.hasta)}</p>
      ${vigente(m)?`<small>${s.activo?"Socio activo":"Sin alta activa"} · ${!s.federado?"Sin licencia confirmada":s.deportista==null?"Tipo pendiente":s.deportista?"Deportista":"Otra licencia"}</small>
      ${s.federado&&s.historica?`<details><summary>Confirmar tipo de licencia</summary>${formulario("tipo",`<input name="alumno" type="hidden" value="${s.id}"><select name="deportista" required><option value="">Selecciona el tipo</option><option value="true">Tiene licencia de deportista</option><option value="false">Solo otras licencias</option></select>`,"Guardar tipo")}</details>`:""}`:""}
      ${cerrar(m,"retirar")}</section>`;
    }).join("")||"Añade el primer miembro de la familia."}`;
   cuerpo.querySelector("[data-volver]").onclick=()=>{unidad="";refrescar();};
  }
  panel.querySelector("[data-periodo]").onchange=e=>{estado.curso=e.target.value;c=cursos.find(t=>t.temporada===+e.target.value);iniciar();refrescar();};
  panel.querySelector("[data-dia]").onchange=e=>{if(e.target.value&&e.target.validity.valid){dia=e.target.value;refrescar();}};
  panel.querySelectorAll("[data-bf]").forEach(b=>b.onclick=()=>{individual=b.dataset.bf==="1";refrescar();});
  cuerpo.querySelectorAll("form").forEach(form=>{
   form.onsubmit=async e=>{
    e.preventDefault();
    const accion=form.dataset.beneficio,d=Object.fromEntries(new FormData(form));
    if(f){d.unidad=unidad;d.revision=f.revision;}
    if(accion==="revisar")d.firma=firma;
    if(accion==="ayuda")d.valor=Math.round(Number(d.valor||0)*100);
    const seccion=panel.firstElementChild;
    seccion.inert=true;
    try{
     const id=resultadoClub(await clienteClub.rpc("mi_judo_cambiar_beneficios",{accion,curso,datos:d}));
     if(accion==="crear")unidad=id;
     await refrescar("Cambios guardados.");
    }catch(error){form.querySelector("[role=alert]").textContent=mensajeClub(error);}
    finally{seccion.inert=false;}
   };
  });
 }
 async function refrescar(mensaje){
  try{await abrir(mensaje);}catch(e){panel.textContent=mensajeClub(e);}
 }
 await abrir();
}
