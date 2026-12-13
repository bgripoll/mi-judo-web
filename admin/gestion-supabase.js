"use strict";

const puedeAdministrarSupabase = () => (typeof espacioClub==="undefined"||espacioClub==="admin") && window.miJudoSesionReal?.roles.some(rol=>rol==="administrador"||rol==="superadministrador");
const puedeEnsenarSupabase = () => puedeAdministrarSupabase()||((typeof espacioClub==="undefined"||espacioClub==="profesor")&&window.miJudoSesionReal?.roles.includes("profesor"));

function resultadoClub(resultado){
  if(resultado.error)throw Error(resultado.error.message);
  return resultado.data;
}
function mensajeClub(error){
  return error?.message||"No se pudo completar la operación.";
}
async function datosFichaSupabase(id){
  const [contacto,grados,temporadas,detalles]=await Promise.all([
    clienteClub.from("contactos_alumno").select("telefono,correo").eq("alumno",id).maybeSingle(),
    clienteClub.from("grados_aprobados").select("grado,fecha").eq("alumno",id).order("fecha",{ascending:false}),
    clienteClub.from("temporadas_federadas").select(licenciasClub.campos).eq("alumno",id).order("temporada",{ascending:false}),
    clienteClub.rpc("mi_judo_detalles_ficha",{ficha:id})
  ]);
  return {contacto:resultadoClub(contacto),grados:resultadoClub(grados),temporadas:resultadoClub(temporadas),detalles:resultadoClub(detalles)};
}
function listadoGradosFichaClub(grados){
  return grados.length?`<ul>${grados.map(g=>`<li>${escapeHTML(g.grado)} · ${escapeHTML(g.fecha)}</li>`).join("")}</ul>`:"<p>Cinturón actual <strong>Blanco</strong>. Sin grados aprobados registrados.</p>";
}
function mostrarDatosFichaClub(ficha,datos,soloPersonales=false){
  const campos=[["Nombre",ficha.nombre],["Apellidos",ficha.apellidos],["Fecha de nacimiento",ficha.nacimiento],
    ["Teléfono",datos.contacto?.telefono],["Correo de contacto",datos.contacto?.correo],["Programa",alcancesEstudio[ficha.alcance]],["Profesor asignado",datos.detalles?.profesor||"Sin asignar"]];
  const documento=datos.detalles?.documento;
  const responsable=datos.detalles?.responsable;
  if(documento)campos.push(["Tipo de documento",documento.tipo],["Número de documento",documento.numero]);
  if(responsable)campos.push(["Persona responsable",responsable.nombre],["Relación",responsable.relacion],
    ["Teléfono de la persona responsable",responsable.telefono],["Correo de la persona responsable",responsable.correo]);
  if(soloPersonales)return listaDatosPerfil(campos);
  return `${listaDatosPerfil(campos)}
    <h3>Grados aprobados</h3><div data-grados-ficha>${listadoGradosFichaClub(datos.grados)}</div>
    <h3>Temporadas federadas</h3>${datos.temporadas.length?`<ul>${datos.temporadas.map(t=>`<li>${t.temporada}/${String(t.temporada+1).slice(-2)} · ${licenciasClub.titulo(t)} · ${escapeHTML(t.federacion)} · ${licenciasClub.estados[t.estado]}${t.licencia?" · "+escapeHTML(t.licencia):""}</li>`).join("")}</ul>`:"<p>Sin temporadas registradas.</p>"}`;
}
function panelMiFichaSupabase(){
  const {cuenta,roles,fichaPropia,fichasFamiliares,vistaFamiliar}=window.miJudoSesionReal;
  const ficha=window.miJudoSesionReal.ficha??window.miJudoSesionReal.fichaPersonal;
  const selector=fichasFamiliares?.length?`<nav aria-label="Fichas vinculadas">
    ${fichaPropia?'<a class="text-button" href="alumno/index.html#mi-ficha">Mi propia ficha</a>':""}
    ${fichasFamiliares.map(f=>`<a class="text-button" href="familiar/index.html?ficha=${encodeURIComponent(f.id)}#mi-ficha" ${ficha?.id===f.id?'aria-current="page"':""}>${escapeHTML(f.nombre+" "+f.apellidos)}${f.nacimiento===null?" · Pendiente":""}</a>`).join(" · ")}
  </nav>`:"";
  return `<section class="catalog-card"><h2>${escapeHTML(cuenta.nombre)}</h2>
    <p>${escapeHTML(roles.map(rol=>rolesClub[rol]||rol).join(" · "))}</p>${selector}
    ${vistaFamiliar?`<p>Ficha vinculada · ${escapeHTML(ficha.nombre+" "+ficha.apellidos)}</p>`:""}
    ${puedeAdministrarSupabase()?'<button type="button" class="button button-dark" data-seccion="administracion">Abrir Gestión del club</button>':""}
    ${!puedeAdministrarSupabase()&&puedeEnsenarSupabase()?'<button type="button" class="button button-dark" data-seccion="administracion">Volver al inicio del profesor</button>':""}
    ${ficha?'<div id="mi-ficha-supabase"><p>Cargando ficha…</p></div>':"<p>Esta cuenta del club todavía no tiene una ficha de alumno vinculada.</p>"}</section>`;
}
async function iniciarMiFichaSupabase(){
  const destino=document.getElementById("mi-ficha-supabase");
  const {fichaPersonal,vistaFamiliar}=window.miJudoSesionReal;
  const ficha=window.miJudoSesionReal.ficha??fichaPersonal;
  if(!destino||!ficha)return;
  try {
    const datos=await datosFichaSupabase(ficha.id);
    destino.innerHTML=mostrarDatosFichaClub(ficha,datos);
    if(vistaFamiliar&&ficha.nacimiento===null){
      destino.insertAdjacentHTML("afterbegin",`<form class="club-form"><h3>Completar los datos del menor</h3>
        <label>Fecha de nacimiento<input class="catalog-input" name="fecha" type="date" required></label>
        <label>DNI del menor (opcional)<input class="catalog-input" name="dni" pattern="[0-9]{8}[a-zA-Z]"></label>
        <label>Teléfono de contacto familiar<input class="catalog-input" type="tel" name="movil" required maxlength="40"></label>
        <button class="button button-dark">Completar ficha</button><p role="status"></p></form>`);
      conectarEnvioClub(destino.querySelector("form"),destino.querySelector("[role=status]"),async d=>
        resultadoClub(await clienteClub.rpc("mi_judo_completar_ficha",{ficha:ficha.id,...d})),()=>location.reload());
      return;
    }
    const hoy=new Date();
    hoy.setFullYear(hoy.getFullYear()-18);
    if(vistaFamiliar&&datos.contacto&&new Date(ficha.nacimiento+"T23:59:59")>hoy){
      destino.insertAdjacentHTML("beforeend",`<form class="club-form"><h3>Editar contacto del menor</h3>
        <label>Teléfono<input class="catalog-input" name="telefono" type="tel" maxlength="40" value="${escapeHTML(datos.contacto.telefono??"")}"></label>
        <label>Correo<input class="catalog-input" name="correo" type="email" maxlength="254" value="${escapeHTML(datos.contacto.correo??"")}"></label>
        <button class="button button-dark">Guardar contacto</button><p role="status"></p></form>`);
      conectarEnvioClub(destino.querySelector("form"),destino.querySelector("[role=status]"),async contacto=>{
        resultadoClub(await clienteClub.from("contactos_alumno").update({
          telefono:contacto.telefono.trim()||null,correo:contacto.correo.trim()||null
        }).eq("alumno",ficha.id).select("alumno").single());
      },iniciarMiFichaSupabase);
    }
  } catch(error){
    destino.textContent=mensajeClub(error);
  }
}
let solicitudesPendientesClub=null;
let consultaPendientesClub=0;

