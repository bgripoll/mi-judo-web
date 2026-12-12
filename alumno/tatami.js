"use strict";

// Solo se guardan referencias al temario. Al leerlas se vuelve a aplicar el alcance del alumno.
const tatamiAlumno={
  catalogo:null,
  sinConfirmar:new Map(),
  modo:"",busqueda:"",grado:"",tipo:"",
  validar(datos){
    if(!Array.isArray(datos?.ids)||!Array.isArray(datos.hechas))return null;
    const ids=[...new Set(datos.ids.filter(id=>typeof id==="string"))];
    if(!ids.length)return null;
    const notas=Object.fromEntries(ids.filter(id=>typeof datos.notas?.[id]==="string")
      .map(id=>[id,datos.notas[id].slice(0,1000)]));
    return {sesion:datos.sesion,ids,notas,hechas:ids.filter(id=>datos.hechas.includes(id)),actual:datos.actual,
      pausa:!!datos.pausa,fecha:typeof datos.fecha==="string"?datos.fecha:""};
  },
  disponibles(){
    if(!this.catalogo){
      this.catalogo=new Map();
      grados.forEach((g,grado)=>{
        if(!gradoVisible(grado))return;
        for(const t of tareasPracticas(grado)){
          const id=clave(t.item,grado);
          const nota=idsFichaTecnica.get(id)||idsFichaKihon.get(id)||id;
          const tipo=t.id.split(":")[0];
          const grupo=t.item.category||(tipo==="ukemi"?"Ukemis":t.item.dan?.[2]);
          this.catalogo.set(t.id,{...t,grado,nota,tipo,grupo,
            texto:normalizar([t.nombre,g.nombre,grupo,t.item.dan?.[3],t.item.category?textoManualTecnica(t.item)?.[1]:""].join(" "))});
        }
      });
    }
    return this.catalogo;
  },
  visibles(ids){return ids.map(id=>this.disponibles().get(id)).filter(Boolean);},
  activas(){return this.visibles(plan.sesionTatami?.ids||[]);},
  acceso(){
    const n=this.visibles(plan.clase).length;
    const activas=this.activas();
    const cuenta=activas.filter(t=>plan.sesionTatami.hechas.includes(t.id)).length;
    const detalle=activas.length?`${cuenta} de ${activas.length} practicados`:n===0?"Prepara tu lista para el tatami":n===1?"1 contenido seleccionado":n+" contenidos seleccionados";
    return `<button class="al-enlace" data-seccion="tatami"><span>${activas.length?"Retomar entrenamiento":"Próxima clase"}<small>${detalle}</small></span><b>→</b></button>`;
  },
  contenido(){
    this.modo="";
    return `<div id="entrenamiento">${this.pantalla()}</div>`;
  },
  pantalla(){
    if(this.modo==="elegir")return this.elegir();
    if(this.modo==="resumen"&&plan.resumenTatami)return this.resumen(plan.resumenTatami,false);
    const sesion=plan.sesionTatami;
    if(sesion&&this.activas().length){
      if(this.modo==="revisar")return this.resumen(sesion,true);
      if(!sesion.pausa)return this.entrenar(sesion);
    }
    return this.preparar();
  },
  pintar(modo="",arriba=true){
    this.modo=modo;
    const destino=estudio.querySelector("#entrenamiento");
    if(!destino)return;
    registros=[];
    destino.innerHTML=this.pantalla();
    if(arriba)window.scrollTo({top:0,behavior:"instant"});
  },
  nombre(t){
    return `<span class="tt-nombre"><strong>${escapeHTML(t.nombre)}</strong><small>${escapeHTML(grados[t.grado].nombre)} · ${escapeHTML(t.grupo)}</small></span>`;
  },
  preparar(){
    const lista=this.visibles(plan.clase),activas=this.activas();
    const resumen=plan.resumenTatami;
    const bloqueada=plan.sesionTatami&&!activas.length;
    return `${activas.length?`<section class="tt-caja"><h2>Sesión en pausa</h2><p>${activas.filter(t=>plan.sesionTatami.hechas.includes(t.id)).length} de ${activas.length} practicados</p>
        <button data-tt="seguir" class="tt-principal">Reanudar entrenamiento →</button></section>`:""}
      ${bloqueada?'<section class="tt-caja">El programa de la sesión en pausa ya no está disponible. <button data-tt="descartar">Descartar sesión</button></section>':""}
      <section class="tt-caja"><div class="tt-linea"><h2>Próxima clase</h2><span>${lista.length}</span></div>
        ${lista.length?`<ol class="tt-lista">${lista.map((t,i)=>`<li><button class="tt-abrir" data-ficha="${registros.push(t)-1}">${this.nombre(t)}</button>
          <div class="tt-orden">${[["subir","↑","Subir",!i],["bajar","↓","Bajar",i===lista.length-1],["quitar","×","Quitar",false]].map(([accion,icono,titulo,desactivar])=>
            `<button data-tt="${accion}" data-id="${escapeHTML(t.id)}" aria-label="${titulo} ${escapeHTML(t.nombre)}" ${desactivar?"disabled":""}>${icono}</button>`).join("")}</div></li>`).join("")}</ol>`:
          "<p>Elige las técnicas, caídas o katas que quieres trabajar. También puedes marcar «Próxima clase» en las fichas y en Favoritas.</p>"}
        <button data-tt="elegir" class="tt-anadir">＋ Añadir a la lista</button>
        ${lista.length&&!plan.sesionTatami?'<button class="tt-principal" data-tt="iniciar">Iniciar entrenamiento →</button>':""}
      </section>
      ${resumen&&this.visibles(resumen.ids).length?`<button class="tt-anadir" data-tt="resumen">Última sesión · ${escapeHTML(resumen.fecha)} →</button>`:""}`;
  },
  elegir(){
    return `<section class="tt-caja">
      <div class="tt-linea"><h2>Preparar la clase</h2><button data-tt="volver">Listo</button></div>
      <input type="search" class="catalog-input" aria-label="Buscar contenido" data-tt-buscar placeholder="Nombre o familia" value="${escapeHTML(this.busqueda)}">
      <div class="tt-filtros">
        <select class="catalog-input" data-tt-grado aria-label="Cinturón"><option value="">Todos los grados</option>${opcionesGrado(this.grado===""?null:Number(this.grado))}</select>
        <select class="catalog-input" data-tt-tipo aria-label="Tipo">${[["","Todo"],["favoritas","Favoritas"],["tecnica","Técnicas"],...(grupoVisible("kyu")?[["ukemi","Caídas"]]:[]),...(grupoVisible("dan")?[["kata","Kata"]]:[])].map(([id,t])=>`<option value="${id}" ${this.tipo===id?"selected":""}>${t}</option>`).join("")}</select>
      </div>
      <button data-tt="volver" class="tt-principal" data-tt-cuenta>Ver lista (${this.visibles(plan.clase).length})</button>
      <div data-tt-listado>${this.resultados()}</div></section>`;
  },
  resultados(){
    const texto=normalizar(this.busqueda).replaceAll(" ","");
    const opciones=[...this.disponibles().values()].filter(t=>
      (!this.tipo||(this.tipo==="favoritas"?t.tipo==="tecnica"&&state.favorites.includes(t.nota):t.tipo===this.tipo))&&
      (this.grado===""||Number(this.grado)===t.grado)&&t.texto.replaceAll(" ","").includes(texto));
    if(texto){
      const orden=t=>{
        const nombre=normalizar(t.nombre).replaceAll(" ","");
        return nombre===texto?0:nombre.startsWith(texto)?1:2;
      };
      opciones.sort((a,b)=>orden(a)-orden(b));
    }
    return opciones.map(t=>`<label class="tt-elegir">${this.nombre(t)}<input type="checkbox" data-tt-agregar="${escapeHTML(t.id)}" ${plan.clase.includes(t.id)?"checked":""}></label>`).join("")||"<p>No hay coincidencias para estos filtros.</p>";
  },
  recursos(t){
    if(t.tipo==="kata")return {claves:[t.item.dan[3]],video:""};
    if(t.tipo==="ukemi"){
      const indice=caidas.findIndex(c=>variantesCaida(c).some(id=>"ukemi:"+id===t.id));
      const cambios=cambiosFichaClub("conceptos","ukemis");
      return {claves:[cambios["caida-"+indice]??caidas[indice][3]],
        video:videoDeFicha(t.item,null,fichaKihonRepaso(t.item))};
    }
    const item=filasVisibles(gradosTecnica(t.item))[0].item;
    const ficha=fichaTecnica(item);
    return {claves:ficha.claves,video:videoDeFicha(item,ficha,null)};
  },
  entrenar(s){
    const lista=this.activas();
    const pos=Math.max(0,lista.findIndex(t=>t.id===s.actual));
    const t=lista[pos];
    s.actual=t.id;
    const hecha=s.hechas.includes(t.id);
    const n=lista.filter(x=>s.hechas.includes(x.id)).length;
    const {video,claves}=this.recursos(t);
    const nota=state.notes[t.nota];
    return `<section class="tt-caja tt-activa" style="--grado:${grados[t.grado].color}">
      <div class="tt-linea"><strong>Ejercicio ${pos+1} de ${lista.length}</strong><button data-tt="pausa">Pausar</button></div>
      <progress value="${n}" max="${lista.length}" aria-label="Practicados en esta sesión"></progress>
      <small>${n} de ${lista.length} practicados</small>
      <h2>${escapeHTML(t.nombre)}</h2><p>${escapeHTML(grados[t.grado].nombre)} · ${escapeHTML(t.grupo)}</p>
      ${video?`<details data-tt-video="${video}"><summary>Ver vídeo${t.tipo==="ukemi"?" de caídas":""}</summary><div></div>
        <a class="text-button" href="https://www.youtube.com/watch?v=${video}" target="_blank" rel="noopener">Abrir en YouTube</a></details>`:""}
      <details><summary>Puntos clave</summary><ul>${claves.map(c=>`<li>${escapeHTML(c)}</li>`).join("")}</ul></details>
      ${nota?`<details><summary>Notas de la ficha</summary><p class="tt-nota">${escapeHTML(nota)}</p></details>`:""}
      <details><summary>${s.notas[t.id]?"Editar corrección":"Anotar corrección"}</summary>
        <textarea data-tt-nota rows="3" maxlength="1000" class="catalog-input" aria-label="Corrección de hoy" placeholder="¿Qué quieres recordar?">${escapeHTML(s.notas[t.id]||"")}</textarea>
        <small>Al finalizar se añadirá a las notas de la ficha.</small></details>
      <button class="tt-principal" data-tt="marcar" aria-pressed="${hecha}">${hecha?"✓ Practicado hoy · Deshacer":"Marcar como practicado"}</button>
      <div class="tt-mover"><button data-tt="antes" ${pos===0?"disabled":""}>← Anterior</button>
        ${pos<lista.length-1?'<button data-tt="despues">Siguiente →</button>':'<button data-tt="revisar">Resumen →</button>'}</div>
      <button class="tt-fin" data-tt="revisar">Revisar y finalizar</button>
    </section>`;
  },
  resumen(s,revisar){
    const lista=this.visibles(s.ids);
    const hechas=lista.filter(t=>s.hechas.includes(t.id));
    const pendientes=lista.filter(t=>!s.hechas.includes(t.id));
    const seccion=(titulo,filas)=>filas.length?`<h3>${titulo} · ${filas.length}</h3>
      <ul class="tt-lista">${filas.map(t=>`<li><div>${this.nombre(t)}${s.notas[t.id]?.trim()?`<p class="tt-nota">${escapeHTML(s.notas[t.id])}</p>`:""}</div>
      ${revisar?`<button data-tt="ir" data-id="${escapeHTML(t.id)}">Abrir</button>`:""}</li>`).join("")}</ul>`:"";
    return `<section class="tt-caja"><small>${escapeHTML(s.fecha)}</small><h2>${revisar?"Resumen de la sesión":"Última sesión"}</h2>
      <p>${hechas.length} de ${lista.length} practicados · ${lista.filter(t=>s.notas[t.id]?.trim()).length} con correcciones</p>
      ${seccion("Practicados",hechas)}${seccion("Pendientes",pendientes)}
      ${revisar?`${pendientes.length?'<label class="tt-elegir"><input type="checkbox" data-tt-conservar checked> Dejar los pendientes para la próxima clase</label>':""}
        <button class="tt-principal" data-tt="cerrar">Finalizar y guardar</button>
        <button class="tt-anadir" data-tt="seguir">Volver al entrenamiento</button>`:
        '<button class="tt-principal" data-tt="volver">Ver próxima clase</button>'}</section>`;
  },
  iniciar(){
    const ids=this.visibles(plan.clase).map(t=>t.id);
    if(!ids.length||plan.sesionTatami)return;
    plan.sesionTatami={sesion:crypto.randomUUID(),ids,hechas:[],actual:ids[0],notas:{},pausa:false,fecha:new Date().toLocaleDateString("es-ES",{timeZone:"Europe/Madrid"})};
    plan.clase=plan.clase.filter(id=>!ids.includes(id));
  },
  finalizar(s){
    const conservar=estudio.querySelector("[data-tt-conservar]")?.checked;
    const visibles=this.activas();
    const ids=visibles.map(t=>t.id);
    const reservar=s.ids.filter(id=>!ids.includes(id)||(conservar&&!s.hechas.includes(id)));
    plan.clase=[...new Set([...reservar,...plan.clase])];
    for(const t of visibles){
      if(s.hechas.includes(t.id))practica.add(t.id);
      const texto=s.notas[t.id]?.trim();
      if(texto){
        const entrada=`${s.fecha} · ${t.nombre}\n${texto}`;
        state.notes[t.nota]=[state.notes[t.nota],entrada].filter(Boolean).join("\n\n");
      }
    }
    guardarPractica();
    saveState();
    // Incluye también los cierres que todavía no ha confirmado el servidor.
    s.sesion??=crypto.randomUUID();
    const {sesion,fecha,hechas}=s;
    this.sinConfirmar.set(sesion,{sesion,fecha,ids:s.ids,hechas});
    plan.archivoTatami=[...this.sinConfirmar.values()];
    plan.resumenTatami=s;
    plan.sesionTatami=null;
  },
  accion(accion,id){
    const s=plan.sesionTatami;
    const lista=this.activas();
    const indice=lista.findIndex(t=>t.id===s?.actual);
    let modo="",arriba=true;
    switch(accion){
      case "elegir":
        this.grado=this.tipo=this.busqueda="";
        return this.pintar("elegir");
      case "volver":return this.pintar();
      case "resumen":return this.pintar("resumen");
      case "iniciar":this.iniciar();break;
      case "quitar":plan.clase=plan.clase.filter(x=>x!==id);arriba=false;break;
      case "subir":
      case "bajar":{
        const cola=this.visibles(plan.clase);
        const j=cola.findIndex(t=>t.id===id);
        const vecino=cola[j+(accion==="subir"?-1:1)];
        if(!vecino||j<0)return;
        const a=plan.clase.indexOf(id),b=plan.clase.indexOf(vecino.id);
        [plan.clase[a],plan.clase[b]]=[plan.clase[b],plan.clase[a]];
        arriba=false;
        break;
      }
      case "descartar":
        if(!s||lista.length||!window.confirm("¿Descartar la sesión que ya no está disponible y sus correcciones pendientes?"))return;
        plan.sesionTatami=null;
        break;
      default:
        if(!s||!lista.length)return;
        switch(accion){
          case "revisar":return this.pintar("revisar");
          case "seguir":s.pausa=false;break;
          case "pausa":s.pausa=true;break;
          case "ir":if(lista.some(t=>t.id===id))s.actual=id;break;
          case "antes":
          case "despues":s.actual=lista[indice+(accion==="antes"?-1:1)]?.id||s.actual;break;
          case "marcar":
            if(indice<0)return;
            s.hechas=s.hechas.includes(s.actual)?s.hechas.filter(x=>x!==s.actual):[...s.hechas,s.actual];
            arriba=false;
            break;
          case "cerrar":
            if(this.modo!=="revisar")return;
            this.finalizar(s);
            modo="resumen";
            break;
          default:return;
        }
    }
    guardarPlan();
    this.pintar(modo,arriba);
    if(accion==="marcar")estudio.querySelector("[data-tt=marcar]").scrollIntoView({block:"nearest",behavior:"instant"});
  },
  conectar(){
    estudio.addEventListener("click",e=>{
      if(e.target.closest(".al-inicio [data-seccion=tatami]")&&plan.sesionTatami?.pausa){
        plan.sesionTatami.pausa=false;
        guardarPlan();
      }
      const b=e.target.closest("[data-tt]");
      if(b)this.accion(b.dataset.tt,b.dataset.id);
    });
    dialogo.addEventListener("close",()=>{
      if(vista.pagina==="tatami"&&estudio.querySelector(".tt-abrir"))this.pintar("",false);
    });
    estudio.addEventListener("input",e=>{
      const campo=e.target;
      if(campo.matches("[data-tt-nota]")&&plan.sesionTatami){
        const s=plan.sesionTatami;
        s.notas[s.actual]=campo.value;
        campo.closest("details").querySelector("summary").textContent=campo.value.trim()?"Editar corrección":"Anotar corrección";
        guardarPlan();
      }
      if(campo.matches("[data-tt-buscar]")){
        this.busqueda=campo.value;
        estudio.querySelector("[data-tt-listado]").innerHTML=this.resultados();
      }
    });
    estudio.addEventListener("change",e=>{
      const campo=e.target;
      if(campo.matches("[data-tt-grado],[data-tt-tipo]")){
        this.grado=estudio.querySelector("[data-tt-grado]").value;
        this.tipo=estudio.querySelector("[data-tt-tipo]").value;
        estudio.querySelector("[data-tt-listado]").innerHTML=this.resultados();
      }
      if(campo.matches("[data-tt-agregar]")){
        const id=campo.dataset.ttAgregar;
        plan.clase=plan.clase.filter(x=>x!==id);
        if(campo.checked)plan.clase.push(id);
        guardarPlan();
        estudio.querySelector("[data-tt-cuenta]").textContent="Ver lista ("+this.visibles(plan.clase).length+")";
      }
    });
    estudio.addEventListener("toggle",e=>{
      const video=e.target.dataset.ttVideo;
      if(!video)return;
      e.target.querySelector("div").innerHTML=e.target.open?
        `<iframe class="kihon-video" title="Vídeo de referencia" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen src="https://www.youtube-nocookie.com/embed/${video}"></iframe>`:"";
    },true);
  }
};
