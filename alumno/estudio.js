"use strict";

// Catálogo y programas de la sesión activa. Los datos se crean tras cargar catalogo.js.
const estudioAlumno={
  filtros:new Map(),
  recientes:[],
  indice:null,
  practicas:null,
  aprendida(f){return state.mastered.includes(clave(f.item,f.grado));},
  porPracticar(f){
    if(!this.practicas){
      this.practicas=new Map();
      grados.forEach((g,i)=>{
        if(!gradoVisible(i))return;
        for(const t of tareasPracticas(i)){
          const id=clave(t.item,i);
          if(!this.practicas.has(id))this.practicas.set(id,[]);
          this.practicas.get(id).push(t.id);
        }
      });
    }
    return this.practicas.get(clave(f.item,f.grado))?.some(id=>!practica.has(id))||false;
  },
  cumple(f,estado){
    if(estado==="pendientes")return !this.aprendida(f);
    if(estado==="aprendidos")return this.aprendida(f);
    if(estado==="practica")return this.porPracticar(f);
    return true;
  },
  tarjetas(){
    const aprobados=new Set((panelAlumno.grados||[]).map(g=>panelAlumno.indice(g.grado)));
    return [["kyu","Kyus"],["dan","Danes"]].filter(([grupo])=>grupoVisible(grupo)).map(([grupo,nombre])=>
      `<section class="al-grados"><h2>${nombre}</h2><div class="al-grilla">${grados.map((g,i)=>{
        if(g.grupo!==grupo)return "";
        const filas=Object.values(bloquesGrado(i)).flat();
        const n=filas.filter(f=>this.aprendida(f)).length;
        const porcentaje=Math.round(n*100/filas.length);
        return `<button data-grado="${i}" style="--cinta:${g.color}" class="al-grado${i===ultimo.grado?" al-objetivo":""}">
          <span class="al-linea"><strong>${g.nombre}</strong><span>${porcentaje} %</span></span>
          <progress value="${n}" max="${filas.length}" aria-label="Aprendizaje de ${g.nombre}"></progress>
          <span class="al-linea"><small>${n} de ${filas.length} aprendidos</small><span class="al-marcas">
          ${aprobados.has(i)?"<b>Aprobado</b>":""}${i===ultimo.grado?"<b>Mi objetivo</b>":""}<b data-cita-nivel="${i}" hidden></b></span></span></button>`;
      }).join("")}</div></section>`).join("")+'<p data-error-niveles role="status"></p>';
  },
  async citas(){
    const aviso=estudio.querySelector("[data-error-niveles]");
    if(!aviso)return;
    try{
      const {citas}=await leerCitasExamen();
      if(!aviso.isConnected)return;
      for(const c of citas){
        if(c.alumno!==accesoEstudio.id||!["pendiente","citado"].includes(c.estado))continue;
        const etiqueta=estudio.querySelector(`[data-cita-nivel="${panelAlumno.indice(c.grado)}"]`);
        if(etiqueta){
          etiqueta.hidden=false;
          etiqueta.textContent=c.estado==="citado"?"Examen convocado":"Examen solicitado";
        }
      }
    }catch{aviso.textContent="No se han podido consultar los exámenes.";}
  },
  estados(){
    return [["","Todos"],["pendientes","Pendientes"],["aprendidos","Aprendidos"],["practica","Por practicar"]];
  },
  programa(i,bloque){
    const temario=grado=>{
      const filas=bloquesGrado(grado)[bloque];
      if(!filas.length)return "";
      const html=bloque==="tecnicas"?[...gruposDePrograma(filas,"familia")].map(([familia,grupo])=>
        `<details class="familia-grado al-familia"><summary>${escapeHTML(familia)} <span data-total-familia></span></summary>${listadoPrograma(grupo)}</details>`
      ).join(""):listadoPrograma(filas);
      if(grado===i)return `<section data-temario="${grado}">${html}</section>`;
      return `<details data-temario="${grado}" class="al-previo"><summary>${grados[grado].nombre} <span data-total-anterior></span></summary>${html}</details>`;
    };
    const principal=temario(i);
    const previos=grados.map((_,j)=>j).slice(0,i).reverse().filter(gradoVisible).map(temario).join("");
    return `<section class="al-programa">
      <div class="al-estados" role="group" aria-label="Filtrar temario">${this.estados().map(([valor,t])=>`<button data-filtrar="${valor}">${t}</button>`).join("")}</div>
      <p data-resumen-filtro role="status"></p>
      ${bloque==="kata"?`<p>${escapeHTML(temarioDanes[i-programa.length].kata)}</p>`:""}
      ${principal}
      ${previos?`<section class="al-anteriores"><h3>Grados anteriores</h3>${previos}</section>`:""}
    </section>`;
  },
  filtrar(){
    const zona=estudio.querySelector(".al-programa");
    if(!zona)return;
    const filtro=this.filtros.get(vista.grado+"-"+vista.bloque)||"";
    zona.querySelectorAll("[data-filtrar]").forEach(b=>b.setAttribute("aria-pressed",String(filtro===b.dataset.filtrar)));
    const filas=nodo=>[...nodo.querySelectorAll("button[data-ficha]")].map(b=>registros[b.dataset.ficha]);
    for(const b of zona.querySelectorAll("button[data-ficha]")){
      b.closest("li").hidden=!this.cumple(registros[b.dataset.ficha],filtro);
    }
    for(const grupo of zona.querySelectorAll(".al-familia,.al-previo")){
      const todos=filas(grupo);
      const n=todos.filter(f=>this.cumple(f,filtro)).length;
      grupo.hidden=!n;
      grupo.querySelector("summary span").textContent=filtro?n+" de "+todos.length:avanceBloqueGrado(todos);
    }
    const anteriores=zona.querySelector(".al-anteriores");
    if(anteriores)anteriores.hidden=!anteriores.querySelector(".al-previo:not([hidden])");
    const visibles=filas(zona.querySelector("[data-temario]")).filter(f=>this.cumple(f,filtro)).length;
    zona.querySelector("[data-resumen-filtro]").textContent=visibles?
      grados[vista.grado].nombre+" · "+visibles+(visibles===1?" contenido":" contenidos")+(filtro||vista.bloque!=="tecnicas"?"":" · Progreso por familia"):
      "Sin coincidencias en "+grados[vista.grado].nombre+". Prueba otro filtro.";
  },
  construirIndice(){
    if(this.indice)return this.indice;
    const indice=[];
    const agregar=(tipo,filas)=>{
      if(!filas.length)return;
      const item=filas[0].item;
      const titulo=tipo==="tecnicas"?nombreTecnica(item):tipo==="conceptos"?nombreKihon(item):item.name;
      const ficha=tipo==="tecnicas"?fichaTecnica(item):tipo==="conceptos"?fichaKihonRepaso(item):null;
      const nombres=[titulo,...filas.map(f=>f.item.name)].map(n=>normalizar(n).replaceAll(" ",""));
      const traducciones=[ficha?.traduccion,tipo==="tecnicas"?textoManualTecnica(item)?.[1]:"",...filas.map(f=>f.item.dan?.[3])];
      const traduccion=traducciones.find(Boolean)||"";
      const texto=normalizar([titulo,...traducciones,ficha?.concepto,ficha?.oral,
        ...filas.flatMap(({item:t})=>[t.name,t.summary,t.roman,t.definition,t.category,t.dan?.[2],
          ...(t.items||[]).flatMap(p=>[p.title,p.text]),t.id==="ukemis"?caidas.flat().join(" "):""])].join(" "));
      indice.push({tipo,filas,titulo,nombres,traduccion,texto});
    };
    for(const grupo of catalogoUnificado.values())agregar("tecnicas",filasVisibles(grupo));
    for(const grupo of kihonUnificado.values())agregar("conceptos",filasVisibles(grupo));
    grados.forEach((g,i)=>{
      if(gradoVisible(i))for(const fila of bloquesGrado(i).kata)agregar("kata",[fila]);
    });
    this.indice=indice;
    return indice;
  },
  buscador(pagina){
    const general=pagina==="biblioteca";
    const opciones=grados.map((g,i)=>gradoVisible(i)&&(general||bloquesGrado(i)[pagina].length)?`<option value="${i}">${g.nombre}</option>`:"").join("");
    return `<section class="al-busqueda">
      <input id="buscar" type="search" class="catalog-input" autocomplete="off" placeholder="Nombre, traducción o palabra clave" aria-label="Buscar en ${secciones[pagina]}">
      <div class="al-opciones"><details><summary>Filtros</summary>
      <div class="al-selectores">
      ${general?`<label>Contenido<select id="filtro-tipo"><option value="">Todo</option><option value="tecnicas">Técnicas</option><option value="conceptos">Kihon</option>${grupoVisible("dan")?'<option value="kata">Kata</option>':""}</select></label>`:""}
      <label>Cinturón<select id="filtro-grado"><option value="">Todos</option>${opciones}</select></label>
      ${pagina==="tecnicas"?`<label>Familia<select id="filtro-familia"><option value="">Todas</option>${familias.map(f=>`<option>${f}</option>`).join("")}</select></label>`:""}
      <label>Estado<select id="filtro-estado">${this.estados().map(([v,n])=>`<option value="${v}">${n}</option>`).join("")}</select></label>
      </div></details><button class="text-button" data-limpiar hidden>Limpiar</button></div>
      <div data-recientes></div><div id="resultados"></div></section>`;
  },
  resultados(){
    const zona=estudio.querySelector(".al-busqueda");
    if(!zona)return;
    const campos=Object.fromEntries([...zona.querySelectorAll("input,select")].map(c=>[c.id,c.value]));
    filtrosGuardados.set(vista.pagina,campos);
    const general=vista.pagina==="biblioteca";
    const tipo=general?campos["filtro-tipo"]:vista.pagina;
    const estado=campos["filtro-estado"],grado=campos["filtro-grado"],familia=campos["filtro-familia"];
    const consulta=normalizar(campos.buscar);
    const unida=consulta.replaceAll(" ","");
    const filtros=[...zona.querySelectorAll("select")].filter(s=>s.value).map(s=>s.selectedOptions[0].textContent);
    const activo=!!(consulta||filtros.length);
    zona.querySelector("[data-limpiar]").hidden=!activo;
    zona.querySelector("summary").textContent=["Filtros",...filtros].join(" · ");
    const opciones=estudio.querySelector(".al-biblioteca");
    if(opciones)opciones.hidden=activo;
    const recientes=zona.querySelector("[data-recientes]");
    recientes.innerHTML=general&&!activo&&this.recientes.length?
      `<small>Consultas recientes</small>${this.recientes.map(t=>`<button data-reciente="${escapeHTML(t)}">${escapeHTML(t)}</button>`).join("")}`:"";
    const destino=zona.querySelector("#resultados");
    registros=[];
    if(general&&!activo){destino.replaceChildren();return;}
    const filas=[];
    for(const entrada of this.construirIndice()){
      if(tipo&&entrada.tipo!==tipo)continue;
      const disponibles=entrada.filas.filter(f=>(grado===""||f.grado===Number(grado))&&
        (!familia||f.item.category===familia)&&this.cumple(f,estado));
      if(!disponibles.length)continue;
      const {nombres,texto,traduccion}=entrada;
      const prioridad=!consulta?0:nombres.includes(unida)?0:nombres.some(n=>n.startsWith(unida))?1:
        normalizar(traduccion).startsWith(consulta)?2:nombres.some(n=>n.includes(unida))?3:
        consulta.split(" ").every(t=>texto.includes(t))?4:5;
      if(prioridad===5)continue;
      const fila=disponibles.find(f=>f.grado===ultimo.grado)||disponibles[0];
      filas.push({entrada,prioridad,fila,disponibles});
    }
    filas.sort((a,b)=>a.prioridad-b.prioridad||a.entrada.titulo.localeCompare(b.entrada.titulo,"es"));
    destino.innerHTML=`<p role="status">${filas.length?filas.length+(filas.length===1?" resultado":" resultados"):"Sin coincidencias. Prueba otro término o limpia los filtros."}</p>
      <ul class="fichas-list">${filas.map(({entrada:e,fila,disponibles})=>{
        const i=registros.push(fila)-1;
        const etiquetas=(estado?disponibles:e.filas).map(f=>grados[f.grado].nombre).join(" · ");
        const meta=[nombresBloquesGrado[e.tipo],fila.item.category||fila.item.dan?.[2],etiquetas].filter(Boolean).join(" · ");
        return `<li><button data-ficha="${i}"><strong>${escapeHTML(e.titulo)}</strong>
          ${e.traduccion?`<span>${escapeHTML(e.traduccion)}</span>`:""}<small>${escapeHTML(meta)}</small></button></li>`;
      }).join("")}</ul>`;
  },
  conectar(){
    estudio.addEventListener("click",e=>{
      const boton=e.target.closest("button");
      if(!boton)return;
      if(boton.hasAttribute("data-filtrar")){
        this.filtros.set(vista.grado+"-"+vista.bloque,boton.dataset.filtrar);
        this.filtrar();
      }
      if(boton.matches("[data-reciente],[data-limpiar]")){
        const zona=boton.closest(".al-busqueda");
        zona.querySelectorAll("select").forEach(s=>s.value="");
        const campo=zona.querySelector("input");
        campo.value=boton.dataset.reciente||"";
        this.resultados();
        campo.focus();
      }
      if(boton.hasAttribute("data-ficha")&&boton.closest(".al-busqueda")){
        const texto=estudio.querySelector("#buscar").value.trim();
        if(texto&&texto.length<=60)this.recientes=[texto,...this.recientes.filter(t=>normalizar(t)!==normalizar(texto))].slice(0,4);
      }
    });
    estudio.addEventListener("change",e=>{
      if(e.target.matches(".al-busqueda select"))this.resultados();
    });
    document.addEventListener("change",e=>{
      if(e.target.matches("[data-practica],[data-aprendida],[data-caida]"))queueMicrotask(()=>this.filtrar());
    });
    dialogo.addEventListener("close",()=>this.resultados());
  }
};