function textoPendientesClub(total, singular, plural){
  return total+" "+(total===1?singular:plural);
}
function mostrarAvisoPendientesClub(){
  const aviso=document.querySelector("[data-aviso-solicitudes-club]");
  const total=solicitudesPendientesClub;
  if(aviso){
    aviso.hidden=!total;
    aviso.textContent=total?"Revisar "+textoPendientesClub(total,"solicitud pendiente","solicitudes pendientes"):"";
  }
}
async function actualizarPendientesClub(){
  if(!puedeAdministrarSupabase())return;
  const consulta=++consultaPendientesClub;
  try {
    const {count,error}=await clienteClub.from("solicitudes_alumno").select("usuario",{count:"exact",head:true}).eq("estado","pendiente");
    if(error||consulta!==consultaPendientesClub)return;
    solicitudesPendientesClub=count;
    mostrarAvisoPendientesClub();
  } catch {
    // Conserva el último recuento confirmado ante un fallo de conexión.
  }
}
function panelGestionSupabase(){
  const admin=puedeAdministrarSupabase();
  if(!admin)return '<div id="gestion-real-contenido" class="gestion-contenido panel-docente"></div>';
  const grupos=[
    ["Club",[["inicio","Inicio"],["alumnos","Socios","alumnos licencias alta renovación"],["actividades","Actividades y palmarés","competiciones campeonatos medallas"],["profesores","Profesores y asignaciones"],["avisos","Avisos del club","comunicación"]]],
    ["Economía",[["cobros","Cobros y recibos","pagos saldo"],["cuotas","Clases y cargos","cargos mensualidades expediente"],["automaticos","Cargos automáticos","mensualidades reglas"],["tesoreria","Tesorería y cuentas","gastos ingresos banco caja federación"],["informes","Informes y cierre","balance pendientes asamblea"],["economia","Tarifas y calendario","precios"],["beneficios","Bonificaciones familiares e individuales","descuentos ayudas"]]],
    ["Accesos",[["cuentas","Usuarios y roles","permisos"],["invitaciones","Invitaciones"],["solicitudes","Solicitudes de registro"],["familias","Vínculos familiares","acceso tutores"]]],
    ["Administración",[["contenidos","Contenidos","técnicas kihon filosofía citas"],["historial","Historial de cambios"]]]
  ];
  return `<div class="gestion-layout">
    <aside data-lateral><section class="gestion-menu">
      <div class="sc-top"><strong>Administración</strong><button class="text-button" data-cerrar-menu>Cerrar ×</button></div>
      <input type="search" class="catalog-input" aria-label="Buscar sección" placeholder="Buscar sección" data-busca-menu>
      <nav aria-label="Gestión del club">${grupos.map(([grupo,items])=>`<div><h2>${grupo}</h2>${items.map(([id,label,keys=""])=>`<button class="text-button" data-gestion-real="${id}" data-claves="${keys}">${label}</button>`).join("")}</div>`).join("")}</nav>
      <p data-sin-menu hidden>Sin coincidencias.</p>
    </section></aside>
    <dialog aria-label="Secciones de administración" class="menu31"></dialog>
    <nav class="sc-nav" aria-label="Atajos de administración"><button data-gestion-real="inicio">Inicio</button><button data-gestion-real="alumnos">Socios</button><button data-directo="cobros">Cobros</button><button data-directo="actividades">Agenda</button><button data-mas-club aria-haspopup="dialog">Más</button></nav>
    <div><button class="button button-dark" data-gestion-real="solicitudes" data-aviso-solicitudes-club hidden></button>
    <div data-retorno></div><div class="gestion-contenido" id="gestion-real-contenido"><p>Cargando…</p></div></div></div>`;
}
async function iniciarGestionSupabase(){
  const destino=document.getElementById("gestion-real-contenido");
  if(!destino||!puedeEnsenarSupabase())return;
  const admin=puedeAdministrarSupabase();
  if(!admin)return iniciarPanelDocente(destino);
  protegerClub(destino);
  const estado={},menu=estudio.querySelector(".gestion-menu"),movil=matchMedia("(max-width: 700px)");
  const lateral=estudio.querySelector("[data-lateral]"),dialogo=estudio.querySelector(".menu31");
  const buscar=menu.querySelector("[data-busca-menu]"),mas=estudio.querySelector("[data-mas-club]");
  const enlaces=[...menu.querySelectorAll("[data-gestion-real]")];
  const directos=["inicio","alumnos","cobros","actividades"];
  const filtrar=()=>{
    for(const b of enlaces)b.hidden=(movil.matches&&!buscar.value&&directos.includes(b.dataset.gestionReal))||!normalizar(b.textContent+" "+b.dataset.claves+" "+b.parentElement.firstElementChild.textContent).includes(normalizar(buscar.value.trim()));
    for(const grupo of menu.querySelectorAll("nav>div"))grupo.hidden=!grupo.querySelector("button:not([hidden])");
    menu.querySelector("[data-sin-menu]").hidden=enlaces.some(b=>!b.hidden);
  };
  buscar.oninput=filtrar;
  buscar.onkeydown=e=>{
    if(e.key==="Enter"&&buscar.value.trim())menu.querySelector("button[data-gestion-real]:not([hidden])")?.click();
    if(e.key==="Escape"&&buscar.value){e.preventDefault();buscar.value="";filtrar();}
  };
  const ubicar=()=>{
    if(!destino.isConnected){movil.removeEventListener("change",ubicar);return;}
    if(dialogo.open)dialogo.close();
    (movil.matches?dialogo:lateral).append(menu);
    buscar.value="";filtrar();
  };
  ubicar();
  iniciarGestionSupabase.desconectar?.();
  iniciarGestionSupabase.desconectar=()=>movil.removeEventListener("change",ubicar);
  movil.addEventListener("change",ubicar);
  mas.onclick=()=>{buscar.value="";filtrar();dialogo.showModal();dialogo.scrollTop=0;};
  menu.querySelector("[data-cerrar-menu]").onclick=()=>dialogo.close();
  dialogo.onclick=e=>{if(e.target===dialogo)dialogo.close();};
  let actual="",preparacion;
  const cargar=async apartado=>{
    if(!destino.isConnected)return;
    if(dialogo.open)dialogo.close();
    actual=apartado;
    buscar.value="";filtrar();
    window.scrollTo(0,0);
    const retorno=estudio.querySelector("[data-retorno]");
    retorno.replaceChildren();
    if(estado.origen&&["cuotas","familias","cobros"].includes(apartado)){
      const origen=estado.origen,b=document.createElement("button");
      b.className="text-button";b.textContent="← "+origen.nombre;
      b.onclick=()=>{
        if(origen.actividad){estado.abrirEvento=origen.actividad;cargar("actividades");}
        else {estado.reabrir=origen.id;estado.tab=origen.tab;cargar("alumnos");}
      };
      retorno.append(b);
    }else delete estado.origen;
    estudio.querySelectorAll(".gestion-menu [data-gestion-real],.sc-nav button").forEach(b=>{
      if((b.dataset.gestionReal||b.dataset.directo)===apartado||(b===mas&&!directos.includes(apartado)))b.setAttribute("aria-current","page");
      else b.removeAttribute("aria-current");
    });
    const panel=document.createElement("div");
    panel.textContent="Cargando…";
    destino.replaceChildren(panel);
    try {
      preparacion??=clienteClub.rpc("mi_judo_calendario_auto").then(resultadoClub).catch(e=>{preparacion=null;throw e;});
      const vigente=await preparacion;
      if(admin&&apartado==="inicio"&&Number.isInteger(vigente)){
        const aviso=document.createElement("button");
        aviso.className="button button-dark";
        aviso.onclick=()=>{estado.curso=String(vigente);cargar("automaticos");};
        try{
          const info=resultadoClub(await clienteClub.rpc("mi_judo_automaticos",{curso:vigente,accion:"procesar"}));
          if(info?.pendientes)aviso.textContent="Revisar cargos automáticos ("+info.pendientes+") →";
        }catch{aviso.textContent="No se han podido comprobar los cargos automáticos. Revisar →";}
        if(aviso.textContent&&panel.isConnected)retorno.append(aviso);
      }
      if(!panel.isConnected)return;
      if(Number.isInteger(vigente)&&!estado.curso)estado.curso=String(vigente);
      if(apartado==="invitaciones"&&admin)await pintarInvitacionesSupabase(panel);
      else if(apartado==="economia"&&admin)await economiaClub(panel,estado);
      else if(apartado==="beneficios"&&admin)await beneficiosClub(panel,estado);
      else if(apartado==="automaticos"&&admin)await automaticosClub(panel,estado,cargar);
      else if(apartado==="cuotas"&&admin)await cuotasClub(panel,estado,cargar);
      else if(apartado==="cobros"&&admin)await cobrosClub(panel,estado,cargar);
      else if(apartado==="tesoreria"&&admin)await tesoreriaClub(panel,estado,cargar);
      else if(apartado==="informes"&&admin)await informesClub(panel,estado);
      else if(apartado==="actividades"&&admin)await actividadesClub(panel,estado,cargar);
      else if(apartado==="avisos"&&admin)await gestionarAvisos(panel);
      else if(apartado==="profesores"&&admin)await pintarProfesoresSupabase(panel);
      else if(apartado==="historial"&&admin)await pintarHistorialSupabase(panel);
      else if(apartado==="familias"&&admin)await pintarVinculosSupabase(panel,estado.origen?.id);
      else if(apartado==="contenidos"&&admin)iniciarContenidosSupabase(panel);
      else if(apartado==="solicitudes"&&admin)await pintarSolicitudesSupabase(panel);
      else if(apartado==="cuentas"&&admin)await pintarCuentasSupabase(panel);
      else await sociosClub(panel,apartado==="inicio",cargar,estado);
    } catch(error){
      panel.textContent=mensajeClub(error);
      const retry=document.createElement("button");retry.className="text-button";retry.dataset.reintentar="";
      retry.textContent="Volver a intentar";retry.onclick=()=>cargar(apartado);panel.append(retry);
    }
  };
  estudio.querySelectorAll("[data-gestion-real],[data-directo]").forEach(b=>b.onclick=()=>{
    const ruta=b.dataset.gestionReal||b.dataset.directo;
    if(actual===ruta&&ruta!=="alumnos"&&ruta!=="solicitudes"&&!estado.origen&&!destino.querySelector("[data-act=volver]")&&!destino.querySelector("[data-reintentar]")){
      if(dialogo.open)dialogo.close();
      window.scrollTo(0,0);return;
    }

    if(ruta==="alumnos"){
      for(const k of ["q","situacion","asistencia","fed","disc","nivel","prof","lic","modalidad","programa","vinculo","orden","pagSocios"])delete estado[k];
    }
    delete estado.origen;delete estado.revisionLic;cargar(ruta);
  });
  mostrarAvisoPendientesClub();
  actualizarPendientesClub();
  await cargar("inicio");
}
async function pintarAlumnosSupabase(destino,admin,citaInicial=null){
  const consulta=clienteClub.from("alumnos_club").select("id,nombre,apellidos,nacimiento,profesor,alcance");
  const alumnos=resultadoClub(await (admin?consulta.order("apellidos"):clienteClub.rpc("mi_judo_alumnos_examen")));
  const profesores=admin?await listarProfesoresSupabase():[];
  destino.innerHTML=`<section class="catalog-card" data-lista-alumnos data-borradores-docente="false"><h2>Alumnos</h2>
    ${admin?"":`<div class="filtros-lista-docente">
      <label>Buscar alumno<input class="catalog-input" type="search" data-buscar-alumno></label>
      <label>Cinturón<select class="catalog-input" data-filtrar-grado-alumnos>
        <option value="">Todos los cinturones</option>
        ${gradosDocencia.map(grado=>`<option>${escapeHTML(grado)}</option>`).join("")}
      </select></label>
      <label>Orden<select class="catalog-input" data-orden-alumnos>
        <option value="nombre">Nombre (A–Z)</option><option value="nombre-desc">Nombre (Z–A)</option>
        <option value="grado">Cinturón (menor a mayor)</option><option value="grado-desc">Cinturón (mayor a menor)</option>
      </select></label>
    </div>`}
    ${admin?'<button type="button" class="button button-dark" data-alumno-nuevo>Nueva ficha</button>':""}
    ${alumnos.length?`<ul class="fichas-list">${alumnos.map((a,i)=>`<li><button type="button" data-ficha-real="${i}">${escapeHTML(a.nombre+" "+a.apellidos)}${admin?"":`<small data-grado-lista="${i}">${escapeHTML(a.grado_actual??"Blanco")}</small>`}</button></li>`).join("")}</ul>`:"<p>Sin fichas disponibles.</p>"}${admin||!alumnos.length?"":'<p data-sin-resultados-alumnos hidden>No hay alumnos que coincidan con los filtros.</p>'}</section><div data-detalle-real></div>`;
  const detalle=destino.querySelector("[data-detalle-real]");
  const lista=destino.querySelector("[data-lista-alumnos]");
  const buscar=lista.querySelector("[data-buscar-alumno]");
  const ordenar=lista.querySelector("[data-orden-alumnos]");
  const filtrarGrado=lista.querySelector("[data-filtrar-grado-alumnos]");
  const normalizar=texto=>texto.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu,"");
  const claveGrado=grado=>normalizar(grado??"Blanco").replace(/[^a-z0-9]/g,"");
  const niveles=admin?[]:gradosDocencia.map(claveGrado);
  const compararNombre=new Intl.Collator("es",{sensitivity:"base"}).compare;
  const filas=[...lista.querySelectorAll("[data-ficha-real]")].map(boton=>boton.closest("li"));
  const indices=new Map(alumnos.map((a,i)=>[a.id,i]));
  const visibles=()=>{
    const texto=normalizar(buscar?.value.trim()??"");
    const grado=filtrarGrado?.value;
    const encontrados=alumnos.filter(a=>normalizar(a.nombre+" "+a.apellidos).includes(texto)&&
      (!grado||claveGrado(a.grado_actual)===claveGrado(grado)));
    if(!ordenar)return encontrados;
    return encontrados.sort((a,b)=>{
      const nombre=compararNombre(a.nombre,b.nombre)||compararNombre(a.apellidos,b.apellidos);
      if(ordenar.value==="nombre-desc")return -nombre;
      if(ordenar.value==="nombre")return nombre;
      const nivelA=niveles.indexOf(claveGrado(a.grado_actual));
      const nivelB=niveles.indexOf(claveGrado(b.grado_actual));
      if(nivelA===-1||nivelB===-1)return nivelA===nivelB?nombre:nivelB===-1?-1:1;
      return (ordenar.value==="grado-desc"?nivelB-nivelA:nivelA-nivelB)||nombre;
    });
  };
  const actualizarLista=()=>{
    const resultados=visibles();
    const ids=new Set(resultados.map(a=>a.id));
    filas.forEach((fila,i)=>fila.hidden=!ids.has(alumnos[i].id));
    const listado=lista.querySelector("ul");
    resultados.forEach(a=>listado.append(filas[indices.get(a.id)]));
    const vacio=lista.querySelector("[data-sin-resultados-alumnos]");
    if(vacio)vacio.hidden=!!resultados.length;
  };
  buscar?.addEventListener("input",actualizarLista);
  ordenar?.addEventListener("change",actualizarLista);
  filtrarGrado?.addEventListener("change",actualizarLista);
  if(!admin)actualizarLista();
  let apertura=0;
  const borradores=new Map();
  let fichaAbierta=null;
  let posicionLista=0;
  const alumnoAdyacente=desplazamiento=>{
    const navegables=visibles();
    const posicion=navegables.findIndex(a=>a.id===fichaAbierta?.id);
    return posicion<0?null:navegables[posicion+desplazamiento];
  };
  const actualizarNavegacion=()=>{
    detalle.querySelectorAll("[data-adj]").forEach(b=>{
      b.disabled=!alumnoAdyacente(b.dataset.adj==="prev"?-1:1);
    });
  };
  const guardarVista=()=>{
    const editor=detalle.querySelector("[data-editor-examen]");
    if(editor?.getAttribute("aria-busy")==="true")return false;
    if(fichaAbierta&&editor?.querySelector("form")) {
      borradores.set(fichaAbierta.id,[...detalle.childNodes]);
      lista.dataset.borradoresDocente="true";
    }
    return true;
  };
  const abrir=async (ficha,cita=null,conservar=true)=>{
    if(conservar&&!guardarVista())return;
    if(!lista.hidden)posicionLista=window.scrollY;
    fichaAbierta=ficha;
    if(ficha&&borradores.has(ficha.id)){
      ++apertura;
      lista.hidden=true;
      detalle.replaceChildren(...borradores.get(ficha.id));
      borradores.delete(ficha.id);
      lista.dataset.borradoresDocente=String(borradores.size>0);
      actualizarNavegacion();
      detalle.querySelector('[data-vista-ficha="resumen"]').click();
      detalle.querySelector(".cabecera-ficha-docente h2").focus();
      return;
    }
    if(!admin)lista.hidden=true;
    const turno=++apertura;
    detalle.textContent="Cargando ficha…";
    try {
      const datos=ficha?await datosFichaSupabase(ficha.id):null;
      if(turno!==apertura)return;
      detalle.innerHTML=`${admin?"":`<header class="catalog-card cabecera-ficha-docente">
        <div class="navegacion-ficha-docente">
          <button type="button" class="text-button" data-volver-alumnos>← Mis alumnos</button>
          <div class="ficha-controls"><button type="button" class="button button-outline" data-adj="prev">Anterior</button>
            <button type="button" class="button button-outline" data-adj="next">Siguiente</button></div>
        </div>
        <h2 tabindex="-1">${escapeHTML(ficha.nombre+" "+ficha.apellidos)}</h2>
        <p class="grado-ficha-docente">Cinturón actual <strong data-grado-cabecera></strong></p>
        <nav class="ficha-controls" aria-label="Ficha del alumno">${[["resumen","Resumen"],["examenes","Exámenes"],["tareas","Tareas"],["datos","Datos"]].map(([id,titulo])=>
          `<button type="button" class="button button-outline" data-vista-ficha="${id}" aria-controls="ficha-docente-${id}">${titulo}</button>`).join("")}</nav>
        </header><section class="catalog-card" id="ficha-docente-resumen"><h3>Situación del examen</h3><p data-estado-ficha></p>
        <button class="button button-dark" type="button" data-ir-examen>Ver exámenes y citas</button></section>`}
        <section class="catalog-card" id="ficha-docente-datos"><h2>${admin?(ficha?escapeHTML(ficha.nombre+" "+ficha.apellidos):"Nueva ficha"):"Datos del alumno"}</h2>
        ${datos?mostrarDatosFichaClub(ficha,datos):""}${admin?formularioFichaSupabase(ficha,profesores):formularioProgramaSupabase(ficha)}
        ${ficha?formularioHistorialSupabase(admin):""}<p role="status"></p></section>
        ${admin?"":`<div id="ficha-docente-tareas"></div><div id="ficha-docente-examenes">${seccionExamenDocente()}</div>`}`;
      conectarFichaSupabase(detalle,ficha,datos,guardada=>ficha?abrir(guardada||ficha,null,true):pintarAlumnosSupabase(destino,admin));
      if(!admin){
        const ir=apartado=>{
          ["resumen","examenes","tareas","datos"].forEach(id=>{
            detalle.querySelector("#ficha-docente-"+id).hidden=id!==apartado;
            detalle.querySelector(`[data-vista-ficha="${id}"]`).setAttribute("aria-current",id===apartado?"true":"false");
          });
        };
        ir(cita?.estado?"examenes":"resumen");
        const accion=detalle.querySelector("[data-ir-examen]");
        const estado=detalle.querySelector("[data-estado-ficha]");
        const resumenExamen=()=>{
          const form=detalle.querySelector("[data-editor-examen] form");
          const dudas=form&&dudaExamenDocente(form);
          const pendiente=detalle.querySelector("[data-pendiente][data-solicitud]");
          const citaAgendada=detalle.querySelector("article[data-solicitud]");
          const proponer=detalle.querySelector("[data-proponer-cita]");
          accion.textContent=dudas?"Revisar valoraciones pendientes":form?"Continuar examen":
            pendiente?"Revisar solicitud":citaAgendada?"Ver cita":proponer?"Proponer para examen":"Ver exámenes";
          estado.textContent=dudas?"Hay valoraciones dudosas por resolver.":form?"Hay un examen en curso.":
            pendiente?`${pendiente.querySelector("h3").textContent} · Pendiente de revisión`:
            citaAgendada?`${citaAgendada.querySelector("h4").textContent} · ${citaAgendada.querySelector("p").textContent}`:
            "Sin solicitudes pendientes ni citas confirmadas.";
          return pendiente??citaAgendada??proponer;
        };
        detalle.querySelectorAll("[data-vista-ficha]").forEach(b=>b.addEventListener("click",()=>{
          resumenExamen();
          ir(b.dataset.vistaFicha);
          const zona=detalle.querySelector("#ficha-docente-tareas");
          if(b.dataset.vistaFicha==="tareas"&&!zona.firstChild)tareasClub.abrir(zona,ficha);
        }));
        detalle.querySelector("#ficha-docente-examenes").addEventListener("mi-judo-citas-actualizadas",resumenExamen);
        accion.addEventListener("click",()=>{
          const entrada=resumenExamen();
          ir("examenes");
          const editor=detalle.querySelector("[data-editor-examen]");
          const form=editor.querySelector("form");
          const vista=form||entrada?.matches("article")?"inicio":"propuesta";
          detalle.querySelector(`[data-abrir-examen="${vista}"]`).click();
          if(form)detalle.querySelector("[data-reanudar]").click();
        });
        detalle.querySelector("#ficha-docente-examenes").addEventListener("mi-judo-volver-ficha",()=>{
          detalle.querySelector("dialog").close();
          detalle.querySelector('[data-vista-ficha="resumen"]').click();
          accion.focus();
        });
        detalle.querySelector("[data-volver-alumnos]").addEventListener("click",()=>{
          if(!guardarVista())return;
          ++apertura;
          fichaAbierta=null;
          detalle.replaceChildren();
          lista.hidden=false;
          const boton=filas[indices.get(ficha.id)]?.querySelector("button");
          (boton&&!boton.closest("li").hidden?boton:buscar).focus({preventScroll:true});
          window.scrollTo(0,posicionLista);
        });
        detalle.querySelectorAll("[data-adj]").forEach(b=>b.addEventListener("click",()=>{
          const siguiente=alumnoAdyacente(b.dataset.adj==="prev"?-1:1);
          if(siguiente)abrir(siguiente);
        }));
        actualizarNavegacion();
        detalle.querySelector(".cabecera-ficha-docente h2").focus();
        const examen=detalle.querySelector("[data-editor-examen]").closest("section");
        const gradoFicha=examen.querySelector("[data-grado-actual]");
        const gradoCabecera=detalle.querySelector("[data-grado-cabecera]");
        gradoFicha.textContent=gradoCabecera.textContent=ficha.grado_actual??"Blanco";
        resumenExamen();
        const gradosFicha=detalle.querySelector("[data-grados-ficha]");
        await pintarExamenDocente(examen,ficha,(grado,acta)=>{
          gradoFicha.textContent=grado??"Blanco";
          gradoCabecera.textContent=gradoFicha.textContent;
          if(acta?.promocion){
            const fecha=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Madrid"}).format(new Date(acta.fecha_cierre));
            datos.grados.unshift({grado,fecha});
            gradosFicha.innerHTML=listadoGradosFichaClub(datos.grados);
          }
          const indice=alumnos.findIndex(a=>a.id===ficha.id);
          alumnos[indice].grado_actual=grado;
          destino.querySelector(`[data-grado-lista="${indice}"]`).textContent=gradoFicha.textContent;
          actualizarLista();
          if(fichaAbierta?.id===ficha.id)actualizarNavegacion();
        });
        if(turno!==apertura)return;
        if(cita?.estado==="acta"){
          examen.querySelector('[data-abrir-examen="historial"]').click();
          examen.querySelector(`[data-id-acta="${CSS.escape(cita.id)}"]`)?.click();
        } else if(cita?.estado){
          const solicitud=examen.querySelector(`[data-solicitud="${CSS.escape(cita.id)}"]`);
          if(cita.estado==="citado"&&solicitud?.hasAttribute("data-grado-cita")){
            examen.querySelector('[data-abrir-examen="inicio"]').click();
            if(cita.iniciar)solicitud.querySelector("[data-iniciar-cita]")?.click();
          } else if(solicitud?.hasAttribute("data-pendiente")){
            examen.querySelector('[data-abrir-examen="propuesta"]').click();
            solicitud.querySelector("input").focus();
          } else {
            examen.querySelector("[data-error-examen]").textContent="La solicitud o cita ha cambiado. Revisa los datos actuales.";
          }
        }
      }
    } catch(error){
      if(turno===apertura){
        lista.hidden=false;
        detalle.textContent=mensajeClub(error);
      }
    }
  };
  destino.querySelector("[data-alumno-nuevo]")?.addEventListener("click",()=>abrir(null));
  destino.querySelectorAll("[data-ficha-real]").forEach(b=>b.addEventListener("click",()=>abrir(alumnos[b.dataset.fichaReal])));
  if(citaInicial){
    const ficha=alumnos.find(a=>a.id===citaInicial.alumno);
    if(ficha)await abrir(ficha,citaInicial);
  }
}
function selectorDisciplinaClub(valor="judo"){
  return `<label>Disciplina<select name="practica">${Object.entries({judo:"Judo",ambos:"Judo y defensa personal",defensa:"Defensa personal"}).map(([k,t])=>`<option value="${k}" ${valor===k?"selected":""}>${t}</option>`).join("")}</select></label>`;
}
function formularioFichaSupabase(ficha,profesores,curso){
  return `<form class="club-form" data-guardar-ficha>
    ${curso?`<input type="hidden" name="curso" value="${+curso}">`:""}${curso||ficha?.practica?selectorDisciplinaClub(ficha?.practica):""}
    <label>Nombre<input class="catalog-input" name="nombres" required value="${escapeHTML(ficha?.nombre??"")}"></label>
    <label>Apellidos<input class="catalog-input" name="apellidos_alumno" required value="${escapeHTML(ficha?.apellidos??"")}"></label>
    <label>Fecha de nacimiento<input class="catalog-input" name="fecha_nacimiento" type="date" required value="${escapeHTML(ficha?.nacimiento??"")}"></label>
    ${curso?'<label>DNI opcional<input class="catalog-input" name="dni" placeholder="8 cifras y letra" maxlength="9" pattern="[0-9]{8}[a-zA-Z]"></label>':""}
    <label>Profesor<select name="profesor_asignado"><option value="">Sin asignar</option>${profesores.map(p=>
      `<option value="${escapeHTML(p.usuario)}" ${ficha?.profesor===p.usuario?"selected":""}>${escapeHTML(p.cuentas_club.nombre)}</option>`).join("")}</select></label>
    <label>Programa<select name="programa">${Object.entries(alcancesEstudio).map(([id,titulo])=>
      `<option value="${id}" ${ficha?.alcance===id?"selected":""}>${titulo}</option>`).join("")}</select></label>
    <button class="button button-dark">Guardar ficha</button>
  </form>`;
}
function formularioHistorialSupabase(admin){
  return `${admin?`<details><summary>Registrar grado</summary><form class="club-form" data-guardar-grado>
    <label>Grado<select name="grado">${gradosDocencia.map(g=>`<option>${escapeHTML(g)}</option>`).join("")}</select></label>
    <label>Fecha<input class="catalog-input" type="date" name="fecha" required></label><button class="button button-dark">Guardar grado</button>
    </form></details>`:""}
    ${licenciasClub.formulario(admin)}`;
}
function conectarEnvioClub(form,aviso,operar,actualizar){
  form?.addEventListener("submit",async e=>{
    e.preventDefault();
    const boton=form.querySelector("button");
    boton.disabled=true;
    try {
      const resultado=await operar(Object.fromEntries(new FormData(form)));
      await actualizar(resultado);
    } catch(error){
      aviso.textContent=mensajeClub(error);
    } finally {
      boton.disabled=false;
    }
  });
}
function conectarFichaSupabase(detalle,ficha,actuales,actualizar){
  const aviso=detalle.querySelector("[role=status]");
  conectarEnvioClub(detalle.querySelector("[data-guardar-ficha]"),aviso,async datos=>{
    if(datos.practica){
      const id=resultadoClub(await clienteClub.rpc("mi_judo_ficha_socio",{datos:{...datos,ficha:ficha?.id??null}}));
      return ficha?{...ficha,id}:id;
    }
    resultadoClub(await clienteClub.rpc("mi_judo_guardar_alumno",{...datos,ficha:ficha?.id??null,profesor_asignado:datos.profesor_asignado||null}));
    if(ficha)return {...ficha,nombre:datos.nombres,apellidos:datos.apellidos_alumno,nacimiento:datos.fecha_nacimiento,
      profesor:datos.profesor_asignado||null,alcance:datos.programa};
  },actualizar);
  conectarEnvioClub(detalle.querySelector("[data-programa-ficha]"),aviso,async datos=>{
    resultadoClub(await clienteClub.rpc("mi_judo_cambiar_programa",{ficha:ficha.id,programa:datos.programa}));
    return {...ficha,alcance:datos.programa};
  },actualizar);
  conectarEnvioClub(detalle.querySelector("[data-guardar-grado]"),aviso,async datos=>{
    const tabla=clienteClub.from("grados_aprobados");
    const existe=actuales.grados.some(g=>g.grado===datos.grado);
    resultadoClub(await (existe?tabla.update({fecha:datos.fecha}).eq("alumno",ficha.id).eq("grado",datos.grado).select().single()
      :tabla.insert({...datos,alumno:ficha.id})));
  },actualizar);
  licenciasClub.conectar(detalle,ficha,actuales,actualizar);
}
function busquedaAdmin(lista,etiqueta,selector="li"){
  if(!lista)return;
  const items=[...lista.querySelectorAll(selector)];
  if(!items.length)return;
  const input=document.createElement("input"),n=document.createElement("small");
  input.type="search";input.className="catalog-input";input.placeholder=etiqueta;input.setAttribute("aria-label",etiqueta);
  n.setAttribute("role","status");
  const pag=document.createElement("div");lista.before(input,n,pag);
  function pintar(p){
    const q=normalizar(input.value),visibles=items.filter(item=>normalizar(item.textContent).includes(q));
    items.forEach(item=>item.hidden=true);
    visibles.slice(p*25,p*25+25).forEach(item=>item.hidden=false);
    n.textContent=q?visibles.length+" de "+items.length:"";
    paginasClub(pag,visibles.length,p,25,pintar);
  }
  input.oninput=()=>pintar(0);pintar(0);
}
async function pintarCuentasSupabase(destino){
  const cuentas=resultadoClub(await bloquesClub(()=>clienteClub.from("cuentas_club").select("usuario,nombre,autorizada,roles_club(rol)",{count:"exact"}).order("nombre"),"usuario"));
  const sesion=window.miJudoSesionReal;
  const esSuper=sesion.roles.includes("superadministrador");
  destino.innerHTML=`<section class="catalog-card"><h2>Usuarios y roles</h2><ul class="perfil-historial">${cuentas.map((c,i)=>
    `<li><strong>${escapeHTML(c.nombre)}</strong><span>${escapeHTML(c.roles_club.map(r=>rolesClub[r.rol]).join(" · "))} · ${c.autorizada?"Autorizada":"Pendiente"}</span>
    ${c.usuario!==sesion.cuenta.usuario&&(esSuper||!c.roles_club.some(r=>r.rol==="superadministrador"))?
      `<button class="text-button" type="button" data-cuenta-real="${i}">Editar acceso</button>`:""}</li>`
  ).join("")}</ul><div data-editar-rol></div></section>`;
  busquedaAdmin(destino.querySelector("ul"),"Buscar usuario, rol o estado");
  destino.querySelectorAll("[data-cuenta-real]").forEach(b=>b.addEventListener("click",()=>{
    const c=cuentas[b.dataset.cuentaReal];
    const zona=destino.querySelector("[data-editar-rol]");
    b.closest("li").append(zona);
    zona.innerHTML=`<form class="club-form"><fieldset><legend>${escapeHTML(c.nombre)}</legend>
      ${Object.entries(rolesClub).filter(([rol])=>rol!=="superadministrador"||esSuper).map(([rol,titulo])=>
        `<label><input type="checkbox" name="rol" value="${rol}" ${c.roles_club.some(r=>r.rol===rol)?"checked":""}> ${titulo}</label>`).join("")}
      </fieldset><label><input type="checkbox" name="autorizar" ${c.autorizada?"checked":""}> Autorizar acceso</label>
      <button class="button button-dark">Guardar acceso</button><p role="status"></p></form>`;
    const form=zona.querySelector("form");
    const cancelar=document.createElement("button");
    cancelar.type="button";cancelar.className="text-button";cancelar.textContent="Cancelar";
    cancelar.onclick=()=>{zona.replaceChildren();b.focus();};
    form.append(cancelar);form.scrollIntoView({block:"nearest"});
    conectarEnvioClub(form,zona.querySelector("[role=status]"),async datos=>{
      resultadoClub(await clienteClub.rpc("mi_judo_cambiar_roles",{
        objetivo:c.usuario,roles_nuevos:new FormData(form).getAll("rol"),autorizar:Boolean(datos.autorizar)
      }));
    },()=>pintarCuentasSupabase(destino));
  }));
}

