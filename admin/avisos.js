"use strict";

async function gestionarAvisos(destino){
  const zona=document.createElement("section");
  zona.className="av-admin";
  zona.textContent="Cargando avisos…";
  destino.replaceChildren(zona);
  const tipos={todos:"Todo el alumnado",grado:"Cinturón aprobado",profesor:"Alumnos de un profesor",grupo:"Elegir alumnos"};
  const fecha=s=>new Date(s).toLocaleString("es-ES",{dateStyle:"short",timeStyle:"short"});
  function local(s){
    if(!s)return "";
    const d=new Date(s);
    return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
  }
  let datos;
  async function enviar(accion,payload={}){
    const botones=zona.querySelectorAll("button");
    botones.forEach(b=>b.disabled=true);
    try{
      datos=resultadoClub(await clienteClub.rpc("mi_judo_gestion_avisos",{accion,datos:payload}));
      listar(accion==="guardar"?"Aviso guardado.":accion==="retirar"?"Aviso retirado.":"");
    }catch(error){
      if(!zona.querySelector("[role=status]")){
        zona.innerHTML='<p role="status"></p><button class="button button-outline">Reintentar</button>';
        zona.querySelector("button").onclick=()=>enviar("listar");
      }
      zona.querySelector("[role=status]").textContent=mensajeClub(error);
      botones.forEach(b=>b.disabled=false);
    }
  }
  function listar(aviso=""){
    zona.innerHTML=`<div class="av-linea"><h2>Avisos del club</h2><button class="button button-dark" data-nuevo>Nuevo aviso</button></div>
      <p role="status">${aviso}</p>`+(datos.avisos.map((a,i)=>{
      const estado=a.retirado?"Retirado":Date.parse(a.inicio)>Date.now()?"Programado":a.fin&&Date.parse(a.fin)<=Date.now()?"Caducado":"Publicado";
      const para=a.publico==="todos"?tipos.todos:a.publico==="grupo"?a.destinos.length===1?"1 seleccionado":a.destinos.length+" seleccionados":
        tipos[a.publico]+" · "+(datos[a.publico].find(x=>x.id===a.destinos[0])?.nombre||"Sin asignación");
      return `<article class="av-item ${a.prioridad}"><small>${estado} · ${a.prioridad}</small>
        <h3>${escapeHTML(a.titulo)}</h3><p>${escapeHTML(a.mensaje)}</p>
        <div>${escapeHTML(para)}</div><small>${fecha(a.inicio)}${a.fin?" — "+fecha(a.fin):""}</small>
        ${a.retirado?"":`<div class="av-linea"><button class="text-button" data-editar="${i}">Editar</button>
        <button class="text-button" data-retirar="${i}">Retirar</button></div>`}</article>`;
    }).join("")||"<p>Todavía no hay avisos.</p>");
    zona.scrollIntoView({block:"start"});
    zona.querySelector("[data-nuevo]").onclick=()=>editar({});
    zona.querySelectorAll("[data-editar]").forEach(b=>b.onclick=()=>editar(datos.avisos[b.dataset.editar]));
    zona.querySelectorAll("[data-retirar]").forEach(b=>b.onclick=()=>{
      const {id,revision,titulo}=datos.avisos[b.dataset.retirar];
      if(confirm("¿Retirar «"+titulo+"» del tablón de los alumnos?"))enviar("retirar",{id,revision});
    });
  }
  function editar(a){
    zona.innerHTML=`<h2>${a.id?"Editar aviso":"Nuevo aviso"}</h2><form class="club-form">
      <label>Título<input class="catalog-input" name="titulo" required maxlength="100"></label>
      <label>Mensaje<textarea class="catalog-input" name="mensaje" rows="4" required maxlength="3000"></textarea></label>
      <label>Prioridad<select name="prioridad"><option value="normal">Normal</option><option value="destacado">Destacado</option><option value="urgente">Urgente</option></select></label>
      <label>Destinatarios<select name="publico">${Object.entries(tipos).map(([v,t])=>`<option value="${v}">${t}</option>`).join("")}</select></label>
      <div data-destinos></div>
      <label>Publicar ${a.id?"":"(vacío para publicar ahora)"}<input name="inicio" type="datetime-local" ${a.id?"required":""}></label>
      <label>Caducidad opcional<input name="fin" type="datetime-local"></label>
      <small>Hora del dispositivo · ${Intl.DateTimeFormat().resolvedOptions().timeZone}${a.id?". Los cambios volverán a marcar el aviso como pendiente.":""}</small>
      <p role="status"></p><div class="av-linea"><button class="button button-dark">Guardar aviso</button>
      <button type="button" class="text-button">Cancelar</button></div></form>`;
    const form=zona.querySelector("form"),f=form.elements;
    for(const k of ["titulo","mensaje","publico","prioridad"])if(a[k])f[k].value=a[k];
    f.inicio.value=local(a.inicio);
    f.fin.value=local(a.fin);
    const seleccion=zona.querySelector("[data-destinos]");
    function elegir(){
      const tipo=f.publico.value;
      const opciones=datos[tipo]||[];
      const activo=x=>tipo===a.publico&&a.destinos.includes(x.id);
      if(tipo==="todos")seleccion.innerHTML="";
      else if(tipo==="grupo"){
        seleccion.innerHTML=`<input type="search" class="catalog-input" aria-label="Buscar alumno" placeholder="Buscar alumno">
          <div class="av-grupo">${opciones.map(x=>`<label><input type="checkbox" name="destino" value="${x.id}" ${activo(x)?"checked":""}> ${escapeHTML(x.nombre)}</label>`).join("")}</div><small></small>`;
        const buscar=seleccion.querySelector("input");
        buscar.oninput=()=>seleccion.querySelectorAll("label").forEach(l=>l.hidden=!normalizar(l.textContent).includes(normalizar(buscar.value)));
        seleccion.onchange=()=>{
          const n=seleccion.querySelectorAll(":checked").length;
          seleccion.querySelector("small").textContent=n===1?"1 seleccionado":n+" seleccionados";
        };
        seleccion.onchange();
      }else{
        seleccion.onchange=null;
        seleccion.innerHTML=`<select aria-label="${tipos[tipo]}" name="destino" required><option value="">Selecciona…</option>${opciones.map(x=>
          `<option value="${escapeHTML(x.id)}" ${activo(x)?"selected":""}>${escapeHTML(x.nombre)}</option>`).join("")}</select>`;
      }
    }
    elegir();
    f.publico.onchange=elegir;
    zona.querySelector("button[type=button]").onclick=()=>listar();
    form.onsubmit=e=>{
      e.preventDefault();
      const aviso=zona.querySelector("[role=status]");
      const destinos=new FormData(form).getAll("destino");
      const inicio=a.inicio&&local(a.inicio)===f.inicio.value?a.inicio:f.inicio.value?new Date(f.inicio.value).toISOString():null;
      const fin=a.fin&&local(a.fin)===f.fin.value?a.fin:f.fin.value?new Date(f.fin.value).toISOString():null;
      if(!f.titulo.value.trim()||!f.mensaje.value.trim())return aviso.textContent="Completa el título y el mensaje.";
      if(f.publico.value!=="todos"&&!destinos.length)return aviso.textContent="Selecciona al menos un destinatario.";
      if(fin&&Date.parse(fin)<=(inicio?Date.parse(inicio):Date.now()))return aviso.textContent="La caducidad debe ser posterior a la publicación.";
      if(f.publico.value==="todos"&&!confirm("¿Enviar este aviso a todo el alumnado?"))return;
      enviar("guardar",{id:a.id,revision:a.revision,titulo:f.titulo.value.trim(),mensaje:f.mensaje.value.trim(),
        prioridad:f.prioridad.value,publico:f.publico.value,destinos,inicio,fin});
    };
    zona.scrollIntoView({block:"start"});
  }
  await enviar("listar");
}
