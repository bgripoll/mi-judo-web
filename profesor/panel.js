"use strict";

const seccionesDocente={
  inicio:["Inicio","M3 10 12 3 21 10V21H15V14H9V21H3Z"],
  alumnos:["Alumnos","M3 21V18Q3 14 9 14T15 18V21M13 7A4 4 0 1 1 5 7A4 4 0 1 1 13 7M17 4Q23 7 17 10M18 14Q22 15 21 21"],
  examenes:["Exámenes","M4 5H20V21H4ZM8 3V7M16 3V7M4 10H20M8 15L11 18L16 13"],
  estadisticas:["Estadísticas","M10 3A9 9 0 1 0 21 14H10ZM14 2V10H22A9 9 0 0 0 14 2Z"]
};
const coloresDocente=["#fff","#ffcf30","#f48322","#198454","#3062c5","#815334","#17171a","#34343e","#484858","#606072","#717184","#8f2334"];
const nombreDocente=a=>escapeHTML(a.nombre+" "+a.apellidos);
const fechaDocente=f=>new Date(f).toLocaleDateString("es-ES",{timeZone:"Europe/Madrid"});
const diaDocente=f=>new Date(f).toLocaleDateString("sv-SE",{timeZone:"Europe/Madrid"});
const diasDocente=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);

function repartoDocente(alumnos){
  if(!alumnos.length)return "";
  let avance=0;
  const sectores=[],leyenda=[];
  gradosDocencia.forEach((g,i)=>{
    const n=alumnos.filter(a=>(a.grado_actual||"Blanco")===g).length;
    if(!n)return;
    const parte=n/alumnos.length*100;
    sectores.push(`<circle cx="60" cy="60" r="44" pathLength="100" stroke="${coloresDocente[i]}"
      stroke-dasharray="${parte} 100" stroke-dashoffset="${-avance}" data-cinturon="${g}"><title>${g} · ${n}</title></circle>`);
    avance+=parte;
    leyenda.push(`<button data-cinturon="${g}"><i style="background:${coloresDocente[i]}"></i>${g}<b>${n}</b></button>`);
  });
  return `<section class="doc-card"><h2>Alumnos por cinturón</h2><div class="doc-reparto">
    <svg viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke-width="28" transform="rotate(-90 60 60)">
    <circle cx="60" cy="60" r="44" stroke="#cbcbd0" stroke-width="30"/>${sectores.join("")}</g>
    <text x="60" y="66" text-anchor="middle" font-weight="700" font-size="20">${alumnos.length}</text></svg>
    <div>${leyenda.join("")}</div></div></section>`;
}

function inicioDocente(datos,inicio){
  const {hoy,alumnos,citas,actas}=datos;
  const nombres=new Map(alumnos.map(a=>[a.id,nombreDocente(a)]));
  const solicitudes=citas.filter(c=>c.estado==="pendiente").sort((a,b)=>Date.parse(a.creada)-Date.parse(b.creada));
  const agenda=citas.filter(c=>c.estado==="citado");
  const tarjetas=[["alumnos",alumnos.length,"Mis alumnos"],["pendientes",solicitudes.length,"Solicitudes pendientes"],
    ["agenda",agenda.length,"Exámenes citados"],["cerrados",actas.length,"Exámenes este mes"]];
  function grupo(id,titulo,items,vacio){
    if(inicio&&!items.length)return "";
    return `<section class="doc-card" id="doc-${id}" tabindex="-1"><h2>${titulo}</h2>${items.length?
      items.slice(0,inicio?3:items.length).map(c=>{
        const accion=id==="pendientes"?"Revisar":id==="cerrados"?"Ver acta":c.fecha<=hoy?"Iniciar":"Ver cita";
        const detalle=id==="pendientes"?"Solicitado el "+fechaDocente(c.creada):id==="cerrados"?
          fechaDocente(c.fecha_cierre)+" · "+c.resultado:(c.fecha<hoy?"Sin resolver · ":"")+fechaCitaExamen(c);
        return `<button class="doc-fila" data-evento-docente="${escapeHTML(c.id)}"><span>${nombres.get(c.alumno)}
          <small>${escapeHTML(c.grado||c.grado_objetivo)} · ${escapeHTML(detalle)}</small></span><b>${accion} ›</b></button>`;
      }).join(""):`<p>${vacio}</p>`}
      ${inicio&&items.length>3?`<button class="text-button" data-atajo="${id}">Ver todo (${items.length})</button>`:""}</section>`;
  }
  return (inicio?`<div class="doc-totales">${tarjetas.map(([id,n,t])=>
    `<button data-atajo="${id}" class="${id==="pendientes"&&n?"doc-aviso":""}"><strong>${n}</strong>${t}</button>`).join("")}</div>`:"")+
    grupo("pendientes","Solicitudes pendientes",solicitudes,"Sin solicitudes pendientes.")+
    grupo("agenda","Citas de examen",agenda,"Sin citas programadas.")+
    (inicio?repartoDocente(alumnos):grupo("cerrados","Actas de este mes",actas,"Aún no has cerrado actas este mes."));
}

