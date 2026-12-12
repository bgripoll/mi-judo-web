"use strict";

const fechaActaDocente = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid"
});

function tituloActaDocente(acta) {
  return [acta.grado_objetivo, acta.resultado, fechaActaDocente.format(new Date(acta.fecha_cierre))].join(" · ");
}

function requisitosDocentes(item) {
  return item.requisitos.map(r =>
    `${r.grado} · ${r.nombre}${r.solo_explicacion ? " (solo explicación)" : ""}`
  ).join(" / ");
}

function bloquesActaAnteriorDocente(temario, notas) {
  return [["tecnicas", "Técnicas"], ["kihon", "Kihon"]].map(([bloque, titulo]) => {
    const items = temario.filter(item => item.bloque === bloque);
    return `<details class="examen-bloque"><summary>${titulo} (${items.length})</summary>
      <ul>${items.map(item => `<li><details><summary>${escapeHTML(item.nombre)}</summary>
        <p>${escapeHTML(requisitosDocentes(item))}</p>
        ${notasActaDocente(notas[item.id]?.ejecucion, notas[item.id]?.conocimiento)}</details></li>`).join("")}</ul></details>`;
  }).join("");
}

const escalaDocente = new Map([["NS","No sabe"],["M","Mal"],["R","Regular"],["B","Bien"],["MB","Muy bien"]]);

function programaExamenDocente(temario, objetivo) {
  const porGrado = new Map();
  for (const item of temario) {
    for (const requisito of item.requisitos) {
      if (!porGrado.has(requisito.grado)) porGrado.set(requisito.grado, new Map());
      const bloque = porGrado.get(requisito.grado);
      const conocido = bloque.get(item.id);
      if (conocido) {
        conocido.nombres.add(requisito.nombre);
        conocido.soloExplicacion &&= requisito.solo_explicacion;
      } else {
        bloque.set(item.id, {id:item.id, bloque:item.bloque, grado:requisito.grado,
          nombres:new Set([requisito.nombre]), posicion:requisito.posicion ?? 0, soloExplicacion:requisito.solo_explicacion});
      }
    }
  }
  const orden = grado => {
    const kyus = ["Amarillo","Naranja","Verde","Azul","Marrón"];
    return kyus.includes(grado) ? kyus.indexOf(grado) : kyus.length + (parseInt(grado, 10) || 0);
  };
  return [...porGrado].sort(([a],[b]) => orden(b)-orden(a))
    .flatMap(([,items]) => [...items.values()].sort((a,b) => a.posicion-b.posicion))
    .map((item, indice) => ({...item, indice, actual:item.grado===objetivo,
      nombre:[...item.nombres].join(" / ")}));
}

function observacionesDocente(nombre, titulo, limite){
  return `<details class="observaciones-docente"><summary>${titulo}<small hidden> · Con notas</small></summary>
    <textarea class="catalog-input" aria-label="${titulo}" name="${nombre}" maxlength="${limite}" rows="3"></textarea>
  </details>`;
}

function controlesValoracionDocente(item) {
  const opciones = [...escalaDocente, ["?","Dudosa"]].map(([codigo, texto]) =>
    `<label class="nota-tactil" title="${texto}">
      <input type="radio" name="nota-${item.indice}" value="${codigo}" aria-label="${texto}" required>
      <span>${codigo}</span>
    </label>`).join("");
  return `<li><label><input type="checkbox" name="pregunta-${item.indice}" data-pregunta-examen="${item.indice}" value="1">
    ${escapeHTML(item.nombre)}${item.soloExplicacion ? " (solo explicación)" : ""}</label>
    <fieldset data-valorar-examen="${item.indice}" aria-label="Valoración de ${escapeHTML(item.nombre)}" hidden disabled>
      <div class="escala-tactil">${opciones}</div>
      ${observacionesDocente("observaciones-"+item.indice,"Observaciones",1000)}
    </fieldset></li>`;
}

function dudaExamenDocente(form){
  return form.querySelector('input[type="radio"][value="?"]:checked:not(:disabled)');
}

