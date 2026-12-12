"use strict";

const alcancesEstudio = Object.freeze({kyu:"Kyus",dan:"Danes",ambos:"Kyus y Danes"});
const accesoEstudio=window.miJudoSesionReal?.ficha??null;
const memoriaEstudioFamiliar = new Map();
const almacenEstudio = {
  getItem(clave) {
    if(window.miJudoSesionReal?.vistaFamiliar)return memoriaEstudioFamiliar.get(clave)??null;
    if(window.miJudoSesionReal)return sincronizacionClub?.datos[clave]??null;
    return null;
  },
  setItem(clave, valor) {
    if(window.miJudoSesionReal?.vistaFamiliar)memoriaEstudioFamiliar.set(clave,valor);
    else if(window.miJudoSesionReal)guardarProgresoLocal(clave,valor);
  },
  removeItem(clave) {
    if(window.miJudoSesionReal?.vistaFamiliar)memoriaEstudioFamiliar.delete(clave);
    else if(window.miJudoSesionReal)guardarProgresoLocal(clave,null);
  }
};