async function pintarSolicitudesSupabase(destino){
  const consulta=()=>clienteClub.from("solicitudes_alumno")
    .select("usuario,correo_acceso,datos,estado,fecha").order("fecha",{ascending:false});
  const [pendientes,revisadas]=await Promise.all([
    consulta().eq("estado","pendiente"),consulta().neq("estado","pendiente").limit(50)
  ]).then(respuestas=>respuestas.map(resultadoClub));
  const solicitudes=[...pendientes,...revisadas];
  const estados={pendiente:"Pendiente de validar",aprobada:"Aprobada",rechazada:"Rechazada"};
  destino.innerHTML=`<section class="catalog-card"><h2>Solicitudes de registro</h2>
    <p>${pendientes.length?textoPendientesClub(pendientes.length,"solicitud pendiente de validar","solicitudes pendientes de validar"):"No hay solicitudes pendientes de validar."}</p>
    ${solicitudes.length?`<ul class="fichas-list">${solicitudes.map((s,i)=>`<li><button type="button" data-revisar-alta="${i}">
      ${escapeHTML(s.datos.nombre+" "+s.datos.apellidos)} <small>${escapeHTML(estados[s.estado]||s.estado)}</small></button></li>`).join("")}</ul>`:
    "<p>Todavía no hay solicitudes.</p>"}</section><div data-detalle-solicitud></div>`;
  const detalle=destino.querySelector("[data-detalle-solicitud]");
  if(revisadas.length){
    const archivo=document.createElement("details");
    archivo.innerHTML=`<summary>Últimas solicitudes resueltas · ${revisadas.length}</summary><ul class="fichas-list"></ul>`;
    const lista=destino.querySelector("ul");
    lista.after(archivo);
    archivo.querySelector("ul").append(...Array.from(lista.children).slice(pendientes.length));
    if(!pendientes.length)lista.remove();
  }
  const etiquetas={
    nombre:"Nombre",apellidos:"Apellidos",nacimiento:"Fecha de nacimiento",tipo_documento:"Tipo de documento",
    documento:"Número de documento",telefono:"Teléfono",correo_contacto:"Correo de contacto",grado:"Grado declarado",
    fecha_grado:"Fecha declarada",historial_grados:"Historial declarado",temporadas:"Temporadas declaradas",
    profesor:"Profesor indicado",responsable:"Persona responsable",relacion:"Relación",
    telefono_responsable:"Teléfono de la persona responsable",correo_responsable:"Correo de la persona responsable"
  };
  destino.querySelectorAll("[data-revisar-alta]").forEach(b=>b.addEventListener("click",()=>{
    const s=solicitudes[b.dataset.revisarAlta];
    detalle.innerHTML=`<section class="catalog-card"><h3>Revisar solicitud</h3>
      ${listaDatosPerfil([["Correo de acceso",s.correo_acceso],...Object.entries(etiquetas)
        .filter(([id])=>s.datos[id]).map(([id,titulo])=>[titulo,s.datos[id]])])}
      ${s.estado==="pendiente"?`<form class="club-form">
        <p>La ficha se creará al aprobar. El grado y las temporadas declarados se pueden comprobar y registrar desde Alumnos.</p>
        <label>Programa de estudio<select name="programa">${Object.entries(alcancesEstudio).map(([id,titulo])=>`<option value="${id}">${titulo}</option>`).join("")}</select></label>
        <label>Decisión<select name="decision" required><option value="">Selecciona una decisión</option>
          <option value="aprobar">Aprobar y crear ficha</option><option value="rechazar">Rechazar solicitud</option></select></label>
        <button class="button button-dark">Guardar decisión</button><p role="status"></p></form>`:""}</section>`;
    b.closest("li").append(detalle);
    const cerrar=document.createElement("button");
    cerrar.className="text-button";cerrar.textContent="Cerrar ficha";
    cerrar.onclick=()=>{detalle.replaceChildren();b.focus();};
    detalle.prepend(cerrar);cerrar.focus();
    const form=detalle.querySelector("form");
    conectarEnvioClub(form,detalle.querySelector("[role=status]"),async datos=>{
      resultadoClub(await clienteClub.rpc("mi_judo_revisar_alta",{
        objetivo:s.usuario,aprobar:datos.decision==="aprobar",programa:datos.programa
      }));
    },async()=>{
      await actualizarPendientesClub();
      await pintarSolicitudesSupabase(destino);
    });
  }));
}

