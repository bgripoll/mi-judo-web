"use strict";

const perfilAlumno={
  apartados:{
    progreso:["Mi progreso","Objetivo, grados y técnicas practicadas"],
    tatami:["Mis entrenamientos","Sesiones de Tatami y evolución mensual"],
    notas:["Mis anotaciones","Correcciones y notas de las fichas"],
    trayectoria:["Mi trayectoria","Grados aprobados y fechas"],
    federacion:["Federación","Temporadas y licencias"],
    datos:["Datos personales","Ficha, contacto y profesor"]
  },
  fecha(dia){
    return dia?new Date(dia+"T12:00:00Z").toLocaleDateString("es-ES",{dateStyle:"long",timeZone:"UTC"}):"Sin fecha";
  },
  contenido(id){
    if(!this.apartados[id]){
      const a=window.miJudoSesionReal.ficha;
      const nivel=panelAlumno.aprobado();
      const titulo=panelAlumno.grados===null?"Grado sin consultar":nivel<0?"Cinturón blanco":panelAlumno.nombre(grados[nivel]);
      return `<section class="mp-menu"><header style="--grado:${grados[nivel]?.color||"#fff"}">
        <h2>${escapeHTML([a.nombre,a.apellidos].filter(Boolean).join(" "))}</h2>
        <p data-grados-ficha>${titulo}</p></header>
        ${Object.entries(this.apartados).map(([clave,[nombre,detalle]])=>
          `<button class="al-enlace" data-mi-apartado="${clave}"><span>${nombre}<small>${detalle}</small></span><b>→</b></button>`).join("")}</section>`;
    }
    return `<section class="mp-vista"><button class="text-button al-volver" data-seccion="perfil">← Mi perfil</button>
      <div data-mis-datos><p role="status">Cargando…</p></div></section>`;
  },
  async cargar(id){
    const zona=estudio.querySelector("[data-mis-datos]");
    if(!zona)return;
    const a=window.miJudoSesionReal.ficha;
    try{
      if(id==="progreso")zona.innerHTML=this.progreso();
      if(id==="notas")this.notas(zona);
      if(id==="trayectoria"){
        const historial=resultadoClub(await clienteClub.from("grados_aprobados").select("grado,fecha").eq("alumno",a.id).order("fecha",{ascending:false}));
        panelAlumno.grados=historial;
        zona.innerHTML=this.trayectoria(historial);
      }
      if(id==="federacion"){
        const temporadas=resultadoClub(await clienteClub.from("temporadas_federadas").select(licenciasClub.campos).eq("alumno",a.id).order("temporada",{ascending:false}));
        zona.innerHTML=temporadas.map(t=>`<article class="mp-caja"><h3>${t.temporada}/${String(t.temporada+1).slice(-2)}</h3>
          ${listaDatosPerfil([["Modalidad",licenciasClub.titulo(t)],["Federación",t.federacion],["Estado",licenciasClub.estados[t.estado]],["Licencia",t.licencia],["Expedición",t.expedicion],["Caducidad",t.caducidad]])}</article>`).join("")||"<p>No hay temporadas registradas.</p>";
      }
      if(id==="datos"){
        const datos=await datosFichaSupabase(a.id);
        zona.innerHTML=`<section class="mp-caja">${mostrarDatosFichaClub({...a,nacimiento:this.fecha(a.nacimiento)},datos,true)}</section>`;
      }
      if(id==="tatami"){
        await sincronizarProgresoClub();
        const historial=resultadoClub(await clienteClub.rpc("mi_judo_mis_entrenamientos"));
        if(!Array.isArray(historial))throw Error("Historial no disponible");
        zona.innerHTML=(sincronizacionClub?.pendiente?'<p role="status">Hay cambios sin sincronizar. El historial solo muestra sesiones confirmadas.</p>':"")+this.entrenamientos(historial);
      }
    }catch(error){
      zona.innerHTML=`<p role="alert">${id==="tatami"?"No se pudo consultar el historial. Comprueba la conexión y la actualización de Supabase a la versión 2.16.0.":"No se pudo cargar este apartado. Comprueba la conexión."}</p>
        <button class="button button-outline" data-mi-apartado="${id}">Reintentar</button>`;
    }
  },
  trayectoria(historial){
    if(!historial.length)return '<p class="mp-caja">Cinturón blanco · Sin ascensos registrados.</p>';
    const actual=historial.find(g=>panelAlumno.indice(g.grado)===panelAlumno.aprobado());
    const dias=actual?.fecha?Math.round((Date.parse(hoyCitasExamen())-Date.parse(actual.fecha))/86400000):null;
    return `<section class="mp-caja">${dias!==null&&dias>=0?`<h3>${dias} días en el grado actual</h3>`:""}
      ${historial.map(g=>`<div class="mp-fila"><b style="--grado:${grados[panelAlumno.indice(g.grado)]?.color||"#eee"}">${escapeHTML(g.grado)}</b>
        <span>${this.fecha(g.fecha)}</span></div>`).join("")}</section>`;
  },
  progreso(){
    const grado=ultimo.grado;
    const bloques=bloquesGrado(grado);
    const filas=Object.values(bloques).flat();
    const aprendidos=filas.filter(f=>estudioAlumno.aprendida(f)).length;
    const porcentaje=Math.round(aprendidos*100/filas.length);
    const practicas=[...tatamiAlumno.disponibles().values()].filter(t=>t.tipo==="tecnica"&&practica.has(t.id));
    const unicas=new Map(practicas.map(t=>[t.nota,t]));
    const resumen=estudioAlumno.construirIndice().map(e=>({...e,aprendido:e.filas.some(f=>estudioAlumno.aprendida(f))}));
    const tipos=["tecnicas","conceptos","kata"].filter(k=>resumen.some(e=>e.tipo===k));
    return `<section class="mp-caja">
      <small>Objetivo de estudio</small><h3>${panelAlumno.nombre(grados[grado])}</h3>
      <div class="mp-grafico"><div class="mp-anillo" style="--avance:${porcentaje}%"><b>${porcentaje} %</b></div>
        <div><p>Aprendidos <b>${aprendidos}</b></p><p>Pendientes <b>${filas.length-aprendidos}</b></p></div>
      </div>
      ${Object.entries(bloques).filter(([,lista])=>lista.length).map(([k,lista])=>
        `<button class="mp-fila" data-estudiar="${k}"><span>${nombresBloquesGrado[k]}</span><strong>${avanceBloqueGrado(lista)} ›</strong></button>`).join("")}
    </section>
    <section class="mp-caja"><h3>Aprendizaje acumulado</h3>
      <p class="mp-ayuda">Cada ficha se cuenta una vez si la has marcado en al menos un grado de tu programa.</p>
      ${tipos.map(k=>`<div class="mp-fila"><span>${nombresBloquesGrado[k]}</span><strong>${resumen.filter(e=>e.tipo===k&&e.aprendido).length} / ${resumen.filter(e=>e.tipo===k).length}</strong></div>`).join("")}
      <details><summary>Técnicas practicadas · ${unicas.size}</summary>
        ${[...unicas.values()].sort((a,b)=>a.nombre.localeCompare(b.nombre,"es")).map(t=>
          `<button class="mp-fila" data-ficha="${registros.push(t)-1}">${escapeHTML(t.nombre)} <span>›</span></button>`).join("")||"<p>Aún no has marcado técnicas como practicadas.</p>"}</details>
    </section>
    <section class="mp-caja"><h3>Progreso por grado</h3>
      ${grados.map((g,i)=>{
        if(!gradoVisible(i))return "";
        const lista=Object.values(bloquesGrado(i)).flat();
        return `<button class="mp-fila" data-grado="${i}"><b style="--grado:${g.color}">${g.nombre}</b><strong>${avanceBloqueGrado(lista)} ›</strong></button>`;
      }).join("")}</section>`;
  },
  notas(zona){
    const consulta=zona.querySelector("[data-notas-buscar]")?.value||"";
    const notas=[];
    const vistos=new Set();
    for(const entrada of estudioAlumno.construirIndice()){
      const fila=entrada.filas.find(f=>f.grado===ultimo.grado)||entrada.filas[0];
      const id=clave(fila.item,fila.grado);
      const claveNota=idsFichaTecnica.get(id)||idsFichaKihon.get(id)||id;
      if(vistos.has(claveNota)||!state.notes[claveNota]?.trim())continue;
      vistos.add(claveNota);
      notas.push({fila,entrada,nota:state.notes[claveNota]});
    }
    registros=[];
    zona.innerHTML=notas.length?`<input class="catalog-input" type="search" data-notas-buscar placeholder="Buscar en mis notas" aria-label="Buscar en mis notas">
      <div data-notas-lista>${notas.map(({fila,entrada:e,nota})=>`<button class="mp-caja mp-nota" data-ficha="${registros.push(fila)-1}" data-pestana-inicial="notas">
        <small>${nombresBloquesGrado[e.tipo]} · ${e.filas.map(f=>grados[f.grado].nombre).join(" · ")}</small>
        <strong>${escapeHTML(e.titulo)}</strong><span>${escapeHTML(nota)}</span></button>`).join("")}</div>
        <p hidden data-notas-vacio>No hay coincidencias.</p>`:"<p>Abre la pestaña Notas de una ficha para guardar tu primera anotación.</p>";
    const campo=zona.querySelector("[data-notas-buscar]");
    if(!campo)return;
    campo.value=consulta;
    const filtrar=()=>{
      const q=normalizar(campo.value);
      zona.querySelectorAll(".mp-nota").forEach(b=>b.hidden=!normalizar(b.innerText||b.textContent).includes(q));
      zona.querySelector("[data-notas-vacio]").hidden=!!zona.querySelector(".mp-nota:not([hidden])");
    };
    campo.addEventListener("input",filtrar);
    filtrar();
  },
  entrenamientos(historial){
    const sesiones=historial.map(s=>{
      const tareas=tatamiAlumno.visibles(s.ids);
      return {...s,tareas,n:tareas.filter(t=>s.hechas.includes(t.id)).length};
    }).filter(s=>s.tareas.length);
    const enlace='<button class="al-enlace" data-seccion="tatami">Ir a Tatami <b>→</b></button>';
    if(!sesiones.length)return '<p class="mp-caja">Aún no hay sesiones finalizadas de tu programa. Cuando guardes un entrenamiento aparecerá aquí.</p>'+enlace;
    const meses=new Map();
    for(const s of sesiones){
      const mes=s.fecha.slice(0,7);
      if(!meses.has(mes))meses.set(mes,[]);
      meses.get(mes).push(s);
    }
    const mesActual=hoyCitasExamen().slice(0,7);
    const nombreMes=mes=>new Date(mes+"-01T12:00:00Z").toLocaleDateString("es-ES",{month:"long",year:"numeric",timeZone:"UTC"});
    const suma=lista=>lista.reduce((n,s)=>n+s.n,0);
    const max=Math.max(...[...meses.values()].map(l=>l.length));
    const faltan=sesiones.length!==historial.length||sesiones.some(s=>s.tareas.length!==s.ids.length);
    return `<section class="mp-caja"><div class="mp-datos">
      <span><b>${sesiones.length}</b>Sesiones</span><span><b>${meses.get(mesActual)?.length||0}</b>Este mes</span>
      <span><b>${suma(sesiones)}</b>Ejercicios realizados</span></div>
      <p class="mp-ayuda">Cada ejercicio practicado cuenta una vez por sesión. Solo se incluyen sesiones guardadas por ti.${faltan?" Se muestran los ejercicios de tu programa actual.":""}</p>
      </section>
      <section class="mp-caja"><h3>Evolución mensual</h3>
      <p class="mp-ayuda">Meses con sesiones registradas</p>
      ${[...meses].map(([mes,lista])=>`<div class="mp-mes"><strong>${nombreMes(mes)}</strong><span>${lista.length===1?"1 sesión":lista.length+" sesiones"} · ${suma(lista)} ejercicios</span>
        <meter aria-label="Sesiones de ${nombreMes(mes)}" min="0" max="${max}" value="${lista.length}"></meter></div>`).join("")}</section>
      <section class="mp-caja"><h3>Historial de Tatami</h3>
      ${[...meses].map(([mes,lista],i)=>`<details ${i===0?"open":""}><summary>${nombreMes(mes)} · ${lista.length}</summary>
        ${lista.map(s=>`<details class="mp-sesion"><summary>${this.fecha(s.fecha)} · ${s.n}/${s.tareas.length}</summary>
          ${s.anterior?"<small>Último resumen recuperado de la versión anterior</small>":""}
          ${s.tareas.map(t=>`<div class="mp-fila"><span>${escapeHTML(t.nombre)}<small>${grados[t.grado].nombre}</small></span><strong>${s.hechas.includes(t.id)?"Practicado":"Pendiente"}</strong></div>`).join("")}</details>`).join("")}
      </details>`).join("")}</section>${enlace}`;
  },
  conectar(){
    estudio.addEventListener("click",e=>{
      const b=e.target.closest("[data-mi-apartado]");
      if(b)mostrar("perfil",null,b.dataset.miApartado);
    });
    dialogo.addEventListener("close",()=>{
      const zona=estudio.querySelector("[data-mis-datos]");
      if(zona&&vista.pagina==="perfil"&&["notas","progreso"].includes(vista.bloque))this.cargar(vista.bloque);
    });
  }
};