function enfocarCampoExamen(campo){
  if(!campo || campo.matches(":disabled"))return;
  for(let padre=campo.parentElement; padre; padre=padre.parentElement){
    if(padre.tagName==="DETAILS")padre.open=true;
  }
  campo.focus();
}

function valoracionesExamenDocente(form, programa) {
  const datos = new FormData(form);
  return programa.filter(item => datos.has("pregunta-" + item.indice)).map(item => ({
    ...item, valoracion:{nota:datos.get("nota-" + item.indice),
      observaciones:datos.get("observaciones-" + item.indice).trim()}
  }));
}

function faltaEliminatoriaDocente(preguntadas, bloque) {
  const notas = preguntadas.filter(item => item.bloque===bloque).map(item => item.valoracion.nota);
  if (notas.includes("NS")) return "No sabe";
  const malos = notas.filter(nota => nota==="M").length;
  const equivalentes = malos + Math.floor(notas.filter(nota => nota==="R").length / 2);
  if (equivalentes >= (bloque==="kihon" ? 1 : 2)) {
    return bloque==="kihon" ? "Un Mal o su equivalente en Kihon" : "Dos Mal o su equivalente en Técnicas";
  }
  return "";
}

function resumenExamenDocente(preguntadas) {
  const columnas = [...escalaDocente.keys(), "?"];
  const filas = [["kihon","Kihon"],["tecnicas","Técnicas"]].flatMap(([bloque,titulo]) =>
    [true,false].map(actual => {
      const items = preguntadas.filter(item => item.bloque===bloque && item.actual===actual);
      const notas = items.map(item => item.valoracion.nota);
      return `<tr><th scope="row">${titulo} · ${actual ? "Grado examinado" : "Grados anteriores"}</th>
        ${columnas.map(codigo => `<td>${notas.filter(nota => nota===codigo).length}</td>`).join("")}</tr>`;
    }));
  const kihon = faltaEliminatoriaDocente(preguntadas,"kihon");
  const tecnicas = faltaEliminatoriaDocente(preguntadas,"tecnicas");
  const eliminatoria = kihon || tecnicas;
  return `${eliminatoria ? `<p role="status"><strong>NO APTO · ${kihon ? "Kihon" : "Técnicas"}</strong> · ${eliminatoria}.</p>` : ""}
    <div class="examen-resumen"><table><thead><tr><th scope="col">Bloque</th>
      ${columnas.map(codigo => `<th scope="col">${codigo}</th>`).join("")}</tr></thead>
      <tbody>${filas.join("")}</tbody></table></div>`;
}

function bloquesExamenDocente(programa, pintar, soloBloque) {
  return [["kihon","Kihon"],["tecnicas","Técnicas"]].filter(([bloque]) => !soloBloque || bloque===soloBloque).map(([bloque,titulo]) => {
    const items = programa.filter(item => item.bloque===bloque);
    const actuales = items.filter(item => item.actual);
    const anteriores = new Map();
    for (const item of items.filter(fila => !fila.actual)) {
      if (!anteriores.has(item.grado)) anteriores.set(item.grado, []);
      anteriores.get(item.grado).push(item);
    }
    return `<section class="examen-bloque">${soloBloque==="tecnicas" ? "" : `<h4>${titulo}</h4>`}
      ${actuales.length ? `<ul>${actuales.map(pintar).join("")}</ul>` : "<p>Sin elementos de este grado.</p>"}
      ${[...anteriores].map(([grado, filas]) => `<details class="examen-bloque"><summary>${escapeHTML(grado)} (${filas.length})</summary>
        <ul>${filas.map(pintar).join("")}</ul></details>`).join("")}</section>`;
  }).join("");
}

