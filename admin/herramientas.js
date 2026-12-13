"use strict";
// Lectura por bloques con orden estable incluso si hay apellidos repetidos.
async function bloquesClub(consulta,clave){
 const filas=[];
 for(;;){
  const q=consulta();
  if(!q.range)return await q;
  const r=await q.order(clave).range(filas.length,filas.length+249);
  if(r.error)return r;
  filas.push(...r.data);
  if(!r.data.length||r.data.length<250&&r.count==null)break;
  if(r.count!=null&&filas.length>=r.count)break;
 }
 return {data:filas};
}
function paginasClub(zona,n,p,tam,ir,mas=null){
 const total=Math.ceil(n/tam);
 if(mas===null&&total<2||mas===false&&!p){zona.replaceChildren();return;}
 zona.innerHTML=`<nav class="pag312" aria-label="Páginas"><button type="button" class="text-button" ${p?"":"disabled"}>← Anterior</button><span>Página ${p+1}${mas===null?" de "+total:""}</span><button type="button" class="text-button" ${(mas??(p+1<total))?"":"disabled"}>Siguiente →</button></nav>`;
 const [a,b]=zona.querySelectorAll("button");a.onclick=()=>ir(p-1);b.onclick=()=>ir(p+1);
}
function protegerClub(destino){
 protegerClub.limpiar?.();
 const controller=new AbortController(),op={capture:true,signal:controller.signal};
 protegerClub.limpiar=()=>controller.abort();
 const marcas=()=>[...destino.querySelectorAll("form[data-editando]:not([hidden]),[data-borrador-tarifas]")];
 const cambios=e=>{
  const x=e.target,f=x.form;
  if(!f||x.matches("#form-contenido-club [name=entrada]")||x.type==="search"||f.closest("[data-lista-alumnos],.eco:not(.bf)")||f.matches("[data-filtro-historial]")||x.matches("[data-coste],[data-filtro]"))return;
  f.dataset.editando="";
 };
 destino.addEventListener("input",cambios,op);
 destino.addEventListener("change",cambios,op);
 window.addEventListener("beforeunload",e=>{
  if(destino.isConnected&&marcas().length){e.preventDefault();e.returnValue="";}
 },op);
 function permiso(e){
  if(confirm("Hay cambios sin guardar. ¿Descartarlos y continuar?"))return true;
  e.preventDefault();e.stopImmediatePropagation();return false;
 }
 document.addEventListener("click",e=>{
  if(!destino.isConnected)return;
  const b=e.target.closest("button,a");
  if(!b||!marcas().length||b.matches("[data-ver],[data-mas-club],[data-cerrar-menu],[data-auto],[data-agregar],[data-confirmar-cargos],[data-reintentar]"))return;
  if(b.matches("[data-salir-club],[data-cambiar-rol],a[href]")){
   if(permiso(e))marcas().forEach(x=>{delete x.dataset.editando;delete x.dataset.borradorTarifas;});
   return;
  }
  if(b.form&&b.type==="submit"){
   if(marcas().some(f=>f!==b.form&&!f.contains(b.form)))permiso(e);
   return;
  }
  if(b.matches("[data-gestion-real],[data-directo],[data-mi-perfil],[data-retorno] button,[data-tab-socio],[data-salir-edicion],[data-seccion],a[href]")||
     destino.contains(b)&&(!b.form||b.matches("[data-nuevo-cargo],[data-cancelar-cita],[data-restaurar-texto]")||/cancelar|volver/i.test(b.textContent)))permiso(e);
 },op);
 const recordar=e=>{if(e.target instanceof HTMLSelectElement)e.target.dataset.anterior=e.target.value;};
 for(const evento of ["focusin","pointerdown"])destino.addEventListener(evento,recordar,op);
 destino.addEventListener("change",e=>{
  const x=e.target;
  if(!(x instanceof HTMLSelectElement)||!x.matches("[data-periodo],[data-curso-cb],[data-elegir-curso],[data-evento-logro],[data-elegir-logro],[data-socio-cuota],[data-inf],#form-contenido-club [name=entrada],.tes [data-tes-body]>label select"))return;
  if(marcas().length&&!permiso(e))x.value=x.dataset.anterior??[...x.options].find(o=>o.defaultSelected)?.value??x.options[0]?.value;
  if(!e.defaultPrevented&&x.matches("#form-contenido-club [name=entrada]"))delete x.form.dataset.editando;
  x.dataset.anterior=x.value;
 },op);
}
async function indicadoresClub(zona,curso,cargar){
 const eur=n=>(n/100).toLocaleString("es-ES",{style:"currency",currency:"EUR"});
 try{
  const {balance,pendientes}=resultadoClub(await clienteClub.rpc("mi_judo_informe",{periodo:curso,natural_anual:false}));
  if(!zona.isConnected)return;
  const total=k=>balance.reduce((s,x)=>x.clase===k?s+x.importe:s,0);
  const ingresos=total("Ingreso"),gastos=total("Gasto");
  zona.innerHTML=`<h3>Economía de la temporada</h3><div class="sum30">${[["Ingresos",ingresos],["Gastos",gastos],["Resultado",ingresos-gastos],["Pendiente",pendientes.reduce((s,x)=>s+x.importe-x.pagado,0)]].map(([t,n])=>`<div>${t}<strong>${eur(n)}</strong></div>`).join("")}</div><button class="sc-link">Ver informe y pendientes →</button>`;
  zona.querySelector("button").onclick=()=>cargar("informes");
 }catch{zona.textContent="No se ha podido cargar el resumen económico.";}
}
function operacionesClub(panel,profesores,cargar,estado,columnas){
 const zona=panel.querySelector("[data-operaciones]");
 const seleccion=new Set();
 const esc=escapeHTML;
 let pagina=estado.pagSocios||0,tam=estado.tamSocios||25,filas=[],modo=false;
 const opciones=(pares)=>pares.map(([id,n])=>`<option value="${esc(id)}">${esc(n)}</option>`).join("");
 zona.innerHTML=`<details data-mas316><summary>Más opciones · Seleccionar o exportar</summary><div class="sc-top"><button class="text-button" data-lote>Seleccionar socios</button><button class="text-button" data-exportar>Exportar listado</button>
 <label>Por página <select data-tam>${opciones(["10","25","50","100"].map(x=>[x,x]))}</select></label></div>
 <div data-grupo hidden class="sc-box"><div class="sc-top"><button class="text-button" data-pagina>Marcar página</button><button class="text-button" data-vaciar>Desmarcar todo</button></div>
 <p data-seleccion></p><label>Operación<select data-accion><option value="profesor">Asignar profesor</option><option value="programa">Cambiar programa</option></select></label>
 <label>Nuevo valor<select data-valor></select></label><button class="button button-dark" data-aplicar>Revisar cambios</button></div>
 <div class="sc-box" data-salida hidden><h3>Listado de socios</h3><label>Incluir<select data-alcance><option value="todos">Todos los resultados filtrados</option><option value="seleccion">Solo los marcados</option><option value="pagina">Página actual</option></select></label>
 <fieldset><legend>Columnas</legend>${columnas.map(([t],i)=>`<label class="marca312"><input type="checkbox" value="${i}" ${i<5?"checked":""}> ${esc(t)}</label>`).join("")}</fieldset>
 <p>Uso interno. Descarga solo los datos que necesites.</p><button class="button button-dark" data-excel>Descargar Excel XML</button></div>
 </details><p role="status"></p><div data-pag></div>`;
 const $=s=>zona.querySelector(s),aviso=$("[role=status]"),lista=panel.querySelector("[data-resultados-socios]");
 const elegidos=()=>filas.filter(a=>seleccion.has(a.id)),actuales=()=>filas.slice(pagina*tam,(pagina+1)*tam);
 const valor=$("[data-valor]"),accion=$("[data-accion]");
 accion.onchange=()=>{valor.innerHTML='<option value="">Elige…</option>'+opciones(accion.value==="profesor"?profesores.map(p=>[p.usuario,p.cuentas_club.nombre]):Object.entries(alcancesEstudio));};
 accion.onchange();
 function actualizar(){
  $("[data-seleccion]").textContent=seleccion.size+" seleccionados · máximo 100 por operación";
  $("[data-aplicar]").disabled=!seleccion.size||!valor.value||seleccion.size>100;
  lista.querySelectorAll("[data-marcar]").forEach(x=>x.checked=seleccion.has(x.dataset.marcar));
 }
 valor.onchange=actualizar;
 function pintar(){
  estado.pagSocios=pagina;estado.tamSocios=tam;
  paginasClub($("[data-pag]"),filas.length,pagina,tam,p=>{pagina=p;pintar();zona.scrollIntoView({block:"start"});});
  const visibles=actuales();
  lista.innerHTML=visibles.map((a,i)=>`<div class="fila312">${modo?`<input type="checkbox" data-marcar="${esc(a.id)}" aria-label="Seleccionar ${esc(a.nombre+" "+a.apellidos)}">`:""}${zona.tarjeta(a,i)}</div>`).join("")||"<p>No hay coincidencias.</p>";
  lista.querySelectorAll("[data-socio]").forEach(b=>b.onclick=()=>zona.abrir(visibles[b.dataset.socio]));
  lista.querySelectorAll("[data-marcar]").forEach(x=>x.onchange=()=>{if(x.checked)seleccion.add(x.dataset.marcar);else seleccion.delete(x.dataset.marcar);actualizar();});
  actualizar();
 }
 $("[data-tam]").value=tam;
 $("[data-tam]").onchange=e=>{tam=+e.target.value;pagina=0;pintar();};
 $("[data-lote]").onclick=e=>{modo=!modo;e.currentTarget.textContent=modo?"Terminar selección":"Seleccionar socios";$("[data-grupo]").hidden=!modo;if(!modo)seleccion.clear();pintar();};
 $("[data-pagina]").onclick=()=>{actuales().forEach(x=>seleccion.add(x.id));actualizar();};
 $("[data-vaciar]").onclick=()=>{seleccion.clear();actualizar();};
 $("[data-exportar]").onclick=()=>{const d=$("[data-salida]");d.hidden=!d.hidden;};
 $("[data-excel]").onclick=()=>{
  const scope=$("[data-alcance]").value,items=scope==="todos"?filas:scope==="pagina"?actuales():elegidos();
  const cols=[...zona.querySelectorAll("fieldset input:checked")].map(x=>columnas[+x.value]);
  if(!cols.length||!items.length){aviso.textContent="Elige columnas y al menos un socio.";return;}
  excelClub([cols.map(c=>c[0]),...items.map(a=>cols.map(c=>String(c[1](a)??"")))],"Ju-Goka-socios-"+(estado.curso||"club"));
  aviso.textContent=items.length+" fichas exportadas.";
 };
 $("[data-aplicar]").onclick=async()=>{
  const items=elegidos(),destino=valor.selectedOptions[0].textContent;
  if(!items.length||items.length>100||!valor.value)return;
  const fichas=items.map(({id,profesor,alcance})=>({id,profesor,alcance}));
  const revision=document.createElement("dialog");revision.className="rev312";
  revision.innerHTML=`<h2>Confirmar operación</h2><p>${esc(accion.selectedOptions[0].textContent)} · ${esc(destino)} · ${items.length} socios</p><ol>${items.map(a=>`<li>${esc(a.nombre+" "+a.apellidos)} · ${esc(accion.value==="profesor"?a.docente:alcancesEstudio[a.alcance])}</li>`).join("")}</ol><form method="dialog"><button class="button button-outline" value="cancelar">Cancelar</button><button class="button button-dark" value="aplicar">Aplicar cambios</button></form>`;
  zona.append(revision);revision.showModal();
  await new Promise(ok=>revision.onclose=ok);revision.remove();
  if(revision.returnValue!=="aplicar")return;
  panel.inert=true;
  try{
   const total=resultadoClub(await clienteClub.rpc("mi_judo_lote_socios",{fichas,accion:accion.value,valor:valor.value}));
   estado.mensajeLote=total+" fichas actualizadas de "+items.length+" seleccionadas.";await cargar("alumnos");
  }catch(e){aviso.textContent=mensajeClub(e);}finally{panel.inert=false;}
 };
 let inicial=true;
 return (datos,tarjeta,abrir)=>{
  if(!inicial){pagina=0;seleccion.clear();aviso.textContent="";}
  else if(estado.mensajeLote){aviso.textContent=estado.mensajeLote;delete estado.mensajeLote;}
  inicial=false;filas=datos;pagina=Math.min(pagina,Math.max(0,Math.ceil(filas.length/tam)-1));zona.tarjeta=tarjeta;zona.abrir=abrir;pintar();
 };
}
function paginarArticulosClub(zona,control,coincide){
 const pag=document.createElement("div");
 zona.querySelector("article")?.before(pag);
 function buscar(){
  const todos=[...zona.querySelectorAll("article")],visibles=todos.filter(coincide);
  function mostrar(p){
   todos.forEach(a=>a.hidden=true);
   visibles.slice(25*p,25*p+25).forEach(a=>a.hidden=false);
   paginasClub(pag,visibles.length,p,25,n=>{mostrar(n);pag.scrollIntoView({block:"center"});});
   if(!visibles.length&&todos.length)pag.textContent="Sin coincidencias.";
  }
  mostrar(0);
 }
 control.oninput=buscar;buscar();
}