async function pintarVinculosSupabase(destino,seleccion=""){
  const [alumnos,cuentas,vinculos,familiares]=await Promise.all([
    bloquesClub(()=>clienteClub.from("alumnos_club").select("id,nombre,apellidos",{count:"exact"}).order("apellidos"),"id"),
    bloquesClub(()=>clienteClub.from("cuentas_club").select("usuario,nombre,autorizada,roles_club(rol)",{count:"exact"}).order("nombre"),"usuario"),
    clienteClub.from("vinculos_familiares").select("familiar,alumno"),clienteClub.rpc("mi_judo_familias_activas")
  ]).then(respuestas=>respuestas.map(resultadoClub));

  const nombreAlumno=id=>alumnos.find(a=>a.id===id);
  destino.innerHTML=`<section class="catalog-card"><h2>Vínculos familiares</h2>
    <p>Selecciona una cuenta con el rol Familiar y el alumno que podrá consultar.</p>
    <details><summary>Autorizar una cuenta familiar nueva</summary>
      <p>La persona debe haber creado su acceso y confirmado su correo.</p>
      <form class="club-form" data-autorizar-familiar>
        <label>Nombre y apellidos<input class="catalog-input" name="nombre_familiar" maxlength="160" required></label>
        <label>Correo de acceso<input class="catalog-input" type="email" name="correo" required></label>
        <button class="button button-dark">Autorizar familiar</button>
      </form></details>
    ${familiares.length&&alumnos.length?`<form class="club-form" data-nuevo-vinculo>
      <label>Cuenta familiar<select name="familiar" required><option value="">Elige un familiar</option>${familiares.map(f=>`<option value="${escapeHTML(f.usuario)}">${escapeHTML(f.nombre+" · "+f.correo+" "+(f.telefono||""))}</option>`).join("")}</select></label>
      <label>Alumno<select name="alumno" required><option value="">Elige un alumno</option>${alumnos.map(a=>`<option value="${escapeHTML(a.id)}">${escapeHTML(a.nombre+" "+a.apellidos)}</option>`).join("")}</select></label>
      <button class="button button-dark">Vincular</button></form>`:"<p>Necesitas al menos una cuenta familiar autorizada y una ficha de alumno. Puedes asignar el rol Familiar en Usuarios y roles.</p>"}
    <p role="status"></p><h3>Vínculos activos</h3>
    ${vinculos.length?`<ul class="perfil-historial">${vinculos.map((v,i)=>{const a=nombreAlumno(v.alumno);return `<li>
      <strong>${escapeHTML(cuentas.find(c=>c.usuario===v.familiar)?.nombre||"Familiar")}</strong>
      <span>${escapeHTML(a?a.nombre+" "+a.apellidos:"Alumno")}</span>
      <button class="text-button" type="button" data-quitar-vinculo="${i}">Desvincular</button></li>`;}).join("")}</ul>`:"<p>Todavía no hay vínculos.</p>"}</section>`;
  const aviso=destino.querySelector("[role=status]");
  busquedaAdmin(destino.querySelector("ul"),"Buscar familiar o alumno");
  const alumno=destino.querySelector("[data-nuevo-vinculo] [name=alumno]");
  if(alumno&&seleccion)alumno.value=seleccion;
  const guardar=async (v,vincular)=>{
    resultadoClub(await clienteClub.rpc("mi_judo_vincular_familiar",{
      ficha:v.alumno,cuenta_familiar:v.familiar,vincular
    }));
  };
  conectarEnvioClub(destino.querySelector("[data-autorizar-familiar]"),aviso,async datos=>{
    resultadoClub(await clienteClub.rpc("mi_judo_autorizar_familiar",datos));
  },()=>pintarVinculosSupabase(destino,seleccion));
  conectarEnvioClub(destino.querySelector("[data-nuevo-vinculo]"),aviso,v=>{
    if(vinculos.some(x=>x.alumno===v.alumno&&x.familiar===v.familiar))throw Error("Este vínculo ya existe.");
    const a=nombreAlumno(v.alumno);
    if(!confirm("¿Dar acceso a "+familiares.find(x=>x.usuario===v.familiar).nombre+" a la ficha de "+a.nombre+" "+a.apellidos+"?"))throw Error("Vinculación cancelada.");
    return guardar(v,true);
  },()=>pintarVinculosSupabase(destino,seleccion));
  destino.querySelectorAll("[data-quitar-vinculo]").forEach(b=>b.addEventListener("click",async()=>{
    const v=vinculos[b.dataset.quitarVinculo],a=nombreAlumno(v.alumno);
    if(!confirm("¿Retirar el acceso de "+(cuentas.find(c=>c.usuario===v.familiar)?.nombre||"este familiar")+" a la ficha de "+(a?a.nombre+" "+a.apellidos:"este alumno")+"?"))return;
    b.disabled=true;
    try {
      await guardar(vinculos[b.dataset.quitarVinculo],false);
      await pintarVinculosSupabase(destino,seleccion);
    } catch(error){
      aviso.textContent=mensajeClub(error);
      b.disabled=false;
    }
  }));
}
function iniciarContenidosSupabase(destino){
  destino.innerHTML=`<section class="catalog-card"><h2>Contenidos del club</h2>
    <p>Los cambios publicados estarán disponibles para los miembros en la próxima apertura o recarga de Mi Judo.</p>
    <div class="ficha-controls"><button type="button" class="button button-dark" data-editar-catalogo-real="tecnicas">Editar técnicas</button>
    <button type="button" class="button button-dark" data-editar-catalogo-real="conceptos">Editar Kihon</button></div></section>
    <details class="sc-box"><summary>Filosofía</summary>${panelFilosofiaClub()}</details><details class="sc-box"><summary>Citas de inicio</summary>${panelCitasClub()}</details><p id="aviso-gestion" role="status"></p>`;
  destino.querySelectorAll("[data-editar-catalogo-real]").forEach(b=>b.addEventListener("click",()=>{
    edicionClubActiva=true;
    mostrar(b.dataset.editarCatalogoReal);
  }));
  const aviso=document.getElementById("aviso-gestion");
  iniciarFilosofiaClub(aviso);
  iniciarGestorCitas(aviso);
}

