"use strict"; const documentosTes=(()=>{
 const bajar=(bytes,tipo,nombre)=>{
  const url=URL.createObjectURL(new Blob([bytes],{type:tipo}));
  const link=document.createElement("a");link.href=url;link.download=nombre;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
 };
 async function archivo(f){
  if(!f?.size)return null;
  if(f.size>2097152)throw Error("El justificante supera 2 MiB.");
  const base64=await new Promise((ok,fallo)=>{
   const lector=new FileReader();lector.onload=()=>ok(lector.result.split(",")[1]);lector.onerror=()=>fallo(Error("No se pudo leer el archivo."));lector.readAsDataURL(f);
  });
  return {tipo:f.type,base64};
 }
 return {bajar,archivo};
})();
async function tesoreriaClub(panel,estado,navegar){
 const {cursos,hoy}=resultadoClub(await clienteClub.rpc("mi_judo_temporadas"));
 if(!cursos.length){panel.textContent="Crea primero una temporada en Inicio.";return;}
 const esc=v=>escapeHTML(String(v??"")),eur=n=>(n/100).toLocaleString("es-ES",{style:"currency",currency:"EUR"});
 const fecha=d=>d.split("-").reverse().join("/");
 const suma=(lista,k="importe")=>lista.reduce((s,x)=>s+x[k],0);
 const tipos={ingreso:"Ingreso extraordinario",gasto:"Gasto",traspaso:"Traspaso",arqueo:"Arqueo de caja",federacion:"Pago a federación",cobro:"Cobro de socios"};
 const clases={revisar:"Por revisar",caja:"Caja",banco:"Banco"};
 const opciones=(pares,id)=>pares.map(([v,n])=>`<option value="${esc(v)}" ${id===v?"selected":""}>${esc(n)}</option>`).join("");
 const dinero=(valor="",min=0.01)=>`<input name="importe" type="number" step="0.01" min="${min}" max="999999999.99" value="${valor}" required>`;
 const form=(accion,html,btn)=>`<form data-tes-form="${accion}">${html}<button class="button button-dark">${btn}</button><p role="alert"></p></form>`;
 let c=cursos.find(t=>t.temporada===+estado.curso)||cursos.find(t=>t.inicio<=hoy&&t.fin>=hoy)||cursos[0];
 let datos,vista="resumen",tipo="gasto",turno=0;
 async function cargar(aviso=""){
  const n=++turno;panel.textContent="Consultando tesorería…";
  try{
   const r=resultadoClub(await clienteClub.rpc("mi_judo_tesoreria",{curso:c.temporada}));
   if(n!==turno||!panel.isConnected)return;
   datos=r;pintar(aviso);
  }catch(e){if(n===turno)panel.textContent=mensajeClub(e);}
 }
 function pintar(aviso=""){
  const {cuentas,libro,catalogo,licencias}=datos;
  const nombres=new Map(cuentas.map(x=>[x.id,x.nombre]));
  const cuentaOpts=cuentas.map(x=>[x.id,x.nombre]);
  const cat=k=>opciones(catalogo.filter(x=>x.tipo===k).map(x=>[x.id,x.nombre]));
  const activos=libro.filter(x=>!x.anulado);
  const ingresos=suma(activos.filter(x=>["cobro","ingreso"].includes(x.tipo)));
  const gastos=suma(activos.filter(x=>["gasto","federacion"].includes(x.tipo)));
  const menu={resumen:"Resumen",nuevo:"Registrar",libro:"Libro",cuentas:"Cuentas",catalogo:"Catálogo"};
  panel.innerHTML=`<section class="eco bf cq cb tes"><h2>Tesorería</h2>
   <label>Temporada<select data-periodo>${opciones(cursos.map(t=>[t.temporada,fecha(t.inicio)+" – "+fecha(t.fin)]),c.temporada)}</select></label>
   <nav class="sc-tabs">${Object.entries(menu).map(([v,n])=>`<button data-tes="${v}" aria-pressed="${v===vista}">${n}</button>`).join("")}</nav>
   <p role="status">${esc(aviso)}</p><div data-tes-body></div></section>`;
  const zona=panel.querySelector("[data-tes-body]");
  panel.querySelector("[data-periodo]").onchange=e=>{estado.curso=e.target.value;c=cursos.find(t=>t.temporada===+e.target.value);cargar();};
  function ir(v){vista=v;pintar();window.scrollTo(0,0);}
  panel.querySelectorAll("[data-tes]").forEach(b=>b.onclick=()=>ir(b.dataset.tes));
  if(vista==="resumen"){
   zona.innerHTML=`<section class="sc-box"><h3>Balance de la temporada</h3>
    <div class="sc-grid"><div><small>Ingresos</small><strong>${eur(ingresos)}</strong></div><div><small>Gastos</small><strong>${eur(gastos)}</strong></div></div>
    <button class="sc-link" data-libro>Resultado <b>${eur(ingresos-gastos)} ›</b></button>
    <small>Incluye ${eur(suma(activos.filter(x=>x.tipo==="cobro")))} de cobros. Los traspasos y arqueos no alteran el resultado.</small></section>
    <section class="sc-box"><h3>Saldo global · ${eur(suma(cuentas,"saldo"))}</h3>
    <small>Saldo inicial más movimientos de todas las temporadas.</small>
    ${cuentas.map(x=>`<button class="sc-link" data-cuenta><span>${esc(x.nombre)}<br><small>${clases[x.tipo]}</small></span><b>${eur(x.saldo)} ›</b></button>`).join("")||'<button class="sc-link" data-cuenta>＋ Crear la primera cuenta</button>'}
    ${cuentas.some(x=>x.tipo==="revisar")?"<p>Saldo provisional. Revisa las cuentas importadas y sus saldos iniciales.</p>":""}</section>
    <section class="sc-box"><h3>Federación</h3><button class="sc-link" data-fed>Licencias pendientes <b>${eur(suma(licencias.filter(l=>!l.pago&&l.estado!=="baja"&&l.coste>0),"coste"))} ›</b></button>
    <small>${licencias.filter(l=>!l.pago&&l.estado!=="baja"&&l.coste==null).length} sin coste definido. Comprueba los pagos anteriores antes de registrar.</small></section>
    <button class="button button-dark" data-ir-cobros>Cobros y recibos</button>`;
   zona.querySelectorAll("[data-cuenta]").forEach(b=>b.onclick=()=>ir("cuentas"));
   zona.querySelector("[data-libro]").onclick=()=>ir("libro");
   zona.querySelector("[data-fed]").onclick=()=>{tipo="federacion";ir("nuevo");};
   zona.querySelector("[data-ir-cobros]").onclick=()=>{estado.curso=String(c.temporada);navegar("cobros");};
  }else if(vista==="cuentas"){
   const campos=x=>`${x?`<input type="hidden" name="cuenta" value="${x.id}"><input type="hidden" name="revision" value="${x.revision}">`:'<label>Nombre<input name="nombre" maxlength="100" required></label>'}
    <label>Tipo<select name="tipo" required><option value="">Elige tipo</option>${opciones([["caja","Caja de efectivo"],["banco","Cuenta bancaria"]],x?.tipo)}</select></label>
    <label>Saldo anterior al primer movimiento (€)${dinero(x?x.inicial/100:0,-999999999.99)}</label>`;
   zona.innerHTML=`<p>El saldo inicial es único para toda la historia de la cuenta. No incluyas cobros ya registrados.</p>
    <details class="sc-box" ${cuentas.length?"":"open"}><summary>＋ Crear cuenta</summary>${form("cuenta",campos(),"Crear cuenta")}</details>
    ${cuentas.map(x=>`<article class="sc-box"><small>${clases[x.tipo]}</small><h3>${esc(x.nombre)} · ${eur(x.saldo)}</h3>
    <p>Inicial · ${eur(x.inicial)}</p><details><summary>Revisar tipo y saldo inicial</summary>${form("cuenta",campos(x),"Guardar cuenta")}</details></article>`).join("")}`;
  }else if(vista==="catalogo"){
   zona.innerHTML=`<section class="sc-box">${form("catalogo",'<label>Tipo<select name="tipo"><option value="proveedor">Proveedor</option><option value="gasto">Categoría de gasto</option><option value="ingreso">Categoría de ingreso</option></select></label><label>Nombre<input maxlength="120" name="nombre" required></label>',"Añadir")}</section>
    ${[["proveedor","Proveedores"],["ingreso","Ingresos"],["gasto","Gastos"]].map(([k,t])=>`<details class="sc-box"><summary>${t}</summary>${catalogo.filter(x=>x.tipo===k).map(x=>`<p>${esc(x.nombre)}</p>`).join("")||"Sin registros."}</details>`).join("")}`;
  }else if(vista==="nuevo"){
   const fed=tipo==="federacion",arq=tipo==="arqueo",tras=tipo==="traspaso";
   const disponibles=cuentas.filter(x=>!arq||x.tipo==="caja");
   const seleccion=licencias.filter(l=>!l.pago&&l.estado!=="baja"&&l.coste>0);
   const max=hoy<c.fin?hoy:c.fin;
   zona.innerHTML=`<label>Operación<select data-operacion>${opciones(Object.entries(tipos).filter(([k])=>k!=="cobro"),tipo)}</select></label>`;
   zona.querySelector("select").onchange=e=>{tipo=e.target.value;pintar();};
   if(!disponibles.length||tras&&cuentas.length<2||max<c.inicio){
    zona.insertAdjacentHTML("beforeend",`<p>${max<c.inicio?"La temporada aún no ha comenzado.":arq?"Configura primero una caja de efectivo.":tras?"Necesitas dos cuentas.":"Crea una cuenta para empezar."}</p>`);return;
   }
   const campos=`<label>Fecha<input type="date" name="dia" min="${c.inicio}" max="${max}" value="${max}" required></label>
    <label>${tras?"Origen":"Cuenta"}<select name="cuenta" required><option value="">Selecciona…</option>${opciones(disponibles.map(x=>[x.id,x.nombre]))}</select></label>
    ${tras?`<label>Destino<select name="destino" required><option value="">Selecciona…</option>${opciones(cuentaOpts)}</select></label>`:""}
    ${["ingreso","gasto"].includes(tipo)?`<label>Categoría<select name="categoria" required><option value="">Selecciona…</option>${cat(tipo)}</select></label>`:""}
    ${fed||tipo==="gasto"?`<label>Proveedor<select name="proveedor"><option value="">Sin asignar</option>${cat("proveedor")}</select></label>`:""}
    <label>Concepto<input name="concepto" maxlength="200" value="${fed?"Licencias federativas":arq?"Arqueo de caja":tras?"Traspaso interno":""}" required></label>
    ${fed?`<h3>Licencias por abonar</h3><small>Selecciona las incluidas en el pago. No vuelvas a registrarlo como gasto.</small>
     ${seleccion.map(l=>`<label class="tes-check"><input type="checkbox" value="${l.id}" data-coste="${l.coste}"><span>${esc(l.nombre)} · ${esc(l.modalidad)}<br>${esc(l.federacion)} · ${eur(l.coste)}</span></label>`).join("")||"<p>No hay licencias con coste positivo pendiente.</p>"}
     <output data-suma>0,00 €</output>`:`<label>${arq?"Efectivo contado":"Importe"} (€)${dinero("",arq?0:0.01)}</label>`}
    ${arq?"<small>La diferencia se guarda sin ajustar el saldo. El importe teórico incluye todos los movimientos registrados hasta ese día.</small>":'<label>Factura o referencia<input maxlength="100" name="factura"></label>'}
    <label>Documento · PDF, JPG o PNG hasta 2 MiB<input name="archivo" type="file" accept="image/png,image/jpeg,application/pdf"></label>`;
   zona.insertAdjacentHTML("beforeend",`<section class="sc-box">${form(tipo,campos,"Registrar "+tipos[tipo].toLowerCase())}</section>`);
   if(fed)zona.querySelector("form").onchange=()=>zona.querySelector("output").textContent=eur([...zona.querySelectorAll(":checked[data-coste]")].reduce((n,x)=>n+Number(x.dataset.coste),0));
  }else{
   zona.innerHTML=`<label>Cuenta<select data-filtro><option value="">Todas las cuentas</option>${opciones(cuentaOpts)}</select></label>
    <label>Movimiento<select data-clase><option value="">Todos los tipos</option>${opciones(Object.entries(tipos))}</select></label>
    <input type="search" aria-label="Buscar movimiento" placeholder="Concepto, proveedor, factura…">
    ${libro.map((m,i)=>`<article class="sc-box" data-asiento="${i}"><small>${fecha(m.dia)} · ${tipos[m.tipo]}</small>
     <h3>${esc(m.concepto)} · ${eur(m.importe)}</h3>
     <p>${esc(nombres.get(m.cuenta))}${m.destino?" → "+esc(nombres.get(m.destino)):""}</p>
     <small>${[m.categoria,m.proveedor,m.factura].filter(Boolean).map(esc).join(" · ")}</small>
     ${m.tipo==="arqueo"?`<p>Teórico · ${eur(m.esperado)}<br>Diferencia · ${eur(m.importe-m.esperado)}</p>`:""}
     ${m.tipo==="federacion"?licencias.filter(l=>l.pago===m.id).map(l=>`<p>${esc(l.nombre)} · ${esc(l.modalidad)} · ${eur(l.abonado)}</p>`).join(""):""}
     ${m.anulado?`<p>Anulado · ${esc(m.motivo)}</p>`:""}
     <details><summary>Documento y opciones</summary>
     ${m.adjunto?'<button class="text-button" data-archivo>Descargar justificante</button>':'<label>Adjuntar documento<input type="file" accept="image/png,image/jpeg,application/pdf"></label>'}
     ${m.anulado?"":m.tipo==="cobro"?"Gestiona el recibo desde Cobros y recibos.":'<button class="text-button" data-anular-tes>Anular movimiento</button>'}</details></article>`).join("")||"<p>Sin movimientos.</p>"}`;
   function filtrar(){
    const a=zona.querySelector("[data-filtro]").value,k=zona.querySelector("[data-clase]").value,q=normalizar(zona.querySelector("input").value);
    zona.querySelectorAll("article").forEach((el,i)=>{const m=libro[i];el.hidden=!!((a&&a!==m.cuenta&&a!==m.destino)||(k&&m.tipo!==k)||!normalizar(el.textContent).includes(q));});
   }
   zona.oninput=filtrar;
   zona.querySelectorAll("article").forEach((el,i)=>{
    const m=libro[i],rpc=m.tipo==="cobro"?"mi_judo_justificante":"mi_judo_documento_tes";
    if(m.adjunto)el.querySelector("button").onclick=()=>operar(async()=>{
     const f=resultadoClub(await clienteClub.rpc(rpc,{recibo:m.id}));
     documentosTes.bajar(Uint8Array.from(atob(f.base64),c=>c.charCodeAt(0)),f.tipo,"Documento-"+m.id+"."+f.tipo.split("/")[1]);
    });
    else el.querySelector("input").onchange=e=>operar(async()=>{
     const archivo=await documentosTes.archivo(e.target.files[0]);if(!archivo)return;
     resultadoClub(await clienteClub.rpc(rpc,{recibo:m.id,archivo}));await cargar("Documento guardado.");
    });
    const b=el.querySelector("[data-anular-tes]");
    if(b)b.onclick=()=>{const motivo=prompt("Anular "+m.concepto+" · "+eur(m.importe)+". Indica el motivo.");if(motivo)operar(()=>guardar("anular",{id:m.id,motivo}));};
   });
  }
  async function operar(fn){
   const el=panel.firstElementChild;el.inert=true;
   try{await fn();}catch(e){alert(mensajeClub(e));}finally{el.inert=false;}
  }
  async function guardar(accion,d){
   resultadoClub(await clienteClub.rpc("mi_judo_guardar_tes",{curso:c.temporada,accion,datos:d}));
   if(vista==="nuevo")vista="libro";
   await cargar("Cambios guardados.");
  }
  zona.querySelectorAll("form").forEach(f=>{
   const op=crypto.randomUUID();
   f.onsubmit=e=>{
    e.preventDefault();
    const accion=f.dataset.tesForm,d=Object.fromEntries(new FormData(f));
    if(d.importe!=null)d.importe=Math.round(Number(d.importe)*100);
    if(accion==="federacion"){
     const checks=[...f.querySelectorAll("[data-coste]:checked")];
     if(!checks.length){alert("Selecciona al menos una licencia.");return;}
     d.licencias=checks.map(x=>x.value);d.importe=checks.reduce((n,x)=>n+Number(x.dataset.coste),0);
    }
    if(d.destino&&d.destino===d.cuenta){alert("Selecciona dos cuentas distintas.");return;}
    if(accion!=="catalogo"&&!confirm("¿Guardar "+(d.concepto||d.nombre||nombres.get(d.cuenta))+" · "+eur(d.importe)+"?"))return;
    operar(async()=>{if(d.archivo)d.archivo=await documentosTes.archivo(d.archivo);d.id=op;await guardar(accion,d);});
   };
  });
 }
 await cargar();
}