function mostrarValoracionesActaDocente(acta) {
  const programa = programaExamenDocente(acta.temario, acta.grado_objetivo);
  const preguntas = programa.flatMap(item => {
    const valoracion = acta.notas_detalle[item.id]?.valoraciones?.[item.grado];
    return valoracion ? [{...item, valoracion}] : [];
  });
  if (!preguntas.length) return bloquesActaAnteriorDocente(acta.temario, acta.notas_detalle);
  const mostrarNotaAnterior = nota => escalaDocente.get(nota) ?? escapeHTML(String(nota));
  return bloquesExamenDocente(preguntas, ({nombre, valoracion}) =>
    `<li><strong>${escapeHTML(nombre)}</strong>
      ${valoracion.nota ? `<p>${valoracion.nota} · ${escalaDocente.get(valoracion.nota)}</p>` :
        `${valoracion.ejecucion === null ? "" : `<p>Ejecución: ${mostrarNotaAnterior(valoracion.ejecucion)}</p>`}
        <p>Conocimiento: ${mostrarNotaAnterior(valoracion.conocimiento)}</p>`}
      ${valoracion.observaciones ? `<p class="examen-nota">${escapeHTML(valoracion.observaciones)}</p>` : ""}</li>`
  ) + (preguntas.some(item => item.valoracion.nota) ? resumenExamenDocente(preguntas) : "");
}

function notasActaDocente(ejecucion, conocimiento) {
  return (ejecucion ? `<p class="examen-nota"><strong>Ejecución</strong> ${escapeHTML(ejecucion)}</p>` : "") +
    (conocimiento ? `<p class="examen-nota"><strong>Conocimiento</strong> ${escapeHTML(conocimiento)}</p>` : "");
}

