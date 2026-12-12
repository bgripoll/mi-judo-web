"use strict";

const panelAlumno={
  titulos:{examenes:"Mis exámenes",tareas:"Mi profesor me recomienda",avisos:"Avisos del club",biblioteca:"Biblioteca",tatami:"Tatami",comparaciones:"Comparaciones",kata:"Kata",grados:"Grados",perfil:"Mi perfil"},
  menu:{inicio:"Inicio",grados:"Grados",biblioteca:"Biblioteca",favoritas:"Favoritas",tatami:"Tatami"},
  iconos:{
    biblioteca:'<path d="M3 4h4v16H3zM10 4h3v16h-3zM15 5l4-1 3 15-4 1z"/>',
    tatami:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h12v12M9 3v6M9 9v12M15 15h6"/>'
  },
  grados:null,profesor:null,
  async cargar(){
    try{
      const {data,error}=await clienteClub.rpc("mi_judo_inicio_alumno");
      if(error||!Array.isArray(data?.grados))throw Error();
      this.grados=data.grados;
      this.profesor=data.profesor;
      this.resumen=data;
    }catch{this.resumen=null;}
  },
  async actualizarInicio(){
    const zona=document.querySelector("[data-inicio-club]");
    if(!zona||this.consultando===zona)return;
    this.consultando=zona;
    if(this.resumen===undefined)await this.cargar();
    this.consultando=null;
    const datos=this.resumen;
    this.resumen=undefined;
    if(!zona.isConnected)return;
    if(!datos){
      zona.innerHTML='<button class="text-button" data-reintentar-inicio>No se pudo actualizar Inicio. Reintentar</button><button class="al-enlace" data-seccion="avisos">Avisos del club</button><button class="al-enlace" data-seccion="examenes">Mis exámenes</button><button class="al-enlace" data-seccion="tareas">Mis tareas</button>';
      zona.querySelector("[data-reintentar-inicio]").onclick=()=>this.actualizarInicio();
      return;
    }
    const nivel=this.aprobado();
    const grado=nivel<0?"Cinturón blanco":this.nombre(grados[nivel]);
    estudio.querySelector(".al-saludo p").textContent=grado+(datos.profesor?" · Prof. "+datos.profesor:"");
    const {aviso,avisos,tarea,tareas,citas}=datos;
    const hoy=hoyCitasExamen();
    const cita=citas.filter(c=>c.estado==="citado").sort((a,b)=>Number(a.fecha<hoy)-Number(b.fecha<hoy)||
      (a.fecha+(a.hora||"")).localeCompare(b.fecha+(b.hora||"")))[0];
    const pendiente=citas.find(c=>c.estado==="pendiente");
    const respuesta=citas.find(c=>c.estado==="rechazado"&&!plan.descartadas?.includes(c.id));
    const actual=cita||pendiente||respuesta;
    const linea=cita?cuentaExamen(cita.fecha)+" · "+fechaCitaExamen(cita):pendiente?"Solicitud pendiente":"Respuesta del profesor";
    zona.innerHTML=`<button class="av-acceso ${aviso?.prioridad||""}" data-seccion="avisos">
      <span>Avisos del club${aviso?`<small>${aviso.prioridad==="urgente"?"Urgente · ":""}${escapeHTML(aviso.titulo)}</small>`:""}</span>
      ${avisos?`<b>${avisos} sin leer</b>`:"<span>→</span>"}</button>
      <button class="al-enlace" data-seccion="examenes"><span>Mis exámenes${actual?" · "+escapeHTML(actual.grado)+"<small>"+escapeHTML(linea)+"</small>":""}</span><b>→</b></button>
      ${tarea?`<button class="al-enlace" data-tareas-inicio data-seccion="tareas"><span>Mi profesor me recomienda<small>${tareas?escapeHTML(tarea.nombre)+(tarea.fecha?" · "+tareasClub.fecha(tarea.fecha):""):"Ver tareas completadas"}</small></span><b>${tareas||""} →</b></button>`:""}`;
    zona.classList.toggle("compacto",!aviso&&!actual);
  },
  indice(nombre){
    const clave=g=>normalizar(g).replaceAll(" ","");
    return grados.findIndex(g=>clave(g.nombre)===clave(nombre));
  },
  aprobado(){
    return Math.max(-1,...(this.grados||[]).map(g=>this.indice(g.grado)));
  },
  iniciar(guardado){
    const orden=this.aprobado();
    const siguiente=grados.findIndex((g,i)=>i>orden&&gradoVisible(i)&&tienePrograma(g));
    if(guardado&&Number.isInteger(guardado.grado)&&gradoVisible(guardado.grado)&&
       bloquesGrado(guardado.grado)[guardado.bloque]?.length){
      ultimo={grado:guardado.grado,bloque:guardado.bloque,ficha:guardado.ficha};
    }else{
      const grado=siguiente>=0?siguiente:gradoVisible(orden)?orden:ultimo.grado;
      ultimo={grado,bloque:this.primerBloque(grado)};
    }
    Object.assign(secciones,this.titulos);
    this.conectar();
  },
  primerBloque(grado){
    const bloques=bloquesGrado(grado);
    return ["tecnicas","conceptos","kata"].find(id=>bloques[id].length);
  },
  guardar(datos){
    ultimo=datos;
    try{almacenEstudio.setItem("mi-judo-ultimo-grado",JSON.stringify(datos));}
    catch{showToast("No se pudo guardar el objetivo.");}
  },
  recordar(grado,bloque,ficha){
    if(grado!==ultimo.grado)return;
    const actual=ficha??(bloque===ultimo.bloque?ultimo.ficha:null);
    if(bloque!==ultimo.bloque||actual!==ultimo.ficha)this.guardar({grado,bloque,ficha:actual});
  },
  seccion(pagina){
    return ["tecnicas","conceptos","filosofia","kata","comparaciones","repaso"].includes(pagina)?"biblioteca":pagina;
  },
  inicio(){
    const alumno=window.miJudoSesionReal.ficha;
    const actual=grados[ultimo.grado];
    const nivel=this.aprobado();
    const grado=this.grados===null?"Grado sin consultar":nivel<0?"Cinturón blanco":this.nombre(grados[nivel]);
    const bloques=bloquesGrado(ultimo.grado);
    const filas=Object.values(bloques).flat();
    const hechas=filas.filter(f=>state.mastered.includes(clave(f.item,f.grado))).length;
    const porcentaje=Math.round(100*hechas/filas.length);
    const ultima=bloques[ultimo.bloque].find(f=>clave(f.item,f.grado)===ultimo.ficha);

    return `<div class="al-inicio">
      <header class="al-saludo"><h1>Hola, ${escapeHTML(alumno.nombre)}</h1>
        <p>${grado}${this.profesor?" · Prof. "+escapeHTML(this.profesor):""}</p></header>
      <div data-inicio-club></div>
      <section class="al-meta" style="--grado:${actual.color}">
        <div class="al-fila"><span>Mi objetivo</span><button data-elegir-meta aria-expanded="false">Cambiar</button></div>
        <form hidden data-form-meta><label>Quiero preparar<select class="catalog-input" name="objetivo">${opcionesGrado(ultimo.grado)}</select></label>
        <button class="button button-dark">Guardar objetivo</button></form>
        <div class="al-fila"><h2>${this.nombre(actual)}</h2><b>${porcentaje} %</b></div>
        <progress max="100" value="${porcentaje}" aria-label="Progreso del objetivo"></progress>
        <div class="al-bloques">${["tecnicas","conceptos","kata"].filter(k=>bloques[k].length).map(k=>
          `<button data-estudiar="${k}">${nombresBloquesGrado[k]} <strong>${avanceBloqueGrado(bloques[k])}</strong></button>`).join("")}</div>
        <button class="al-continuar" data-retomar>Continuar · ${escapeHTML(ultima?.item.category?nombreTecnica(ultima.item):ultima?.item.name||nombresBloquesGrado[ultimo.bloque])} <span>→</span></button>
      </section>
      ${tatamiAlumno.acceso()}
      ${panelCitas()}
    </div>`;
  },
  nombre(g){return g.grupo==="dan"?"Negro · "+g.nombre:"Cinturón "+g.nombre.toLowerCase();},
  biblioteca(){
    const opciones=[
      ["tecnicas","Técnicas","Busca por nombre, cinturón o familia"],
      ["conceptos","Kihon","Fundamentos y conceptos"],
      ...(grupoVisible("dan")?[["kata","Kata","Programa por dan"]]:[]),
      ["filosofia","Filosofía","Principios y código moral"],
      ...(grupoVisible("kyu")?[["comparaciones","Comparaciones","Distingue técnicas parecidas"]]:[])
    ];
    return `<div class="al-biblioteca">${opciones.map(([id,nombre,sub])=>
      `<button class="al-enlace" data-seccion="${id}"><span>${nombre}<small>${sub}</small></span><b>→</b></button>`).join("")}
      <div class="al-enlace al-pendiente"><span>Repaso<small>En construcción</small></span></div></div>`;
  },
  contenido(pagina){
    if(pagina==="examenes")return '<button class="text-button al-volver" data-seccion="inicio">← Inicio</button><div data-citas-alumno="panel">Cargando exámenes…</div>';
    if(pagina==="tareas")return '<button class="text-button al-volver" data-seccion="inicio">← Inicio</button><div data-tareas-alumno></div>';
    if(pagina==="avisos")return '<button class="text-button al-volver" data-seccion="inicio">← Inicio</button><div data-tablon="lista">Cargando…</div>';
    if(pagina==="biblioteca")return estudioAlumno.buscador(pagina)+this.biblioteca();
    if(pagina==="tatami")return tatamiAlumno.contenido();
    if(pagina==="comparaciones")return panelComparaciones();
    if(pagina==="kata")return grados.map((g,i)=>{
      if(!gradoVisible(i)||g.grupo!=="dan")return "";
      const filas=bloquesGrado(i).kata;
      return filas.length?`<details class="catalog-card"><summary>${g.nombre} · ${filas.length}</summary>${listadoPrograma(filas)}</details>`:"";
    }).join("");
    if(pagina==="repaso")return "<p>Repaso en construcción.</p>";
    return "";
  },
  grado(i){
    return i===ultimo.grado?'<p class="al-actual">Mi objetivo de estudio</p>':
      `<button class="text-button" data-objetivo="${i}">Preparar este grado</button>`;
  },
  retomar(){
    estudioAlumno.filtros.delete(ultimo.grado+"-"+ultimo.bloque);
    mostrar("grados",ultimo.grado,ultimo.bloque);
    if(!ultimo.ficha)return;
    const indice=registros.findIndex(f=>clave(f.item,f.grado)===ultimo.ficha);
    const boton=estudio.querySelector(`[data-ficha="${indice}"]`);
    if(!boton)return;
    for(let n=boton.parentElement;n&&n!==estudio;n=n.parentElement)if(n.tagName==="DETAILS")n.open=true;
    boton.scrollIntoView({block:"center",behavior:"instant"});
    boton.click();
  },
  cambiar(i){
    if(!Number.isInteger(i)||!gradoVisible(i)||!tienePrograma(grados[i]))return;
    if(i!==ultimo.grado)this.guardar({grado:i,bloque:this.primerBloque(i)});
    mostrar("inicio");
  },
  conectar(){
    estudio.addEventListener("submit",e=>{
      if(!e.target.matches("[data-form-meta]"))return;
      e.preventDefault();
      this.cambiar(Number(e.target.elements.objetivo.value));
    });
    estudio.addEventListener("click",e=>{
      const b=e.target.closest("button");
      if(!b)return;
      if(b.hasAttribute("data-elegir-meta")){
        const form=estudio.querySelector("[data-form-meta]");
        form.hidden=!form.hidden;
        b.setAttribute("aria-expanded",String(!form.hidden));
        b.textContent=form.hidden?"Cambiar":"Cancelar";
        if(!form.hidden)form.elements.objetivo.focus();
      }
      if(b.dataset.objetivo)this.cambiar(Number(b.dataset.objetivo));
      if(b.dataset.estudiar)mostrar("grados",ultimo.grado,b.dataset.estudiar);
      if(b.hasAttribute("data-retomar"))this.retomar();
    });
    estudioAlumno.conectar();
    fichasAlumno.conectar();
    tatamiAlumno.conectar();
    perfilAlumno.conectar();
    this.historial();
  },
  // Solo se escribe una posición en el historial del navegador.
  // Los filtros y las referencias a fichas permanecen en esta pestaña.
  historial(){
    const pila=[];
    const sesion=Date.now();
    let posicion=-1,restaurando=false;
    history.scrollRestoration="manual";
    const guardar=()=>{
      const paso=pila[posicion];
      if(!paso||paso.ficha)return;
      paso.y=window.scrollY;
      paso.abiertos=[...estudio.querySelectorAll("details")].map(d=>d.open);
      paso.filtros=filtrosGuardados.get(paso.pagina);
    };
    const insertar=paso=>{
      pila.splice(++posicion,Infinity,paso);
      history[posicion===0?"replaceState":"pushState"]({sesion,posicion},"");
    };
    this.navegar=(pagina,grado,bloque,lectura)=>{
      if(restaurando)return;
      const paso=pila[posicion];
      if(paso&&paso.pagina===pagina&&paso.grado===grado&&paso.bloque===bloque&&paso.lectura===lectura)return;
      guardar();
      insertar({pagina,grado,bloque,lectura});
    };
    this.abrir=fila=>{
      if(vista.pagina==="grados"&&fila.grado===vista.grado)this.recordar(fila.grado,vista.bloque,clave(fila.item,fila.grado));
      if(restaurando)return;
      const ficha=clave(fila.item,fila.grado);
      if(pila[posicion]?.ficha){
        pila[posicion].ficha=ficha;
        return;
      }
      guardar();
      insertar({ficha});
    };
    dialogo.addEventListener("close",()=>{
      if(pila[posicion]?.ficha&&!dialogo.open)history.back();
    });
    window.addEventListener("popstate",e=>{
      if(e.state?.sesion!==sesion)return;
      const anterior=pila[posicion];
      guardar();
      posicion=e.state.posicion;
      const paso=pila[posicion];
      if(!paso)return;
      restaurando=true;
      try{
        if(dialogo.open)dialogo.close();
        if(paso.ficha){
          const i=registros.findIndex(f=>f&&clave(f.item,f.grado)===paso.ficha);
          estudio.querySelector(`[data-ficha="${i}"]`)?.click();
        }else if(!anterior?.ficha){
          if(paso.filtros)filtrosGuardados.set(paso.pagina,paso.filtros);
          mostrar(paso.pagina,paso.grado,paso.bloque,paso.lectura);
          estudio.querySelectorAll("details").forEach((d,i)=>d.open=paso.abiertos?.[i]??d.open);
          window.scrollTo({top:paso.y||0,behavior:"instant"});
        }
      }finally{restaurando=false;}
    });
  }
};
