"use strict";

function cuentaExamen(fecha){
  const dias=(Date.parse(fecha)-Date.parse(hoyCitasExamen()))/86400000;
  return dias<0?"Fecha pasada · Consulta a tu profesor":dias===0?"Hoy":dias===1?"Mañana":"Faltan "+dias+" días";
}

function preparacionExamen(i){
  registros=[];
  const niveles=grados.map((g,j)=>j).slice(0,i+1).reverse().filter(gradoVisible);
  const contenido=niveles.map(j=>{
    const {conceptos,tecnicas}=bloquesGrado(j);
    return {j,conceptos,tecnicas,filas:[...conceptos,...tecnicas]};
  });
  const total=contenido.flatMap(g=>g.filas);
  const hechas=total.filter(f=>estudioAlumno.aprendida(f)).length;
  function bloque(nombre,filas){
    if(!filas.length)return "";
    return `<details data-temario class="mx-bloque"><summary>${nombre} · ${avanceBloqueGrado(filas)}</summary>
      ${filas.map(f=>`<button data-ficha="${registros.push(f)-1}"><span>${escapeHTML(f.item.name)}${f.item.dan?.[4]?" · Solo explicación":""}</span>
      <small>${estudioAlumno.aprendida(f)?"Aprendido":"Pendiente"} ›</small></button>`).join("")}</details>`;
  }
  return `<div class="av-linea"><strong>Preparación del examen</strong><b>${Math.round(100*hechas/total.length)} %</b></div>
    <progress value="${hechas}" max="${total.length}" aria-label="Contenidos aprendidos"></progress>
    <small>${hechas} de ${total.length} contenidos marcados como aprendidos. Cada grado cuenta por separado. Este indicador no determina el resultado.</small>
    ${contenido.map(({j,conceptos,tecnicas,filas},n)=>{
      const cuerpo=bloque("Kihon",conceptos)+bloque("Técnicas",tecnicas);
      return n===0?`<h3>${grados[j].nombre} · ${avanceBloqueGrado(filas)}</h3>${cuerpo}`:
        `${n===1?"<h3>Grados anteriores</h3>":""}<details class="mx-anterior"><summary>${grados[j].nombre} · ${avanceBloqueGrado(filas)}</summary>${cuerpo}</details>`;
    }).join("")}`;
}

function historialAlumno(actas){
  const fecha=f=>new Date(f).toLocaleDateString("es-ES",{dateStyle:"medium",timeZone:"Europe/Madrid"});
  return `<details class="mx-caja mx-historial"><summary>Exámenes realizados · ${actas.length}</summary>
    ${actas.map(a=>`<article><small>${fecha(a.fecha)}</small>
      <div class="av-linea"><strong>${escapeHTML(a.grado)}</strong><b class="${a.resultado==="APTO"?"mx-apto":"mx-no"}">${escapeHTML(a.resultado)}</b></div>
      ${a.promocion?"<small>Grado actualizado al cerrar el acta</small>":""}
      ${a.observaciones?`<h4>Observaciones del profesor</h4><p>${escapeHTML(a.observaciones)}</p>`:""}
      ${a.recomendaciones?`<h4>Qué trabajar</h4><p>${escapeHTML(a.recomendaciones)}</p>`:""}</article>`).join("")||"<p>Todavía no hay actas cerradas.</p>"}</details>`;
}

