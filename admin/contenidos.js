"use strict";

const claveContenidosClub = "mi-judo-contenido-demo-v1";
function leerContenidoClub(seccion, id) {
  if(window.miJudoSesionReal){
    const texto=contenidoCompartido(seccion,id);
    return typeof texto==="string"?texto:null;
  }
  try {
    const cambios = JSON.parse(localStorage.getItem(claveContenidosClub));
    const texto = cambios?.[seccion]?.[id];
    return typeof texto === "string" ? texto : null;
  } catch {
    return null;
  }
}
async function guardarContenidoClub(seccion, id, texto, revision) {
  if(window.miJudoSesionReal)return publicarContenidoCompartido(seccion,id,texto,revision);
  const cambios = JSON.parse(localStorage.getItem(claveContenidosClub)) || {};
  cambios[seccion] ||= {};
  if (texto === null) delete cambios[seccion][id];
  else cambios[seccion][id] = texto;
  localStorage.setItem(claveContenidosClub, JSON.stringify(cambios));
}

function cambiosFichaClub(seccion, id) {
  if(window.miJudoSesionReal)return contenidoCompartido(seccion,id)??{};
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
  const compartidas=window.miJudoSesionReal?contenidoCompartido("citas","lista"):null;
  if(Array.isArray(compartidas))return compartidas;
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
