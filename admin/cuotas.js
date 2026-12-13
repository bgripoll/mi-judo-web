"use strict";
async function cuotasClub(panel,estado,navegar){
 const [cal,tarifas]=await Promise.all(["mi_judo_temporadas","mi_judo_tarifas"].map(n=>clienteClub.rpc(n).then(resultadoClub)));
 if(!tarifas.length){panel.textContent="Crea primero la temporada en Inicio.";return;}
 const esc=v=>escapeHTML(String(v??""));
 const eur=n=>(n/100).toLocaleString("es-ES",{style:"currency",currency:"EUR"});
 const fecha=d=>d.split("-").reverse().join("/");
 const suma=(lista,campo="importe")=>lista.reduce((total,x)=>total+x[campo],0);
 const opciones=(pares,id)=>pares.map(([k,t])=>`<option value="${esc(k)}" ${String(k)===String(id)?"selected":""}>${esc(t)}</option>`).join("");
 const acciones={alta:"Alta",baja:"Baja",suspension:"Suspensión",reanudacion:"Reanudación"};
 const reglas={calendario:"Según calendario",media:"Media cuota",siguiente:"Desde el mes siguiente",fijo:"Importe personalizado"};
 let curso=tarifas.find(t=>t.temporada===+estado.curso)||tarifas.find(t=>t.inicio<=cal.hoy&&t.fin>=cal.hoy)||tarifas[0];
 let ficha=estado.economico||"",vista=ficha?"expediente":"generar",dia,datos,peticion=0,concepto="club";
 delete estado.economico;
 if(estado.clasesPara){ficha=estado.clasesPara;delete estado.clasesPara;vista="clases";}
 if(estado.generarPara){ficha=estado.generarPara;delete estado.generarPara;vista="generar";}
 function fechaInicial(){dia=cal.hoy<curso.inicio?curso.inicio:cal.hoy>curso.fin?curso.fin:cal.hoy;}
 fechaInicial();
 async function cargar(aviso=""){
   const turno=++peticion;
   panel.innerHTML="<p>Consultando cuotas…</p>";
   try{
    const r=resultadoClub(await clienteClub.rpc("mi_judo_cuotas",{curso:curso.temporada}));
    if(turno!==peticion||!panel.isConnected)return;
    datos=r;pintar(aviso);
   }catch(e){if(turno===peticion)panel.textContent=mensajeClub(e);}
 }
 function pintar(aviso=""){
  const {socios,clases,cargos}=datos;
  const lista=cargos.filter(x=>!ficha||x.alumno===ficha);
  const nombre=new Map(socios.map(s=>[s.id,s.nombre]));
  const movimientos=clases.filter(m=>m.alumno===ficha);
  const ultimo=movimientos[0];
  const vigente=movimientos.find(m=>m.dia<=dia);
  const activos=lista.filter(x=>!x.anulado);
  const conceptos=curso.datos?.conceptos||[];
  const extras=conceptos.filter(x=>!["licencia","club","clases"].includes(x.grupo));
  const grupos=[["club","Cuota del club"],["clases","Mensualidad de clases"],...Object.entries(licenciasClub.tipos).map(([k,v])=>[k,"Licencia · "+v]),...extras.map(x=>[x.id,x.nombre])];
  if(!grupos.some(([k])=>k===concepto))concepto="club";
  const cursoId=curso.temporada;
  panel.innerHTML=`<section class="eco bf cq"><h2>Clases y cargos</h2>
   <div class="bf-fechas"><label>Temporada<select data-periodo>${opciones(tarifas.map(t=>[t.temporada,t.inicio.slice(0,4)===t.fin.slice(0,4)?t.temporada:t.temporada+"/"+t.fin.slice(2,4)]),cursoId)}</select></label>
   <label>Fecha de referencia<input data-dia type="date" required min="${curso.inicio}" max="${curso.fin}" value="${dia}"></label></div>
   <label>Socio<select data-socio-cuota><option value="">Todos los socios</option>${opciones(socios.map(s=>[s.id,s.nombre]),ficha)}</select></label>
   <div class="sc-tabs">${[["generar","Crear cargo"],["clases","Clases"],["expediente","Deudas y pagos"]].map(([k,t])=>`<button data-cq="${k}" aria-pressed="${vista===k}">${t}</button>`).join("")}</div>
   <p role="status">${esc(aviso)}</p><div data-cq-body></div></section>`;
  const zona=panel.querySelector("[data-cq-body]"),inputFecha=panel.querySelector("[data-dia]");
  panel.querySelector("[data-periodo]").onchange=e=>{estado.curso=e.target.value;curso=tarifas.find(t=>t.temporada===+e.target.value);fechaInicial();cargar();};
  panel.querySelector("[data-socio-cuota]").onchange=e=>{ficha=e.target.value;pintar();};
  inputFecha.onchange=()=>{if(inputFecha.reportValidity()){dia=inputFecha.value;pintar();}};
  inputFecha.oninput=()=>zona.querySelector("[data-plan]")?.replaceChildren();
  panel.querySelectorAll("[data-cq]").forEach(b=>b.onclick=()=>{vista=b.dataset.cq;pintar();});
  async function guardar(n,p,texto){
   const el=panel.firstElementChild;el.inert=true;
   try{resultadoClub(await clienteClub.rpc(n,p));if(n==="mi_judo_generar_cuotas")vista="expediente";await cargar(texto);}
   catch(e){alert(mensajeClub(e));}
   finally{el.inert=false;}
  }
  if(vista==="clases"){
   const esSocio=id=>{
    const m=cal.movimientos.find(m=>m.temporada===cursoId&&m.alumno===id&&m.fecha<=dia);
    return !!m&&m.accion!=="baja";
   };
   if(!ficha){
    const porSocio=new Map();
    for(const m of clases)if(m.dia<=dia&&!porSocio.has(m.alumno))porSocio.set(m.alumno,m.accion);
    zona.innerHTML=`<p>Para iniciar o reanudar clases se requiere ser socio activo. La licencia federativa es opcional.</p>
    ${socios.map(s=>`<button class="sc-socio" data-elegir="${s.id}"><strong>${esc(s.nombre)}</strong><small>${!esSocio(s.id)?"Sin alta de socio en esta fecha":({alta:"En clases",reanudacion:"En clases",baja:"Baja",suspension:"Suspensión"})[porSocio.get(s.id)]||"Sin inscripción"}</small></button>`).join("")}`;
    zona.querySelectorAll("[data-elegir]").forEach(b=>b.onclick=()=>{ficha=b.dataset.elegir;pintar();});return;
   }
   const posibles=!ultimo||ultimo.accion==="baja"?["alta"]:ultimo.accion==="suspension"?["reanudacion","baja"]:["suspension","baja"];
   if(!esSocio(ficha)){
    zona.innerHTML=`<section class="sc-box"><h3>${esc(nombre.get(ficha))}</h3><p>Sin alta de socio vigente el ${fecha(dia)}. Comprueba la fecha o registra el alta o renovación en Club.</p><button class="button button-dark" data-ir-club>Abrir ficha de socio</button></section>
    <h3>Historial de clases</h3>${movimientos.map(m=>`<p>${fecha(m.dia)} · ${acciones[m.accion]}</p>`).join("")||"Sin movimientos."}`;
    zona.querySelector("[data-ir-club]").onclick=()=>{estado.curso=String(cursoId);estado.reabrir=ficha;estado.tab=4;navegar("alumnos");};
    return;
   }
   zona.innerHTML=`<section class="sc-box"><h3>${esc(nombre.get(ficha))}</h3>
   <p>${vigente?"Último movimiento hasta la fecha elegida · "+acciones[vigente.accion]:"Sin inscripción en esa fecha"}</p>
   <form><label>Movimiento<select name="operacion">${opciones(posibles.map(k=>[k,acciones[k]]))}</select></label>
   <label>Tratamiento del primer mes<select name="regla">${opciones(Object.entries(reglas))}</select></label>
   <label>Importe (€)<input type="number" step="0.01" min="0" max="9999999.99" name="importe"></label>
   <small>Se aplica desde el ${fecha(dia)}. No cambia la condición de socio ni rectifica cargos existentes.</small>
   <button class="button button-dark">Registrar movimiento</button></form></section>
   <h3>Historial de clases</h3>${movimientos.map(m=>`<p>${fecha(m.dia)} · ${acciones[m.accion]} ${["alta","reanudacion"].includes(m.accion)?" · "+reglas[m.primer_mes]+(m.importe!=null?" · "+eur(m.importe):""):""}</p>`).join("")||"Sin movimientos."}`;
   const form=zona.querySelector("form"),c=form.elements;
   form.onchange=()=>{
    c.regla.parentElement.hidden=c.regla.disabled=["suspension","baja"].includes(c.operacion.value);
    c.importe.parentElement.hidden=c.importe.disabled=c.regla.disabled||c.regla.value!=="fijo";
    c.importe.required=!c.importe.disabled;
   };form.onchange();
   form.onsubmit=e=>{
    e.preventDefault();if(!inputFecha.reportValidity()||!confirm(acciones[c.operacion.value]+" de "+nombre.get(ficha)+" el "+fecha(dia)+" en clases. ¿Confirmar?"))return;
    guardar("mi_judo_clase",{curso:cursoId,ficha,fecha:dia,operacion:c.operacion.value,regla:c.regla.value,personalizado:c.importe.disabled?null:Math.round(c.importe.valueAsNumber*100)},"Movimiento registrado.");
   };return;
  }
  if(vista==="expediente"){
   zona.innerHTML=`<section class="sc-box"><h3>Pendiente registrado · ${eur(suma(activos)-activos.reduce((n,x)=>n+(x.pagado||0),0))}</h3>
   <small>Toda la temporada · Solo cargos y pagos registrados en la aplicación.</small><br><button data-ir-cobro class="text-button">Cobrar varios cargos →</button><small></small></section>
   <input type="search" placeholder="Buscar socio o concepto" aria-label="Buscar cargo">
   ${lista.map((t,i)=>`<article class="sc-box"><small>${t.detalle.automatico?"Automático · ":""}${fecha(t.dia)} · ${t.anulado?"Anulado":!t.importe?"Sin importe":t.pagado===t.importe?"Pagado":t.pagado?"Parcial":"Pendiente"}</small>
   <h3>${esc(nombre.get(t.alumno))}</h3>${esc(t.detalle.titulo)} · <b>${eur(t.importe)}</b>
   <p>${esc(t.detalle.detalle)} · Base ${eur(t.detalle.base)}</p>
   ${t.anulado?"Motivo · "+esc(t.motivo):t.pagado?`Pagado · ${eur(t.pagado)} · Pendiente · ${eur(t.importe-t.pagado)}`:`<button class="text-button" data-anular="${i}">Anular cargo</button>`}
   ${!t.anulado&&t.importe>(t.pagado||0)?`<button class="chip31" data-este-cargo="${i}">Cobrar este cargo</button>`:""}</article>`).join("")||"Sin cargos."}`;
   zona.querySelectorAll("[data-este-cargo]").forEach(b=>b.onclick=()=>{
    const t=lista[b.dataset.esteCargo];estado.curso=String(cursoId);estado.cobrar=t.alumno;estado.cargoObjetivo=t.id;
    navegar("cobros");
   });
   zona.querySelector("[data-ir-cobro]").onclick=()=>{estado.curso=String(cursoId);estado.cobrar=ficha;navegar("cobros");};
   paginarArticulosClub(zona,zona.querySelector("input"),el=>normalizar(el.textContent).includes(normalizar(zona.querySelector("input").value)));
   zona.querySelectorAll("[data-anular]").forEach(b=>b.onclick=()=>{
    const t=lista[b.dataset.anular],razon=prompt("Anular "+t.detalle.titulo+" de "+nombre.get(t.alumno)+" · "+eur(t.importe)+". Indica el motivo.");
    if(razon)guardar("mi_judo_anular_cargo",{cargo:t.id,razon},"Cargo anulado. Se conserva en el historial.");
   });return;
  }
  if(!conceptos.length){zona.innerHTML='<p>Faltan las tarifas de la temporada.</p><button class="button button-dark" data-tarifas>Configurar tarifas</button>';zona.querySelector("button").onclick=()=>navegar("economia");return;}
  zona.innerHTML=`<p>1. Crea la deuda · 2. Registra el cobro · 3. Descarga el recibo</p><form class="sc-box"><label>Concepto<select name="concepto">${opciones(grupos,concepto)}</select></label>
   <label>Referencia de la actividad o entrega<input name="referencia" maxlength="90" placeholder="Ej. Torneo local · noviembre"></label>
   <p data-ayuda></p><button class="button button-dark">Calcular importe</button></form><div data-plan></div>`;
  const form=zona.querySelector("form"),c=form.elements,plan=zona.querySelector("[data-plan]");
  const adicional=extras.some(x=>x.id===concepto);
  c.referencia.parentElement.hidden=c.referencia.disabled=!adicional;c.referencia.required=adicional;
  c.concepto.onchange=()=>{concepto=c.concepto.value;pintar();};
  c.referencia.oninput=()=>plan.replaceChildren();
  zona.querySelector("[data-ayuda]").textContent=adicional?"Selecciona un socio. Usa la misma referencia para evitar duplicar una entrega.":concepto==="clases"?"Se comprueba el alta en clases en la fecha elegida. Una cuota por mes.":concepto==="club"?"Una cuota por temporada para socios con alta en la fecha elegida.":"Una cuota por modalidad y temporada. Incluye licencias pendientes, en trámite y confirmadas.";
  form.onsubmit=async e=>{
   e.preventDefault();if(!inputFecha.reportValidity())return;
   if(adicional&&!ficha){plan.textContent="Elige un socio para este concepto.";return;}
   const p={curso:cursoId,fecha:dia,concepto,ficha:ficha||null,referencia:c.referencia.value.trim()};
   const el=panel.firstElementChild;el.inert=true;plan.textContent="Calculando…";
   try{
    const simulacion=resultadoClub(await clienteClub.rpc("mi_judo_generar_cuotas",p));
    const validas=simulacion.filas.filter(x=>!x.exclusion),omitidas=simulacion.filas.filter(x=>x.exclusion),total=suma(validas);
    plan.innerHTML=`<section class="sc-box"><h3>Revisar antes de guardar · ${fecha(dia)}</h3>
      <p>${validas.length} ${validas.length===1?"cargo":"cargos"} · ${omitidas.length} ${omitidas.length===1?"exclusión":"exclusiones"}</p>
      <p>Base ${eur(suma(validas,"base"))} · Descuentos ${eur(suma(validas,"base")-total)}</p>
      <h3>Total · ${eur(total)}</h3><small>Se aplica la opción más favorable sin acumular descuentos. Todavía no se ha guardado ningún cargo.</small>
      ${validas.map(t=>`<div class="eco-fila"><b>${esc(t.nombre)} · ${eur(t.importe)}</b><br>${esc(t.titulo)}<br><small>${esc(t.detalle)}</small></div>`).join("")}
      ${omitidas.length?`<details><summary>Exclusiones (${omitidas.length})</summary>${omitidas.map(t=>`<p>${esc(t.nombre)} · ${esc(t.exclusion)}</p>`).join("")}</details>`:""}
      ${validas.length?'<button class="button button-dark" data-confirmar-cargos>Crear cargos pendientes</button>':""}</section>`;
    const b=plan.querySelector("button");
    if(b&&validas.length===1)b.textContent="Crear cargo · "+eur(total);
    plan.scrollIntoView({block:"nearest"});
    if(b)b.onclick=()=>{
     if(!confirm("¿Registrar "+validas.length+(validas.length===1?" cargo por ":" cargos por ")+eur(total)+"? No se realizará ningún cobro."))return;
     guardar("mi_judo_generar_cuotas",{...p,confirmacion:simulacion},(validas.length===1?"Registrado ":"Registrados ")+validas.length+(validas.length===1?" cargo por ":" cargos por ")+eur(total)+". Elige «Cobrar este cargo» cuando recibas el pago.");
    };
   }catch(error){plan.textContent=mensajeClub(error);}
   finally{el.inert=false;}
  };
 }
 await cargar();
}