function formularioProgramaSupabase(ficha){
  if(!ficha)return "";
  return `<form class="club-form" data-programa-ficha><label>Programa de estudio<select name="programa">
    ${Object.entries(alcancesEstudio).map(([id,titulo])=>`<option value="${id}" ${ficha.alcance===id?"selected":""}>${titulo}</option>`).join("")}
    </select></label><button class="button button-dark">Guardar programa</button></form>`;
}
async function listarProfesoresSupabase(){
  return resultadoClub(await clienteClub.from("roles_club")
    .select("usuario,cuentas_club!inner(nombre,autorizada)").eq("rol","profesor").eq("cuentas_club.autorizada",true));
}
async function pintarProfesoresSupabase(destino,actual="",mensaje=""){
 const [profesores,alumnos]=await Promise.all([
  listarProfesoresSupabase(),
  bloquesClub(()=>clienteClub.from("alumnos_club").select("id,nombre,apellidos,profesor",{count:"exact"}).order("apellidos"),"id").then(resultadoClub)
 ]);
 const esc=escapeHTML, nombre=a=>a.nombre+" "+a.apellidos;
 const disponibles=alumnos.filter(a=>!a.profesor);
 const $=q=>destino.querySelector(q);
 function directorio(){
  destino.innerHTML=`<section class="catalog-card"><h2>Profesores</h2>
  <p>${disponibles.length} sin profesor. Abre una ficha para asignar o retirar alumnos.</p>
  <input class="catalog-input" type="search" data-directorio aria-label="Buscar profesor" placeholder="Buscar profesor">
  ${profesores.map((p,i)=>`<button class="fila31" data-prof="${i}"><strong>${esc(p.cuentas_club.nombre)}</strong>${alumnos.filter(a=>a.profesor===p.usuario).length} alumnos · Gestionar →</button>`).join("")||"<p>Autoriza primero un profesor en Usuarios y roles.</p>"}
  <details><summary>Ver alumnos sin profesor</summary>${disponibles.map(a=>`<p>${esc(nombre(a))}</p>`).join("")||"Ninguno"}</details></section>`;
  destino.querySelectorAll("[data-prof]").forEach(b=>b.onclick=()=>ficha(profesores[b.dataset.prof]));
  $("[data-directorio]").oninput=e=>destino.querySelectorAll("[data-prof]").forEach(b=>b.hidden=!normalizar(b.textContent).includes(normalizar(e.target.value)));
 }
 function ficha(p){
  const candidatos=alumnos.filter(a=>!a.profesor||a.profesor===p.usuario);
  destino.innerHTML=`<section class="catalog-card"><button class="text-button" data-dir>← Profesores</button>
   <h2>${esc(p.cuentas_club.nombre)}</h2>
   <p>Marca para asignar y desmarca para retirar. Los alumnos de otros profesores se cambian desde Socios.</p>
   <input type="search" class="catalog-input" data-buscar-asignacion aria-label="Buscar alumno" placeholder="Buscar por nombre o apellidos">
   <nav class="sc-tabs"><button data-ver="todos">Todos</button><button data-ver="mios">Asignados</button><button data-ver="libres">Sin profesor</button></nav>
   <form><div class="acciones314"><span data-total></span><button class="button button-dark" disabled>Guardar cambios</button></div>
   <p role="status">${esc(mensaje)}</p>
   ${candidatos.map((a,i)=>`<label class="marca312" data-asignar="${i}"><input type="checkbox" ${a.profesor?"checked":""}>${esc(nombre(a))}</label>`).join("")}<p data-vacio hidden>Sin coincidencias.</p></form></section>`;
  mensaje="";
  $("[data-dir]").onclick=directorio;
  let filtro="todos";
  const filas=[...destino.querySelectorAll("[data-asignar]")],form=$("form");
  const elegida=i=>filas[i].firstChild.checked;
  const cambios=()=>candidatos.filter((a,i)=>!!a.profesor!==elegida(i));
  function actualizar(){
   const q=normalizar($("[data-buscar-asignacion]").value);
   filas.forEach((f,i)=>f.hidden=!normalizar(f.textContent).includes(q)||(filtro==="mios"&&!candidatos[i].profesor)||(filtro==="libres"&&!!candidatos[i].profesor));
   $("[data-vacio]").hidden=filas.some(f=>!f.hidden);
   const n=cambios().length;
   $("[data-total]").textContent=filas.filter((_,i)=>elegida(i)).length+" asignados · "+n+" cambios";
   $("form button").disabled=!n;
   if(!n)delete form.dataset.editando;
   destino.querySelectorAll("[data-ver]").forEach(b=>b.setAttribute("aria-pressed",String(filtro===b.dataset.ver)));
  }
  destino.querySelectorAll("[data-ver]").forEach(b=>b.onclick=()=>{filtro=b.dataset.ver;actualizar();});
  form.onchange=actualizar;$("[data-buscar-asignacion]").oninput=actualizar;actualizar();
  form.onsubmit=async ev=>{
   ev.preventDefault();const seleccion=cambios();
   if(!seleccion.length||!confirm(p.cuentas_club.nombre+"\n"+seleccion.map(a=>(a.profesor?"Retirar · ":"Asignar · ")+nombre(a)).join("\n")+"\n¿Guardar cambios?"))return;
   destino.inert=true;
   try{
    const n=resultadoClub(await clienteClub.rpc("mi_judo_equipo",{docente:p.usuario,altas:seleccion.filter(a=>!a.profesor).map(a=>a.id),bajas:seleccion.filter(a=>a.profesor).map(a=>a.id)}));
    delete form.dataset.editando;
    await pintarProfesoresSupabase(destino,p.usuario,n+" cambios guardados.");
   }catch(error){$("[role=status]").textContent=mensajeClub(error);}finally{destino.inert=false;}
  };
 }
 const elegido=profesores.find(p=>p.usuario===actual);
 if(elegido)ficha(elegido);else directorio();
}

