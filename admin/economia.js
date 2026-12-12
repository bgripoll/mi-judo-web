"use strict";
async function economiaClub(panel,estado){
 const cursos=resultadoClub(await clienteClub.rpc("mi_judo_tarifas"));
 if(!cursos.length){panel.textContent="Crea primero una temporada del club desde Inicio.";return;}
 const nombres={club:"Cuota de club",clases:"Mensualidad de clases",infantil:"Judo infantil",adulto:"Judo adulto",
 defensa:"Defensa personal",defensa_judo:"Defensa personal con judo",entrenador:"Entrenador",monitor:"Monitor",arbitro:"Árbitro",
 examen:"Derechos de examen",campeonato:"Inscripciones en campeonatos",curso:"Cursos",equipacion:"Equipaciones"};
 const extras=["examen","campeonato","curso","equipacion","otro"];
 const criterios={sin:"Sin tarifa familiar",socios:"Socios del club",federados:"Federados de cualquier tipo",deportistas:"Deportistas federados"};
 const modos={pendiente:"Sin configurar",completa:"Completa",media:"Media cuota",sin:"Sin cuota",fijo:"Importe fijo"};
 const euros=n=>n==null?"Pendiente":(n/100).toLocaleString("es-ES",{style:"currency",currency:"EUR"});
 const campo=(n,t)=>`<input aria-label="${escapeHTML(t)}" type="number" step="0.01" min="0" max="9999999.99" inputmode="decimal" placeholder="Sin fijar" value="${n==null?"":n/100}">`;
 const importe=i=>i.value===""?null:Math.round(i.valueAsNumber*100);
 const opciones=(lista,id)=>Object.entries(lista).map(([v,n])=>`<option value="${v}" ${id===v?"selected":""}>${n}</option>`).join("");
 const meses=c=>{
   const lista=[];
   for(let d=new Date(c.inicio.slice(0,7)+"-01T00:00:00Z");d.toISOString().slice(0,7)<=c.fin.slice(0,7);d.setUTCMonth(d.getUTCMonth()+1))
    lista.push(d.toISOString().slice(0,7));
   return lista;
 };
 const fecha=d=>d.split("-").reverse().join("/");
 let c=cursos.find(t=>t.temporada===+estado.curso)||cursos[0],sucio=false;
 function pintar(origen=null){
   const base=origen||c.datos;
   const conceptos=structuredClone(base?.conceptos||Object.entries(nombres).map(([id,nombre],i)=>({
     id,nombre,grupo:i>=2&&i<=8?"licencia":id,importe:null,criterio:"sin",familiar:null
   })));
   const calendario=meses(c);
   const previo=cursos.find(t=>t.temporada===c.temporada-1&&t.datos);
   panel.innerHTML=`<section class="eco"><h2>Tarifas y calendario</h2>
    <select aria-label="Temporada económica">${cursos.map(t=>`<option value="${t.temporada}" ${t===c?"selected":""}>${fecha(t.inicio)} – ${fecha(t.fin)}</option>`).join("")}</select>
    ${previo?'<button class="text-button" data-copiar>Copiar la temporada anterior</button>':""}
    <p>Los precios se guardan en euros. Un campo vacío queda pendiente. Esta pantalla no genera cobros.</p>
    <form><section class="sc-box"><h3>Club y clases</h3><div data-grupo="base"></div></section>
    <details class="sc-box"><summary>Calendario mensual</summary><div data-meses></div><p data-total></p></details>
    <details class="sc-box"><summary>Licencias federativas</summary><p>Una por modalidad y temporada. En judo se aplica la categoría adulta si se cumplen 14 años durante la temporada o antes.</p><div data-grupo="licencia"></div></details>
    <details class="sc-box" open><summary>Exámenes, actividades y material</summary><div data-grupo="extra"></div>
      <button type="button" class="text-button" data-agregar>＋ Añadir concepto</button></details>
    <p>Tarifa familiar para todos a partir de tres miembros computables. Elige a quién contar en cada concepto. Administración decidirá sobre los pagos anteriores.</p>
    <button class="button button-dark">Guardar configuración</button><p role="status"></p></form></section>`;
   const form=panel.querySelector("form"),aviso=form.querySelector("[role=status]");
   const selector=panel.querySelector("select");
   selector.onchange=()=>{
     if(sucio&&!confirm("¿Descartar los cambios sin guardar?")){selector.value=c.temporada;return;}
     estado.curso=selector.value;c=cursos.find(t=>t.temporada===+selector.value);sucio=false;delete panel.dataset.borradorTarifas;pintar();
   };
   if(previo)panel.querySelector("[data-copiar]").onclick=()=>{
     if(confirm("¿Sustituir el borrador por las tarifas y meses de la temporada anterior? Revisa el calendario antes de guardar.")){
      sucio=true;panel.dataset.borradorTarifas="";pintar(previo.datos);
     }
   };
   const filas=[];
   function agregar(x){
     const grupo=x.grupo==="licencia"?"licencia":extras.includes(x.grupo)?"extra":"base";
     const fila=document.createElement("div");fila.className="eco-fila";fila.dataset.concepto=x.id;
     fila.innerHTML=`<div class="eco-precio"><strong>${escapeHTML(x.nombre)}</strong>${campo(x.importe,x.nombre+" en euros")}</div>
       <details><summary>${x.criterio==="sin"?"Configurar familia":"Tarifa familiar · "+euros(x.familiar)}</summary>
       <label>Miembros que cuentan<select>${opciones(criterios,x.criterio)}</select></label>
       <label>Precio familiar por persona (€)${campo(x.familiar,"Precio familiar de "+x.nombre)}</label></details>`;
     form.querySelector('[data-grupo="'+grupo+'"]').append(fila);
     const [precio,familiar]=fila.querySelectorAll("input"),criterio=fila.querySelector("select");
     const ajustar=()=>{
       familiar.parentElement.hidden=familiar.disabled=criterio.value==="sin";
       familiar.required=precio.required=!familiar.disabled;
       familiar.max=precio.value||"9999999.99";
       fila.querySelector("summary").textContent=familiar.disabled?"Configurar familia":"Tarifa familiar · "+euros(importe(familiar));
     };
     fila.oninput=ajustar;criterio.onchange=ajustar;ajustar();
     filas.push(()=>({...x,importe:importe(precio),criterio:criterio.value,familiar:familiar.disabled?null:importe(familiar)}));
     return precio;
   }
   conceptos.forEach(agregar);
   const boton=form.querySelector("[data-agregar]");
   const editor=document.createElement("div");editor.hidden=true;
   editor.innerHTML=`<label>Tipo<select>${opciones(Object.fromEntries(extras.map(k=>[k,nombres[k]||"Otro"])))}</select></label>
    <label>Nombre<input maxlength="90" placeholder="Ej. Judogi infantil"></label><button type="button" class="text-button">Incorporar a la lista</button><small role="alert"></small>`;
   boton.after(editor);
   boton.onclick=()=>{editor.hidden=!editor.hidden;boton.textContent=editor.hidden?"＋ Añadir concepto":"Cancelar";};
   editor.querySelector("button").onclick=()=>{
     const input=editor.querySelector("input"),nombre=input.value.trim();
     if(!nombre||conceptos.some(x=>normalizar(x.nombre)===normalizar(nombre))){editor.querySelector("small").textContent="Introduce un nombre diferente.";return;}
     const x={id:"extra-"+crypto.randomUUID(),nombre,grupo:editor.querySelector("select").value,importe:null,familiar:null,criterio:"sin"};
     conceptos.push(x);input.value="";editor.querySelector("small").textContent="";boton.click();agregar(x).focus();sucio=true;panel.dataset.borradorTarifas="";
   };
   const leerMeses={};
   for(const mes of calendario){
     const anterior=origen?String(+mes.slice(0,4)-1)+mes.slice(4):mes;
     const m=base?.meses[anterior]||{modo:"pendiente"};
     const texto=new Date(mes+"-01T00:00Z").toLocaleString("es-ES",{month:"long",year:"numeric",timeZone:"UTC"});
     const fila=document.createElement("div");fila.className="eco-fila";fila.dataset.mes=mes;
     fila.innerHTML=`<div class="sc-top"><strong>${texto}</strong><output></output></div><select aria-label="${texto}">${opciones(modos,m.modo)}</select>${campo(m.importe,"Cuota de "+texto)}`;
     form.querySelector("[data-meses]").append(fila);
     const fijo=fila.querySelector("input");
     leerMeses[mes]=()=>{
       const modo=fila.querySelector("select").value;
       fijo.disabled=fijo.hidden=modo!=="fijo";fijo.required=!fijo.disabled;
       return {modo,importe:fijo.disabled?null:importe(fijo)};
     };
   }
   function calcular(){
     const mensual=form.querySelector('[data-concepto="clases"] input');
     let total=0,pendientes=0;
     for(const mes of calendario){
       const m=leerMeses[mes](),n=importe(mensual);
       const valor={completa:n,media:n==null?null:Math.round(n/2),sin:0,fijo:m.importe}[m.modo];
       if(valor==null)pendientes++;else total+=valor;
       form.querySelector('[data-mes="'+mes+'"] output').textContent=euros(valor);
     }
     form.querySelector("[data-total]").textContent="Clases a tarifa general · "+euros(total)+(pendientes?" · "+pendientes+" meses pendientes":"");
   }
   calcular();
   form.oninput=()=>{calcular();sucio=true;panel.dataset.borradorTarifas="";aviso.textContent="Cambios sin guardar";};
   form.addEventListener("invalid",e=>{for(let el=e.target;el;el=el.parentElement)if(el.tagName==="DETAILS")el.open=true;},true);
   form.onsubmit=async e=>{
     e.preventDefault();
     if(!editor.hidden){aviso.textContent="Incorpora el nuevo concepto o cancela su edición.";return;}
     const config={conceptos:filas.map(f=>f()),meses:Object.fromEntries(calendario.map(m=>[m,leerMeses[m]()])),minimo:3,regularizacion:"revision"};
     const destino=c;
     panel.querySelector(".eco").inert=true;
     try{
       destino.revision=resultadoClub(await clienteClub.rpc("mi_judo_guardar_tarifas",{curso:c.temporada,version_actual:c.revision,config}));
       destino.datos=config;sucio=false;delete panel.dataset.borradorTarifas;aviso.textContent="Configuración guardada · Revisión "+destino.revision;
     }catch(error){aviso.textContent=mensajeClub(error);}
     finally{panel.querySelector(".eco").inert=false;}
   };
 }
 pintar();
}