async function pintarExamenDocente(zona, ficha, actualizarGrado) {
  const elegir = zona.querySelector("[data-elegir-examen]");
  const editor = zona.querySelector("[data-editor-examen]");
  const historial = zona.querySelector("[data-historial-examen]");
  const aviso = zona.querySelector("[data-aviso-examen]");

  const citas = zona.querySelector("[data-citas-profesor]");
  const ventana=zona.querySelector("dialog");
  const titulo=ventana.querySelector("h2");
  const atras=ventana.querySelector("[data-atras]");
  const actaAbierta=ventana.querySelector("[data-acta-abierta]");
  const reanudar=ventana.querySelector("[data-reanudar]");
  const titulos={inicio:"Iniciar examen",propuesta:"Proponer para examen",historial:"Exámenes realizados",
    examen:"Examen en curso",acta:"Acta de examen"};
  let vistaActual="";
  let ultimaActa=null;
  let lectura=0;

  function mostrarVista(vista){
    lectura++;
    vistaActual=vista;
    titulo.textContent=titulos[vista];
    reanudar.hidden=!editor.querySelector("form");
    ventana.querySelectorAll("[data-panel]").forEach(panel=>panel.hidden=panel.dataset.panel!==vista);
    if(!ventana.open)ventana.showModal();
    ventana.scrollTop=0;
    atras.focus({preventScroll:true});
  }
  function volver(){
    if(ventana.querySelector('[aria-busy="true"]')||elegir.querySelector("button").disabled)return;
    if(vistaActual==="acta"){
      mostrarVista("historial");
      ultimaActa?.focus();
    } else if(vistaActual==="examen"){
      mostrarVista("inicio");
    } else {
      lectura++;
      aviso.textContent="";
      ventana.close();
      zona.dispatchEvent(new CustomEvent("mi-judo-citas-actualizadas",{bubbles:true}));
    }
  }
  atras.addEventListener("click",volver);
  ventana.addEventListener("cancel",evento=>{
    evento.preventDefault();
    volver();
  });
  zona.querySelectorAll("[data-abrir-examen]").forEach(boton=>boton.addEventListener("click",()=>{
    mostrarVista(boton.dataset.abrirExamen);
  }));
  function retomar(){
    mostrarVista("examen");
    const form=editor.querySelector("form");
    enfocarCampoExamen(dudaExamenDocente(form) ?? form.ultimoCampo);
  }
  reanudar.addEventListener("click",retomar);
  ventana.querySelector("[data-alumno-examen]").textContent=ficha.nombre+" "+ficha.apellidos;
  zona.querySelectorAll("[data-abrir-examen]").forEach(b=>b.disabled=false);
  let citaSeleccionada = null;
  function iniciarCita(cita) {
    if(elegir.querySelector("button").disabled)return;
    elegir.elements.objetivo.value = cita.grado;
    if (elegir.elements.objetivo.value !== cita.grado) {
      aviso.textContent = "El grado de esta cita ya no está disponible en el programa del alumno.";
      return;
    }
    citaSeleccionada = cita;
    elegir.requestSubmit();
    citaSeleccionada = null;
  }

  const actualizar = async () => {
    const datos = resultadoClub(await clienteClub.rpc("mi_judo_preparar_examen", {ficha: ficha.id}));
    actualizarGrado(datos.grado_actual);
    elegir.elements.objetivo.innerHTML = datos.grados.map(grado =>
      `<option>${escapeHTML(grado)}</option>`).join("");
    elegir.hidden = !datos.grados.length;
    const actas=datos.actas.slice().sort((a,b)=>Date.parse(b.fecha_cierre)-Date.parse(a.fecha_cierre));
    historial.innerHTML=actas.length?actas.map((acta,indice)=>
      `<button type="button" class="fila-acta" data-id-acta="${escapeHTML(acta.id)}" data-ver-acta="${indice}">${escapeHTML(tituloActaDocente(acta))}</button>`
    ).join(""):"<p>Todavía no has cerrado actas para este alumno.</p>";
    historial.querySelectorAll("[data-ver-acta]").forEach(boton=>{
      boton.addEventListener("click",async()=>{
        ultimaActa=boton;
        mostrarVista("acta");
        const turno=lectura;
        actaAbierta.textContent="Cargando acta…";
        try {
          const acta=resultadoClub(await clienteClub.rpc("mi_judo_leer_acta_examen",{
            acta_id:actas[boton.dataset.verActa].id
          }));
          if(turno!==lectura)return;
          if(!acta)throw new Error("El acta ya no está disponible.");
          actaAbierta.innerHTML=`<h3>${escapeHTML(tituloActaDocente(acta))}</h3>
            <p>Evaluador · ${escapeHTML(acta.evaluador_nombre)}</p>
            <p>Grado anterior · ${escapeHTML(acta.grado_anterior??"Blanco")} ·
            ${acta.promocion?"Grado actualizado":"Sin cambio de grado"}</p>
            ${Object.values(acta.notas_detalle).some(item=>Object.values(item.valoraciones??{}).some(v=>v.nota))
              ? (acta.notas_ejecucion?`<p class="examen-nota"><strong>Observaciones generales</strong> ${escapeHTML(acta.notas_ejecucion)}</p>`:"")
              : notasActaDocente(acta.notas_ejecucion,acta.notas_conocimiento)}
            <section class="mx-comentario">Cargando mensaje…</section>
            ${mostrarValoracionesActaDocente(acta)}`;
          comentarioExamenDocente(actaAbierta.querySelector(".mx-comentario"),acta.id);
        } catch(error){
          if(turno===lectura)actaAbierta.textContent=mensajeClub(error);
        }
      });
    });
    try {
      await pintarCitasDocente(citas,ficha,datos.grados,iniciarCita);
    } catch(error) {
      citas.textContent=mensajeClub(error);
      ventana.querySelector("[data-agenda]").textContent=mensajeClub(error);
    }
  };

  elegir.addEventListener("submit", async evento => {
    evento.preventDefault();
    if (editor.querySelector("form") && !window.confirm("¿Quieres descartar las notas del examen abierto?")) return;
    const objetivo = elegir.elements.objetivo.value;
    const cita = citaSeleccionada;
    const programada = [...ventana.querySelectorAll("[data-agenda] [data-grado-cita]")].some(
      entrada => entrada.dataset.gradoCita === objetivo
    );
    if (!cita && programada && !window.confirm("Ya existe una cita para este grado. Si inicias un examen sin cita, la cita seguirá pendiente. ¿Continuar sin vincularla?")) return;
    const boton = elegir.querySelector("button");
    boton.disabled = true;
    aviso.textContent = "Cargando temario…";
    try {
      const temario = resultadoClub(await clienteClub.rpc("mi_judo_preparar_examen", {ficha: ficha.id, objetivo}));
      const idActa = crypto.randomUUID();
      const programa = programaExamenDocente(temario, objetivo);
      editor.innerHTML = `<form class="club-form">
        <h3>Examen de ${escapeHTML(objetivo)} · ${escapeHTML(ficha.nombre+" "+ficha.apellidos)}</h3>
        <p>Marca las técnicas y los conceptos que preguntes para abrir su valoración.</p>
        ${observacionesDocente("observaciones","Observaciones generales",4000)}
        <div data-kihon-examen>${bloquesExamenDocente(programa, controlesValoracionDocente, "kihon")}</div>
        <button type="button" class="button button-outline" data-validar-kihon>Comprobar Kihon</button>
        <p data-estado-kihon role="status"></p>
        <fieldset data-tecnicas-examen disabled hidden><legend>Técnicas</legend>
          ${bloquesExamenDocente(programa, controlesValoracionDocente, "tecnicas")}
        </fieldset>
        <section><h4>Resumen del examen</h4><p>Resuelve las valoraciones dudosas (?) antes de cerrar el acta.</p>
          <div data-resumen-examen>${resumenExamenDocente([])}</div></section>
        <label>Resultado<select name="resultado" required><option value="">Selecciona el resultado</option>
          <option value="APTO">APTO</option><option>NO APTO</option></select></label>
        <div class="ficha-controls">
          <button type="submit" class="button button-dark">Cerrar acta</button>
          <button type="button" class="button button-outline" data-volver-ficha-examen>Volver a la ficha</button>
          <button type="button" class="button button-outline" data-descartar-examen>Descartar examen</button>
        </div>
      </form>`;
      mostrarVista("examen");
      const form = editor.querySelector("form");
      const resumen = form.querySelector("[data-resumen-examen]");
      const tecnicas = form.querySelector("[data-tecnicas-examen]");
      const kihon = form.querySelector("[data-kihon-examen]");
      const estadoKihon = form.querySelector("[data-estado-kihon]");
      const resultado = form.elements.resultado;
      form.ultimoCampo=null;
      form.addEventListener("focusin", e=>{if(e.target.name)form.ultimoCampo=e.target;});
      form.addEventListener("input", e=>{
        if(e.target.matches(".observaciones-docente textarea")){
          e.target.closest("details").querySelector("small").hidden=!e.target.value.trim();
        }
      });
      form.querySelector("[data-volver-ficha-examen]").addEventListener("click",()=>{
        if(editor.getAttribute("aria-busy")!=="true") zona.dispatchEvent(new CustomEvent("mi-judo-volver-ficha",{bubbles:true}));
      });
      let kihonComprobado = false;
      function actualizarResultado() {
        const preguntas = valoracionesExamenDocente(form, programa);
        const eliminatoria = faltaEliminatoriaDocente(preguntas,"kihon") || faltaEliminatoriaDocente(preguntas,"tecnicas");
        const apto = resultado.querySelector('[value="APTO"]');
        if (eliminatoria) resultado.value = "NO APTO";
        else if (apto.disabled) resultado.value = "";
        apto.disabled = Boolean(eliminatoria);
        resumen.innerHTML = resumenExamenDocente(preguntas);
      }
      form.querySelector("[data-validar-kihon]").addEventListener("click", () => {
        const preguntas = valoracionesExamenDocente(form, programa).filter(item => item.bloque==="kihon");
        if (!preguntas.length) {
          estadoKihon.textContent = "Marca al menos una pregunta de Kihon.";
          return;
        }
        const incompleto = kihon.querySelector('input[type="radio"]:invalid:not(:disabled)');
        if (incompleto) {
          const grupo = incompleto.closest("details");
          if (grupo) grupo.open = true;
          incompleto.reportValidity();
          return;
        }
        kihonComprobado = true;
        const falta = faltaEliminatoriaDocente(preguntas,"kihon");
        tecnicas.hidden = tecnicas.disabled = false;
        estadoKihon.textContent = falta ? "Kihon eliminatorio. Puedes seguir con Técnicas. El resultado será NO APTO." : "Puedes seguir con Técnicas.";
        actualizarResultado();
      });
      form.addEventListener("change", evento => {
        const pregunta = evento.target.dataset.preguntaExamen;
        if (pregunta !== undefined) {
          const campos = form.querySelector(`[data-valorar-examen="${pregunta}"]`);
          campos.disabled = campos.hidden = !evento.target.checked;
        }
        if (pregunta === undefined && !evento.target.name.startsWith("nota-")) return;
        if (kihon.contains(evento.target)) {
          kihonComprobado = false;
          estadoKihon.textContent = "Comprueba Kihon para continuar.";
        }
        actualizarResultado();
      });
      form.addEventListener("invalid", evento => {
        const grupo = evento.target.closest("details");
        if (grupo) grupo.open = true;
      }, true);
      const cerrar = form.querySelector("[type=submit]");
      const descartar = form.querySelector("[data-descartar-examen]");
      descartar.addEventListener("click", () => {
        if (window.confirm("¿Quieres descartar el examen abierto y sus notas?")) {
          editor.replaceChildren();
          aviso.textContent = "";
          mostrarVista("inicio");
        }
      });
      form.addEventListener("submit", async eventoCierre => {
        eventoCierre.preventDefault();
        const datos = new FormData(form);
        const calificacion = datos.get("resultado");
        const preguntas = valoracionesExamenDocente(form, programa);
        if (!kihonComprobado) {
          aviso.textContent = "Comprueba Kihon antes de cerrar el acta.";
          return;
        }
        const dudosa = preguntas.find(item => item.valoracion.nota==="?");
        if (dudosa) {
          aviso.textContent = "Cambia las valoraciones «?» antes de cerrar el acta.";
          enfocarCampoExamen(dudaExamenDocente(form));
          return;
        }
        if (calificacion==="APTO" && !preguntas.some(item => item.bloque==="tecnicas")) {
          aviso.textContent = "Valora al menos una técnica antes de cerrar como APTO.";
          return;
        }
        if (!window.confirm(`¿Cerrar el acta de ${objetivo} con resultado ${calificacion}?`)) return;
        const detalle = Object.create(null);
        for (const {id, grado, valoracion} of preguntas) {
          detalle[id] ??= {valoraciones:Object.create(null)};
          detalle[id].valoraciones[grado] = valoracion;
        }
        boton.disabled = true;
        cerrar.disabled = true;
        descartar.disabled = true;
        editor.setAttribute("aria-busy", "true");
        aviso.textContent = "Guardando acta…";
        try {
          const acta = resultadoClub(await clienteClub.rpc(cita?"mi_judo_cerrar_examen_citado":"mi_judo_cerrar_examen_valorado", {
            ...(cita?{cita_id:cita.id}:{}), acta_id: idActa, ficha: ficha.id, objetivo, calificacion,
            ejecucion: datos.get("observaciones").trim(), conocimiento: "", detalle
          }));
          editor.replaceChildren();
          mostrarVista("inicio");
          if (acta.promocion) actualizarGrado(acta.grado_objetivo, acta);
          aviso.textContent = `Acta cerrada · ${acta.resultado}. ${acta.promocion ? "Grado actualizado." : "Grado sin cambios."}`;
          try {
            await actualizar();
          } catch {
            aviso.textContent += " Vuelve a abrir la ficha para actualizar el historial.";
          }
        } catch (error) {
          aviso.textContent = mensajeClub(error);
        } finally {
          boton.disabled = false;
          cerrar.disabled = false;
          descartar.disabled = false;
          editor.removeAttribute("aria-busy");
        }
      });
      aviso.textContent = "";
    } catch (error) {
      aviso.textContent = mensajeClub(error);
    } finally {
      boton.disabled = false;
    }
  });

  try {
    await actualizar();
  } catch (error) {
    zona.querySelector("[data-error-examen]").textContent=mensajeClub(error);
    aviso.textContent=mensajeClub(error);
  }
}

