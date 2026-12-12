"use strict";

function editorTareas(raiz,ficha,pendientes,enviar,cancelar){
  const opciones=[];
  const seleccion=new Set();
  const niveles=[];
  grados.forEach((g,i)=>{
    if(ficha.alcance!=="ambos"&&ficha.alcance!==g.grupo)return;
    niveles.push(g.nombre);
    const filas=bloquesGrado(i);
    for(const [bloque,lista] of [["tecnicas",filas.tecnicas],["kihon",filas.conceptos]]){
      for(const {item} of lista){
        const nombre=item.name;
        const asignada=pendientes.some(t=>t.grado===g.nombre&&t.bloque===bloque&&t.nombre===nombre);
        opciones.push({grado:g.nombre,bloque,nombre,asignada});
      }
    }
  });
  raiz.innerHTML=`<form class="club-form tr-form">
    <h3>Recomendar tareas</h3>
    <div class="tr-filtros"><select name="nivel" aria-label="Cinturón">
      <option value="">Grados</option>${niveles.map(n=>`<option>${escapeHTML(n)}</option>`).join("")}</select>
      <select name="tipo" aria-label="Contenido"><option value="">Todo</option><option value="tecnicas">Técnicas</option><option value="kihon">Kihon</option></select></div>
    <input class="catalog-input" type="search" aria-label="Buscar contenido" name="buscar" placeholder="Buscar técnica o Kihon">
    <div class="tr-opciones"></div><small data-seleccion></small><div class="tr-resumen"></div>
    <label>Ejercicio libre (opcional)<input class="catalog-input" name="ejercicio" maxlength="150" placeholder="Ejercicio para la próxima clase"></label>
    <label>Indicaciones para todas las tareas<textarea class="catalog-input" name="nota" rows="3" maxlength="1200"></textarea></label>
    <label>Fecha recomendada (opcional)<input type="date" name="fecha"></label>
    <p role="alert"></p>
    <div class="tr-acciones"><button class="button button-dark" type="submit">Enviar tareas</button>
    <button class="text-button" type="button">Cancelar</button></div>
  </form>`;
  const form=raiz.querySelector("form"),f=form.elements;
  const caja=raiz.querySelector(".tr-opciones");
  const texto=t=>normalizar(t).replaceAll(" ","");
  function contar(){
    const n=seleccion.size+Number(!!f.ejercicio.value.trim());
    raiz.querySelector("[data-seleccion]").textContent=n===1?"1 tarea seleccionada":n+" tareas seleccionadas";
    const resumen=raiz.querySelector(".tr-resumen");
    resumen.innerHTML=[...seleccion].map(i=>`<button class="text-button" type="button" data-quitar-tarea="${i}">${escapeHTML(opciones[i].nombre)} · ${opciones[i].grado} ×</button>`).join("");
    resumen.querySelectorAll("button").forEach(b=>b.onclick=()=>{
      seleccion.delete(Number(b.dataset.quitarTarea));filtrar();contar();
    });
  }
  function filtrar(){
    const buscar=texto(f.buscar.value);
    caja.innerHTML=opciones.map((o,i)=>{
      if(f.nivel.value&&f.nivel.value!==o.grado||f.tipo.value&&f.tipo.value!==o.bloque||!texto(o.nombre).includes(buscar))return "";
      return `<label><input type="checkbox" value="${i}" ${o.asignada?"disabled":seleccion.has(i)?"checked":""}>
        <span>${escapeHTML(o.nombre)}<small>${o.grado} · ${o.bloque==="tecnicas"?"Técnica":"Kihon"}${o.asignada?" · Pendiente":""}</small></span></label>`;
    }).join("")||"<p>Sin coincidencias.</p>";
    caja.scrollTop=0;
  }
  f.nivel.onchange=f.tipo.onchange=f.buscar.oninput=filtrar;
  f.buscar.onkeydown=e=>{if(e.key==="Enter")e.preventDefault();};
  f.ejercicio.oninput=contar;
  caja.onchange=e=>{
    const i=Number(e.target.value);
    if(e.target.checked)seleccion.add(i);else seleccion.delete(i);
    contar();
  };
  form.querySelector(".tr-acciones button[type=button]").onclick=cancelar;
  form.onsubmit=e=>{
    e.preventDefault();
    const items=[...seleccion].map(i=>{
      const {grado,bloque,nombre}=opciones[i];
      return {grado,bloque,nombre};
    });
    if(f.ejercicio.value.trim())items.push({bloque:"ejercicio",nombre:f.ejercicio.value.trim()});
    if(!items.length||items.length>30){
      raiz.querySelector("[role=alert]").textContent="Selecciona entre 1 y 30 tareas.";
      return;
    }
    enviar({items,nota:f.nota.value.trim(),fecha:f.fecha.value||null});
  };
  filtrar();
  contar();
}
