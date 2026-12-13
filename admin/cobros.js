"use strict";
async function cobrosClub(panel,estado,navegar){
 const {cursos,hoy}=resultadoClub(await clienteClub.rpc("mi_judo_temporadas"));
 if(!cursos.length){panel.textContent="Crea primero una temporada en Inicio.";return;}
 const esc=v=>escapeHTML(String(v??""));
 const eur=n=>(n/100).toLocaleString("es-ES",{style:"currency",currency:"EUR"});
 const fecha=d=>d.split("-").reverse().join("/");
 const medios={efectivo:"Efectivo",transferencia:"Transferencia",bizum:"Bizum"};
 const numero=r=>"JG-"+String(r.numero).padStart(6,"0");
 const dinero=i=>Math.round(Number(i.value)*100);
 const {bajar,archivo}=documentosTes;
 const destinos=resultadoClub(await clienteClub.rpc("mi_judo_cuentas_tes"));
 async function pdf(r){
  if(!window.PDFLib)await cargarScriptClub("vendor/pdf-lib-1.17.1.min.js");
  const {PDFDocument,StandardFonts,rgb}=window.PDFLib;
  const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
  const tinta=rgb(.08,.17,.25),verde=rgb(.07,.38,.34);
  let page,y;
  function nueva(){
   page=doc.addPage([595,842]);y=738;
   page.drawRectangle({x:0,y:765,width:595,height:77,color:tinta});
   page.drawText("Club de Judo Ju-Goka",{x:36,y:795,size:20,font:bold,color:rgb(1,1,1)});
   page.drawText(numero(r),{x:430,y:795,size:13,font:bold,color:rgb(1,1,1)});
   page.drawText("Mi Judo    /    "+doc.getPageCount(),{x:36,y:25,font,size:9,color:tinta});
  }
  function fila(txt,valor="",grande=false){
   const f=grande?bold:font,size=grande?14:11;
   let linea="";
   const trazar=final=>{
    if(y<55)nueva();
    page.drawText(linea,{x:36,y,font:f,size,color:grande?verde:tinta});
    if(final&&valor)page.drawText(valor,{x:555-f.widthOfTextAtSize(valor,size),y,font:f,size,color:tinta});
    linea="";y-=grande?26:18;
   };
   for(const ch of String(txt).replace(/[\r\n\t]/g," ")){
    const c=f.getCharacterSet().includes(ch.codePointAt(0))?ch:"?";
    if(f.widthOfTextAtSize(linea+c,size)>382)trazar(false);
    linea+=c;
   }
   trazar(true);
  }
  nueva();
  fila(r.anulado?"RECIBO ANULADO":"RECIBO DE PAGO",fecha(r.dia),true);
  fila("Pagador · "+r.pagador);fila("Socio o unidad · "+r.titular);
  fila("Temporada iniciada en "+r.temporada+" · "+medios[r.medio]);
  if(r.referencia)fila("Referencia · "+r.referencia);
  y-=14;fila("Importe recibido",eur(r.importe),true);
  const iniciales=r.lineas.filter(x=>x.inicial);
  for(const l of iniciales)fila(l.nombre+" · "+l.titulo,eur(l.importe));
  const saldo=r.importe-iniciales.reduce((n,x)=>n+x.importe,0);
  if(saldo)fila("Saldo a favor al emitir el recibo",eur(saldo));
  if(r.anulado)fila("Sin efecto. Este recibo fue anulado.","",true);
  bajar(await doc.save(),"application/pdf",numero(r)+".pdf");
 }
 let objetivo=estado.cargoObjetivo||null;delete estado.cargoObjetivo;
 let curso=+estado.curso;
 if(!cursos.some(c=>c.temporada===curso))curso=(cursos.find(c=>c.inicio<=hoy&&c.fin>=hoy)||cursos[0]).temporada;
 let datos,turno=0,seleccion=estado.cobrar?"s"+estado.cobrar:"";delete estado.cobrar;
 async function cargar(vista="nuevo",id=null){
  const n=++turno;
  panel.textContent="Consultando cobros…";
  try{
   const res=resultadoClub(await clienteClub.rpc("mi_judo_cobros",{curso}));
   if(turno!==n||!panel.isConnected)return;
   datos=res;pintar(vista,id);
  }catch(e){if(n===turno)panel.textContent=mensajeClub(e);}
 }
 function pintar(vista,id){
  const {socios,familias,miembros,cargos,recibos}=datos;
  const origen=recibos.find(r=>r.id===id);
  const apuntes=recibos.filter(r=>!r.anulado);
  panel.innerHTML=`<section class="eco bf cq cb"><h2>Cobros y recibos</h2>
   <label>Temporada<select data-curso-cb>${cursos.map(c=>`<option value="${c.temporada}" ${curso===c.temporada?"selected":""}>${fecha(c.inicio)} – ${fecha(c.fin)}</option>`).join("")}</select></label>
   <div class="sc-tabs"><button data-cb="nuevo" aria-pressed="${vista==="nuevo"}">Registrar cobro</button>
   <button data-cb="lista" aria-pressed="${vista==="lista"}">Recibos · ${recibos.length}</button>
   <button data-cb="saldo" aria-pressed="${vista==="saldo"}">Saldos a favor</button></div><div data-cuerpo-cb></div></section>`;
  const zona=panel.querySelector("[data-cuerpo-cb]");
  panel.querySelector("[data-curso-cb]").onchange=e=>{estado.curso=e.target.value;curso=+e.target.value;seleccion="";cargar();};
  panel.querySelectorAll("[data-cb]").forEach(b=>b.onclick=()=>{seleccion="";pintar(b.dataset.cb);});
  async function operar(fn){
   const el=panel.firstElementChild;el.inert=true;
   try{await fn();}catch(e){alert(mensajeClub(e));}finally{el.inert=false;}
  }
  if(vista==="lista"||vista==="saldo"){
   const saldos=vista==="saldo",visibles=saldos?apuntes.filter(r=>r.saldo):[...recibos].sort((a,b)=>Number(b.id===id)-Number(a.id===id));
   zona.innerHTML=`<div class="sc-box"><h3>${saldos?"Saldo disponible":"Cobrado en la temporada"} · ${eur(apuntes.reduce((n,r)=>n+(saldos?r.saldo:r.importe),0))}</h3>
   ${id&&!saldos&&!origen?.anulado?"<p role='status'>Cobro registrado. Ya puedes descargar el recibo PDF.</p>":""}
   <input type="search" aria-label="Buscar recibo" placeholder="Número, pagador, socio o referencia"></div>
   ${visibles.map((r,i)=>`<article class="sc-box"><small>${numero(r)} · ${fecha(r.dia)} · ${medios[r.medio]}</small>
    <h3>${esc(r.titular)} · ${eur(r.importe)}</h3><p>Pagador · ${esc(r.pagador)}</p>
    ${r.anulado?`<strong>Anulado · ${esc(r.motivo)}</strong>`:""}
    ${r.saldo?`<button class="text-button" data-uso>Aplicar saldo · ${eur(r.saldo)} →</button>`:""}
    <details ${id===r.id?"open":""}><summary>Detalle y justificante</summary>
     <p>${esc(r.destino)} · ${esc(r.referencia)} ${esc(r.notas)}</p>
     ${r.lineas.map(l=>`<p>${esc(l.nombre)} · ${esc(l.titulo)} · ${eur(l.importe)}${l.inicial?"":" (saldo aplicado posteriormente)"}</p>`).join("")}
     ${r.adjunto?'<button class="text-button" data-ver>Descargar justificante adjunto</button>':'<label>Adjuntar justificante<input type="file" accept="image/png,image/jpeg,application/pdf"></label>'}
     ${r.anulado?"":'<button class="text-button" data-anula>Anular registro</button>'}
    </details><button class="button button-outline" data-pdf>Descargar recibo PDF</button></article>`).join("")||"Sin registros."}`;
   paginarArticulosClub(zona,zona.querySelector("input[type=search]"),el=>normalizar(el.textContent).includes(normalizar(zona.querySelector("input[type=search]").value)));
   zona.querySelectorAll("article").forEach((el,i)=>{
    const r=visibles[i];
    el.querySelector("[data-pdf]").onclick=()=>operar(()=>pdf(r));
    if(r.saldo)el.querySelector("[data-uso]").onclick=()=>pintar("usar",r.id);
    if(r.adjunto)el.querySelector("[data-ver]").onclick=()=>operar(async()=>{
     const f=resultadoClub(await clienteClub.rpc("mi_judo_justificante",{recibo:r.id}));
     bajar(Uint8Array.from(atob(f.base64),c=>c.charCodeAt(0)),f.tipo,numero(r)+"-justificante."+f.tipo.split("/")[1]);
    });
    else el.querySelector("input").onchange=e=>operar(async()=>{
     const f=await archivo(e.target.files[0]);if(!f)return;
     resultadoClub(await clienteClub.rpc("mi_judo_justificante",{recibo:r.id,archivo:f}));await cargar("lista",r.id);
    });
    if(!r.anulado)el.querySelector("[data-anula]").onclick=()=>operar(async()=>{
     const razon=prompt("Anular "+numero(r)+" revierte todo su reparto y saldo. No devuelve dinero. Indica el motivo.");
     if(!razon)return;
     resultadoClub(await clienteClub.rpc("mi_judo_anular_cobro",{recibo:r.id,razon}));await cargar("lista",r.id);
    });
    if(r.id===id)el.scrollIntoView({block:"center"});
   });return;
  }
  const op=crypto.randomUUID();
  const opciones=[...socios.map(s=>["s"+s.id,s.nombre,s.nombre]),...familias.map(f=>["f"+f.id,"Familia · "+f.nombre,f.responsable])];
  if(origen)seleccion=origen.alumno?"s"+origen.alumno:"f"+origen.unidad;
  zona.innerHTML=`<form><section class="sc-box">
   ${origen?`<h3>Aplicar saldo · ${numero(origen)}</h3><p>Disponible · ${eur(origen.saldo)}. No crea otro ingreso.</p>`:'<input type="search" name="buscar" placeholder="Buscar socio o familia" aria-label="Buscar socio o familia">'}
   <p role="status" class="nota31" data-revisar-act hidden></p>
   <label>Socio o unidad familiar<select name="titular" required ${origen?"disabled":""}></select></label>
   <div data-destino-pago></div>
   <label>Fecha del cobro<input name="dia" type="date" required max="${hoy}" value="${origen?.dia||hoy}" ${origen?"readonly":""}></label>
   ${origen?"":`<label>Persona que paga<input name="pagador" maxlength="160" required></label>
   <label>Medio<select name="medio">${Object.entries(medios).map(([v,n])=>`<option value="${v}">${n}</option>`).join("")}</select></label>
   <label>Caja o cuenta de destino<input name="destino" maxlength="100" required list="destinos-tes" placeholder="Elige o escribe una cuenta"><datalist id="destinos-tes">${destinos.map(t=>`<option value="${esc(t.nombre)}"></option>`).join("")}</datalist><small>Un nombre nuevo creará una cuenta pendiente de revisión.</small></label>
   <label>Importe recibido (€)<input type="number" step="0.01" min="0.01" max="9999999.99" inputmode="decimal" name="importe" required></label>`}
   </section><section class="sc-box"><h3>Reparto entre cargos</h3><div data-lineas></div>
   <p data-totales></p></section>
   ${origen?"":`<details class="sc-box"><summary>Referencia y justificante</summary>
    <label>Referencia de la operación<input name="referencia" maxlength="120"></label>
    <label>Observaciones internas<input name="notas" maxlength="500"></label>
    <label>Justificante · PDF, JPG o PNG hasta 2 MiB<input name="archivo" type="file" accept="image/jpeg,image/png,application/pdf"></label></details>`}
   <button class="button button-dark" data-guardar-cobro>${origen?"Aplicar saldo":"Registrar cobro"}</button></form>`;
  const form=zona.querySelector("form"),c=form.elements,lineas=form.querySelector("[data-lineas]");
  if(!origen){
   const acceso=document.createElement("button");
   acceso.type="button";acceso.className="text-button";acceso.textContent="+ Crear cargo para este socio";
   c.titular.parentElement.after(acceso);
   acceso.onclick=()=>{estado.curso=String(curso);estado.generarPara=seleccion.slice(1);navegar("cuotas");};
   acceso.dataset.nuevoCargo="";
  }
  const recibido=()=>origen?origen.saldo:dinero(c.importe);
  const reparto=()=>[...lineas.querySelectorAll("input")].map(el=>({cargo:el.dataset.cargo,importe:dinero(el)})).filter(l=>l.importe>0);
  function actualizar(){
   const usado=reparto().reduce((n,l)=>n+l.importe,0),resto=recibido()-usado;
   form.querySelector("[data-totales]").textContent="Aplicado · "+eur(usado)+(resto<0?" · Exceso de reparto "+eur(-resto):" · Saldo a favor "+eur(resto));
   form.querySelector("[data-guardar-cobro]").disabled=!!lineas.dataset.noDisponible||resto<0||!seleccion||!!(origen||form.querySelector("[data-unico]")?.value)&&!usado;
  }
  let manual=false;
  function automatico(){
   manual=false;
   const elegido=form.querySelector("[data-unico]")?.value||"";
   lineas.querySelectorAll("[data-cargo]").forEach(x=>{x.disabled=!!elegido&&x.dataset.cargo!==elegido;});
   let queda=recibido();
   lineas.querySelectorAll("input").forEach(el=>{const n=el.disabled?0:Math.min(Math.round(+el.max*100),Math.max(0,queda));el.value=n?(n/100).toFixed(2):"";queda-=n;});actualizar();
  }
  function pendientes(){
   const ids=seleccion.startsWith("f")?miembros.filter(m=>m.unidad===seleccion.slice(1)&&m.desde<=c.dia.value&&(!m.hasta||m.hasta>=c.dia.value)).map(m=>m.alumno):[seleccion.slice(1)];
   const aviso=form.querySelector("[data-revisar-act]"),actividad=estado.origen;
   aviso.hidden=!!origen||!actividad?.actividad||actividad.curso!==curso||seleccion!=="s"+actividad.alumno;
   const lista=cargos.filter(g=>!g.anulado&&ids.includes(g.alumno)&&g.importe>(g.pagado||0)).reverse();
   const destino=form.querySelector("[data-destino-pago]");
   delete lineas.dataset.noDisponible;
   const anterior=destino.querySelector("[data-unico]")?.value;
   destino.replaceChildren();
   const deseado=objetivo||(!aviso.hidden?lista.find(g=>g.actividad_id===actividad.actividad)?.id:null);
   objetivo=null;
   if(!aviso.hidden)aviso.textContent="ACT-"+actividad.numero+" · "+actividad.nombre;
   lineas.innerHTML=lista.length?`<label>¿Qué se paga?<select data-unico><option value="">Por antigüedad</option>
    ${lista.map(g=>`<option value="${esc(g.id)}">${esc(g.detalle.nombre)} · ${esc(g.detalle.titulo)} · ${eur(g.importe-(g.pagado||0))}</option>`).join("")}</select></label>
    <p data-ayuda-pago></p>
    <button class="text-button" type="button" data-auto>Recalcular reparto</button>
    ${lista.map(g=>`<label class="eco-fila"><b>${esc(g.detalle.nombre)}</b> · ${esc(g.detalle.titulo)}<br>Pendiente · ${eur(g.importe-(g.pagado||0))}
    <input type="number" step="0.01" min="0" max="${(g.importe-(g.pagado||0))/100}" data-cargo="${g.id}" placeholder="0,00" inputmode="decimal"></label>`).join("")}`:seleccion?"Sin cargos pendientes. Los anticipos quedan a favor.":"Selecciona un socio o familia.";
   const sel=form.querySelector("[data-unico]");
   if(sel){
    destino.append(sel.parentElement,lineas.querySelector("[data-ayuda-pago]"));
    const elegido=deseado||anterior;
    if(lista.some(g=>g.id===elegido))sel.value=elegido;
    if(deseado&&!sel.value||!aviso.hidden&&!deseado&&!anterior){
     sel.prepend(new Option("Cargo no disponible. Elige otro destino.","pendiente"));
     sel.value="pendiente";sel.setCustomValidity("Selecciona expresamente un destino para el cobro.");
    }
    const ayuda=()=>destino.querySelector("[data-ayuda-pago]").textContent=sel.value?"Solo se aplicará a "+sel.selectedOptions[0].textContent+". El exceso quedará a favor.":"Primero se cubren los cargos más antiguos. Puedes ajustar el reparto.";
    ayuda();
    sel.onchange=()=>{sel.setCustomValidity("");ayuda();automatico();};
    lineas.querySelector("button").onclick=automatico;
   }else if(deseado||!aviso.hidden){
    lineas.textContent="El cargo solicitado ya no está pendiente. Vuelve al expediente para revisarlo.";
    lineas.dataset.noDisponible="1";
   }
   if(lista.length||!seleccion)delete lineas.dataset.noDisponible;
   lineas.oninput=e=>{if(e.target.matches("[data-cargo]")){manual=true;actualizar();}};automatico();
  }
  function rellenar(){
   c.titular.replaceChildren(new Option("Selecciona…",""),...opciones.filter(o=>!c.buscar||normalizar(o.join(" ")).includes(normalizar(c.buscar.value))).map(o=>new Option(o[1],o[0])));
   c.titular.value=seleccion;c.titular.onchange();
  }
  c.titular.onchange=()=>{
   seleccion=c.titular.value;
   if(!origen)form.querySelector("[data-nuevo-cargo]").hidden=!seleccion.startsWith("s");
   if(!origen)c.pagador.value=opciones.find(o=>o[0]===seleccion)?.[2]||"";
   pendientes();
  };
  if(!origen){c.buscar.oninput=()=>{seleccion="";rellenar();};c.importe.oninput=()=>manual?actualizar():automatico();}
  c.dia.onchange=pendientes;rellenar();
  form.onsubmit=e=>{
   e.preventDefault();
   const asignacion=reparto(),saldo=recibido()-asignacion.reduce((n,l)=>n+l.importe,0);
   const elegido=form.querySelector("[data-unico]");
   if(elegido?.value&&(!asignacion.length||asignacion.some(x=>x.cargo!==elegido.value)))return;
   if(!confirm((origen?"Aplicar saldo":"Registrar "+eur(recibido()))+" · "+c.titular.selectedOptions[0].text+(elegido?.value?"\nSolo para "+elegido.selectedOptions[0].text:"")+"\nRepartido "+eur(recibido()-saldo)+" · Queda a favor "+eur(saldo)+"\n¿Confirmar?"))return;
   operar(async()=>{
    const d=origen?{origen:origen.id,saldo:origen.saldo}:{dia:c.dia.value,pagador:c.pagador.value,medio:c.medio.value,destino:c.destino.value,
     importe:recibido(),referencia:c.referencia.value,notas:c.notas.value,archivo:await archivo(c.archivo.files[0]),aceptar_saldo:saldo>0,
     [seleccion.startsWith("s")?"alumno":"unidad"]:seleccion.slice(1)};
    const id=resultadoClub(await clienteClub.rpc("mi_judo_registrar_cobro",{curso,datos:{...d,operacion:op,lineas:asignacion}}));
    await cargar("lista",id);
   });
  };
 }
 await cargar();
}