function seccionExamenDocente() {
  return `<section class="catalog-card acciones-docente">
    <span data-grado-actual hidden></span>
    <button type="button" class="button button-dark" data-abrir-examen="inicio" disabled>Iniciar examen</button>
    <button type="button" class="button button-outline" data-abrir-examen="propuesta" disabled>Proponer para examen</button>
    <button type="button" class="button button-outline" data-abrir-examen="historial" disabled>Exámenes realizados</button>
    <p data-error-examen role="status"></p>
    <dialog class="ventana-docente" aria-labelledby="titulo-ventana-docente">
      <header>
        <button type="button" class="text-button" data-atras>← Volver</button>
        <small data-alumno-examen></small>
        <h2 id="titulo-ventana-docente"></h2>
      </header>
      <div data-panel="inicio">
        <button type="button" class="button button-dark" data-reanudar hidden>Continuar examen en curso</button>
        <h3>Con cita</h3>
        <div data-agenda>Cargando citas…</div>
        <form class="club-form" data-elegir-examen hidden>
          <h3>Sin cita</h3>
          <label>Cinturón<select name="objetivo" required></select></label>
          <button class="button button-dark">Iniciar sin cita</button>
        </form>
      </div>
      <div data-panel="propuesta" data-citas-profesor>Cargando grados…</div>
      <div data-panel="historial" data-historial-examen>Cargando actas…</div>
      <div data-panel="acta" data-acta-abierta></div>
      <div data-panel="examen" data-editor-examen></div>
      <p data-aviso-examen role="status"></p>
    </dialog>
  </section>`;
}

