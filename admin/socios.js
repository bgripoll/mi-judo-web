"use strict";

async function sociosClub(panel,inicio,cargar,estado){
  const [filas,profesores,cuentas]=await Promise.all([
    clienteClub.from("alumnos_club").select("id,nombre,apellidos,nacimiento,profesor,alcance,usuario,grados_aprobados(grado),temporadas_federadas(temporada,estado,licencia),vinculos_familiares(familiar)").order("apellidos"),
    listarProfesoresSupabase(),
    clienteClub.from("cuentas_club").select("usuario,nombre").order("nombre")
  ]).then(([a,p,c])=>[resultadoClub(a),p,resultadoClub(c)]);
  if(!panel.isConnected)return;
  const esc=escapeHTML;
  const personas=new Map(cuentas.map(c=>[c.usuario,c.nombre]));
  const texto=s=>normalizar(s).replaceAll(" ","");
  const niveles=gradosDocencia.map(texto);
  const anios=[...new Set(filas.flatMap(a=>a.temporadas_federadas.map(t=>t.temporada)))].sort((a,b)=>b-a);
  const curso=y=>y+"/"+String(+y+1).slice(-2);
  const licencias={confirmada:"Confirmada",pendiente:"Pendiente",baja:"Baja",sin:"Sin registro"};
  const socios=filas.map(a=>({
    ...a,nivel:Math.max(0,...a.grados_aprobados.map(g=>niveles.indexOf(texto(g.grado)))),
    docente:personas.get(a.profesor)||"Sin asignar",
    familia:a.vinculos_familiares.map(v=>personas.get(v.familiar)||"Cuenta vinculada")
  }));
  function opciones(pares){
    return pares.map(([v,n])=>`<option value="${esc(String(v))}">${esc(n)}</option>`).join("");
  }
  const temporada=`<label>Temporada federativa<select name="curso">${opciones(anios.map(y=>[y,curso(y)]))||'<option value="">Sin temporadas</option>'}</select></label>`;
  const licencia=a=>a.temporadas_federadas.find(t=>String(t.temporada)===estado.curso)?.estado||"sin";
  function ir(filtro){
    Object.assign(estado,{q:"",nivel:"",prof:"",lic:"",programa:"",vinculo:"",orden:"nombre",...filtro});
    cargar("alumnos");
  }
  const nuevo='<button class="button button-dark" data-nuevo-socio>＋ Nuevo socio</button>';
  if(inicio){
    panel.innerHTML=`<div class="sc-top"><h2>Resumen del club</h2>${nuevo}</div>
      ${temporada}<div class="sc-grid"></div>
      <section class="sc-box"><h3>Para revisar</h3><div data-revisar></div></section>
      <section class="sc-box"><h3>Acciones rápidas</h3>${[["invitaciones","Enviar invitación"],["familias","Vincular familiar"],["avisos","Publicar aviso"]].map(([id,t])=>`<button class="sc-link" data-ir="${id}">${t} <b>→</b></button>`).join("")}</section>`;
    const sel=panel.querySelector("select");
    if(anios.includes(+estado.curso))sel.value=estado.curso;
    function resumen(){
      estado.curso=sel.value;
      const bloques=[
        ["Fichas de socios",socios.length,{}],
        ["Licencias confirmadas",socios.filter(a=>licencia(a)==="confirmada").length,{lic:"confirmada"}],
        ["Con familiar",socios.filter(a=>a.familia.length).length,{vinculo:"familia"}],
        ["Profesores autorizados",profesores.length,null],
        ["Licencias pendientes",socios.filter(a=>licencia(a)==="pendiente").length,{lic:"pendiente"}],
        ["Sin profesor",socios.filter(a=>!a.profesor).length,{prof:"sin"}],
        ["Sin cuenta propia ni familiar",socios.filter(a=>!a.usuario&&!a.familia.length).length,{vinculo:"sin"}]
      ];
      panel.querySelector(".sc-grid").innerHTML=bloques.slice(0,4).map(([t,n],i)=>`<button data-k="${i}"><strong>${n}</strong>${t}</button>`).join("");
      panel.querySelector("[data-revisar]").innerHTML=bloques.slice(4).map(([t,n],i)=>`<button class="sc-link" data-k="${i+4}">${t}<b>${n} ›</b></button>`).join("");
      panel.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>b.dataset.k==="3"?cargar("profesores"):ir(bloques[b.dataset.k][2]));
    }
    sel.onchange=resumen;resumen();
    panel.querySelectorAll("[data-ir]").forEach(b=>b.onclick=()=>cargar(b.dataset.ir));
    panel.querySelector("[data-nuevo-socio]").onclick=()=>ir({nuevo:true});
    return;
  }
  panel.innerHTML=`<div data-lista-alumnos><div class="sc-top"><h2>Socios</h2>${nuevo}</div>
    <form class="sc-box"><input type="search" name="q" aria-label="Buscar socio" placeholder="Nombre, familiar o licencia">
    <details><summary>Filtros y orden</summary><div class="sc-filtros">${temporada}
    ${[
      ["nivel","Cinturón",gradosDocencia.map((n,i)=>[i,n])],
      ["prof","Profesor",[["sin","Sin asignar"],...[...new Set(socios.map(a=>a.profesor).filter(Boolean))].map(id=>[id,personas.get(id)||"Sin nombre"])]],
      ["lic","Licencia",Object.entries(licencias)],["programa","Programa",Object.entries(alcancesEstudio)],
      ["vinculo","Acceso",[["familia","Con familiar"],["propia","Con cuenta propia"],["sin","Sin cuenta ni familiar"]]],
      ["orden","Orden",[["nombre","Apellidos"],["grado","Cinturón"]]]
    ].map(([k,t,pares])=>`<label>${t}<select name="${k}">${k==="orden"?"":'<option value="">Todos</option>'}${opciones(pares)}</select></label>`).join("")}</div></details>
    <div class="sc-top"><small role="status"></small><button type="reset" class="text-button">Limpiar</button></div></form>
    <div data-resultados-socios></div></div><div data-expediente hidden></div>`;
  const form=panel.querySelector("form"),lista=panel.firstElementChild,exp=panel.lastElementChild;
  for(const c of form.elements)if(c.name&&estado[c.name]!=null){
    c.value=estado[c.name];if(c.selectedIndex===-1)c.selectedIndex=0;
  }
  function filtrar(){
    Object.assign(estado,Object.fromEntries(new FormData(form)));
    const f=estado;
    const visibles=socios.filter(a=>
      (!f.q||texto([a.nombre,a.apellidos,...a.familia,...a.temporadas_federadas.map(t=>t.licencia)].join(" ")).includes(texto(f.q)))&&
      (!f.prof||(a.profesor||"sin")===f.prof)&&(!f.nivel||String(a.nivel)===f.nivel)&&(!f.lic||licencia(a)===f.lic)&&
      (!f.programa||a.alcance===f.programa)&&(!f.vinculo||(f.vinculo==="familia"?a.familia.length:f.vinculo==="propia"?a.usuario:!a.usuario&&!a.familia.length)));
    if(f.orden==="grado")visibles.sort((a,b)=>a.nivel-b.nivel);
    form.querySelector("small").textContent=visibles.length+" de "+socios.length+" · "+(f.curso?curso(f.curso):"Sin temporada");
    panel.querySelector("[data-resultados-socios]").innerHTML=visibles.map((a,i)=>`<button class="sc-socio" data-socio="${i}" style="--cinta:${a.nivel?grados[a.nivel-1].color:"#d5dfe6"}">
      <strong>${esc(a.nombre+" "+a.apellidos)}</strong><small>${gradosDocencia[a.nivel]} · ${esc(a.docente)}</small>
      <small>${a.nacimiento===null?"Datos pendientes · ":""}Licencia · ${licencias[licencia(a)]}${a.familia.length?" · Con familiar":""}</small></button>`).join("")||"<p>No hay coincidencias.</p>";
    panel.querySelectorAll("[data-socio]").forEach(b=>b.onclick=()=>abrir(visibles[b.dataset.socio]));
  }
  form.oninput=filtrar;form.onsubmit=e=>e.preventDefault();form.onreset=()=>setTimeout(filtrar,0);
  filtrar();
  async function abrir(a){
    const y=window.scrollY;
    lista.hidden=true;exp.hidden=false;exp.innerHTML='<button class="text-button">← Socios</button><div>Cargando…</div>';
    window.scrollTo(0,0);
    exp.firstElementChild.onclick=()=>{exp.hidden=true;lista.hidden=false;exp.replaceChildren();window.scrollTo(0,y);};
    const zona=exp.lastElementChild;
    if(!a){
        const familias=resultadoClub(await clienteClub.rpc("mi_judo_familias_activas"));
        return altaSocio(zona,profesores,familias,cargar);
      }
    try{
      const datos=a?await datosFichaSupabase(a.id):null;
      if(a)a.nacimiento=resultadoClub(await clienteClub.from("alumnos_club").select("nacimiento").eq("id",a.id).single()).nacimiento;
      if(!zona.isConnected)return;
      zona.innerHTML=`<section class="sc-box"><h2>${a?esc(a.nombre+" "+a.apellidos):"Nuevo socio"}</h2>
      ${a?`<p>${gradosDocencia[a.nivel]} · ${esc(a.docente)}</p>
      <div class="sc-tabs">${["Resumen","Datos","Familia","Deporte"].map((n,i)=>`<button data-tab-socio="${i}">${n}</button>`).join("")}</div>
      <div data-hoja>${listaDatosPerfil([["Programa",alcancesEstudio[a.alcance]],["Licencia "+(estado.curso?curso(estado.curso):""),licencias[licencia(a)]],["Cuenta propia",a.usuario?"Vinculada":"Sin vincular"],["Familiares",String(a.familia.length)]])}</div>
      <div data-hoja hidden>${mostrarDatosFichaClub(a,datos,true)}<details><summary>Editar ficha</summary>${formularioFichaSupabase(a,profesores)}</details></div>
      <div data-hoja hidden>${a.familia.map(n=>`<p>${esc(n)}</p>`).join("")||"<p>Sin familiares vinculados.</p>"}<button class="text-button" data-abrir-familias>Gestionar vínculos →</button></div>
      <div data-hoja hidden><h3>Grados aprobados</h3>${listadoGradosFichaClub(datos.grados)}<h3>Licencias</h3>
      ${datos.temporadas.map(t=>`<p>${curso(t.temporada)} · ${esc(t.federacion)} · ${licencias[t.estado]} · ${esc(t.licencia||"Sin número")}</p>`).join("")||"<p>Sin temporadas registradas.</p>"}${formularioHistorialSupabase(true)}</div>`:formularioFichaSupabase(null,profesores)}
      <p role="status"></p></section>`;
      const tabs=zona.querySelectorAll("[data-tab-socio]");
      tabs.forEach((b,i)=>b.onclick=()=>{
        tabs.forEach(t=>t.setAttribute("aria-pressed",String(t===b)));
        zona.querySelectorAll("[data-hoja]").forEach((h,j)=>h.hidden=j!==i);
      });
      tabs[0]?.click();
      if(a)zona.querySelector("[data-abrir-familias]").onclick=()=>cargar("familias");
      conectarFichaSupabase(zona,a,datos,()=>cargar("alumnos"));
    }catch(e){zona.textContent=mensajeClub(e);}
  }
  panel.querySelector("[data-nuevo-socio]").onclick=()=>abrir(null);
  if(estado.nuevo){delete estado.nuevo;abrir(null);}
}

function altaSocio(zona,profesores,familias,cargar){

  zona.innerHTML=`<section class="sc-box"><h2>Nuevo socio</h2>
  <form class="club-form" data-guardar-ficha>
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
  </form><p role="status"></p><button class="text-button" data-terminar hidden>Ir a socios →</button>
  <details><summary>Alta manual sin invitación</summary>${formularioFichaSupabase(null,profesores)}<p role="status"></p></details></section>`;
  const f=zona.querySelector("form"), c=f.elements, aviso=zona.querySelector("[role=status]");
  conectarFichaSupabase(zona.querySelector("details"),null,null,()=>cargar("alumnos"));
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
    const ficha=resultadoClub(await clienteClub.rpc("mi_judo_alta_breve",{correo_destino:null,responsable:null,...d}));
    zona.querySelector("details").hidden=f.hidden=true;
    const fin=zona.querySelector("[data-terminar]");
    fin.hidden=false;fin.onclick=()=>cargar("alumnos");
    zona.closest("[data-expediente]").firstElementChild.onclick=fin.onclick;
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
