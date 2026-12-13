"use strict";
async function renovarClub(zona,socios,curso,tipo,volver){
 const esc=escapeHTML,lic=tipo==="licencias",titulo=lic?"Licencias federativas":"Socios del club";
 const rpc=async seleccion=>resultadoClub(await clienteClub.rpc("mi_judo_renovar",{tipo,curso,seleccion}));
 const {filas,automatico}=await rpc(null);
 const porId=new Map(socios.map((s,i)=>[s.id,{...s,pos:i}]));
 const lineas=filas.map(x=>({x,a:porId.get(x.alumno)})).filter(l=>l.a).sort((a,b)=>a.a.pos-b.a.pos);
 const seleccion=new Set();
 const nombre=a=>a.apellidos+", "+a.nombre;
 const concepto=x=>lic?licenciasClub.tipos[x.modalidad]+" · "+x.federacion:"Cuota de socio";
 const personas=ls=>new Set(ls.map(l=>l.a.id)).size;
 const total=ls=>personas(ls)+" socios"+(lic?" · "+ls.length+" licencias":"");
 const encabezado=`<small>RENOVACIÓN · ${curso}/${curso+1}</small><h2>${titulo}</h2>`;
 const regla=automatico?"Cargos automáticos activos. Al confirmar se aplicarán las tarifas y bonificaciones configuradas.":"Cargos automáticos desactivados para este concepto.";
 function elegir(){
  zona.innerHTML=`<section class="sc-box ren317">${encabezado}
   <p>${lic?"Socios activos con licencia confirmada el curso anterior. Cada solicitud quedará pendiente hasta su confirmación.":"Socios activos al finalizar la temporada anterior que aún no han renovado. Se conserva la ficha. Las clases y licencias se gestionan aparte."}</p>
   <small>${lic?"Se excluyen modalidades ya registradas, históricas sin clasificar y judo sin fecha de nacimiento.":"Se excluyen las bajas. Para reactivar a un socio abre su ficha."}</small>
   <p>${total(lineas)} disponibles</p>
   <input type="search" class="catalog-input" aria-label="Buscar en renovaciones" placeholder="Nombre, apellidos o número">
   ${lic?`<select class="catalog-input" aria-label="Filtrar modalidades"><option value="">Todas las modalidades</option>${Object.entries(licenciasClub.tipos).map(([v,t])=>`<option value="${v}">${t}</option>`).join("")}</select>`:""}
   <div class="sc-top"><button class="text-button" data-todos>Seleccionar todos</button><button class="text-button" data-nada>Desmarcar todo</button></div>
   <div class="sc-top barra317"><b data-total></b><button class="button button-dark" data-previa>Revisar</button></div>
   <div data-filas></div></section>`;
  const q=s=>zona.querySelector(s),busca=q("input"),modo=q("select");
  let visibles=[];
  function contar(){
   q("[data-total]").textContent=total([...seleccion]);
   q("[data-previa]").disabled=!seleccion.size;
  }
  function pintar(){
   visibles=lineas.filter(({a,x})=>(!modo?.value||x.modalidad===modo.value)&&normalizar(nombre(a)+" "+a.nombre+" "+a.apellidos+" "+(a.numero||"")).includes(normalizar(busca.value)));
   q("[data-todos]").textContent=(busca.value||modo?.value?"Marcar resultados":"Seleccionar todos")+" ("+visibles.length+")";
   q("[data-filas]").innerHTML=visibles.map(({a,x},i)=>`<label class="fila317"><input type="checkbox" ${seleccion.has(visibles[i])?"checked":""}><span><b>${esc(nombre(a))}</b> · #${a.numero}<br><small>${esc(concepto(x))}</small></span></label>`).join("")||"<p>Sin renovaciones disponibles.</p>";
   q("[data-filas]").querySelectorAll("input").forEach((el,i)=>el.onchange=()=>{if(el.checked)seleccion.add(visibles[i]);else seleccion.delete(visibles[i]);contar();});
   contar();
  }
  busca.oninput=pintar;if(modo)modo.onchange=pintar;
  q("[data-todos]").onclick=()=>{visibles.forEach(l=>seleccion.add(l));pintar();};
  q("[data-nada]").onclick=()=>{seleccion.clear();pintar();};
  q("[data-previa]").onclick=()=>revisar(lineas.filter(l=>seleccion.has(l)));
  pintar();window.scrollTo(0,0);
 }
 function revisar(ls){
  zona.innerHTML=`<section class="sc-box">${encabezado}<h3>Revisar · ${total(ls)}</h3>
   <p>${lic?"Se crearán solicitudes pendientes en el club. No se envían a la federación.":"Se registrará la renovación de hoy."}</p><p>${regla}</p>
   <button class="text-button" data-corregir>← Cambiar selección</button>
   <ol>${ls.map(({a,x})=>`<li>${esc(nombre(a))} · #${a.numero}<br><small>${esc(concepto(x))}</small></li>`).join("")}</ol>
   <button class="button button-dark" data-confirmar317>Confirmar · ${total(ls)}</button><p role="status"></p></section>`;
  window.scrollTo(0,0);
  zona.querySelector("[data-corregir]").onclick=elegir;
  zona.querySelector("[data-confirmar317]").onclick=async()=>{
   const aviso=zona.querySelector("[role=status]");
   zona.parentElement.inert=true;aviso.textContent="Guardando…";
   try{
    const r=await rpc(ls.map(l=>l.x));
    zona.innerHTML=`<section class="sc-box"><h2>${lic?"Solicitudes pendientes":"Renovaciones guardadas"} · ${+r.total}</h2><p>Cargos emitidos · ${+r.emitidos}</p><p>Incidencias en Cargos automáticos · ${+r.revisar}</p><button class="button button-dark">Volver a socios</button></section>`;
    zona.querySelector("button").onclick=volver;window.scrollTo(0,0);
    zona.parentElement.firstElementChild.onclick=volver;
   }catch(e){aviso.textContent=mensajeClub(e)+" Actualiza el listado antes de volver a intentarlo.";zona.querySelector("[data-confirmar317]").disabled=true;}
   finally{if(zona.parentElement)zona.parentElement.inert=false;}
  };
 }
 elegir();
}

async function expedienteClub317(zona,a){
 const bloque=zona.querySelector("[data-foto317]"),hist=zona.querySelector("[data-hist317]");
 const rpc=async(accion,imagen=null)=>resultadoClub(await clienteClub.rpc("mi_judo_expediente",{ficha:a.id,accion,imagen}));
 function mostrar(d){
  if(!bloque.isConnected)return;
  bloque.innerHTML=`${d.foto?`<img width="74" height="74" alt="Foto del socio" src="data:image/jpeg;base64,${d.foto}">`:""}
  <button class="text-button">${d.foto?"Cambiar foto":"Añadir foto"}</button><input hidden type="file" accept="image/jpeg,image/png,image/webp">
  ${d.foto?'<button class="text-button" data-quitar317>Quitar</button>':""}<small role="alert"></small>`;
  const archivo=bloque.querySelector("input");
  bloque.querySelector("button").onclick=()=>archivo.click();
  async function guardar(f){
   bloque.inert=true;
   try{
    let foto=null;
    if(f){
     if(!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size>12000000)throw Error("Elige JPG, PNG o WebP de hasta 12 MB.");
     const im=await createImageBitmap(f),c=document.createElement("canvas"),lado=Math.min(im.width,im.height);
     c.width=c.height=320;c.getContext("2d").drawImage(im,(im.width-lado)/2,(im.height-lado)/2,lado,lado,0,0,320,320);im.close();
     foto=c.toDataURL("image/jpeg",.78).split(",")[1];
    }
    mostrar(await rpc("foto",foto));
   }catch(e){bloque.querySelector("small").textContent=mensajeClub(e);}
   finally{bloque.inert=false;}
  }
  archivo.onchange=()=>{if(archivo.files.length)guardar(archivo.files[0]);};
  const quitar=bloque.querySelector("[data-quitar317]");
  if(quitar)quitar.onclick=()=>{if(confirm("¿Eliminar la fotografía de la ficha?"))guardar(null);};
  hist.innerHTML="<h3>Historial de todas las temporadas</h3>"+((d.historial||[]).map(h=>`<p><small>${escapeHTML(h.dia.split("-").reverse().join("/"))}</small><br>${escapeHTML(h.titulo)} ${h.centimos==null?"":euros317(h.centimos)}</p>`).join("")||"Sin movimientos.");
 }
 try{mostrar(await rpc("ver"));}catch(e){hist.textContent=bloque.textContent=mensajeClub(e);}
}
function euros317(n){return (n/100).toLocaleString("es-ES",{style:"currency",currency:"EUR"});}
function comprobarNombre317(zona,socios){
 const clave=s=>normalizar(String(s)).replace(/[^a-z0-9]/g,"");
 zona.querySelectorAll("[data-guardar-ficha]").forEach(form=>{
  const aviso=document.createElement("p");aviso.setAttribute("role","alert");form.querySelector("button").before(aviso);
  function comprobar(){
   const c=form.elements,fecha=c.fecha_nacimiento?.value;
   const candidatos=socios.filter(a=>clave(a.nombre)===clave(c.nombres.value)&&clave(a.apellidos)===clave(c.apellidos_alumno.value));
   aviso.textContent=candidatos.length?"Posible duplicado · "+candidatos.map(a=>"#"+a.numero+(fecha&&fecha===a.nacimiento?" (misma fecha de nacimiento)":"")).join(", ")+". Revisa la ficha antes de continuar.":"";
   return candidatos.length;
  }
  form.addEventListener("input",comprobar);
  form.addEventListener("submit",e=>{if(comprobar()&&!confirm(aviso.textContent+" ¿Es otra persona?")){e.preventDefault();e.stopImmediatePropagation();}},true);
 });
}
