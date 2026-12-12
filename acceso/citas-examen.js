"use strict";

async function leerCitasExamen() {
  return resultadoClub(await clienteClub.rpc(espacioClub==="alumno"?"mi_judo_mis_examenes":"mi_judo_estado_citas"));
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
