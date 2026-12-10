"use strict";

async function pintarBandejaExamen(destino, abrirAlumno) {
  const [datos, respuesta] = await Promise.all([
    leerCitasExamen(), clienteClub.rpc("mi_judo_alumnos_examen")
  ]);
  const alumnos = new Map(resultadoClub(respuesta).map(a=>[a.id,a]));
  const pendientes = datos.citas.filter(c=>c.estado==="pendiente"&&alumnos.has(c.alumno));
  destino.innerHTML=`<section class="catalog-card"><h2>Solicitudes de examen</h2>
    ${pendientes.length?`<ul class="fichas-list">${pendientes.map((c,i)=>{
      const a=alumnos.get(c.alumno);
      return `<li><button type="button" data-solicitud-indice="${i}">${escapeHTML(a.nombre+" "+a.apellidos)}
        <small>${escapeHTML(c.grado)} · ${escapeHTML(new Date(c.creada).toLocaleDateString("es-ES",{timeZone:"Europe/Madrid"}))}</small></button></li>`;
    }).join("")}</ul>`:"<p>No hay solicitudes pendientes.</p>"}</section>`;
  destino.querySelectorAll("[data-solicitud-indice]").forEach(b=>b.addEventListener("click",()=>{
    b.disabled=true;
    abrirAlumno(pendientes[b.dataset.solicitudIndice]).catch(error=>{
      const aviso=document.createElement("p");
      aviso.setAttribute("role","status");
      aviso.textContent=mensajeClub(error);
      destino.append(aviso);
      b.disabled=false;
    });
  }));
}

async function pintarCitasDocente(zona,ficha,grados,iniciar) {
  const datos=await leerCitasExamen();
  const citas=datos.citas.filter(c=>c.alumno===ficha.id);
  const abiertas=citas.filter(c=>["pendiente","citado"].includes(c.estado));
  const disponibles=grados.filter(g=>!abiertas.some(c=>c.grado===g));
  const fecha=`<label>Fecha<input type="date" name="dia" min="${hoyCitasExamen()}" required></label>
    <label>Hora (opcional)<input type="time" name="horario"></label>`;
  const mensaje=(titulo,requerido=false)=>`<label>${titulo}<textarea class="catalog-input" name="nota" maxlength="1000" ${requerido?"required":""}></textarea></label>`;
  zona.innerHTML=`<h3>Solicitudes y citas</h3>
    ${abiertas.map(c=>c.estado==="pendiente"?`<details class="cita-examen" data-solicitud="${escapeHTML(c.id)}">
      <summary>Solicitud · ${escapeHTML(c.grado)}</summary>
      <form class="club-form" data-operar-cita="aprobar">${fecha}${mensaje("Mensaje para el alumno (opcional)")}
        <button class="button button-dark">Aprobar y citar</button></form>
      <form class="club-form" data-operar-cita="rechazar">${mensaje("Motivo del rechazo",true)}
        <button class="button button-outline">Rechazar solicitud</button></form></details>`:
      `<article class="cita-examen" data-solicitud="${escapeHTML(c.id)}"><h4>${escapeHTML(tituloCitaExamen(c.grado))}</h4>
        <p>${escapeHTML(fechaCitaExamen(c))}</p>${c.mensaje?`<p class="examen-nota">${escapeHTML(c.mensaje)}</p>`:""}
        ${c.fecha<=hoyCitasExamen()?'<button class="button button-dark" type="button" data-iniciar-cita>Iniciar examen citado</button>':""}</article>`).join("")}
    ${disponibles.length?`<details data-proponer-cita><summary>Proponer para examen</summary>
      <form class="club-form" data-operar-cita="proponer"><label>Cinturón<select name="grado" required>
        ${disponibles.map(g=>`<option>${escapeHTML(g)}</option>`).join("")}</select></label>
        ${fecha}${mensaje("Mensaje para el alumno (opcional)")}
        <button class="button button-dark">Guardar cita</button></form></details>`:""}
    <p role="status"></p>`;
  zona.dispatchEvent(new CustomEvent("mi-judo-citas-actualizadas",{bubbles:true}));
  const aviso=zona.querySelector("[role=status]");
  const porId=new Map(abiertas.map(c=>[c.id,c]));
  zona.querySelectorAll("[data-iniciar-cita]").forEach(b=>b.addEventListener("click",()=>{
    iniciar(porId.get(b.closest("[data-solicitud]").dataset.solicitud));
  }));
  zona.querySelectorAll("[data-operar-cita]").forEach(form=>form.addEventListener("submit",async e=>{
    e.preventDefault();
    const accion=form.dataset.operarCita;
    const c=porId.get(form.closest("[data-solicitud]")?.dataset.solicitud);
    const valores=new FormData(form);
    const controles=[...zona.querySelectorAll("button")];
    controles.forEach(b=>b.disabled=true);
    aviso.textContent="Guardando…";
    try {
      await gestionarCitaExamen(ficha.id,c?.grado??valores.get("grado"),accion,{
        solicitud:c?.id??null,dia:valores.get("dia")||null,
        horario:valores.get("horario")||null,nota:valores.get("nota")||""
      });
      await pintarCitasDocente(zona,ficha,grados,iniciar);
      zona.querySelector("[role=status]").textContent=accion==="rechazar"?"Solicitud rechazada.":"Cita guardada.";
    } catch(error) {
      aviso.textContent=mensajeClub(error);
      controles.forEach(b=>b.disabled=false);
    }
  }));
}
