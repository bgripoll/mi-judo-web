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
    const citas = datos.citas.filter(c=>c.alumno===ficha && (!grado || c.grado===grado));
    const vigente = citas.find(c=>["pendiente","citado"].includes(c.estado)) ?? citas[0];
    const estudiado = datos.estudiados.includes(grado);
    zona.innerHTML = `<h2>${grado?"Examen de grado":"Mis exámenes"}</h2>
      ${grado?`<label><input type="checkbox" data-estudiado ${estudiado?"checked":""}> Cinturón estudiado</label>
      ${estudiado&&!["pendiente","citado"].includes(vigente?.estado)?'<p><button class="button button-dark" data-solicitar-examen>Solicitar examen</button></p>':""}`:""}
      ${(grado?(vigente?[vigente]:[]):citas).map(c=>`<article class="cita-examen">
        <h3>${escapeHTML(tituloCitaExamen(c.grado))}</h3>
        <p>${c.fecha?`<strong>Fecha</strong> ${escapeHTML(fechaCitaExamen(c))}`:""}
          ${{pendiente:"Solicitud pendiente de revisión",citado:"",rechazado:"Solicitud rechazada",realizado:" · Realizado"}[c.estado]}</p>
        ${c.mensaje?`<p class="examen-nota"><strong>Mensaje del profesor</strong> ${escapeHTML(c.mensaje)}</p>`:""}</article>`).join("") || (grado?"":"<p>Todavía no tienes solicitudes ni citas.</p>")}
      <p role="status"></p>`;
    const marcar = zona.querySelector("[data-estudiado]");
    const solicitar = zona.querySelector("[data-solicitar-examen]");
    const operar = async accion=>{
      if(marcar) marcar.disabled=true;
      if(solicitar) solicitar.disabled=true;
      try {
        await gestionarCitaExamen(ficha,grado,accion);
        await pintarCitasAlumno(zona);
      } catch(error) {
        zona.querySelector("[role=status]").textContent=mensajeClub(error);
        marcar.checked=estudiado;
        marcar.disabled=false;
        if(solicitar) solicitar.disabled=false;
      }
    };
    marcar?.addEventListener("change",()=>operar(marcar.checked?"estudiar":"desmarcar"));
    solicitar?.addEventListener("click",()=>operar("solicitar"));
  } catch(error) {
    zona.textContent=mensajeClub(error);
  }
}