async function automaticosClub(panel,estado,navegar){
 const cal=resultadoClub(await clienteClub.rpc("mi_judo_temporadas"));
 const curso=Number(estado.curso||cal.cursos[0].temporada);
 const esc=x=>escapeHTML(String(x??""));
 const opciones=[
 ["club","Cuota del club","Una por temporada al dar de alta o renovar."],
 ["clases","Clases","Primera cuota según el alta y después cada día 1 para alumnos activos."],
 ["licencias","Licencias","Al registrar una licencia nueva por modalidad."],
 ["campeonato","Campeonatos","Al inscribir en una actividad con tarifa de campeonato."],
 ["curso","Cursos","Al inscribir en una actividad con tarifa de curso."],
 ["examen","Derechos de examen","Al cerrar el acta, sea apto o no apto."]];
 const pedir=async(accion,datos={})=>resultadoClub(await clienteClub.rpc("mi_judo_automaticos",{curso,accion,datos}));
 function pintar(d,mensaje=""){
  const pendientes=d.ordenes.filter(o=>o.estado==="revisar");
  const fila=o=>`<article class="sc-box"><b>${esc(o.nombre)}</b> · ${esc(o.concepto)} ${o.importe==null?"":(o.importe/100).toLocaleString("es-ES",{style:"currency",currency:"EUR"})}
   <p>${esc(o.dia.split("-").reverse().join("/"))} · ${esc(o.estado)} ${esc(o.referencia)}</p>${esc(o.motivo)}
   ${o.estado==="revisar"&&!d.cerrado?`<div><button class="chip31" data-reintentar="${esc(o.id)}">Reintentar</button> <button class="text-button" data-descartar="${esc(o.id)}">Descartar con motivo</button></div>`:""}</article>`;
  panel.innerHTML=`<section class="sc-box"><h2>Cargos automáticos</h2>
   <select aria-label="Temporada">${cal.cursos.map(c=>`<option value="${+c.temporada}" ${curso===+c.temporada?"selected":""}>${+c.temporada} / ${+c.temporada+1}</option>`).join("")}</select>
   <p role="status">${esc(mensaje)}</p>
   <p>${d.cerrado?"Temporada cerrada.":"Solo se aplicará a nuevas operaciones. Los cobros se registran aparte."}</p>
   <button class="chip31" data-ir="economia">Ver tarifas y calendario</button>
   <button class="chip31" data-ir="beneficios">Bonificaciones</button></section>
   ${pendientes.length?`<h3>Por resolver (${pendientes.length})</h3><p>Corrige el motivo y pulsa Reintentar para generar el cargo.</p>${pendientes.map(fila).join("")}`:""}
   <section class="sc-box"><h3>Conceptos activos · ${d.reglas.length} de 6</h3>
   ${opciones.map(([id,n,t])=>`<label style="display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid #ddd;cursor:pointer"><input style="width:22px;height:22px;flex:none" type="checkbox" value="${id}" ${d.reglas.includes(id)?"checked":""} ${d.cerrado?"disabled":""}><span><b>${n}</b><br><small>${t}</small></span></label>`).join("")}
   <p>${d.cron?"Comprobación diaria programada.":"Sin programación diaria. Abre Inicio de administración cada mes para generar las cuotas."}
   ${d.reglas.includes("clases")&&d.siguiente&&d.siguiente<=cal.cursos.find(c=>+c.temporada===curso).fin?"Próximo lote · "+esc(d.siguiente.split("-").reverse().join("/")):""}</p>
   ${d.cerrado?"":'<button class="button button-dark" data-reglas>Guardar reglas</button>'}</section>
   <section class="sc-box"><button class="chip31" data-ir="cuotas">Consultar o anular cargos</button>
   <details><summary>Últimas operaciones (hasta 100, pendientes primero)</summary>${d.ordenes.filter(o=>o.estado!=="revisar").map(fila).join("")||"Sin operaciones."}</details></section>`;
  const q=s=>panel.querySelector(s);
  q("select").onchange=e=>{estado.curso=e.target.value;navegar("automaticos");};
  panel.querySelectorAll("[data-ir]").forEach(b=>b.onclick=()=>navegar(b.dataset.ir));
  async function enviar(accion,datos){
   panel.inert=true;
   try{const nuevo=await pedir(accion,datos);pintar(nuevo,nuevo.ordenes.some(o=>o.id===datos.id&&o.estado==="revisar")?"Sigue pendiente. Comprueba el motivo.":"Cambios guardados.");}
   catch(e){q("[role=status]").textContent=e.message;}
   finally{panel.inert=false;panel.scrollIntoView();}
  }
  if(q("[data-reglas]"))q("[data-reglas]").onclick=()=>{
   const reglas=Array.from(panel.querySelectorAll("input:checked"),i=>i.value);
   if(confirm("¿Guardar las reglas de "+curso+"/"+(curso+1)+"? No se recalcularán cargos anteriores. Las mensualidades periódicas empiezan el primer día de mes disponible."))enviar("guardar",{reglas,revision:d.revision});
  };
  panel.querySelectorAll("[data-reintentar]").forEach(b=>b.onclick=()=>enviar("reintentar",{id:b.dataset.reintentar}));
  panel.querySelectorAll("[data-descartar]").forEach(b=>b.onclick=()=>{const motivo=prompt("¿Por qué se descarta este cargo?");if(motivo)enviar("descartar",{id:b.dataset.descartar,motivo});});
 }
 pintar(await pedir("ver"));
}
