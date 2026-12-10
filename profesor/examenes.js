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

function controlesValoracionDocente(item) {
  const opciones = '<option value="">Seleccionar</option>' + [...escalaDocente, ["?","Dudosa"]].map(([codigo, texto]) =>
    `<option value="${codigo}">${codigo} · ${texto}</option>`).join("");
  return `<li><label><input type="checkbox" name="pregunta-${item.indice}" data-pregunta-examen="${item.indice}" value="1">
    ${escapeHTML(item.nombre)}${item.soloExplicacion ? " (solo explicación)" : ""}</label>
    <fieldset data-valorar-examen="${item.indice}" hidden disabled>
      <select aria-label="Valoración de ${escapeHTML(item.nombre)}" name="nota-${item.indice}" required>${opciones}</select>
      <label>Observaciones<textarea class="catalog-input" name="observaciones-${item.indice}" maxlength="1000"></textarea></label>
    </fieldset></li>`;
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
    historial.innerHTML = datos.actas.length ? datos.actas.map((acta, indice) =>
      `<details class="examen-bloque"><summary>${escapeHTML(tituloActaDocente(acta))}</summary>
        <div data-ver-acta="${indice}"></div></details>`).join("") : "<p>Todavía no has cerrado actas para este alumno.</p>";
    historial.querySelectorAll("[data-ver-acta]").forEach(panel => {
      panel.parentElement.addEventListener("toggle", async () => {
        if (!panel.parentElement.open || panel.dataset.estado) return;
        panel.dataset.estado = "cargando";
        panel.textContent = "Cargando acta…";
        try {
          const acta = resultadoClub(await clienteClub.rpc("mi_judo_leer_acta_examen", {
            acta_id: datos.actas[panel.dataset.verActa].id
          }));
          if (!acta) throw new Error("El acta ya no está disponible.");
          panel.innerHTML = `<p>Evaluador: ${escapeHTML(acta.evaluador_nombre)} · Grado anterior:
            ${escapeHTML(acta.grado_anterior ?? "Sin grado registrado")} ·
            ${acta.promocion ? "Grado actualizado" : "Sin cambio de grado"}</p>
            ${Object.values(acta.notas_detalle).some(item => Object.values(item.valoraciones ?? {}).some(v => v.nota))
              ? (acta.notas_ejecucion ? `<p class="examen-nota"><strong>Observaciones generales</strong> ${escapeHTML(acta.notas_ejecucion)}</p>` : "")
              : notasActaDocente(acta.notas_ejecucion, acta.notas_conocimiento)}
            ${mostrarValoracionesActaDocente(acta)}`;
          panel.dataset.estado = "cargado";
        } catch (error) {
          panel.textContent = mensajeClub(error);
          delete panel.dataset.estado;
        }
      });
    });
    try {
      await pintarCitasDocente(citas,ficha,datos.grados,iniciarCita);
    } catch(error) {
      citas.textContent=mensajeClub(error);
    }
  };

  elegir.addEventListener("submit", async evento => {
    evento.preventDefault();
    if (editor.querySelector("form") && !window.confirm("¿Quieres descartar las notas del examen abierto?")) return;
    const objetivo = elegir.elements.objetivo.value;
    const cita = citaSeleccionada;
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
        <label>Observaciones generales<textarea class="catalog-input" name="observaciones" maxlength="4000"></textarea></label>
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
      const form = editor.querySelector("form");
      const resumen = form.querySelector("[data-resumen-examen]");
      const tecnicas = form.querySelector("[data-tecnicas-examen]");
      const kihon = form.querySelector("[data-kihon-examen]");
      const estadoKihon = form.querySelector("[data-estado-kihon]");
      const resultado = form.elements.resultado;
      form.addEventListener("focusin", e=>{if(e.target.name) editor.dataset.ultimoCampo=e.target.name;});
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
        const incompleto = [...kihon.querySelectorAll("select")].find(campo => campo.willValidate && !campo.validity.valid);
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
          const campo = form.elements.namedItem("nota-" + dudosa.indice);
          const grupo = campo.closest("details");
          if (grupo) grupo.open = true;
          campo.focus();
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
    aviso.textContent = mensajeClub(error);
  }
}

function seccionExamenDocente() {
  return `<section class="catalog-card">
    <h2>Exámenes</h2>
    <div data-citas-profesor></div>
    <span data-grado-actual hidden></span>
    <form class="club-form" data-elegir-examen hidden>
      <h3>Examen sin cita</h3>
      <label>Grado a examinar<select name="objetivo" required></select></label>
      <button class="button button-dark">Preparar examen</button>
    </form>
    <div data-editor-examen></div>
    <p data-aviso-examen role="status"></p>
    <details class="examen-bloque"><summary>Actas cerradas</summary>
      <div data-historial-examen></div>
    </details>
  </section>`;
}
