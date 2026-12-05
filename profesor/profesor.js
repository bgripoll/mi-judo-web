"use strict";

if(!puedeAbrirDocencia()){
  location.replace("../acceso/index.html?destino=docencia");
} else {
const gestion = new URLSearchParams(location.search).get("gestion");
if (puedeGestionarClub() && (gestion === "administrador" || gestion === "superadministrador")) {
  const nombre = gestion === "superadministrador" && tieneRolClub("superadministrador") ? "Superadministrador" : "Administrador";
  document.getElementById("modo-fichas").textContent = nombre + " · Datos ficticios";
  document.getElementById("titulo-alumnos").textContent = "Fichas del club";
}
const formularioAcceso = document.getElementById("form-acceso");
const vistaAlumno = document.getElementById("vista-alumno");
formularioAcceso.elements.alcance.replaceChildren(...Object.entries(alcancesEstudio).map(([id,nombre])=>new Option(nombre,id)));
const buscar = document.getElementById("buscar-alumno");
const lista = document.getElementById("lista-alumnos");
const panel = document.getElementById("ficha-alumno");
const listado = document.getElementById("alumnos");
const formularioGrado = document.getElementById("form-grado");
const formularioTemporada = document.getElementById("form-temporada");
const aviso = document.getElementById("aviso");
const formatoFecha = new Intl.DateTimeFormat("es-ES", {dateStyle: "long", timeZone: "UTC"});
const normalizarBusqueda = texto => texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

let alumnoActivo;
let alumnos = alumnosEjemplo;
try {
  const copia = JSON.parse(localStorage.getItem(claveDocencia));
  if (Array.isArray(copia) && copia.every(alumno => typeof alumno.id === "string" &&
        Array.isArray(alumno.grados) && Array.isArray(alumno.temporadas))) alumnos = copia.map(alumno=>({...alumnosEjemplo.find(a=>a.id===alumno.id),...alumno}));
} catch {
  aviso.textContent = "Se han cargado los datos de ejemplo.";
}

formularioGrado.elements.grado.replaceChildren(
  ...gradosDocencia.map(grado => new Option(grado, grado))
);
const hoy = new Date();
formularioGrado.elements.fecha.max = [
  hoy.getFullYear(), String(hoy.getMonth() + 1).padStart(2, "0"), String(hoy.getDate()).padStart(2, "0")
].join("-");

function pintarLista() {
  const consulta = normalizarBusqueda(buscar.value);
  const coincidencias = alumnos.filter(alumno => (puedeGestionarClub() || alumno.profesorId === sesionClub()?.id) && normalizarBusqueda(alumno.nombre).includes(consulta));
  lista.replaceChildren(...coincidencias.map(alumno => {
    const fila = document.createElement("li");
    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = alumno.nombre;
    boton.addEventListener("click", () => abrirFicha(alumno));
    fila.append(boton);
    return fila;
  }));
  document.getElementById("sin-resultados").hidden = coincidencias.length > 0;
}

function pintarHistorial(id, registros, textoVacio) {
  const elementos = registros.length ? registros : [[textoVacio, ""]];
  document.getElementById(id).replaceChildren(...elementos.map(([titulo, detalle]) => {
    const fila = document.createElement("li");
    const nombre = document.createElement("strong");
    const informacion = document.createElement("span");
    nombre.textContent = titulo;
    informacion.textContent = detalle;
    fila.append(nombre, informacion);
    return fila;
  }));
}

function pintarFicha() {
  const grados = [...alumnoActivo.grados].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const temporadas = [...alumnoActivo.temporadas].sort((a, b) => b.inicio - a.inicio);
  const fecha = valor => formatoFecha.format(new Date(valor));
  const temporada = inicio => inicio + "/" + String(inicio + 1).slice(-2);
  document.getElementById("nombre-alumno").textContent = alumnoActivo.nombre;
  document.getElementById("grado-actual").textContent = grados.length
    ? "Grado aprobado: " + grados[0].grado + " · desde el " + fecha(grados[0].fecha)
    : "Sin grado registrado";
  document.getElementById("estado-actual").textContent = temporadas.length
    ? "Última temporada: " + temporada(temporadas[0].inicio) + " · " + temporadas[0].estado
    : "Sin temporadas registradas";
  pintarHistorial("lista-grados", grados.map(r => [r.grado, fecha(r.fecha)]), "Sin grados registrados");
  pintarHistorial("lista-temporadas", temporadas.map(r => [
    temporada(r.inicio) + " · " + r.estado,
    [r.federacion, r.licencia && "Licencia " + r.licencia].filter(Boolean).join(" · ")
  ]), "Sin temporadas registradas");
}

function cargarTemporada() {
  const campos = formularioTemporada.elements;
  const registro = alumnoActivo.temporadas.find(r => r.inicio === Number(campos.inicio.value));
  campos.federacion.value = registro?.federacion || "";
  campos.estado.value = registro?.estado || "Pendiente";
  campos.licencia.value = registro?.licencia || "";
}

function abrirFicha(alumno) {
  alumnoActivo = alumno;
  formularioGrado.reset();
  formularioTemporada.reset();
  formularioTemporada.elements.inicio.value = Math.max(...alumno.temporadas.map(r => r.inicio),
    hoy.getMonth() >= 8 ? hoy.getFullYear() : hoy.getFullYear() - 1);
  cargarTemporada();
  document.getElementById("detalle-grado").open = false;
  document.getElementById("detalle-temporada").open = false;
  aviso.textContent = "";
  pintarFicha();
  formularioAcceso.elements.alcance.value = alumno.alcance || "ambos";
  vistaAlumno.href = "../index.html?alumno-demo=" + encodeURIComponent(alumno.id);
  listado.hidden = true;
  panel.hidden = false;
  document.getElementById("nombre-alumno").focus();
}

function guardar(avance, mensaje, detalle=null) {
  const actualizacion = {...alumnoActivo, ...avance};
  const siguiente = alumnos.map(alumno => alumno.id === actualizacion.id ? actualizacion : alumno);
  try {
    localStorage.setItem(claveDocencia, JSON.stringify(siguiente));
  } catch {
    aviso.textContent = "El navegador no ha podido guardar el cambio.";
    return;
  }
  alumnos = siguiente;
  alumnoActivo = actualizacion;
  pintarFicha();
  if (detalle) {
    detalle.open = false;
    detalle.querySelector("summary").focus();
  }
  aviso.textContent = mensaje;
  return true;
}

formularioAcceso.addEventListener("submit", evento => {
  evento.preventDefault();
  const alcance = formularioAcceso.elements.alcance.value;
  if (Object.hasOwn(alcancesEstudio, alcance)) guardar({alcance}, "Acceso al programa actualizado.");
});
vistaAlumno.addEventListener("click", evento => {
  const alcance = formularioAcceso.elements.alcance.value;
  if (Object.hasOwn(alcancesEstudio, alcance) && !guardar({alcance}, "Acceso al programa actualizado.")) evento.preventDefault();
});
buscar.addEventListener("input", pintarLista);
document.getElementById("volver").addEventListener("click", () => {
  panel.hidden = true;
  listado.hidden = false;
  aviso.textContent = "";
  buscar.focus();
});
formularioGrado.addEventListener("submit", evento => {
  evento.preventDefault();
  const campos = formularioGrado.elements;
  const grado = campos.grado.value;
  const fecha = campos.fecha.value;
  if (alumnoActivo.grados.some(r => r.grado === grado)) {
    aviso.textContent = "Este grado ya figura en el historial.";
    return;
  }
  guardar({grados: [...alumnoActivo.grados, {grado, fecha}]},
    "Grado registrado.", document.getElementById("detalle-grado"));
});
formularioTemporada.elements.inicio.addEventListener("change", cargarTemporada);
formularioTemporada.addEventListener("submit", evento => {
  evento.preventDefault();
  const campos = formularioTemporada.elements;
  const federacion = campos.federacion.value.trim();
  if (!federacion) {
    aviso.textContent = "Introduce el nombre de la federación.";
    campos.federacion.focus();
    return;
  }
  const inicio = Number(campos.inicio.value);
  const registro = {inicio, federacion, estado: campos.estado.value, licencia: campos.licencia.value.trim()};
  const temporadas = alumnoActivo.temporadas.filter(r => r.inicio !== inicio);
  guardar({temporadas: [...temporadas, registro]},
    "Temporada actualizada.", document.getElementById("detalle-temporada"));
});
pintarLista();
if(puedeGestionarClub()){
  const id=new URLSearchParams(location.search).get("ficha");
  const ficha=alumnos.find(alumno=>alumno.id===id);
  if(ficha)abrirFicha(ficha);
}

}
