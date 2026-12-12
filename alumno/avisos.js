"use strict";

const tablonAlumno={
  solicitud:0,
  fecha(valor){
    return new Date(valor).toLocaleString("es-ES",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
  },
  async cargar(marcar=null){
    const zona=document.querySelector("[data-tablon]");
    if(!zona)return;
    const turno=++this.solicitud;
    const inicio=zona.dataset.tablon==="inicio";
    try{
      const filas=resultadoClub(await clienteClub.rpc("mi_judo_mis_avisos",marcar?
        {marcar:marcar.id,version_leida:marcar.revision}:{}));
      if(!zona.isConnected||turno!==this.solicitud)return;
      if(!Array.isArray(filas))throw Error();
      const pendientes=filas.filter(a=>!a.leido);
      const n=pendientes.length;
      const principal=pendientes[0];
      if(inicio){
        zona.innerHTML=`<button class="av-acceso ${principal?.prioridad||''}" data-seccion="avisos">
          <span>Avisos del club${principal?`<small>${principal.prioridad==='urgente'?'Urgente · ':''}${escapeHTML(principal.titulo)}</small>`:''}</span>
          ${n?`<b>${n} sin leer</b>`:'<span>Ver →</span>'}</button>`;
        return;
      }
      const abiertos=new Set([...zona.querySelectorAll("details[open]")].map(d=>d.dataset.id));
      zona.innerHTML=`<div class="av-linea"><strong>${n?n+" sin leer":"Al día"}</strong>
        <button class="text-button" data-actualizar>Actualizar</button></div>`+
        (filas.map((a,i)=>`<details class="av-item ${a.prioridad}" data-id="${a.id}" ${abiertos.has(a.id)?"open":""}>
          <summary><small>${a.prioridad==="normal"?"Club":a.prioridad==="urgente"?"Urgente":"Destacado"} · ${this.fecha(a.inicio)}</small>
          <strong>${escapeHTML(a.titulo)}</strong><span>${a.leido?"Leído":"Sin leer"}</span></summary>
          <p>${escapeHTML(a.mensaje)}</p>${a.fin?`<small>Disponible hasta el ${this.fecha(a.fin)}</small>`:""}
          ${a.leido?"":`<button class="button button-dark" data-leer="${i}">Marcar como leído</button>`}</details>`).join("")||"<p>No hay avisos activos.</p>");
      zona.querySelector("[data-actualizar]").onclick=()=>this.cargar();
      zona.querySelectorAll("[data-leer]").forEach(b=>b.onclick=()=>{
        b.disabled=true;
        this.cargar(filas[b.dataset.leer]);
      });
    }catch{
      if(turno!==this.solicitud)return;
      zona.innerHTML=inicio?'<button class="av-acceso" data-seccion="avisos">Avisos del club <span>Consultar →</span></button>':
        '<p role="alert">No se pudo actualizar el tablón.</p><button class="button button-outline">Reintentar</button>';
      if(!inicio)zona.querySelector("button").onclick=()=>this.cargar();
    }
  }
};
window.addEventListener("focus",()=>tablonAlumno.cargar());
setInterval(()=>{if(!document.hidden&&document.querySelector('[data-tablon="inicio"]'))tablonAlumno.cargar();},60000);
