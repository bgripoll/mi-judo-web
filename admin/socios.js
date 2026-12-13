"use strict";

async function sociosClub(panel,inicio,cargar,estado){
  const [filas,profesores,cuentas,cal,directorio]=await Promise.all([
    bloquesClub(()=>clienteClub.from("alumnos_club").select("id,nombre,apellidos,nacimiento,profesor,alcance,usuario,grados_aprobados(grado),temporadas_federadas(temporada,estado,licencia,modalidad),vinculos_familiares(familiar)",{count:"exact"}).order("apellidos"),"id"),
    listarProfesoresSupabase(),
    bloquesClub(()=>clienteClub.from("cuentas_club").select("usuario,nombre",{count:"exact"}).order("nombre"),"usuario"),
    clienteClub.rpc("mi_judo_temporadas"),inicio?{}:clienteClub.rpc("mi_judo_directorio").then(resultadoClub)
  ]).then(([a,p,c,t,d])=>[resultadoClub(a),p,resultadoClub(c),resultadoClub(t),d||{}]);
  if(!panel.isConnected)return;
  const esc=escapeHTML;
  const personas=new Map(cuentas.map(c=>[c.usuario,c.nombre]));
  const texto=s=>normalizar(s).replaceAll(" ","");
  const niveles=gradosDocencia.map(texto);
  const {cursos=[],movimientos=[],hoy=new Date().toISOString().slice(0,10)}=cal;
  const historial=new Map();
  for(const m of movimientos){
    if(!historial.has(m.alumno))historial.set(m.alumno,[]);
    historial.get(m.alumno).push(m);
  }
  const anios=[...new Set([...cursos.map(c=>c.temporada),...filas.flatMap(a=>a.temporadas_federadas.map(t=>t.temporada))])].sort((a,b)=>b-a);
  const calendario=y=>cursos.find(c=>c.temporada===+y);
  const curso=y=>calendario(y)?.fin.startsWith(String(y))?String(y):y+"/"+String(+y+1).slice(-2);
  const fecha=d=>d.split("-").reverse().join("/");
  const actual=cursos.find(c=>c.inicio<=hoy&&c.fin>=hoy)||cursos.find(c=>c.inicio<=hoy)||cursos[0];
  if(estado.curso!=null)estado.curso=String(estado.curso);
  if(!anios.includes(+estado.curso))estado.curso=String(actual?.temporada||anios[0]||"");
  const situaciones={activo:"Activo",baja:"De baja",renovar:"Pendiente de renovar",sin:"Sin inscripción"};
  const acciones={alta:"Alta",baja:"Baja",reincorporacion:"Reincorporación",renovacion:"Renovación"};
  function situacion(a){
    const c=+estado.curso;
    const m=historial.get(a.id)?.find(v=>v.temporada<=c);
    if(m?.temporada===c)return m.accion==="baja"?"baja":"activo";
    if(calendario(c)&&m?.temporada===c-1&&m.accion!=="baja")return "renovar";
    return "sin";
  }
  const licencias={...licenciasClub.estados,sin:"Sin licencia registrada",historica:"Por clasificar"};
  const disciplinas={judo:"Judo",ambos:"Judo y defensa personal",defensa:"Defensa personal"};
  const enClase=new Set((cal.enClase||[]).map(([id,y])=>id+"-"+y));
  const clase=a=>enClase.has(a.id+"-"+estado.curso);
  const federado=a=>registros(a).some(t=>t.estado==="confirmada");
  const indicadores=a=>{
    const estadoClub=situacion(a);
    const marca=(si,t)=>`<span class="${si?"si316":""}">${t}</span>`;
    return `<span class="estados316">${marca(estadoClub==="activo",estadoClub==="activo"?"Activo":"Inactivo")}${marca(federado(a),federado(a)?"Federado":"No federado")}${marca(clase(a),clase(a)?"Con clases":"Sin clases")}</span>`;
  };
  const socios=filas.map(a=>({
    ...a,...directorio[a.id],practica:cal.disciplinas?.[a.id]||"judo",nivel:Math.max(0,...a.grados_aprobados.map(g=>niveles.indexOf(texto(g.grado)))),
    docente:personas.get(a.profesor)||"Sin asignar",
    familia:a.vinculos_familiares.map(v=>personas.get(v.familiar)||"Cuenta vinculada")
  })).sort((a,b)=>a.apellidos.localeCompare(b.apellidos,"es",{sensitivity:"base"})||a.nombre.localeCompare(b.nombre,"es",{sensitivity:"base"}));
  function opciones(pares){
    return pares.map(([v,n])=>`<option value="${esc(String(v))}">${esc(n)}</option>`).join("");
  }
  const temporada=`<label>Temporada<select name="curso">${opciones(anios.map(y=>[y,curso(y)]))||'<option value="">Sin temporadas</option>'}</select></label>`;
  const registros=a=>a.temporadas_federadas.filter(t=>String(t.temporada)===estado.curso);
  function coincide(a,k,tipo=""){
    const elegidas=registros(a).filter(t=>!tipo||t.modalidad===tipo);
    if(k==="sin")return !elegidas.length;
    return elegidas.some(t=>!k||(k==="historica"?t.modalidad==="historica":t.estado===k));
  }
  const resumenLic=a=>registros(a).map(t=>(licenciasClub.tipos[t.modalidad]?.split(" · ")[0]||"Histórica")+" · "+licencias[t.estado]).join(" · ")||licencias.sin;
  function ir(filtro){
    Object.assign(estado,{pagSocios:0,q:"",asistencia:"",fed:"",disc:"",situacion:"",nivel:"",prof:"",lic:"",modalidad:"",programa:"",vinculo:"",orden:"nombre",...filtro});
    cargar("alumnos");
  }
  const nuevo='<button class="button button-dark" data-nuevo-socio>＋ Nuevo socio</button>';
  if(inicio){
    panel.innerHTML=`<div class="sc-top"><h2>Resumen del club</h2>${nuevo}</div>
      ${temporada}
      <section class="sc-box"><h3>Tareas del club</h3><div data-revisar></div></section>
      <section class="sc-box" data-economico-inicio></section>
      <details class="sc-box"><summary>Datos generales del club</summary><div class="sc-grid" data-cifras></div></details>
      <section class="rapidas31">${[["invitaciones","Enviar invitación"],["familias","Vincular familiar"],["avisos","Publicar aviso"]].map(([id,t])=>`<button class="sc-link" data-ir="${id}">${t} <b>→</b></button>`).join("")}</section>`;
    const sel=panel.querySelector("select");
    if(anios.includes(+estado.curso))sel.value=estado.curso;
    const bloque=document.createElement("section");
    bloque.className="sc-box sc-curso";
    sel.parentElement.after(bloque);
    sel.parentElement.before(panel.querySelector(".rapidas31"));
    bloque.innerHTML='<div data-balance></div>';
    function balance(){
      const c=calendario(estado.curso),zona=bloque.querySelector("[data-balance]");
      if(!c){
        zona.textContent="Solo hay licencias históricas en este periodo. Elige la temporada vigente para gestionar altas.";
        return;
      }
      zona.innerHTML=`<h3>Inscripciones</h3><small>${fecha(c.inicio)} – ${fecha(c.fin)}</small>
        <div class="sc-grid">${Object.entries({activo:"Activos",baja:"De baja",renovar:"Por renovar",sin:"Sin inscripción"}).map(([k,t])=>
        `<button data-estado="${k}"><strong>${socios.filter(a=>situacion(a)===k).length}</strong>${t}</button>`).join("")}</div>
        <small>La licencia federativa es opcional, también para los alumnos de clases.</small>`;
      zona.querySelectorAll("[data-estado]").forEach(b=>b.onclick=()=>ir({situacion:b.dataset.estado}));

    }
    function resumen(){
      estado.curso=sel.value;balance();
      const eco=panel.querySelector("[data-economico-inicio]"),hueco=document.createElement("div");
      eco.replaceChildren(hueco);eco.hidden=!calendario(estado.curso);
      if(!eco.hidden)indicadoresClub(hueco,+estado.curso,cargar);
      const bloques=[
        ["Fichas de socios",socios.length,{}],
        ["Socios con licencia confirmada",socios.filter(a=>coincide(a,"confirmada")).length,{lic:"confirmada"}],
        ["Con familiar",socios.filter(a=>a.familia.length).length,{vinculo:"familia"}],
        ["Profesores autorizados",profesores.length,null],
        ["Socios con licencia en trámite",socios.filter(a=>coincide(a,"tramite")).length,{lic:"tramite"}],
        ["Socios con licencia por clasificar",socios.filter(a=>coincide(a,"historica")).length,{lic:"historica"}],
        ["Socios con licencia pendiente",socios.filter(a=>coincide(a,"pendiente")).length,{lic:"pendiente"}],
        ["Sin profesor",socios.filter(a=>!a.profesor).length,{prof:"sin"}],
        ["Sin cuenta propia ni familiar",socios.filter(a=>!a.usuario&&!a.familia.length).length,{vinculo:"sin"}]
      ];
      panel.querySelector("[data-cifras]").innerHTML=bloques.slice(0,4).map(([t,n],i)=>`<button data-k="${i}"><strong>${n}</strong>${t}</button>`).join("");
      const revisar=panel.querySelector("[data-revisar]");
      const tareas=["Actualizar licencias en trámite","Clasificar licencias antiguas","Tramitar licencias pendientes"];
      revisar.innerHTML=tareas.map((t,i)=>bloques[i+4][1]?`<button class="sc-link" data-tarea="${i+4}">${t}<b>${bloques[i+4][1]} →</b></button>`:"").join("")+
        (bloques[7][1]?`<button class="sc-link" data-docentes>Asignar profesor<b>${bloques[7][1]} →</b></button>`:"");
      revisar.parentElement.hidden=!revisar.innerHTML;
      revisar.querySelectorAll("[data-tarea]").forEach(b=>b.onclick=()=>{
        const filtro=bloques[b.dataset.tarea][2],pendientes=socios.filter(a=>coincide(a,filtro.lic));
        ir({...filtro,revisionLic:filtro.lic,...(pendientes.length===1?{reabrir:pendientes[0].id,tab:3}:{})});
      });
      const docentes=revisar.querySelector("[data-docentes]");
      if(docentes)docentes.onclick=()=>cargar("profesores");
      panel.querySelector("[data-cifras]").innerHTML+=`<button data-k="8"><strong>${bloques[8][1]}</strong>Sin acceso propio o familiar</button>`;
      panel.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>b.dataset.k==="3"?cargar("profesores"):ir(bloques[b.dataset.k][2]));
    }
    sel.onchange=resumen;resumen();
    panel.querySelectorAll("[data-ir]").forEach(b=>b.onclick=()=>cargar(b.dataset.ir));
    panel.querySelector("[data-nuevo-socio]").onclick=()=>ir({nuevo:true});
    return;
  }
  panel.innerHTML=`<div data-lista-alumnos><div class="sc-top"><h2>Socios</h2>${nuevo}</div>
    ${estado.revisionLic?'<p class="nota31">Elige un socio. Se abrirá la licencia para actualizar el estado o indicar la modalidad. Guarda los cambios al terminar.</p>':""}
    <form class="sc-box"><input type="search" name="q" aria-label="Buscar socio" placeholder="Nombre, nº de socio, familiar o licencia">
    <div class="controles316">${temporada}<div data-filtros-activos></div><details><summary>Filtros y orden</summary><div class="sc-filtros">
    ${[
      ["situacion","Situación del socio",[["inactivo","Inactivos (todos)"],...Object.entries(situaciones)]],
      ["asistencia","Clases",[["si","Con clases"],["no","Sin clases"]]],
      ["fed","Federación",[["si","Federado"],["no","No federado"]]],
      ["disc","Disciplina",Object.entries(disciplinas)],
      ["nivel","Cinturón",gradosDocencia.map((n,i)=>[i,n])],
      ["prof","Profesor",[["sin","Sin asignar"],...[...new Set(socios.map(a=>a.profesor).filter(Boolean))].map(id=>[id,personas.get(id)||"Sin nombre"])]],
      ["modalidad","Tipo de licencia",Object.entries(licenciasClub.tipos)],["lic","Estado de licencia",Object.entries(licencias)],["programa","Programa",Object.entries(alcancesEstudio)],
      ["vinculo","Acceso",[["familia","Con familiar"],["propia","Con cuenta propia"],["sin","Sin cuenta ni familiar"]]],
      ["orden","Orden",[["nombre","Apellidos"],["grado","Cinturón"]]]
    ].map(([k,t,pares])=>`<label>${t}<select name="${k}">${k==="orden"?"":'<option value="">Todos</option>'}${opciones(pares)}</select></label>`).join("")}</div></details>
    </div><div class="sc-top"><small role="status"></small><button type="reset" class="text-button">Limpiar</button></div></form>
    <div class="sc-top"><button class="chip31" data-ren317="club">Renovar socios</button><button class="chip31" data-ren317="licencias">Renovar licencias</button></div>
    <div data-operaciones></div><div data-resultados-socios></div></div><div data-expediente hidden></div>`;
  const form=panel.querySelector("form"),lista=panel.firstElementChild,exp=panel.lastElementChild;
  for(const c of form.elements)if(c.name&&estado[c.name]!=null){
    c.value=estado[c.name];if(c.selectedIndex===-1)c.selectedIndex=0;
  }
  const mostrarSocios=operacionesClub(panel,profesores,cargar,estado,[
    ["Nombre",a=>a.nombre],["Apellidos",a=>a.apellidos],["Cinturón",a=>gradosDocencia[a.nivel]],
    ["Profesor",a=>a.docente],["Situación",a=>situaciones[situacion(a)]],["Temporada",()=>estado.curso?curso(estado.curso):""],
    ["Nº de socio",a=>a.numero],["Disciplina",a=>disciplinas[a.practica]],["Clases",a=>clase(a)?"Con clases":"Sin clases"],["Licencias",resumenLic],["Programa",a=>alcancesEstudio[a.alcance]],["Acceso familiar",a=>a.familia.length?"Sí":"No"]
  ]);
  function filtrar(){
    Object.assign(estado,Object.fromEntries(new FormData(form)));
    const f=estado;
    const visibles=socios.filter(a=>
      (!f.q||String(a.numero)===f.q.replace(/^#/,"")||texto([a.nombre,a.apellidos,a.nombre,...a.familia,...a.temporadas_federadas.map(t=>t.licencia)].join(" ")).includes(texto(f.q)))&&
      (!f.asistencia||clase(a)===(f.asistencia==="si"))&&(!f.fed||federado(a)===(f.fed==="si"))&&(!f.disc||a.practica===f.disc)&&
      (!f.situacion||(f.situacion==="inactivo"?situacion(a)!=="activo":situacion(a)===f.situacion))&&(!f.prof||(a.profesor||"sin")===f.prof)&&(!f.nivel||String(a.nivel)===f.nivel)&&((!f.lic&&!f.modalidad)||coincide(a,f.lic,f.modalidad))&&
      (!f.programa||a.alcance===f.programa)&&(!f.vinculo||(f.vinculo==="familia"?a.familia.length:f.vinculo==="propia"?a.usuario:!a.usuario&&!a.familia.length)));
    if(f.orden==="grado")visibles.sort((a,b)=>a.nivel-b.nivel);
    form.querySelector("small").textContent=visibles.length+" de "+socios.length+" socios";
    const aplicados=[...form.querySelectorAll("details select")].filter(s=>s.value&&s.value!=="nombre");
    form.querySelector("[data-filtros-activos]").replaceChildren(...aplicados.map(s=>{
      const b=document.createElement("button");b.type="button";b.className="chip31";
      b.textContent=s.selectedOptions[0].textContent+" ×";
      b.setAttribute("aria-label","Quitar filtro "+s.parentElement.firstChild.textContent+" "+s.selectedOptions[0].textContent);
      b.onclick=()=>{s.selectedIndex=0;filtrar();};return b;
    }));
    mostrarSocios(visibles,(a,i)=>`<button class="sc-socio" data-socio="${i}" style="--cinta:${a.nivel?grados[a.nivel-1].color:"#d5dfe6"}">
      <strong>${esc(a.apellidos+", "+a.nombre)}</strong><small class="numero317">#${a.numero||"—"}</small>${indicadores(a)}
      <small>${disciplinas[a.practica]} · ${gradosDocencia[a.nivel]} · ${esc(a.docente)}</small>
      ${situacion(a)!=="activo"?"<small>"+situaciones[situacion(a)]+"</small>":""}
      ${registros(a).filter(t=>["tramite","pendiente"].includes(t.estado)).map(t=>`<small>${licenciasClub.tipos[t.modalidad]?.split(" · ")[0]||"Licencia"} · ${licencias[t.estado]}</small>`).join("")}
      ${a.nacimiento===null?"<small>Datos pendientes</small>":""}</button>`,abrir);
  }
  form.oninput=filtrar;form.onsubmit=e=>e.preventDefault();form.onreset=e=>{e.preventDefault();form.elements.q.value="";form.querySelectorAll("details select").forEach(s=>s.selectedIndex=0);filtrar();};
  filtrar();
  function fichaClub(a,zona){
    const movimientosSocio=historial.get(a.id)||[];
    const ultimo=movimientosSocio[0];
    const c=calendario(estado.curso);
    const accionesDisponibles=()=>{
      if(!c)return "<p>Crea esta temporada desde Inicio para gestionar las inscripciones.</p>";
      if(c.inicio>hoy)return "<p>Esta temporada aún no ha comenzado.</p>";
      if(ultimo&&ultimo.temporada>c.temporada)return "<p>Hay movimientos en una temporada posterior. Solo puedes consultar este periodo.</p>";
      const accion=!ultimo?"alta":ultimo.accion==="baja"?"reincorporacion":ultimo.temporada===c.temporada?"baja":ultimo.temporada===c.temporada-1?"renovacion":"reincorporacion";
      const inicio=[c.inicio,ultimo?.fecha,a.nacimiento].filter(Boolean).sort().pop();
      const fin=c.fin<hoy?c.fin:hoy;
      if(inicio>fin)return "<p>La ficha no admite movimientos en estas fechas.</p>";
      return `<form class="club-form" data-movimiento="${accion}">
        <label>Fecha de ${acciones[accion].toLowerCase()}<input type="date" class="catalog-input" name="dia" value="${fin}" min="${inicio}" max="${fin}" required></label>
        <small>${accion==="baja"?"La baja suspende las clases activas. ":""}La licencia, los cobros anteriores y el acceso a la app se conservan.</small>
        <button class="button button-dark">Registrar ${acciones[accion].toLowerCase()}</button><p role="status"></p></form>`;
    };
    zona.innerHTML=`<h3>Inscripción del socio</h3>
      <label>Temporada del club<select class="catalog-input" data-elegir-curso>${opciones(cursos.map(t=>[t.temporada,curso(t.temporada)]))}</select></label>
      ${c?`<p><b>${situaciones[situacion(a)]}</b> · ${fecha(c.inicio)} – ${fecha(c.fin)}</p>`:""}
      ${accionesDisponibles()}<h3>Historial del club</h3>
      ${movimientosSocio.map(m=>`<p><b>${acciones[m.accion]}</b> · ${curso(m.temporada)}<br>${fecha(m.fecha)}</p>`).join("")||"<p>Sin movimientos.</p>"}`;
    const sel=zona.querySelector("select");
    if(!c)sel.prepend(new Option("Selecciona temporada",""));
    sel.value=c?estado.curso:"";sel.disabled=!cursos.length;
    sel.onchange=()=>{
      if(!sel.value)return;
      estado.curso=sel.value;estado.reabrir=a.id;cargar("alumnos");
    };
    const f=zona.querySelector("form");
    if(!f)return;
    const operacion=f.dataset.movimiento;
    conectarEnvioClub(f,f.querySelector("[role=status]"),async({dia})=>{
      if(!confirm(acciones[operacion]+" de "+a.nombre+" "+a.apellidos+" el "+fecha(dia)+" · "+curso(c.temporada)+(operacion==="baja"?". También se suspenderán las clases activas.":".")+" ¿Confirmar?"))throw Error("Sin cambios.");
      resultadoClub(await clienteClub.rpc("mi_judo_movimiento_socio",{ficha:a.id,curso:c.temporada,operacion,dia,revision:ultimo?.id||null}));
    },()=>{estado.reabrir=a.id;cargar("alumnos");});
  }
  panel.querySelectorAll("[data-ren317]").forEach(b=>b.onclick=()=>abrir(null,b.dataset.ren317));
  async function abrir(a,tipoLote){
    const y=window.scrollY;
    lista.hidden=true;exp.hidden=false;exp.innerHTML='<button class="text-button">← Socios</button><div>Cargando…</div>';
    window.scrollTo(0,0);
    exp.firstElementChild.onclick=()=>{exp.hidden=true;lista.hidden=false;exp.replaceChildren();window.scrollTo(0,y);};
    const zona=exp.lastElementChild;
    try{
      if(tipoLote)return await renovarClub(zona,socios,actual.temporada,tipoLote,()=>{estado.curso=String(actual.temporada);cargar("alumnos");});
      if(!a){
        const familias=resultadoClub(await clienteClub.rpc("mi_judo_familias_activas"));
        altaSocio(zona,profesores,familias,cargar,actual.temporada,estado);return comprobarNombre317(zona,socios);
      }
      const datos=await datosFichaSupabase(a.id);
      if(datos.temporadas.length)datos.precios=resultadoClub(await clienteClub.rpc("mi_judo_importes_licencias",{ficha:a.id}));

      if(!zona.isConnected)return;
      zona.innerHTML=`<section class="sc-box"><div class="cab317"><div><small>Socio #${a.numero||"—"}</small><h2>${esc(a.nombre+" "+a.apellidos)}</h2></div><div data-foto317></div></div>
      <p class="saldo317">${a.saldo==null?"Saldo no disponible":a.saldo?"Pendiente · "+euros317(a.saldo):a.cargos?"Al corriente":"Sin cargos"} <small> · Todas las temporadas</small></p>
      <small>${curso(estado.curso)} · ${disciplinas[a.practica]} · ${gradosDocencia[a.nivel]} · ${esc(a.docente)}</small>
      ${indicadores(a)}
      <div class="sc-tabs">${["Resumen","Datos","Familia","Licencias y grados","Club","Historial"].map((n,i)=>`<button data-tab-socio="${i}">${n}</button>`).join("")}</div>
      <div data-hoja><div class="atajos316">
      <button data-editar316>Editar ficha</button><button data-clases316>Gestionar clases</button>
      <button data-lic316>Nueva licencia</button><button data-estado316>${({activo:"Gestionar baja",renovar:"Renovar",baja:"Reactivar",sin:"Gestionar alta"})[situacion(a)]}</button></div>
      <div class="rapidas31"><button class="text-button" data-crear-cargo>Crear cargo</button><button class="text-button" data-exp-economico>Ver deudas</button><button class="text-button" data-cobrar-socio>Registrar cobro</button></div>${listaDatosPerfil([["Club "+(estado.curso?curso(estado.curso):""),situaciones[situacion(a)]],["Programa",alcancesEstudio[a.alcance]],["Licencia "+(estado.curso?curso(estado.curso):""),resumenLic(a)],["Cuenta propia",a.usuario?"Vinculada":"Sin vincular"],["Familiares",String(a.familia.length)]])}</div>
      <div data-hoja hidden><details data-editor316><summary>Editar ficha</summary>${formularioFichaSupabase(a,profesores)}</details>${mostrarDatosFichaClub(a,datos,true)}</div>
      <div data-hoja hidden><button class="text-button" data-abrir-familias>Gestionar vínculos →</button>${a.familia.map(n=>`<p>${esc(n)}</p>`).join("")||"<p>Sin familiares vinculados.</p>"}</div>
      <div data-hoja hidden><button class="chip31" data-ind317>Renovar licencias anteriores</button>${formularioHistorialSupabase(true)}<h3>Licencias</h3>
      ${datos.temporadas.map((t,i)=>licenciasClub.tarjeta(t,i,datos.precios)).join("")||"<p>Sin temporadas registradas.</p>"}<h3>Grados aprobados</h3>${listadoGradosFichaClub(datos.grados)}</div><div data-hoja data-club-socio hidden></div><div data-hoja data-hist317 hidden>Cargando…</div>
      <p role="status"></p></section>`;
      expedienteClub317(zona,a);
      const tabs=zona.querySelectorAll("[data-tab-socio]");
      tabs.forEach((b,i)=>b.onclick=()=>{
        tabs.forEach(t=>t.setAttribute("aria-pressed",String(t===b)));
        zona.querySelectorAll("[data-hoja]").forEach((h,j)=>h.hidden=j!==i);
      });
      const origen=tab=>{estado.origen={id:a.id,nombre:a.nombre+" "+a.apellidos,tab};};
      zona.querySelector("[data-ind317]").onclick=async()=>{
        const destino=zona.querySelector("[data-ind317]").parentElement;
        const sub=document.createElement("div");
        destino.hidden=true;
        const cont=document.createElement("div");
        cont.innerHTML='<button class="text-button">← Volver a la ficha</button>';cont.append(sub);
        zona.hidden=true;exp.append(cont);
        cont.firstElementChild.onclick=()=>{cont.remove();zona.hidden=false;destino.hidden=false;};
        try{await renovarClub(sub,[a],actual.temporada,"licencias",()=>{estado.reabrir=a.id;estado.tab=3;estado.curso=String(actual.temporada);cargar("alumnos");});}
        catch(e){sub.textContent=mensajeClub(e);}
      };
      zona.querySelector("[data-editar316]").onclick=()=>{tabs[1].click();zona.querySelector("[data-editor316]").open=true;};
      zona.querySelector("[data-clases316]").onclick=()=>{origen(0);estado.clasesPara=a.id;cargar("cuotas");};
      zona.querySelector("[data-estado316]").onclick=()=>tabs[4].click();
      zona.querySelector("[data-lic316]").onclick=()=>{tabs[3].click();const form=zona.querySelector("[data-guardar-temporada]");if(form.elements.registro.value){if(!confirm("¿Salir de la edición y abrir una licencia nueva?"))return;form.elements.registro.value="";form.elements.registro.onchange();}form.closest("details").open=true;};
      zona.querySelector("[data-crear-cargo]").onclick=()=>{origen(0);estado.generarPara=a.id;cargar("cuotas");};
      zona.querySelector("[data-exp-economico]").onclick=()=>{origen(0);estado.economico=a.id;cargar("cuotas");};
      zona.querySelector("[data-cobrar-socio]").onclick=()=>{origen(0);estado.cobrar=a.id;cargar("cobros");};
      fichaClub(a,zona.querySelector("[data-club-socio]"));
      const lic=zona.querySelector("[data-guardar-temporada]").elements;
      lic.temporada.value=estado.curso;
      const pendiente=estado.revisionLic===estado.lic?estado.revisionLic:null;
      tabs[estado.reabrir===a.id?(estado.tab??(estado.deporte?3:4)):pendiente?3:0].click();
      delete estado.reabrir;delete estado.deporte;delete estado.tab;
      if(a)zona.querySelector("[data-abrir-familias]").onclick=()=>{origen(2);cargar("familias");};
      conectarFichaSupabase(zona,a,datos,res=>{
        estado.reabrir=a.id;estado.tab=res?.licenciaGuardada?3:Math.max(0,[...tabs].findIndex(t=>t.getAttribute("aria-pressed")==="true"));
        return cargar("alumnos");
      });
      if(pendiente){
        const i=datos.temporadas.findIndex(t=>+t.temporada===+estado.curso&&(pendiente==="historica"?t.modalidad==="historica":t.estado===pendiente));
        if(i>=0)zona.querySelector('[data-lic-editar="'+i+'"]')?.click();
      }
    }catch(e){zona.textContent=mensajeClub(e);}
  }
  panel.querySelector("[data-nuevo-socio]").onclick=()=>abrir(null);
  if(estado.reabrir){
    const socio=socios.find(a=>a.id===estado.reabrir);
    if(socio)abrir(socio);else delete estado.reabrir;
  }
  if(estado.nuevo){delete estado.nuevo;abrir(null);}
}

function altaSocio(zona,profesores,familias,cargar,curso,estado){
  const terminar=id=>{estado.curso=String(curso);estado.reabrir=id;estado.tab=0;cargar("alumnos");};

  zona.innerHTML=`<section class="sc-box"><h2>Nuevo socio</h2><p>Alta activa · ${curso}/${curso+1}. El pago, la licencia y las clases se gestionan por separado.</p>
  <form class="club-form" data-guardar-ficha>
    <input type="hidden" name="curso" value="${curso}">${selectorDisciplinaClub()}
    <label>Nombre del alumno<input name="nombres" required maxlength="100"></label>
    <label>Apellidos<input name="apellidos_alumno" required maxlength="160"></label>
    <label>Profesor<select name="profesor_asignado" required><option value="">Selecciona un profesor</option></select></label>
    <label>Programa<select name="programa"></select></label>
    <label>¿Quién gestionará la ficha?<select name="modo">
      <option value="alumno">El alumno</option><option value="familiar">Un familiar nuevo · menor</option>
      <option value="existente">Un familiar registrado · menor</option></select></label>
    <label><span data-correo></span><input name="correo_destino" type="email" required maxlength="254"></label>
    <label>Cuenta familiar<select name="responsable" required><option value="">Selecciona un familiar</option></select></label>
    <p data-ayuda></p><button class="button button-dark"></button>
  </form><p role="status"></p><button class="text-button" data-terminar hidden>Abrir ficha →</button>
  <details><summary>Alta manual sin invitación</summary>${formularioFichaSupabase(null,profesores,curso)}<p role="status"></p></details></section>`;
  const f=zona.querySelector("form"), c=f.elements, aviso=zona.querySelector("[role=status]");
  conectarFichaSupabase(zona.querySelector("details"),null,null,terminar);
  profesores.forEach(p=>c.profesor_asignado.add(new Option(p.cuentas_club.nombre,p.usuario)));
  Object.entries(alcancesEstudio).forEach(([id,t])=>c.programa.add(new Option(t,id)));
  familias.forEach(p=>c.responsable.add(new Option(p.nombre+" · "+p.correo,p.usuario)));
  for(const campo of f.querySelectorAll("input,select"))campo.classList.add("catalog-input");
  c.modo.onchange=()=>{
    const existe=c.modo.value==="existente";
    c.correo_destino.parentElement.hidden=c.correo_destino.disabled=existe;
    c.responsable.parentElement.hidden=c.responsable.disabled=!existe;
    f.querySelector("[data-correo]").textContent=c.modo.value==="alumno"?"Correo del alumno":"Correo del familiar";
    f.querySelector("[data-ayuda]").textContent=existe?
      (familias.length?"El familiar podrá completar la ficha desde su perfil. No se enviará otro correo.":"Todavía no hay familiares autorizados."):
      "El destinatario completará el nacimiento, teléfono y DNI opcional. La invitación del club dura 48 horas como máximo.";
    f.querySelector("button").textContent=existe?"Guardar y vincular":"Guardar y enviar invitación";
  };
  c.modo.onchange();
  conectarEnvioClub(f,aviso,async d=>{
    if(d.modo==="existente"&&!confirm("¿Dar acceso a "+c.responsable.selectedOptions[0].text+" a la ficha de "+d.nombres+" "+d.apellidos_alumno+"?"))throw Error("Vinculación cancelada.");
    aviso.textContent="Guardando ficha…";
    const ficha=resultadoClub(await clienteClub.rpc("mi_judo_ficha_socio",{datos:d}));
    zona.querySelector("details").hidden=f.hidden=true;
    const fin=zona.querySelector("[data-terminar]");
    fin.hidden=false;fin.onclick=()=>terminar(ficha);
    zona.closest("[data-expediente]").firstElementChild.onclick=()=>cargar("alumnos");
    if(d.modo==="existente")return "Ficha guardada y vinculada. El familiar puede completar los datos desde Mi perfil.";
    aviso.textContent="Ficha guardada. Enviando invitación…";
    try{
      const r=await clienteClub.functions.invoke("invitar-club",{body:{correo:d.correo_destino,rol:d.modo,ficha,
        nombre:d.modo==="familiar"?"Familiar de "+d.nombres:(d.nombres+" "+d.apellidos_alumno).slice(0,160)}});
      if(r.error)throw r.error;
      return "Ficha guardada. Invitación enviada a "+d.correo_destino+".";
    }catch{
      return "Ficha guardada. No se pudo confirmar el envío. Revisa Invitaciones antes de reintentar con la misma ficha.";
    }
  },mensaje=>{aviso.textContent=mensaje;});
}
