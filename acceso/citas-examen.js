"use strict";

async function leerCitasExamen() {
  return resultadoClub(await clienteClub.rpc("mi_judo_estado_citas"));
}
async function gestionarCitaExamen(ficha, grado, accion, extras={}) {
  return resultadoClub(await clienteClub.rpc("mi_judo_gestionar_cita", {ficha, objetivo:grado, accion, ...extras}));
}
function tituloCitaExamen(grado) {
  return grado.endsWith("Dan") ? "Examen " + grado : "Examen cinturón " + grado.toLowerCase();
}
function fechaCitaExamen(cita) {
  const fecha = new Intl.DateTimeFormat("es-ES",{dateStyle:"long",timeZone:"UTC"})
    .format(new Date(cita.fecha + "T12:00:00Z"));
  return fecha + (cita.hora ? " · " + cita.hora.slice(0,5) : "");
}
function hoyCitasExamen() {
  return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Madrid"}).format(new Date());
}
async function pintarCitasAlumno(zona) {
  if (!zona) return;
  const ficha = window.miJudoSesionReal?.ficha?.id;
  if (!ficha) return;
  const grado = zona.dataset.citasAlumno;
  try {
    const datos = await leerCitasExamen();
    const todas = datos.citas.filter(c=>c.alumno===ficha);
    const abiertas = todas.filter(c=>c.estado==="pendiente" || c.estado==="citado");
    const pendiente = abiertas.find(c=>c.origen==="alumno" && c.estado==="pendiente");
    const vigente = grado ? (abiertas.find(c=>c.grado===grado) ?? todas.find(c=>c.grado===grado)) : null;
    const visibles = grado ? (vigente ? [vigente] : []) : abiertas;
    zona.hidden = !grado && !visibles.length;
    if(zona.hidden){
      zona.replaceChildren();
      return;
    }
    const estudiado = datos.estudiados.includes(grado);
    zona.innerHTML = `<h2>${grado?"Examen de grado":"Mis exámenes"}</h2>
      ${grado?`<label><input type="checkbox" data-estudiado ${estudiado?"checked":""}> Cinturón estudiado</label>
      ${estudiado&&!pendiente&&vigente?.estado!=="citado"?'<p><button class="button button-dark" data-solicitar-examen>Solicitar examen</button></p>':""}`:""}
      ${grado&&pendiente&&pendiente.grado!==grado?`<p>Tienes una solicitud de ${escapeHTML(pendiente.grado)} pendiente. Puedes cancelarla en Inicio → Mis exámenes.</p>`:""}
      ${visibles.map(c=>`<article class="cita-examen">
        <h3>${escapeHTML(tituloCitaExamen(c.grado))}</h3>
        <p>${c.fecha?`<strong>Fecha</strong> ${escapeHTML(fechaCitaExamen(c))}`:""}
          ${{pendiente:"Solicitud pendiente de revisión",citado:"",rechazado:"Solicitud rechazada",cancelado:"Solicitud cancelada",realizado:" · Realizado"}[c.estado]}</p>
        ${c.origen==="alumno"&&c.estado==="pendiente"?`<button type="button" class="button button-outline" data-cancelar-solicitud="${escapeHTML(c.id)}">Cancelar solicitud</button>`:""}
        ${c.mensaje?`<p class="examen-nota"><strong>Mensaje del profesor</strong> ${escapeHTML(c.mensaje)}</p>`:""}</article>`).join("")}
      <p role="status"></p>`;
    const marcar = zona.querySelector("[data-estudiado]");
    const solicitar = zona.querySelector("[data-solicitar-examen]");
    const controles = [...zona.querySelectorAll("button, input")];
    const operar = async (accion, gradoAccion=grado, extras={})=>{
      controles.forEach(control=>control.disabled=true);
      try {
        await gestionarCitaExamen(ficha,gradoAccion,accion,extras);
        await pintarCitasAlumno(zona);
      } catch(error) {
        await pintarCitasAlumno(zona);
        const aviso = zona.querySelector("[role=status]");
        if(aviso)aviso.textContent=mensajeClub(error);
      }
    };
    marcar?.addEventListener("change",()=>operar(marcar.checked?"estudiar":"desmarcar"));
    solicitar?.addEventListener("click",()=>operar("solicitar"));
    zona.querySelectorAll("[data-cancelar-solicitud]").forEach(boton=>boton.addEventListener("click",()=>{
      const cita = todas.find(c=>c.id===boton.dataset.cancelarSolicitud);
      if(window.confirm(`¿Cancelar la solicitud de ${cita.grado}?`)){
        operar("cancelar",cita.grado,{solicitud:cita.id});
      }
    }));
  } catch(error) {
    zona.hidden=false;
    zona.textContent=mensajeClub(error);
  }
}