async function pintarInvitacionesSupabase(destino){
  const [invitaciones,alumnos]=await Promise.all([
    bloquesClub(()=>clienteClub.from("invitaciones_club").select("id,correo,nombre,rol,estado,creada,vence_en",{count:"exact"}).order("creada",{ascending:false}),"id").then(resultadoClub),
    bloquesClub(()=>clienteClub.from("alumnos_club").select("id,usuario,nombre,apellidos",{count:"exact"}).order("apellidos"),"id").then(resultadoClub)
  ]);
  const estados={enviando:"Enviando",enviada:"Pendiente de aceptación",fallida:"Envío fallido",aceptada:"Aceptada",cancelada:"Cancelada",caducada:"Caducada"};
  destino.innerHTML=`<section class="catalog-card"><h2>Invitaciones</h2>
    <form class="club-form" data-invitar-club>
      <label>Nombre y apellidos<input class="catalog-input" name="nombre" maxlength="160" required></label>
      <label>Correo de acceso<input class="catalog-input" type="email" name="correo" maxlength="254" required></label>
      <label>Rol<select name="rol"><option value="alumno">Alumno</option><option value="familiar">Familiar</option><option value="profesor">Profesor</option></select></label>
      <label data-elegir-ficha>Ficha vinculada<select name="ficha"></select></label>
      <button class="button button-dark">Enviar invitación</button>
    </form><p role="status"></p><h3>Invitaciones enviadas</h3>
    ${invitaciones.length?`<ul class="perfil-historial">${invitaciones.map((i,n)=>`<li><strong>${escapeHTML(i.nombre)}</strong>
      <span>${escapeHTML(i.correo)} · ${escapeHTML(rolesClub[i.rol])} · ${escapeHTML(estados[i.estado==="enviada"&&Date.parse(i.vence_en)<=Date.now()?"caducada":i.estado]||i.estado)}</span>
      ${i.estado==="enviada"?`<button class="text-button" type="button" data-cancelar-invitacion="${n}">Cancelar invitación</button>`:""}</li>`).join("")}</ul>`:"<p>No hay invitaciones registradas.</p>"}</section>`;
  busquedaAdmin(destino.querySelector("ul"),"Buscar por nombre, correo o estado");
  const form=destino.querySelector("[data-invitar-club]");
  const {rol,ficha}=form.elements;
  function actualizarFichas(){
    destino.querySelector("[data-elegir-ficha]").hidden=rol.value==="profesor";
    ficha.required=rol.value==="alumno";
    ficha.disabled=rol.value==="profesor";
    ficha.replaceChildren(new Option(rol.value==="alumno"?"Elige la ficha":"Vincular más adelante",""),
      ...alumnos.filter(a=>rol.value!=="alumno"||!a.usuario).map(a=>new Option(a.nombre+" "+a.apellidos,a.id)));
  }
  rol.addEventListener("change",actualizarFichas);
  actualizarFichas();
  const aviso=destino.querySelector("[role=status]");
  conectarEnvioClub(form,aviso,async datos=>{
    const respuesta=await clienteClub.functions.invoke("invitar-club",{body:{...datos,ficha:datos.ficha||null}});
    if(respuesta.error){
      let mensaje;
      try { mensaje=(await respuesta.error.context?.json())?.mensaje; } catch {}
      throw Error(mensaje||"No se pudo enviar la invitación. Comprueba el despliegue de la función y la configuración de correo.");
    }
  },()=>pintarInvitacionesSupabase(destino));
  destino.querySelectorAll("[data-cancelar-invitacion]").forEach(b=>b.addEventListener("click",async()=>{
    if(!confirm("¿Cancelar la invitación de "+invitaciones[b.dataset.cancelarInvitacion].nombre+"?"))return;
    b.disabled=true;
    try {
      resultadoClub(await clienteClub.rpc("mi_judo_cancelar_invitacion",{invitacion:invitaciones[b.dataset.cancelarInvitacion].id}));
      await pintarInvitacionesSupabase(destino);
    } catch(error){
      aviso.textContent=mensajeClub(error);
      b.disabled=false;
    }
  }));
}
const nombresAreasHistorial={
  alumnos_club:"Ficha de alumno",cuentas_club:"Cuenta del club",roles_club:"Rol",documentos_alumno:"Documento",
  contactos_alumno:"Contacto",responsables_alumno:"Persona responsable",grados_aprobados:"Grado aprobado",
  temporadas_federadas:"Temporada federada",vinculos_familiares:"Vínculo familiar",contenidos_club:"Contenido",
  solicitudes_alumno:"Solicitud de registro",invitaciones_club:"Invitación"
};
async function pintarHistorialSupabase(destino){
  const cuentas=resultadoClub(await bloquesClub(()=>clienteClub.from("cuentas_club").select("usuario,nombre",{count:"exact"}).order("nombre"),"usuario"));
  const autores=new Map(cuentas.map(c=>[c.usuario,c.nombre]));
  destino.innerHTML=`<section class="catalog-card"><h2>Historial de cambios</h2>
    <form class="club-form" data-filtro-historial>
    <label>Área<select name="seccion"><option value="">Todas</option>
      ${Object.entries(nombresAreasHistorial).map(([id,titulo])=>`<option value="${id}">${titulo}</option>`).join("")}
    </select></label><label>Responsable<select name="responsable"><option value="">Todas las cuentas</option>
    ${cuentas.map(c=>`<option value="${escapeHTML(c.usuario)}">${escapeHTML(c.nombre)}</option>`).join("")}</select></label>
    <div class="par31"><label>Desde<input name="desde" type="date"></label><label>Hasta<input name="hasta" type="date"></label></div>
    <small>Ambas fechas incluidas · hora peninsular española</small>
    <div><button class="button button-dark">Consultar</button><button type="reset" class="text-button">Limpiar</button></div></form>
    <div data-paginas></div><div data-listado-historial></div></section>`;
  const f=destino.querySelector("form"),lista=destino.querySelector("[data-listado-historial]"),nav=destino.querySelector("[data-paginas]");
  const filtroAnexos={INSERT:"Alta",UPDATE:"Modificación",DELETE:"Baja"};
  let turno=0;
  async function pintar(pagina=0){
    const n=++turno,params=Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,v||null]));
    nav.replaceChildren();lista.textContent="Consultando…";
    try{
    const {filas:filtradas,mas}=resultadoClub(await clienteClub.rpc("mi_judo_historial_pagina",{...params,pagina}));
    if(n!==turno)return;
    paginasClub(nav,0,pagina,25,pintar,mas);
    lista.innerHTML=filtradas.length?`<ol class="perfil-historial">
      ${filtradas.map(f=>`<li><strong>${escapeHTML(nombresAreasHistorial[f.area]||f.area)}</strong>
        <span>${escapeHTML(filtroAnexos[f.operacion]||f.operacion)} · ${escapeHTML(f.autor?autores.get(f.autor)||"Cuenta del club":"Sistema")} · ${escapeHTML(new Date(f.fecha).toLocaleString("es-ES",{timeZone:"Europe/Madrid"}))}</span>
        <details><summary>Ver qué cambió</summary><dl><dt>Antes</dt><dd>${escapeHTML(f.antes===null?"—":JSON.stringify(f.antes,null,2))}</dd>
        <dt>Después</dt><dd>${escapeHTML(f.despues===null?"—":JSON.stringify(f.despues,null,2))}</dd></dl></details></li>`).join("")}
    </ol>`:"<p>Sin cambios para estos filtros.</p>";
    }catch(error){if(n===turno)lista.textContent=mensajeClub(error);}
  }
  f.onsubmit=e=>{e.preventDefault();pintar();};
  f.onreset=()=>setTimeout(()=>pintar(),0);
  f.oninput=()=>{turno++;nav.replaceChildren();lista.textContent="Pulsa Consultar para aplicar los filtros.";};
  await pintar();
}
