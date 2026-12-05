"use strict";

const menusClub=[
  ["Inicio",[["inicio","Resumen"]]],
  ["Accesos y usuarios",[["solicitudes","Solicitudes"],["invitaciones","Invitaciones"],["usuarios","Usuarios y roles"]]],
  ["Alumnos",[["alumnos","Listado"],["alta","Nueva alta"]]],
  ["Profesores",[["profesores","Asignaciones"]]],
  ["Contenidos",[["tecnicas","Técnicas"],["kihon","Kihon"],["filosofia","Filosofía"],["citas","Citas"]]],
  ["Historial",[["historial","Actividad"]]]
];
let apartadoClub="inicio";
const claveActividadClub="mi-judo-actividad-demo-v1";
const claveInvitacionesClub="mi-judo-invitaciones-demo-v1";

function leerListaClub(clave, defecto=[]){
  try {
    const lista=JSON.parse(localStorage.getItem(clave));
    return Array.isArray(lista)?lista:defecto;
  } catch {
    return defecto;
  }
}
function registrarActividadClub(area,descripcion,antes,despues){
  try {
    const registros=leerListaClub(claveActividadClub);
    registros.unshift({area,descripcion,antes,despues,fecha:new Date().toISOString(),autor:sesionClub()?.nombre||"Profesor"});
    localStorage.setItem(claveActividadClub,JSON.stringify(registros.slice(0,200)));
  } catch {
    // El historial del prototipo es local.
  }
}
function alumnosGestionClub(){
  return leerListaClub(claveDocencia,alumnosEjemplo).map(alumno=>({...alumnosEjemplo.find(a=>a.id===alumno.id),...alumno}));
}
const profesoresGestionClub=[["daniel","Daniel López Ruiz"],["ines","Inés Martín Vega"]];
function profesorGestionClub(id){
  return profesoresGestionClub.find(([clave])=>clave===id)?.[1]||"Sin asignar";
}
function enlaceApartadoClub(id,texto,clase="text-button"){
  return `<button type="button" class="${clase}" data-apartado-club="${id}" ${apartadoClub===id?'aria-current="page"':""}>${texto}</button>`;
}
function panelAdministracion(){
  const menus=modoGestion==="superadministrador"
    ? [...menusClub,["Configuración",[["super","Superadministradores"]]]]:menusClub;
  if(!menus.some(([,items])=>items.some(([id])=>id===apartadoClub)))apartadoClub="inicio";
  const titulo=menus.flatMap(([,items])=>items).find(([id])=>id===apartadoClub)[1];
  return `<div class="gestion-cabecera">
    <p class="perfil-demo">${rolesClub[modoGestion]} · Entorno de prueba</p>
    <div class="ficha-controls"><button type="button" class="button button-outline" data-volver-estudio>Volver a mi estudio</button>
    ${enlaceApartadoClub("alta","Nueva alta","button button-dark")}</div>
    ${rolesGestionDisponibles.length>1?`<label>Modo de gestión
      <select id="modo-gestion">${rolesGestionDisponibles.map(rol=>`<option value="${rol}" ${rol===modoGestion?"selected":""}>${rolesClub[rol]}</option>`).join("")}</select></label>`:""}
  </div>
  <div class="gestion-layout">
    <details class="gestion-menu" open><summary>Menú de gestión</summary><nav aria-label="Gestión del club">
      ${menus.map(([grupo,items])=>`<div><h2>${grupo}</h2>${items.map(([id,nombre])=>enlaceApartadoClub(id,nombre)).join("")}</div>`).join("")}
    </nav></details>
    <div class="gestion-contenido"><h2 id="titulo-apartado-club" tabindex="-1">${titulo}</h2>
      ${contenidoAdministracion()}<p id="aviso-gestion" role="status"></p></div>
  </div>`;
}
function listaActividadClub(registros){
  return registros.length?`<ol class="perfil-historial">${registros.map(r=>`<li>
    <strong>${escapeHTML(r.descripcion)}</strong><span>${escapeHTML(r.area)} · ${escapeHTML(r.autor)} · ${escapeHTML(new Date(r.fecha).toLocaleString("es-ES"))}</span>
    <details><summary>Ver cambio</summary><dl><dt>Antes</dt><dd>${escapeHTML(r.antes===null?"—":JSON.stringify(r.antes))}</dd>
    <dt>Después</dt><dd>${escapeHTML(r.despues===null?"—":JSON.stringify(r.despues))}</dd></dl></details></li>`).join("")}</ol>`:"<p>Todavía no hay actividad registrada.</p>";
}
function contenidoAdministracion(){
  const alumnos=alumnosGestionClub();
  const invitaciones=leerListaClub(claveInvitacionesClub);
  switch(apartadoClub){
    case "inicio": return `<section class="catalog-card"><h3>Pendientes</h3><div class="gestion-tarjetas">
      ${enlaceApartadoClub("solicitudes",cuentasClub().filter(c=>!c.autorizada).length+" cuentas por revisar","button button-outline")}
      ${enlaceApartadoClub("invitaciones",invitaciones.filter(i=>i.estado==="Pendiente").length+" invitaciones pendientes","button button-outline")}
      ${enlaceApartadoClub("alumnos",alumnos.filter(a=>!a.profesorId).length+" alumnos sin profesor","button button-outline")}
      </div></section><section class="catalog-card"><h3>Actividad reciente</h3>${listaActividadClub(leerListaClub(claveActividadClub).slice(0,4))}</section>`;
    case "solicitudes": return `<section class="catalog-card"><p>Cuentas de prueba pendientes de autorización.</p>
      <ul class="perfil-historial">${cuentasClub().filter(c=>!c.autorizada).map(c=>`<li>${escapeHTML(c.nombre)}</li>`).join("")}</ul>
      ${enlaceApartadoClub("usuarios","Revisar usuarios y roles")}</section>`;
    case "invitaciones": return `<section class="catalog-card"><p>Las invitaciones se simulan en este navegador.</p>
      ${invitaciones.length?`<ul class="perfil-historial">${invitaciones.map(i=>`<li><strong>${escapeHTML(i.correo)}</strong>
      <span>${escapeHTML(i.estado)} · ${escapeHTML(rolesClub[i.rol])}</span>
      ${i.estado==="Pendiente"?`<button type="button" class="text-button" data-aceptar-invitacion="${i.id}">Simular aceptación</button>
      <button type="button" class="text-button" data-cancelar-invitacion="${i.id}">Cancelar invitación</button>`:""}</li>`).join("")}</ul>`:"<p>Sin invitaciones registradas.</p>"}${enlaceApartadoClub("alta","Nueva alta")}</section>`;
    case "usuarios": return panelCuentasClub();
    case "super": return panelCuentasClub(true);
    case "alta": return panelAltaClub(alumnos);
    case "alumnos": return panelAlumnosClub(alumnos);
    case "profesores": return `<section class="catalog-card">${profesoresGestionClub.map(([id,nombre])=>`
      <h3>${nombre}</h3><p>${alumnos.filter(a=>a.profesorId===id).map(a=>escapeHTML(a.nombre)).join(" · ")||"Sin alumnos asignados"}</p>`).join("")}
      ${enlaceApartadoClub("alumnos","Cambiar asignaciones")}</section>`;
    case "tecnicas":
    case "kihon": return `<section class="catalog-card"><p>Abre el catálogo y pulsa el lápiz en la ficha que quieras modificar.</p>
      <button type="button" class="button button-dark" data-catalogo-edicion="${apartadoClub==="kihon"?"conceptos":"tecnicas"}">Abrir catálogo en modo edición</button></section>`;
    case "filosofia": return panelFilosofiaClub();
    case "citas": return panelCitasClub();
    case "historial": return `<section class="catalog-card">${listaActividadClub(leerListaClub(claveActividadClub))}</section>`;
  }
}
function selectorProfesorClub(){
  return '<option value="">Sin asignar</option>'+profesoresGestionClub.map(([id,nombre])=>`<option value="${id}">${nombre}</option>`).join("");
}
function selectorAlcanceClub(){
  return Object.entries(alcancesEstudio).map(([id,nombre])=>`<option value="${id}">${nombre}</option>`).join("");
}
function panelAltaClub(alumnos){
  return `<section class="catalog-card"><form id="form-alta-club" class="club-form">
    <label>Ficha del alumno<select name="alumno"><option value="">Crear ficha nueva</option>${alumnos.map(a=>`<option value="${escapeHTML(a.id)}">${escapeHTML(a.nombre)}</option>`).join("")}</select></label>
    <div class="club-form" data-nueva-ficha>
      <label>Nombre y apellidos de ejemplo<input class="catalog-input" name="nombre" maxlength="160" required></label>
      <label>Fecha de nacimiento de ejemplo<input class="catalog-input" name="nacimiento" type="date"></label>
    </div>
    <label>Profesor<select name="profesor">${selectorProfesorClub()}</select></label>
    <label>Acceso al programa<select name="alcance">${selectorAlcanceClub()}</select></label>
    <fieldset><legend>Acceso a la app</legend>
      <label>Invitar al alumno<input class="catalog-input" type="email" name="alumnoCorreo" placeholder="Correo de ejemplo"></label>
      <label>Vincular familiar existente<select name="familiar"><option value="">Ninguno</option>${cuentasClub().filter(c=>c.roles.includes("familiar")).map(c=>`<option value="${escapeHTML(c.id)}">${escapeHTML(c.nombre)}</option>`).join("")}</select></label>
      <label>Invitar a un familiar nuevo<input class="catalog-input" type="email" name="familiarCorreo" placeholder="Correo de ejemplo"></label>
    </fieldset>
    <button class="button button-dark" type="submit">Guardar alta de prueba</button>
  </form></section>`;
}
function panelAlumnosClub(alumnos){
  return `<section class="catalog-card"><ul class="perfil-historial">
    ${alumnos.map(a=>`<li><strong>${escapeHTML(a.nombre)}</strong><span>${escapeHTML(profesorGestionClub(a.profesorId))} · ${alcancesEstudio[a.alcance]||alcancesEstudio.ambos}</span>
      <span>Familiares vinculados: ${(a.familiares||[]).map(id=>escapeHTML(cuentasClub().find(c=>c.id===id)?.nombre||id)).join(", ")||"Ninguno"}</span>
      <a class="text-button" href="profesor/index.html?gestion=${modoGestion}&amp;ficha=${encodeURIComponent(a.id)}">Abrir ficha</a></li>`).join("")}</ul>
    <p><a class="text-button" href="profesor/index.html?gestion=${modoGestion}">Abrir fichas del club</a></p>
  </section>`;
}
function guardarAltaClub(datos){
  if(!puedeGestionarClub())throw Error("La gestión requiere una cuenta autorizada.");
  const alumnos=alumnosGestionClub();
  const anterior=alumnos.find(a=>a.id===datos.alumno);
  if((datos.alumno&&!anterior)||(!anterior&&!datos.nombre.trim())||
     !Object.hasOwn(alcancesEstudio,datos.alcance)||
     (datos.profesor&&!profesoresGestionClub.some(([id])=>id===datos.profesor))){
    throw Error("Revisa la ficha, el profesor y el acceso al programa.");
  }
  if(datos.familiar&&!cuentasClub().some(c=>c.id===datos.familiar&&c.roles.includes("familiar"))){
    throw Error("Selecciona una cuenta familiar válida.");
  }
  const ficha={
    ...(anterior||{id:crypto.randomUUID(),nombre:datos.nombre.trim(),fechaNacimiento:datos.nacimiento,grados:[],temporadas:[]}),
    profesorId:datos.profesor,alcance:datos.alcance,
    familiares:[...new Set([...(anterior?.familiares||[]),datos.familiar].filter(Boolean))]
  };
  const invitaciones=leerListaClub(claveInvitacionesClub);
  const nuevas=[["alumno",datos.alumnoCorreo],["familiar",datos.familiarCorreo]].flatMap(([rol,correo])=>{
    correo=correo.trim().toLowerCase();
    return correo&&!invitaciones.some(i=>i.alumno===ficha.id&&i.rol===rol&&i.correo===correo&&i.estado!=="Cancelada")
      ?[{id:crypto.randomUUID(),rol,correo,alumno:ficha.id,estado:"Pendiente"}]:[];
  });
  guardarImportacion([
    [claveDocencia,anterior?alumnos.map(a=>a.id===ficha.id?ficha:a):[...alumnos,ficha]],
    [claveInvitacionesClub,[...invitaciones,...nuevas]]
  ]);
  registrarActividadClub("Alumnos",ficha.nombre,anterior||null,ficha);
  for(const nueva of nuevas)registrarActividadClub("Accesos","Invitación de prueba",null,nueva);
  return ficha;
}
function cambiarInvitacionClub(id,estado){
  if(!puedeGestionarClub())return;
  const invitaciones=leerListaClub(claveInvitacionesClub);
  const anterior=invitaciones.find(i=>i.id===id&&i.estado==="Pendiente");
  if(!anterior)return;
  const siguiente={...anterior,estado};
  localStorage.setItem(claveInvitacionesClub,JSON.stringify(invitaciones.map(i=>i.id===id?siguiente:i)));
  registrarActividadClub("Accesos","Invitación de prueba",anterior,siguiente);
}
function iniciarPanelAdministracion(){
  const aviso=document.getElementById("aviso-gestion");
  if(window.matchMedia("(max-width:680px)").matches)estudio.querySelector(".gestion-menu").open=false;
  const ir=id=>{
    apartadoClub=id;
    mostrar("administracion");
    document.getElementById("titulo-apartado-club").focus();
  };
  estudio.querySelectorAll("[data-apartado-club]").forEach(boton=>
    boton.addEventListener("click",()=>ir(boton.dataset.apartadoClub)));
  estudio.querySelector("[data-volver-estudio]").addEventListener("click",()=>{
    edicionClubActiva=false;
    mostrar("inicio");
  });
  const modo=document.getElementById("modo-gestion");
  modo?.addEventListener("change",()=>{
    if(!rolesGestionDisponibles.includes(modo.value))return;
    modoGestion=modo.value;
    mostrar("administracion");
    document.getElementById("modo-gestion")?.focus();
  });
  const catalogo=estudio.querySelector("[data-catalogo-edicion]");
  catalogo?.addEventListener("click",()=>{
    edicionClubActiva=true;
    mostrar(catalogo.dataset.catalogoEdicion);
  });
  if(apartadoClub==="usuarios"||apartadoClub==="super")iniciarCuentasClub(aviso);
  if(apartadoClub==="filosofia")iniciarFilosofiaClub(aviso);
  if(apartadoClub==="citas")iniciarGestorCitas(aviso);
  if(apartadoClub==="invitaciones"){
    estudio.querySelectorAll("[data-aceptar-invitacion],[data-cancelar-invitacion]").forEach(boton=>{
      boton.addEventListener("click",()=>{
        try {
          const aceptar=boton.dataset.aceptarInvitacion;
          cambiarInvitacionClub(aceptar||boton.dataset.cancelarInvitacion,aceptar?"Aceptada":"Cancelada");
          ir("invitaciones");
        } catch {
          aviso.textContent="No se ha podido actualizar la invitación.";
        }
      });
    });
  }
  const form=document.getElementById("form-alta-club");
  if(!form)return;
  const campos=form.elements;
  function ajustarAlta(){
    const ficha=alumnosGestionClub().find(a=>a.id===campos.alumno.value);
    form.querySelector("[data-nueva-ficha]").hidden=Boolean(ficha);
    campos.nombre.required=!ficha;
    campos.profesor.value=ficha?.profesorId||"";
    campos.alcance.value=ficha?.alcance||"ambos";
  }
  campos.alumno.addEventListener("change",ajustarAlta);
  ajustarAlta();
  form.addEventListener("submit",evento=>{
    evento.preventDefault();
    try {
      const ficha=guardarAltaClub(Object.fromEntries(new FormData(form)));
      ir("alumnos");
      document.getElementById("aviso-gestion").textContent="Ficha guardada: "+ficha.nombre+".";
    } catch(error) {
      aviso.textContent=error.message;
    }
  });
}