async function comentarioExamenDocente(zona,id){
  const api=async extras=>resultadoClub(await clienteClub.rpc("mi_judo_comentario_examen",{acta_id:id,...extras}));
  let actual;
  try{
    actual=await api({});
  }catch{
    zona.textContent="No se pudo consultar el mensaje al alumno. Vuelve a abrir el acta.";
    return;
  }
  function pintar(aviso=""){
    const compartido=!!(actual.observaciones||actual.recomendaciones);
    zona.innerHTML=`<h3>Mensaje al alumno</h3>
      <small>El alumno ve el resultado y los textos que publiques aquí. Las notas del acta son privadas.</small>
      <form class="club-form">
        <label>Observaciones<textarea class="catalog-input" name="comentario" rows="3" maxlength="2000"></textarea></label>
        <label>Recomendaciones de estudio<textarea class="catalog-input" name="estudio" rows="3" maxlength="2000"></textarea></label>
        <button class="button button-dark" type="submit">${compartido?"Actualizar mensaje":"Publicar para el alumno"}</button>
        ${compartido?'<button class="text-button" type="button" data-retirar-mensaje>Retirar mensaje</button>':""}
        <p role="status">${aviso}</p>
      </form>`;
    const form=zona.querySelector("form");
    const campos=form.elements;
    campos.comentario.value=actual.observaciones;
    campos.estudio.value=actual.recomendaciones;
    const estado=form.querySelector("[role=status]");
    async function guardar(accion){
      if(zona.getAttribute("aria-busy")==="true")return;
      const comentario=campos.comentario.value.trim(),estudio=campos.estudio.value.trim();
      if(accion==="publicar"&&!comentario&&!estudio){estado.textContent="Escribe una observación o una recomendación.";return;}
      if(!confirm(accion==="publicar"?"¿Compartir estos textos con el alumno?":"¿Retirar el mensaje del historial del alumno?"))return;
      zona.setAttribute("aria-busy","true");
      for(const c of campos)c.disabled=true;
      try{
        actual=await api({accion,version_anterior:actual.revision,comentario,estudio});
        pintar(accion==="publicar"?"Mensaje publicado.":"Mensaje retirado.");
      }catch(e){
        estado.textContent=mensajeClub(e);
        for(const c of campos)c.disabled=false;
      }finally{zona.removeAttribute("aria-busy");}
    }
    form.onsubmit=e=>{e.preventDefault();guardar("publicar");};
    const retirar=form.querySelector("[data-retirar-mensaje]");
    if(retirar)retirar.onclick=()=>guardar("retirar");
  }
  pintar();
}
