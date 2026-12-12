"use strict";

const tareasClub={
  async consultar(ficha,accion="listar",datos={}){
    const lista=resultadoClub(await clienteClub.rpc("mi_judo_tareas",{ficha,accion,datos}));
    if(!Array.isArray(lista))throw Error("No se pudo consultar la lista.");
    return lista;
  },
  fecha(dia){
    return new Date(dia.slice(0,10)+"T12:00:00Z").toLocaleDateString("es-ES",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
  },
  async inicio(){
    const zona=document.querySelector("[data-tareas-inicio]");
    if(!zona)return;
    try{
      const filas=await this.consultar(null);
      if(!zona.isConnected)return;
      const pendientes=filas.filter(t=>!t.completada);
      if(!filas.length){zona.hidden=true;return;}
      const t=pendientes[0];
      zona.innerHTML=`<button class="al-enlace" data-seccion="tareas"><span>Mi profesor me recomienda
        <small>${t?escapeHTML(t.nombre)+(t.fecha?" · "+this.fecha(t.fecha):""):"Ver tareas completadas"}</small></span>
        <b>${pendientes.length||"Ver"} →</b></button>`;
    }catch{
      zona.innerHTML='<button class="al-enlace" data-seccion="tareas">Consultar mis tareas →</button>';
    }
    zona.hidden=false;
  },
  fila(t){
    const i=grados.findIndex(g=>g.nombre===t.grado);
    if(!gradoVisible(i))return;
    return bloquesGrado(i)[t.bloque==="tecnicas"?"tecnicas":"conceptos"].find(f=>f.item.name===t.nombre);
  },
  ficha(t){
    const f=this.fila(t);
    if(!f)return "";
    const id="tecnica:"+clave(f.item,f.grado);
    const practica=t.bloque==="tecnicas"&&tatamiAlumno.disponibles().has(id);
    return `<button type="button" class="text-button" data-ficha="${registros.push(f)-1}">Abrir ficha</button>
      ${practica?(plan.clase.includes(id)?'<button class="text-button" data-seccion="tatami">En próxima clase →</button>':
      `<button class="text-button" data-tarea-tatami="${escapeHTML(id)}">＋ Tatami</button>`):""}`;
  },
  async abrir(zona,ficha=null){
    if(!zona)return;
    const docente=!!ficha;
    const raiz=document.createElement("section");
    zona.replaceChildren(raiz);
    raiz.className="tr-panel";
    raiz.textContent="Cargando tareas…";
    let lista;
    const ejecutar=async(accion="listar",datos={})=>{
      if(raiz.getAttribute("aria-busy")==="true")return;
      raiz.setAttribute("aria-busy","true");
      try{
        lista=await this.consultar(ficha?.id||null,accion,datos);
        if(raiz.isConnected)pintar(accion);
      }catch(e){
        if(!lista){
          raiz.innerHTML='<p role="alert"></p><button class="button button-outline">Reintentar</button>';
          raiz.querySelector("button").onclick=()=>ejecutar();
        }
        const aviso=raiz.querySelector("[role=alert]");
        aviso.textContent=mensajeClub(e);
        aviso.scrollIntoView({block:"nearest"});
      }finally{raiz.removeAttribute("aria-busy");}
    };
    function tarjeta(t){
      const tipo={tecnicas:"Técnica",kihon:"Kihon",ejercicio:"Ejercicio"}[t.bloque];
      const vencida=!t.completada&&t.fecha&&t.fecha<hoyCitasExamen();
      const fecha=t.completada?"Completada el "+tareasClub.fecha(new Date(t.completada).toLocaleDateString("sv-SE",{timeZone:"Europe/Madrid"})):
        t.fecha?"Fecha recomendada · "+tareasClub.fecha(t.fecha):"Sin fecha límite";
      return `<article class="tr-item">
        <small>${tipo}${t.grado?" · "+escapeHTML(t.grado):""}</small>
        <h3>${escapeHTML(t.nombre)}</h3>${t.nota?`<p>${escapeHTML(t.nota)}</p>`:""}
        <small class="${vencida?"tr-pasada":""}">${fecha}</small>
        <div class="tr-acciones">${docente?"":tareasClub.ficha(t)}
        ${docente&&t.completada?"":`<button type="button" class="${docente||t.completada?"text-button":"button button-dark"}"
          data-cambiar-tarea="${t.id}" data-operacion="${docente?"retirar":t.completada?"reabrir":"completar"}">${docente?"Retirar":t.completada?"Volver a pendientes":"Marcar como completada"}</button>`}
        </div></article>`;
    }
    function pintar(accion){
      const pendientes=lista.filter(t=>!t.completada),hechas=lista.filter(t=>t.completada);
      const abiertas=accion==="reabrir"||raiz.querySelector("details[open]");
      if(!docente)registros=[];
      raiz.innerHTML=`<div class="av-linea"><strong>${pendientes.length} pendiente${pendientes.length===1?"":"s"} · ${hechas.length} completada${hechas.length===1?"":"s"}</strong>
        <button class="text-button" data-refrescar>Actualizar</button></div>
        ${docente?'<button class="button button-dark" data-nueva-tarea>Recomendar tareas</button>':""}
        <p role="status">${({asignar:"Tareas enviadas.",retirar:"Tarea retirada.",completar:"Tarea completada.",reabrir:"Tarea pendiente."})[accion]||""}</p>
        <p role="alert"></p>
        ${pendientes.map(tarjeta).join("")||"<p>No hay tareas pendientes.</p>"}
        ${hechas.length?`<details ${abiertas?"open":""}><summary>Completadas · ${hechas.length}</summary>${hechas.map(tarjeta).join("")}</details>`:""}`;
      raiz.querySelector("[data-refrescar]").onclick=()=>ejecutar();
      if(docente)raiz.querySelector("[data-nueva-tarea]").onclick=()=>editorTareas(raiz,ficha,pendientes,datos=>ejecutar("asignar",datos),()=>pintar());
      raiz.querySelectorAll("[data-cambiar-tarea]").forEach(b=>b.onclick=()=>{
        if(docente&&!confirm("¿Retirar esta tarea del alumno?"))return;
        ejecutar(b.dataset.operacion,{id:b.dataset.cambiarTarea});
      });
      raiz.querySelectorAll("[data-tarea-tatami]").forEach(b=>b.onclick=()=>{
        const id=b.dataset.tareaTatami;
        if(!plan.clase.includes(id)){plan.clase.push(id);guardarPlan();}
        b.outerHTML='<button class="text-button" data-seccion="tatami">En próxima clase →</button>';
      });
    }
    if(!docente)raiz.addEventListener("click",e=>{
      if(e.target.closest("[data-ficha]"))dialogo.addEventListener("close",()=>{
        if(raiz.isConnected&&lista)pintar();
      },{once:true});
    });
    await ejecutar();
  }
};