function estadisticasDocente({alumnos,hoy,actas,historial,valoraciones}){
  const temporada=Number(hoy.slice(0,4))-(Number(hoy.slice(5,7))<9);
  const comienzo=temporada+"-09-01";
  function resultados(titulo,desde){
    const lista=actas.filter(a=>diaDocente(a.fecha_cierre)>=desde);
    const n=lista.length,aptos=lista.filter(a=>a.resultado==="APTO").length;
    const porcentaje=Math.round(100*aptos/(n||1));
    return `<p><b>${titulo} · ${n}</b><br>${n?`Aptos ${aptos} (${porcentaje} %) · No aptos ${n-aptos} (${100-porcentaje} %)`:"Sin actas"}</p>`;
  }
  const etapas=new Map(alumnos.map(a=>[a.id,[]]));
  const duraciones=new Map(),actuales=[];
  for(const g of historial){
    const lista=etapas.get(g.alumno);
    if(!lista.some(x=>x.grado===g.grado))lista.push(g);
  }
  for(const a of alumnos){
    const lista=etapas.get(a.id);
    for(let i=1;i<lista.length;i++){
      const anterior=lista[i-1],dias=diasDocente(anterior.fecha,lista[i].fecha);
      if(dias<=0||lista[i].orden!==anterior.orden+1)continue;
      if(!duraciones.has(anterior.grado))duraciones.set(anterior.grado,[]);
      duraciones.get(anterior.grado).push(dias);
    }
    const ultimo=lista.at(-1);
    if(ultimo&&ultimo.grado===a.grado_actual)actuales.push({a,dias:diasDocente(ultimo.fecha,hoy)});
  }
  actuales.sort((a,b)=>b.dias-a.dias);
  const meses=[];
  for(let m=new Date(comienzo);m.toISOString().slice(0,10)<=hoy;m.setUTCMonth(m.getUTCMonth()+1)){
    const fin=new Date(Date.UTC(m.getUTCFullYear(),m.getUTCMonth()+1,0)).toISOString().slice(0,10);
    const cantidades=new Map();
    for(const lista of etapas.values()){
      const grado=lista.filter(x=>x.fecha<=fin).at(-1)?.grado||"Sin datos";
      cantidades.set(grado,(cantidades.get(grado)||0)+1);
    }
    meses.unshift(`<p><b>${m.toLocaleDateString("es-ES",{month:"long",year:"numeric",timeZone:"UTC"})}</b><br>${[...gradosDocencia,"Sin datos"].filter(g=>cantidades.has(g)).map(g=>g+" "+cantidades.get(g)).join(" · ")}</p>`);
  }
  function dificultades(prefijo,titulo){
    const filas=valoraciones.filter(v=>v.id.startsWith(prefijo+":")&&(v.negativas||v.regulares)).slice(0,5);
    return `<h3>${titulo}</h3>${filas.map(v=>`<p>${escapeHTML(v.nombre)}<br><b>${v.negativas} NS o M</b> · ${v.regulares} R · ${v.total} en total</p>`).join("")||"<p>Sin valoraciones NS, M o R.</p>"}`;
  }
  return `<section class="doc-card"><h2>Resultados de examen</h2>
    <small>Solo tus actas de alumnos actualmente asignados.</small>
    ${resultados("Este mes",hoy.slice(0,7)+"-01")}${resultados("Temporada "+temporada+"/"+(temporada+1)+" · sep.–ago.",comienzo)}</section>
    ${repartoDocente(alumnos)}
    <section class="doc-card"><h2>Progresión</h2>
    <details><summary>Evolución por cinturón</summary><small>Alumnos actuales al cierre de cada mes y a día de hoy. Antes del primer grado fechado se indica «Sin datos».</small>${alumnos.length?meses.join(""):""}</details>
    <details><summary>Tiempo medio por cinturón</summary><small>Solo ascensos consecutivos con ambas fechas registradas.</small>
    ${gradosDocencia.filter(g=>duraciones.has(g)).map(g=>{const d=duraciones.get(g);return `<p>${g} · ${Math.round(d.reduce((a,b)=>a+b)/d.length)} días (n = ${d.length})</p>`;}).join("")||"<p>Sin intervalos completos.</p>"}</details>
    <details><summary>Más tiempo en el mismo grado</summary>${actuales.map(({a,dias})=>`<button class="doc-fila" data-alumno-docente="${escapeHTML(a.id)}"><span>${nombreDocente(a)}<small>${escapeHTML(a.grado_actual)}</small></span><b>${dias} días ›</b></button>`).join("")||"<p>Sin fechas registradas.</p>"}</details></section>
    <section class="doc-card"><h2>Qué reforzar</h2><small>Histórico de tus actas. Hasta cinco por bloque, por número de NS y M y después de R.</small>
    ${dificultades("kihon","Kihon")}${dificultades("tecnicas","Técnicas")}</section>`;
}

