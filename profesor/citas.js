"use strict";

async function pintarCitasDocente(zona,ficha,grados,iniciar) {
  const agenda=zona.closest("dialog").querySelector("[data-agenda]");
  const datos=await leerCitasExamen();
  const citas=datos.citas.filter(c=>c.alumno===ficha.id);
  const abiertas=citas.filter(c=>["pendiente","citado"].includes(c.estado));
  const disponibles=grados.filter(g=>!abiertas.some(c=>c.grado===g));
  const fecha=`<label>Fecha<input type="date" name="dia" min="${hoyCitasExamen()}" required></label>
    <label>Hora (opcional)<input type="time" name="horario"></label>`;
  const mensaje=(titulo,requerido=false)=>`<label>${titulo}<textarea class="catalog-input" name="nota" maxlength="1000" ${requerido?"required":""}></textarea></label>`;
  const pendientes=abiertas.filter(c=>c.estado==="pendiente");
  const confirmadas=abiertas.filter(c=>c.estado==="citado").sort((a,b)=>
    (a.fecha+(a.hora||"")).localeCompare(b.fecha+(b.hora||"")));
  agenda.innerHTML=confirmadas.map(c=>`
    <article class="cita-examen" data-grado-cita="${escapeHTML(c.grado)}" data-solicitud="${escapeHTML(c.id)}">
      <h4>${escapeHTML(tituloCitaExamen(c.grado))}</h4>
      <p>${escapeHTML(fechaCitaExamen(c))}</p>
      ${c.mensaje?`<p class="examen-nota">${escapeHTML(c.mensaje)}</p>`:""}
      ${c.fecha<=hoyCitasExamen()?'<button class="button button-dark" type="button" data-iniciar-cita>Iniciar examen citado</button>':
        '<small>Disponible el día del examen</small>'}
    </article>`).join("")||"<p>Sin citas confirmadas.</p>";
  zona.innerHTML=`
    ${pendientes.map(c=>`<div class="cita-examen" data-pendiente data-solicitud="${escapeHTML(c.id)}">
      <h3>Solicitud · ${escapeHTML(c.grado)}</h3>
      <form class="club-form" data-operar-cita="aprobar">${fecha}${mensaje("Mensaje para el alumno (opcional)")}
        <button class="button button-dark">Aprobar y citar</button></form>
      <form class="club-form" data-operar-cita="rechazar">${mensaje("Motivo del rechazo",true)}
        <button class="button button-outline">Rechazar solicitud</button></form></div>`).join("")}
    ${disponibles.length?`<form class="club-form" data-proponer-cita data-operar-cita="proponer">
        ${pendientes.length?"<h3>Proponer otro grado</h3>":""}
        <label>Cinturón<select name="grado" required><option value="">Elige el grado</option>
        ${disponibles.map(g=>`<option>${escapeHTML(g)}</option>`).join("")}</select></label>
        ${fecha}${mensaje("Mensaje para el alumno (opcional)")}
        <button class="button button-dark">Guardar cita</button></form>`:"<p>Todos los grados disponibles tienen una solicitud o cita.</p>"}
    <p role="status"></p>`;
  zona.dispatchEvent(new CustomEvent("mi-judo-citas-actualizadas",{bubbles:true}));
  const aviso=zona.querySelector("[role=status]");
  const porId=new Map(abiertas.map(c=>[c.id,c]));
  agenda.querySelectorAll("[data-iniciar-cita]").forEach(b=>b.addEventListener("click",()=>{
    iniciar(porId.get(b.closest("[data-solicitud]").dataset.solicitud));
  }));
  zona.querySelectorAll("[data-operar-cita]").forEach(form=>form.addEventListener("submit",async e=>{
    e.preventDefault();
    const accion=form.dataset.operarCita;
    const c=porId.get(form.closest("[data-solicitud]")?.dataset.solicitud);
    const valores=new FormData(form);
    const controles=[...zona.querySelectorAll("button")];
    controles.forEach(b=>b.disabled=true);
    zona.setAttribute("aria-busy","true");
    aviso.textContent="Guardando…";
    try {
      await gestionarCitaExamen(ficha.id,c?.grado??valores.get("grado"),accion,{
        solicitud:c?.id??null,dia:valores.get("dia")||null,
        horario:valores.get("horario")||null,nota:valores.get("nota")||""
      });
      try {
        await pintarCitasDocente(zona,ficha,grados,iniciar);
      } catch {
        aviso.textContent="Cambio guardado. Vuelve a abrir la ficha para actualizar las citas.";
        return;
      }
      zona.querySelector("[role=status]").textContent=accion==="rechazar"?"Solicitud rechazada.":"Cita guardada.";
    } catch(error) {
      aviso.textContent=mensajeClub(error);
      controles.forEach(b=>b.disabled=false);
    } finally {
      zona.removeAttribute("aria-busy");
    }
  }));
}