async function pintarCitasAlumno(zona){
  if(!zona||dialogo.open)return;
  const ficha=window.miJudoSesionReal?.ficha?.id;
  if(!ficha)return;
  const turno=zona.consulta=(zona.consulta||0)+1;
  const grado=zona.dataset.citasAlumno;
  const inicio=grado==="inicio",panel=grado==="panel";
  zona.hidden=false;
  try{
    const datos=await leerCitasExamen();
    if(!zona.isConnected||turno!==zona.consulta||dialogo.open)return;
    const todas=datos.citas.filter(c=>c.alumno===ficha);
    const hoy=hoyCitasExamen();
    const citas=todas.filter(c=>c.estado==="citado").sort((a,b)=>
      Number(a.fecha<hoy)-Number(b.fecha<hoy)||(a.fecha+(a.hora||"")).localeCompare(b.fecha+(b.hora||"")));
    const pendiente=todas.find(c=>c.origen==="alumno"&&c.estado==="pendiente");
    const respuestas=todas.filter(c=>c.estado==="rechazado"&&!plan.descartadas?.includes(c.id));
    const principal=citas[0]||pendiente||respuestas[0];
    const actas=datos.actas||[];
    if(inicio){
      const linea=citas.length?cuentaExamen(citas[0].fecha)+" · "+fechaCitaExamen(citas[0]):pendiente?"Solicitud pendiente":respuestas.length?"Respuesta del profesor":"Solicitud, temario y resultados";
      zona.innerHTML=`<button class="al-enlace" data-seccion="examenes"><span>Mis exámenes${principal?" · "+escapeHTML(principal.grado):""}<small>${escapeHTML(linea)}</small></span><b>→</b></button>`;
      return;
    }
    const visible=n=>gradoVisible(panelAlumno.indice(n));
    const objetivo=panel?[zona.dataset.objetivo,principal?.grado,grados[ultimo.grado].nombre].find(visible):grado;
    const indice=panelAlumno.indice(objetivo);
    const estudiado=datos.estudiados.includes(objetivo);
    const citado=citas.some(c=>c.grado===objetivo);
    const abiertas=[...citas,...(pendiente?[pendiente]:[]),...respuestas].filter(c=>panel||c.grado===grado);
    const agenda=abiertas.map(c=>`<article class="mx-caja ${c.estado==='citado'?'mx-citado':''}">
      <small>${c.estado==="citado"?cuentaExamen(c.fecha):c.estado==="pendiente"?"Solicitud pendiente de revisión":"Solicitud rechazada"}</small>
      <h3>${escapeHTML(tituloCitaExamen(c.grado))}</h3>
      ${c.fecha?`<strong>${escapeHTML(fechaCitaExamen(c))}</strong>`:""}
      ${c.mensaje?`<p>${escapeHTML(c.mensaje)}</p>`:""}
      ${c.estado==="pendiente"?`<button class="button button-outline" data-cancelar-solicitud="${c.id}">Cancelar solicitud</button>`:""}
      ${c.estado==="rechazado"?`<button class="text-button" data-leido="${c.id}">Marcar como leído</button>`:""}
      ${panel&&visible(c.grado)&&c.grado!==objetivo?`<button class="text-button" data-preparar="${escapeHTML(c.grado)}">Preparar este grado</button>`:""}</article>`).join("");
    const opciones=panel?`<label>Grado que quiero preparar<select class="catalog-input" data-mx-grado>${opcionesGrado(indice)}</select></label>`:'<h2>Examen de grado</h2>';
    const pedir=pendiente||citado?(pendiente&&pendiente.grado!==objetivo?"<p>Ya tienes una solicitud pendiente de revisión.</p>":""):
      `<label class="mx-check"><input type="checkbox" data-estudiado ${estudiado?"checked":""}> Cinturón estudiado</label>
      ${estudiado?'<button class="button button-dark" data-solicitar-examen>Solicitar examen</button>':"<small>Marca el cinturón como estudiado para solicitar el examen.</small>"}`;
    const historialAbierto=zona.querySelector(".mx-historial[open]");
    zona.innerHTML=`${agenda}<section class="${panel?"mx-caja":""}">${opciones}${pedir}
      ${panel?`<div data-mx-programa>${preparacionExamen(indice)}</div>`:'<button class="text-button" data-seccion="examenes">Mis exámenes →</button>'}</section>
      ${panel?historialAlumno(actas):""}<p role="status"></p>`;
    if(historialAbierto&&panel)zona.querySelector(".mx-historial").open=true;
    const cambiar=n=>{zona.dataset.objetivo=n;pintarCitasAlumno(zona);};
    zona.querySelector("[data-mx-grado]")?.addEventListener("change",e=>cambiar(grados[+e.target.value].nombre));
    zona.querySelectorAll("[data-preparar]").forEach(b=>b.onclick=()=>cambiar(b.dataset.preparar));
    zona.querySelectorAll("[data-leido]").forEach(b=>b.onclick=()=>{
      plan.descartadas=[...(plan.descartadas||[]),b.dataset.leido].slice(-100);
      guardarPlan();pintarCitasAlumno(zona);
    });
    async function operar(accion,n=objetivo,extras={}){
      zona.querySelectorAll("button,input,select").forEach(c=>c.disabled=true);
      let mensaje="";
      try{await gestionarCitaExamen(ficha,n,accion,extras);}
      catch(error){mensaje=mensajeClub(error);}
      if(panel)zona.dataset.objetivo=objetivo;
      await pintarCitasAlumno(zona);
      const aviso=zona.querySelector("[role=status]");
      if(aviso&&mensaje){aviso.textContent=mensaje;aviso.scrollIntoView({block:"nearest"});}
    }
    zona.querySelector("[data-estudiado]")?.addEventListener("change",e=>operar(e.target.checked?"estudiar":"desmarcar"));
    zona.querySelector("[data-solicitar-examen]")?.addEventListener("click",()=>{
      const {tecnicas,conceptos}=bloquesGrado(indice);
      const faltan=[...tecnicas,...conceptos].filter(f=>!estudioAlumno.aprendida(f)).length;
      const aviso=faltan?"Contenidos de "+objetivo+" sin marcar como aprendidos: "+faltan+". ":"";
      if(confirm(aviso+"¿Solicitar el examen de "+objetivo+"? Solo podrás tener una solicitud pendiente."))operar("solicitar");
    });
    zona.querySelectorAll("[data-cancelar-solicitud]").forEach(b=>b.onclick=()=>{
      if(confirm("¿Cancelar la solicitud de "+pendiente.grado+"?"))operar("cancelar",pendiente.grado,{solicitud:pendiente.id});
    });
    if(panel)zona.onclick=e=>{
      if(!e.target.closest("[data-ficha]"))return;
      dialogo.addEventListener("close",()=>{
        if(!zona.isConnected)return;
        const programa=zona.querySelector("[data-mx-programa]");
        const abiertos=[...programa.querySelectorAll("details")].map(d=>d.open);
        programa.innerHTML=preparacionExamen(indice);
        programa.querySelectorAll("details").forEach((d,i)=>d.open=abiertos[i]);
      },{once:true});
    };
  }catch{
    if(turno!==zona.consulta)return;
    zona.innerHTML='<p role="alert">No se han podido consultar los exámenes.</p><button class="text-button">Reintentar</button>';
    zona.querySelector("button").onclick=()=>pintarCitasAlumno(zona);
  }
}
