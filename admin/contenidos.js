"use strict";

function leerContenidoClub(seccion,id){
  const texto=contenidoCompartido(seccion,id);
  return typeof texto==="string"?texto:null;
}
async function guardarContenidoClub(seccion,id,texto,revision){
  return publicarContenidoCompartido(seccion,id,texto,revision);
}
function cambiosFichaClub(seccion,id){
  return contenidoCompartido(seccion,id)??{};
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
  return citasJudo.map(([texto,autor,fuente],i)=>{
    const editada=leerContenidoClub("citas",String(i));
    return {id:"original-"+i,texto:editada??texto,autor:editada?"Club de Judo Ju-Goka":autor,
      fuente:editada?"":fuente,activa:true};
  });
}
