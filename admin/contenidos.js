"use strict";

const claveContenidosClub = "mi-judo-contenido-demo-v1";
function leerContenidoClub(seccion, id) {
  if(window.miJudoSesionReal)return null;
  try {
    const cambios = JSON.parse(localStorage.getItem(claveContenidosClub));
    const texto = cambios?.[seccion]?.[id];
    return typeof texto === "string" ? texto : null;
  } catch {
    return null;
  }
}
function guardarContenidoClub(seccion, id, texto) {
  const cambios = JSON.parse(localStorage.getItem(claveContenidosClub)) || {};
  cambios[seccion] ||= {};
  if (texto === null) delete cambios[seccion][id];
  else cambios[seccion][id] = texto;
  localStorage.setItem(claveContenidosClub, JSON.stringify(cambios));
}

function cambiosFichaClub(seccion, id) {
  if(window.miJudoSesionReal)return {};
  try {
    const cambios = JSON.parse(localStorage.getItem(claveContenidosClub))?.[seccion]?.[id];
    if (typeof cambios === "string") return {facil:cambios};
    return cambios && typeof cambios === "object" ? cambios : {};
  } catch {
    return {};
  }
}
function urlCitaClub(valor) {
  try {
    const url = new URL(valor);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}
function citasDelClub() {
  try {
    const guardadas = JSON.parse(localStorage.getItem("mi-judo-citas-demo-v1"));
    if (!window.miJudoSesionReal && Array.isArray(guardadas)) return guardadas;
  } catch {
    // Si no se puede leer el listado, se usan las citas de la aplicación.
  }
  return citasJudo.map(([texto,autor,fuente],i)=>{
    const editada=leerContenidoClub("citas",String(i));
    return {id:"original-"+i,texto:editada??texto,autor:editada?"Club de Judo Ju-Goka":autor,
      fuente:editada?"":fuente,activa:true};
  });
}
