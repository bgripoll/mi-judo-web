"use strict";

const rolesGestionDisponibles = sesionClub()?.roles.includes("superadministrador")
  ? ["administrador","superadministrador"] : ["administrador"];
let modoGestion = window.miJudoSesionReal?.roles.includes("superadministrador")?"superadministrador":rolesGestionDisponibles.at(-1);
const puedeEditarContenidoClub=()=>window.miJudoSesionReal?puedeAdministrarSupabase():puedeGestionarClub();
function puedeGestionarCuenta(cuenta){
  return modoGestion==="superadministrador" || !cuenta.roles.includes("superadministrador");
}
function guardarCuentaClub(id, roles, autorizada){
  const cuentas=cuentasClub();
  const cuenta=cuentas.find(item=>item.id===id);
  if(!tieneRolClub(modoGestion) || !cuenta || !puedeGestionarCuenta(cuenta) || !roles.length ||
     roles.some(rol=>!Object.hasOwn(rolesClub,rol)) ||
     (modoGestion!=="superadministrador" && roles.includes("superadministrador"))){
    throw Error("Esta asignación de roles no está disponible en este modo.");
  }
  const actualizadas=cuentas.map(item=>item.id===id?{...item,roles,autorizada}:item);
  if(!actualizadas.some(item=>item.autorizada&&item.roles.includes("superadministrador"))){
    throw Error("Debe quedar al menos un superadministrador autorizado.");
  }
  localStorage.setItem(claveCuentasClub,JSON.stringify(actualizadas));
  registrarActividadClub("Accesos",cuenta.nombre,{roles:cuenta.roles,autorizada:cuenta.autorizada},{roles,autorizada});
}
function opcionesEditorClub(){
  return bibliotecaFilosofia.flatMap((bloque,i)=>bloque.lecturas.flatMap(([nombre,texto,parrafos],j)=>[
    {id:i+":"+j,nombre:nombre+" · Síntesis",texto},
    {id:i+":"+j+":lectura",nombre:nombre+" · Lectura",texto:parrafos.join("\n\n")}
  ]));
}
function panelCuentasClub(soloSuper=false){
  const cuentasVisibles=cuentasClub().filter(cuenta=>!soloSuper||cuenta.roles.includes("superadministrador"));
  return `  <section class="catalog-card">
    <h2>Cuentas del club</h2>
    <p>Selecciona una cuenta para autorizar su acceso y asignarle uno o varios roles.</p>
    <form id="form-cuenta-club" class="club-form">
      <label>Cuenta<select name="cuenta">${cuentasVisibles.map(cuenta=>
        `<option value="${escapeHTML(cuenta.id)}">${escapeHTML(cuenta.nombre)}${puedeGestionarCuenta(cuenta)?"":" · protegida"}</option>`
      ).join("")}</select></label>
      <fieldset><legend>Roles</legend>${Object.entries(rolesClub).map(([id,rol])=>
        `<label><input type="checkbox" name="rol" value="${id}"> ${rol}</label>`
      ).join("")}</fieldset>
      <label><input type="checkbox" name="autorizada"> Acceso autorizado</label>
      <button type="submit" class="button button-dark">Guardar cuenta</button>
    </form>
  </section>
`;
}
function panelFilosofiaClub(){
  return `  <section class="catalog-card">
    <h2>Editar Filosofía</h2>
    <form id="form-contenido-club" class="club-form">
      <input type="hidden" name="tipo" value="filosofia">
      <label>Lectura<select name="entrada"></select></label>
      <label>Texto visible<textarea name="texto" class="catalog-input" rows="8" maxlength="18000" required></textarea></label>
      <div class="ficha-controls"><button type="submit" class="button button-dark">Guardar contenido</button>
      <button type="button" class="button button-outline" data-restaurar-texto>Restaurar original</button></div>
    </form>
  </section>
`;
}
function panelCitasClub(){
  return `  <section class="catalog-card">
    <h2>Citas de inicio</h2>
    <button class="button button-dark" type="button" id="nueva-cita-club">Nueva cita</button>
    <ul class="fichas-list" id="lista-citas-club"></ul>
    <form class="club-form" id="form-cita-club" hidden>
      <label>Cita<textarea class="catalog-input" name="texto" rows="3" maxlength="1600" required></textarea></label>
      <label>Autor<input class="catalog-input" name="autor" maxlength="120" required></label>
      <label>Enlace a la fuente (opcional)<input class="catalog-input" type="url" name="fuente" maxlength="500"></label>
      <label><input type="checkbox" name="activa"> Mostrar en el carrusel</label>
      <div class="ficha-controls"><button class="button button-dark" type="submit">Guardar cita</button>
      <button class="button button-outline" type="button" data-cancelar-cita>Cancelar</button></div>
    </form>
  </section>
`;
}
function iniciarCuentasClub(aviso){
  const cuentaForm=document.getElementById("form-cuenta-club");
  const roles=[...cuentaForm.querySelectorAll("[name=rol]")];
  const datosCuenta=()=>cuentasClub().find(cuenta=>cuenta.id===cuentaForm.elements.cuenta.value);
  const pintarCuenta=()=>{
    const cuenta=datosCuenta();
    const editable=puedeGestionarCuenta(cuenta);
    roles.forEach(campo=>{
      campo.checked=cuenta.roles.includes(campo.value);
      campo.disabled=!editable||(campo.value==="superadministrador"&&modoGestion!=="superadministrador");
    });
    cuentaForm.elements.autorizada.checked=cuenta.autorizada;
    cuentaForm.elements.autorizada.disabled=!editable;
    cuentaForm.querySelector("button").disabled=!editable;
  };
  cuentaForm.elements.cuenta.addEventListener("change",pintarCuenta);
  cuentaForm.addEventListener("submit",evento=>{
    evento.preventDefault();
    try {
      guardarCuentaClub(datosCuenta().id,roles.filter(campo=>campo.checked).map(campo=>campo.value),cuentaForm.elements.autorizada.checked);
      aviso.textContent="Cuenta de ejemplo actualizada.";
    } catch(error) {
      aviso.textContent=error.message;
    }
  });
  pintarCuenta();
}
function iniciarFilosofiaClub(aviso){
  const contenidoForm=document.getElementById("form-contenido-club");
  const {tipo,entrada,texto}=contenidoForm.elements;
  let opciones=[];
  let revision;
  const pintarTexto=()=>{
    const seleccion=opciones.find(item=>item.id===entrada.value);
    texto.value=leerContenidoClub(tipo.value,entrada.value)??seleccion.texto;
    revision=window.miJudoSesionReal?revisionContenido(tipo.value,entrada.value):undefined;
  };
  const pintarEntradas=()=>{
    opciones=opcionesEditorClub();
    entrada.replaceChildren(...opciones.map(item=>new Option(item.nombre,item.id)));
    pintarTexto();
  };
  const aplicar=async valor=>{
    try {
      const anterior=leerContenidoClub(tipo.value,entrada.value);
      await guardarContenidoClub(tipo.value,entrada.value,valor,revision);
      if(!window.miJudoSesionReal)registrarActividadClub("Contenidos","Filosofía: "+entrada.selectedOptions[0].textContent,anterior,valor);
      pintarTexto();
      aviso.textContent=valor===null?"Texto original restaurado.":"Cambio guardado. Ya puedes consultarlo en Mi estudio.";
    } catch(error) {
      aviso.textContent=error.message||"El navegador no ha podido guardar el cambio.";
    }
  };
  entrada.addEventListener("change",pintarTexto);
  contenidoForm.addEventListener("submit",evento=>{
    evento.preventDefault();
    if(texto.value.trim())aplicar(texto.value.trim());
    else aviso.textContent="Escribe el texto que quieres mostrar.";
  });
  contenidoForm.querySelector("[data-restaurar-texto]").addEventListener("click",()=>aplicar(null));
  pintarEntradas();
}

