"use strict";

const fichasAlumno={
  indices:[],posicion:0,base:0,
  abrir(boton,i){
    // Una serie abarca el bloque de un grado, o el listado de origen completo.
    const lista=boton.closest("[data-temario]")||estudio;
    this.indices=[...new Set([...lista.querySelectorAll("[data-ficha]")]
      .filter(b=>!b.closest("[hidden]")).map(b=>Number(b.dataset.ficha)))];
    if(!this.indices.includes(i))this.indices=[i];
    this.base=registros.length;
    this.posicion=this.indices.indexOf(i);
    this.pintar(boton.dataset.pestanaInicial||"estudio");
  },
  pintar(pestana){
    const i=this.indices[this.posicion];
    // Las casillas de otros grados agregan registros auxiliares al abrir la ficha.
    registros.length=this.base;
    const fila=registros[i];
    panelAlumno.abrir(fila);
    if(fila.item.dan?.[0].includes("-kt-"))fichaDan(i);
    else abrirFicha(i);
    const cabecera=dialogo.querySelector(".tai-cabecera");
    const texto=dialogo.querySelector(".tai-contenido");
    const estrella=texto.querySelector("[data-estrella]");
    const video=texto.querySelector(".tai-media");
    const notas=texto.querySelector("#nota-clase").closest("details");
    const seguimiento=texto.querySelectorAll("[data-seguimiento]");
    const actual=texto.querySelector(`[data-aprendida="${i}"]`);
    const tatami=texto.querySelectorAll("[data-plan-clase]");
    const titulo=cabecera.querySelector("div");
    const linea=titulo.querySelector("p:last-child");
    if(linea&&!fila.item.dan?.[0].includes("-kt-"))linea.textContent+=" · "+grados[fila.grado].nombre;
    const traduccion=titulo.querySelector(".tai-traduccion");
    if(traduccion)texto.prepend(traduccion);
    if(estrella){
      cabecera.append(estrella);
      this.estrella(estrella);
    }
    const accesos=document.createElement("div");
    accesos.className="fa-acciones";
    const rapido=(input,nombre)=>{
      const label=document.createElement("label");
      label.append(input.cloneNode(),nombre);
      accesos.append(label);
    };
    if(actual)rapido(actual,fila.item.category?"Aprendida":"Estudiado");
    if(tatami.length===1)rapido(tatami[0],"Próxima clase");
    if(!actual&&texto.querySelector("[data-caida]")){
      accesos.innerHTML='<button data-ir-panel="practica">Práctica por caída →</button>';
    }
    const paneles={estudio:texto};
    if(video?.textContent.trim())paneles.video=video;
    else video?.remove();
    const practica=document.createElement("div");
    for(const seccion of seguimiento){
      if(seccion.querySelector("[data-aprendida]")&&seccion.querySelector("h3")){
        seccion.querySelector("h3").textContent=fila.item.category?"Aprendida por grado":"Estudiado por grado";
      }
      if(seccion.querySelector("input,[data-progreso-ukemi]"))practica.append(seccion);
      else seccion.remove();
    }
    paneles.practica=practica;
    const nota=document.createElement("div");
    notas.querySelector("summary").remove();
    notas.querySelector("small").textContent="La nota se guarda automáticamente. Si no hay conexión, mantén la página abierta hasta que se sincronice.";
    nota.append(...notas.childNodes);
    notas.remove();
    paneles.notas=nota;
    const pestanas=document.createElement("div");
    pestanas.setAttribute("role","tablist");
    pestanas.setAttribute("aria-label","Contenido de la ficha");
    pestanas.className="fa-opciones";
    const cuerpo=document.createElement("div");
    cuerpo.className="fa-cuerpo";
    const titulos={estudio:"Estudiar",video:"Vídeo",practica:"Practicar",notas:"Notas"};
    for(const [id,panel] of Object.entries(paneles)){
      const boton=document.createElement("button");
      boton.id="fa-"+id;
      boton.dataset.panel=id;
      boton.setAttribute("role","tab");
      boton.textContent=titulos[id];
      panel.id="fa-cuerpo-"+id;
      panel.classList.add("tai-contenido");
      panel.setAttribute("role","tabpanel");
      panel.setAttribute("aria-labelledby",boton.id);
      panel.tabIndex=0;
      boton.setAttribute("aria-controls",panel.id);
      pestanas.append(boton);
      cuerpo.append(panel);
    }
    const pie=document.createElement("footer");
    pie.className="fa-pie";
    pie.innerHTML=`<button data-paso="-1" ${this.posicion===0?"disabled":""}>← Anterior</button>
      <span aria-live="polite">${this.posicion+1} de ${this.indices.length}</span>
      <button data-paso="1" ${this.posicion+1===this.indices.length?"disabled":""}>Siguiente →</button>`;
    dialogo.classList.add("fa-abierta");
    dialogo.append(accesos,pestanas,cuerpo,pie);
    this.elegir(paneles[pestana]?pestana:"estudio");
  },
  estrella(b){
    const activa=b.getAttribute("aria-pressed")==="true";
    b.className="fa-estrella";
    b.textContent=activa?"★":"☆";
    b.title=activa?"Quitar de favoritas":"Guardar en favoritas";
    b.setAttribute("aria-label",b.title);
  },
  elegir(id){
    this.panel=id;
    dialogo.querySelectorAll("[data-panel]").forEach(b=>{
      const activo=b.dataset.panel===id;
      b.setAttribute("aria-selected",String(activo));
      b.tabIndex=activo?0:-1;
      dialogo.querySelector("#"+b.getAttribute("aria-controls")).hidden=!activo;
    });
    const marco=dialogo.querySelector("[data-video-src]");
    if(marco){
      if(id==="video"&&!marco.hasAttribute("src"))marco.src=marco.dataset.videoSrc;
      if(id!=="video"&&marco.hasAttribute("src"))marco.removeAttribute("src");
    }
    dialogo.querySelector(".fa-cuerpo").scrollTop=0;
  },
  paso(n){
    const siguiente=this.posicion+n;
    if(siguiente<0||siguiente>=this.indices.length)return;
    this.posicion=siguiente;
    this.pintar(this.panel);
    const boton=dialogo.querySelector(`[data-paso="${n}"]`);
    (boton.disabled?dialogo.querySelector('[aria-selected="true"]'):boton).focus({preventScroll:true});
  },
  favoritas(){
    const contenedor=document.getElementById("resultados");
    registros=[];
    const grupos=new Map();
    for(const filas of catalogoUnificado.values()){
      const visibles=filasVisibles(filas);
      if(!visibles.length)continue;
      const fila=visibles.find(f=>f.grado===ultimo.grado)||visibles[0];
      const id=idsFichaTecnica.get(clave(fila.item,fila.grado));
      if(!state.favorites.includes(id))continue;
      const familia=fila.item.category;
      if(!grupos.has(familia))grupos.set(familia,[]);
      grupos.get(familia).push({fila,id,visibles});
    }
    const bloques=[["Nage-waza",familias.slice(0,5)],["Katame-waza",familias.slice(5)]];
    const otros=[...grupos.keys()].filter(f=>!familias.includes(f));
    if(otros.length)bloques.push(["Otras técnicas",otros]);
    const html=bloques.map(([nombre,tipos])=>{
      const lista=tipos.filter(t=>grupos.has(t));
      if(!lista.length)return "";
      return `<section class="fa-grupo"><h2>${nombre}</h2>${lista.map(t=>
        `<h3>${escapeHTML(t)}</h3>${grupos.get(t).map(({fila,id,visibles})=>{
          const i=registros.push(fila)-1;
          const item=fila.item;
          const nombre=escapeHTML(nombreTecnica(item));
          const clase="tecnica:"+clave(item,fila.grado);
          const enlace=(panel,etiqueta)=>`<button data-ficha="${i}" data-pestana-inicial="${panel}" aria-label="${etiqueta} · ${nombre}">${etiqueta}</button>`;
          return `<article class="fa-tarjeta">
            <div><button data-ficha="${i}"><strong>${nombre}</strong><small>${visibles.map(f=>grados[f.grado].nombre).join(" · ")}</small></button>
            <button data-quitar-favorita="${i}" aria-label="Quitar ${nombre} de favoritas">★</button></div>
            <div>${enlace("video","Vídeo")}${enlace("notas",state.notes[id]?"Ver nota":"Anotar")}
            ${item.dan?.[4]||item.dan?.[5]?"":casillaClase(clase)}</div></article>`;
        }).join("")}`).join("")}</section>`;
    }).join("");
    contenedor.innerHTML=html?`<p class="fa-total">${registros.length===1?"1 técnica favorita":registros.length+" técnicas favoritas"}</p>${html}`:
      '<section class="catalog-card"><h2>Tu repertorio</h2><p>Pulsa la estrella de una técnica para tenerla aquí.</p><button class="button button-dark" data-seccion="tecnicas">Explorar técnicas</button></section>';
  },
  conectar(){
    dialogo.addEventListener("click",e=>{
      const b=e.target.closest("button");
      if(!b)return;
      if(b.dataset.paso)this.paso(Number(b.dataset.paso));
      if(b.dataset.panel||b.dataset.irPanel)this.elegir(b.dataset.panel||b.dataset.irPanel);
    });
    dialogo.addEventListener("keydown",e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest("input,textarea,select,iframe"))return;
      const tabs=[...dialogo.querySelectorAll("[data-panel]")];
      if(!tabs.length)return;
      const paso={ArrowLeft:-1,ArrowRight:1}[e.key];
      if(!paso)return;
      e.preventDefault();
      if(e.target.matches("[data-panel]")){
        const tab=tabs[(tabs.indexOf(e.target)+paso+tabs.length)%tabs.length];
        this.elegir(tab.dataset.panel);
        tab.focus();
      }else this.paso(paso);
    });
    let toque;
    dialogo.addEventListener("touchcancel",()=>{toque=null;});
    dialogo.addEventListener("touchstart",e=>{
      toque=e.touches.length===1&&e.target.closest(".fa-cuerpo")&&!e.target.closest("button,input,textarea,iframe,a,summary,label")?e.touches[0]:null;
    },{passive:true});
    dialogo.addEventListener("touchend",e=>{
      if(!toque||!e.changedTouches.length)return;
      const dx=e.changedTouches[0].clientX-toque.clientX;
      const dy=e.changedTouches[0].clientY-toque.clientY;
      toque=null;
      if(Math.abs(dx)>75&&Math.abs(dx)>2*Math.abs(dy)&&!window.getSelection()?.toString())this.paso(dx<0?1:-1);
    },{passive:true});
    dialogo.addEventListener("close",()=>{
      dialogo.classList.remove("fa-abierta");
      toque=null;
      this.indices=[];
    });
    estudio.addEventListener("click",e=>{
      const b=e.target.closest("[data-quitar-favorita]");
      if(!b)return;
      const {item,grado}=registros[b.dataset.quitarFavorita];
      const id=idsFichaTecnica.get(clave(item,grado));
      state.favorites=state.favorites.filter(x=>x!==id);
      saveState();
      this.favoritas();
    });
  }
};
