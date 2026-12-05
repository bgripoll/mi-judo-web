"use strict";

const alcancesEstudio = Object.freeze({kyu:"Kyus",dan:"Danes",ambos:"Kyus y Danes"});
const claveDocencia = "mi-judo-prototipo-profesor-v1";
const alumnoVistaPrevia = new URLSearchParams(location.search).get("alumno-demo");
const accesoEstudio = window.miJudoSesionReal?.ficha || (() => {
  if(window.miJudoSesionReal)return null;
  try {
    const alumnos = JSON.parse(localStorage.getItem(claveDocencia));
    const alumno = Array.isArray(alumnos) && alumnos.find(ficha => ficha.id === alumnoVistaPrevia);
    if (alumno && Object.hasOwn(alcancesEstudio, alumno.alcance)) return alumno;
  } catch {
    // El prototipo se puede abrir aunque el almacenamiento esté desactivado.
  }
  return null;
})();
const claveEstudio = clave => window.miJudoSesionReal ? "mi-judo-cuenta:"+window.miJudoSesionReal.cuenta.usuario+":"+clave : accesoEstudio ? "mi-judo-demo:" + accesoEstudio.id + ":" + clave : clave;
const memoriaEstudioFamiliar = new Map();
const almacenEstudio = {
  getItem(clave) {
    if(window.miJudoSesionReal?.vistaFamiliar)return memoriaEstudioFamiliar.get(clave)??null;
    if(window.miJudoSesionReal)return sincronizacionClub?.datos[clave]??null;
    return localStorage.getItem(claveEstudio(clave));
  },
  setItem(clave, valor) {
    if(window.miJudoSesionReal?.vistaFamiliar)memoriaEstudioFamiliar.set(clave,valor);
    else if(window.miJudoSesionReal)guardarProgresoLocal(clave,valor);
    else localStorage.setItem(claveEstudio(clave),valor);
  },
  removeItem(clave) {
    if(window.miJudoSesionReal?.vistaFamiliar)memoriaEstudioFamiliar.delete(clave);
    else if(window.miJudoSesionReal)guardarProgresoLocal(clave,null);
    else localStorage.removeItem(claveEstudio(clave));
  }
};