let edicionClubActiva = false;
function lapizFichaClub(indice){
  return edicionClubActiva&&puedeEditarContenidoClub()
    ? `<button type="button" class="tai-volver club-lapiz" data-editar-ficha="${indice}" aria-label="Editar ficha" title="Editar ficha">✎</button>` : "";
}
function camposFichaClub(item){
  if(item.category){
    const ficha=fichaTecnica(item);
    const manual=textoManualTecnica(item);
    return [
      ["traduccion","Traducción",cambiosFichaClub("tecnicas",claveTecnica(item.name)).traduccion??manual?.[1]??ficha.traduccion],
      ["facil","Explicación breve",ficha.facil],
      ["concepto","Concepto y principios",ficha.concepto],
      ["ejecucion","Ejecución técnica",ficha.ejecucion??manual?.[2]],
      ["claves","Puntos clave (uno por línea)",ficha.claves.join("\n")],
      ["video","ID de vídeo de YouTube",ficha.video]
    ];
  }
  const ficha=fichaKihonRepaso(item);
  if(item.id==="ukemis"){
    const cambios=cambiosFichaClub("conceptos","ukemis");
    return [
      ["facil","Explicación breve",cambios.facil??introduccionUkemis],
      ["oral","Para el examen",cambios.oral??teoriaUkemis],
      ["video","ID de vídeo de YouTube",cambios.video??(ficha.video||item.video)],
      ...caidas.map(([id,nombre,,detalle])=>["caida-"+id,"Descripción · "+nombre,cambios["caida-"+id]??detalle])
    ];
  }
  return [
    ["traduccion","Significado",ficha.traduccion],
    ["facil","Explicación breve",ficha.facil],
    ["oral","Para el examen",ficha.oral],
    ["detalle","En qué fijarte",ficha.detalle],
    ["pregunta","Pregunta de repaso",ficha.pregunta],
    ["respuesta","Respuesta de repaso",ficha.respuesta],
    ["video","ID de vídeo de YouTube",ficha.video??item.video],
    ...(item.items||[]).flatMap((parte,i)=>[
      ["titulo"+i,"Título del apartado "+(i+1),ficha["titulo"+i]??parte.title],
      ["texto"+i,"Texto del apartado "+(i+1),ficha["texto"+i]??parte.text]
    ])
  ];
}
function editarFichaClub(indice){
  if(!edicionClubActiva||!puedeEditarContenidoClub()||!registros[indice])return;
  const {item:entrada}=registros[indice];
  const tecnica=Boolean(entrada.category);
  const item=(tecnica?gradosTecnica(entrada):gradosKihon(entrada))[0].item;
  const tipo=tecnica?"tecnicas":"conceptos";
  const id=tecnica?claveTecnica(item.name):claveFundamento(item.name);
  const campos=camposFichaClub(item);
  dialogo.innerHTML=`<header class="tai-cabecera"><button class="tai-volver" type="button" data-cancelar-ficha>← Volver a la ficha</button>
    <h2 id="ficha-titulo">Editar · ${escapeHTML(tecnica?nombreTecnica(item):nombreKihon(item))}</h2></header>
    <form class="tai-contenido club-form">
    ${campos.map(([clave,etiqueta,valor])=>`<label>${escapeHTML(etiqueta)}
      <textarea class="catalog-input" name="${clave}" rows="${clave==="video"?1:3}" maxlength="5000">${escapeHTML(valor??"")}</textarea>
    </label>`).join("")}
    <div class="ficha-controls"><button class="button button-dark" type="submit">Guardar ficha</button>
    <button class="button button-outline" type="button" data-original-ficha>Restaurar original</button></div>
    <p role="status"></p></form>`;
  const formulario=dialogo.querySelector("form");
  const aviso=formulario.querySelector("[role=status]");
  const revision=window.miJudoSesionReal?revisionContenido(tipo,id):undefined;
  const guardar=async valor=>{
    try {
      const anterior=cambiosFichaClub(tipo,id);
      await guardarContenidoClub(tipo,id,valor,revision);
      if(!window.miJudoSesionReal)registrarActividadClub("Contenidos",item.name,anterior,valor);
      abrirFicha(indice);
    } catch(error) {
      aviso.textContent=error.message||"El navegador no ha podido guardar la ficha.";
    }
  };
  formulario.addEventListener("submit",evento=>{
    evento.preventDefault();
    const datos=new FormData(formulario);
    const cambios=Object.fromEntries(campos.map(([clave])=>[clave,String(datos.get(clave)).trim()]));
    if(!cambios.facil || cambios.video&&!/^[\w-]{11}$/.test(cambios.video)){
      aviso.textContent="Escribe una explicación breve y, si añades un vídeo, introduce su ID de YouTube de 11 caracteres.";
      return;
    }
    guardar(cambios);
  });
  formulario.querySelector("[data-original-ficha]").addEventListener("click",()=>guardar(null));
  dialogo.querySelector("[data-cancelar-ficha]").addEventListener("click",()=>abrirFicha(indice));
  dialogo.scrollTop=0;
  formulario.querySelector("textarea").focus();
}
function iniciarGestorCitas(aviso){
  const lista=document.getElementById("lista-citas-club");
  const formulario=document.getElementById("form-cita-club");
  const {texto,autor,fuente,activa}=formulario.elements;
  let idCita=null;
  let revision;
  function abrir(cita){
    idCita=cita?.id??null;
    revision=window.miJudoSesionReal?revisionContenido("citas","lista"):undefined;
    texto.value=cita?.texto??"";
    autor.value=cita?.autor??"";
    fuente.value=cita?.fuente??"";
    activa.checked=cita?.activa??true;
    formulario.hidden=false;
    texto.focus();
  }
  function pintar(){
    lista.replaceChildren(...citasDelClub().map(cita=>{
      const fila=document.createElement("li");
      const boton=document.createElement("button");
      boton.type="button";
      boton.textContent=cita.autor+" · "+cita.texto+(cita.activa?"":" · Oculta");
      boton.addEventListener("click",()=>abrir(cita));
      fila.append(boton);
      return fila;
    }));
  }
  document.getElementById("nueva-cita-club").addEventListener("click",()=>abrir(null));
  formulario.addEventListener("submit",async evento=>{
    evento.preventDefault();
    const enlace=urlCitaClub(fuente.value.trim());
    if(!texto.value.trim()||!autor.value.trim()||(fuente.value.trim()&&!enlace)){
      aviso.textContent="Indica el texto, el autor y, si adjuntas una fuente, una URL HTTPS.";
      return;
    }
    try {
      const citas=citasDelClub();
      const cita={id:idCita??"club-"+Date.now(),texto:texto.value.trim(),autor:autor.value.trim(),fuente:enlace,activa:activa.checked};
      const actualizadas=idCita?citas.map(item=>item.id===idCita?cita:item):[...citas,cita];
      if(window.miJudoSesionReal)await publicarContenidoCompartido("citas","lista",actualizadas,revision);
      else localStorage.setItem("mi-judo-citas-demo-v1",JSON.stringify(actualizadas));
      if(!window.miJudoSesionReal)registrarActividadClub("Contenidos","Cita · "+cita.autor,citas.find(item=>item.id===idCita)||null,cita);
      formulario.hidden=true;
      pintar();
      document.getElementById("nueva-cita-club").focus();
      aviso.textContent="Cita guardada.";
    } catch(error) {
      aviso.textContent=error.message||"El navegador no ha podido guardar la cita.";
    }
  });
  formulario.querySelector("[data-cancelar-cita]").addEventListener("click",()=>{
    formulario.hidden=true;
    document.getElementById("nueva-cita-club").focus();
  });
  pintar();
}