function iniciarPanelDocente(destino){
  navegacion.hidden=false;
  navegacion.setAttribute("aria-label","Profesor");
  navegacion.innerHTML=Object.entries(seccionesDocente).map(([id,[texto,trazo]])=>
    `<button data-docente="${id}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${trazo}"/></svg>${texto}</button>`).join("");
  navegacion.onclick=e=>{
    const id=e.target.closest("[data-docente]")?.dataset.docente;
    if(!id)return;
    if(!destino.isConnected){
      mostrar("administracion");
      if(id!=="inicio")navegacion.querySelector(`[data-docente="${id}"]`).click();
    }else abrir(id);
  };
  document.querySelector(".brand[data-seccion]").onclick=e=>{
    if(!confirmarSalidaFichaClub()){e.stopPropagation();e.preventDefault();}
  };
  async function abrir(id,{cita,grado,grupo}={}){
    if(!confirmarSalidaFichaClub())return;
    navegacion.querySelectorAll("button").forEach(b=>{
      if(b.dataset.docente===id)b.setAttribute("aria-current","page");
      else b.removeAttribute("aria-current");
    });
    estudio.querySelector(".study-head h1").textContent=seccionesDocente[id][0];
    const zona=document.createElement("div");
    zona.textContent="Cargando…";
    destino.replaceChildren(zona);
    window.scrollTo(0,0);
    try{
      if(id==="alumnos"){
        await pintarAlumnosSupabase(zona,false,cita);
        if(grado){
          const filtro=zona.querySelector("[data-filtrar-grado-alumnos]");
          filtro.value=grado;
          filtro.dispatchEvent(new Event("change"));
        }
        return;
      }
      const datos=resultadoClub(await clienteClub.rpc("mi_judo_panel_profesor",{estadisticas:id==="estadisticas"}));
      if(!zona.isConnected)return;
      zona.innerHTML=id==="estadisticas"?estadisticasDocente(datos):inicioDocente(datos,id==="inicio");
      if(grupo)zona.querySelector("#doc-"+grupo)?.focus();
      zona.onclick=e=>{
        const boton=e.target.closest("[data-atajo],[data-cinturon],[data-evento-docente],[data-alumno-docente]");
        if(!boton)return;
        const {atajo,cinturon,eventoDocente,alumnoDocente}=boton.dataset;
        if(atajo)return abrir(atajo==="alumnos"?"alumnos":"examenes",{grupo:atajo});
        if(cinturon)return abrir("alumnos",{grado:cinturon});
        if(alumnoDocente)return abrir("alumnos",{cita:{alumno:alumnoDocente}});
        const agendada=datos.citas.find(c=>c.id===eventoDocente);
        const cita=agendada?{...agendada,iniciar:agendada.fecha<=datos.hoy}:
          {...datos.actas.find(a=>a.id===eventoDocente),estado:"acta"};
        abrir("alumnos",{cita});
      };
    }catch(error){
      zona.textContent=error.message?.includes("mi_judo_panel_profesor")?
        "No se pudo cargar el panel. Comprueba la actualización de Supabase. Puedes acceder a Alumnos desde el menú inferior.":mensajeClub(error);
    }
  }
  return abrir("inicio");
}
