const WHATSAPP_NUMBER = "5493413103691";
const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
let revealsListos = false;
const Academic = {
  periods: ["2026-1", "2026-2"],
  statuses: ["Aprobada", "En curso", "Pendiente"],
  normalize(raw) {
    if (!Array.isArray(raw)) return null;
    const ids = new Set();
    return raw
      .filter(
        (s) =>
          s &&
          typeof s.id === "string" &&
          typeof s.name === "string" &&
          s.name.trim() &&
          !ids.has(s.id) &&
          ids.add(s.id),
      )
      .slice(0, 30)
      .map((s) => ({
        id: s.id,
        name: s.name.slice(0, 60),
        courses: Array.isArray(s.courses)
          ? s.courses
              .filter(
                (c) =>
                  c &&
                  typeof c.name === "string" &&
                  c.name.trim() &&
                  this.periods.includes(c.period) &&
                  this.statuses.includes(c.status),
              )
              .slice(0, 60)
              .map((c) => ({
                name: c.name.slice(0, 70),
                period: c.period,
                status: c.status,
                grade:
                  typeof c.grade === "number" &&
                  Number.isFinite(c.grade) &&
                  c.grade >= 0 &&
                  c.grade <= 10
                    ? c.grade
                    : null,
              }))
          : [],
      }));
  },
  rows(student, period) {
    return (student?.courses || []).filter(
      (c) => period === "all" || c.period === period,
    );
  },
  stats(rows) {
    const graded = rows.filter(
      (c) => typeof c.grade === "number" && Number.isFinite(c.grade),
    );
    return {
      total: rows.length,
      approved: rows.filter((c) => c.status === "Aprobada").length,
      average: graded.length
        ? graded.reduce((n, c) => n + c.grade, 0) / graded.length
        : null,
    };
  },
  csv(student, period) {
    const quote = (value) =>
      '"' +
      String(value ?? "")
        .replace(/^[=+@-]/, "'$&")
        .replace(/"/g, '""') +
      '"';
    return [
      ["Libreta de demostración", student.name],
      ["Materia", "Período", "Estado", "Nota"],
      ...this.rows(student, period).map((c) => [
        c.name,
        c.period,
        c.status,
        c.grade ?? "",
      ]),
    ]
      .map((row) => row.map(quote).join(";"))
      .join("\r\n");
  },
};
const sampleStudents = [
  {
    id: "DEMO-001",
    name: "Alumno de muestra 01",
    courses: [
      {
        name: "Introducción a la Biblia",
        period: "2026-1",
        status: "Aprobada",
        grade: 9,
      },
      {
        name: "Historia de la Iglesia",
        period: "2026-1",
        status: "Aprobada",
        grade: 8,
      },
      {
        name: "Formación espiritual",
        period: "2026-2",
        status: "En curso",
        grade: null,
      },
      {
        name: "Teología y comunidad",
        period: "2026-2",
        status: "Pendiente",
        grade: null,
      },
    ],
  },
  {
    id: "DEMO-002",
    name: "Alumno de muestra 02",
    courses: [
      {
        name: "Introducción a la Biblia",
        period: "2026-1",
        status: "Aprobada",
        grade: 7,
      },
      {
        name: "Formación espiritual",
        period: "2026-2",
        status: "En curso",
        grade: null,
      },
    ],
  },
];
const MINISTRIES = {
  discipulado: {
    name: "Discipulado",
    image: "discipulado",
    description: "Aprender y acompañarnos en el camino de la fe.",
    activity: "Encuentro de lectura compartida",
    photo: "Una mesa para aprender juntos",
  },
  jovenes: {
    name: "Jóvenes",
    image: "comunicacion",
    description:
      "Un espacio para compartir la fe, las ideas y la vocación de servicio.",
    activity: "Encuentro de jóvenes",
    photo: "Comunicar lo que nos reúne",
  },
  misiones: {
    name: "Misiones",
    image: "comunidad",
    description: "Compartir la fe y acercarnos a otras comunidades.",
    activity: "Jornada de encuentro y oración",
    photo: "La comunidad se encuentra",
  },
  compasion: {
    name: "Compasión",
    image: "servicio",
    description: "Acompañar a las personas y servir con acciones concretas.",
    activity: "Jornada de servicio comunitario",
    photo: "Compartir también es servir",
  },
};
const seedPosts = Object.entries(MINISTRIES).flatMap(([ministry, m]) => [
  {
    id: "seed-" + ministry + "-foto",
    ministry,
    type: "foto",
    title: m.photo,
    text: "Una imagen de ejemplo para mostrar cómo se comparten las experiencias del ministerio.",
    image: m.image,
    sample: true,
  },
  {
    id: "seed-" + ministry + "-actividad",
    ministry,
    type: "actividad",
    title: m.activity,
    text: "Espacio de ejemplo para informar el lugar, el horario y los detalles de cada actividad. La agenda real se confirmará con el Distrito.",
    date: "",
    sample: true,
  },
]);
function formError(form, id, message, input) {
  const error = document.getElementById(id);
  error.textContent = message;
  error.hidden = !message;
  form.querySelectorAll("[aria-invalid]").forEach((el) => {
    el.removeAttribute("aria-invalid");
    el.removeAttribute("aria-describedby");
  });
  if (input) {
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", id);
    input.focus();
  }
}
function openDialog(dialog, trigger) {
  dialog.returnTrigger = trigger || document.activeElement;
  dialog.showModal();
  document.body.classList.add("no-scroll");
}
function initDialogs() {
  document.querySelectorAll("dialog").forEach((dialog) => {
    dialog
      .querySelector("[data-close-dialog]")
      ?.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        )
          dialog.close();
      }
    });
    dialog.addEventListener("close", () => {
      document.body.classList.remove("no-scroll");
      dialog.returnTrigger?.focus();
    });
  });
}
function initNotebook() {
  const select = document.getElementById("studentSelect");
  if (!select) return;
  const key = "nazareno-notebooks-v1";
  let students;
  try {
    students = Academic.normalize(JSON.parse(window.localStorage.getItem(key)));
  } catch {
    students = null;
  }
  if (!students?.length) students = Academic.normalize(sampleStudents);
  const period = document.getElementById("periodSelect");
  const save = () => {
    try {
      window.localStorage.setItem(key, JSON.stringify(students));
      return true;
    } catch {
      showToast(
        "No se pudo guardar. Habilitá el almacenamiento de este navegador.",
      );
      return false;
    }
  };
  const current = () => students.find((s) => s.id === select.value);
  const render = () => {
    const student = current();
    if (!student) return;
    document.getElementById("studentHeading").textContent = student.name;
    document.getElementById("studentCode").textContent =
      student.id + " · Demostración";
    const rows = Academic.rows(student, period.value),
      stats = Academic.stats(rows);
    document.getElementById("academicStats").innerHTML =
      `<div><strong>${stats.total}</strong><span>Materias registradas</span></div><div><strong>${stats.approved}</strong><span>Materias aprobadas</span></div><div><strong>${stats.average === null ? "—" : stats.average.toLocaleString("es-AR", { maximumFractionDigits: 1 })}</strong><span>Promedio de notas</span></div>`;
    document.getElementById("gradeRows").innerHTML = rows
      .map(
        (c) =>
          `<tr><td>${esc(c.name)}</td><td>${esc(c.period.replace("-", " · "))}</td><td><span class="status ${c.status === "Aprobada" ? "approved" : c.status === "Pendiente" ? "pending" : ""}">${esc(c.status)}</span></td><td>${c.grade ?? "—"}</td></tr>`,
      )
      .join("");
    document.getElementById("gradeEmpty").hidden = rows.length > 0;
    document.getElementById("downloadGrades").disabled = !rows.length;
  };
  const renderOptions = (id) => {
    select.innerHTML = students
      .map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`)
      .join("");
    if (id) select.value = id;
    render();
  };
  select.addEventListener("change", render);
  period.addEventListener("change", render);
  renderOptions();
  document
    .getElementById("newStudent")
    .addEventListener("click", (e) =>
      openDialog(document.getElementById("studentDialog"), e.currentTarget),
    );
  document.getElementById("studentForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("studentName"),
      name = input.value.trim();
    if (name.length < 2)
      return formError(
        e.target,
        "studentError",
        "Ingresá un nombre de prueba de al menos dos caracteres.",
        input,
      );
    if (students.length >= 30)
      return formError(
        e.target,
        "studentError",
        "Esta demo admite hasta 30 alumnos de prueba.",
      );
    const student = {
      id: "DEMO-" + window.crypto.randomUUID().slice(0, 8),
      name: name.slice(0, 60),
      courses: [],
    };
    students.push(student);
    if (!save()) {
      students.pop();
      return;
    }
    renderOptions(student.id);
    e.target.reset();
    formError(e.target, "studentError", "");
    document.getElementById("studentDialog").close();
    showToast("Libreta de prueba creada. Ya podés registrar materias.");
  });
  document
    .getElementById("newGrade")
    .addEventListener("click", (e) =>
      openDialog(document.getElementById("gradeDialog"), e.currentTarget),
    );
  document.getElementById("gradeForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const student = current();
    if (!student) return;
    const name = document.getElementById("courseName"),
      grade = document.getElementById("courseGrade"),
      term = document.getElementById("coursePeriod").value,
      status = document.getElementById("courseStatus").value;
    if (name.value.trim().length < 2)
      return formError(
        e.target,
        "gradeError",
        "Ingresá el nombre de la materia.",
        name,
      );
    const value = grade.value === "" ? null : Number(grade.value);
    if (
      grade.validity.badInput ||
      (value !== null && (!Number.isFinite(value) || value < 0 || value > 10))
    )
      return formError(
        e.target,
        "gradeError",
        "La nota debe estar entre 0 y 10.",
        grade,
      );
    if (student.courses.length >= 60)
      return formError(
        e.target,
        "gradeError",
        "Esta libreta de muestra admite hasta 60 materias.",
      );
    const course = {
      name: name.value.trim().slice(0, 70),
      period: term,
      status,
      grade: value,
    };
    const old = student.courses.findIndex(
      (c) =>
        c.name.toLowerCase() === course.name.toLowerCase() && c.period === term,
    );
    const before = student.courses.slice();
    if (old >= 0) student.courses[old] = course;
    else student.courses.push(course);
    if (!save()) {
      student.courses = before;
      return;
    }
    period.value = term;
    render();
    e.target.reset();
    formError(e.target, "gradeError", "");
    document.getElementById("gradeDialog").close();
    showToast(
      old >= 0
        ? "Materia de muestra actualizada."
        : "Materia agregada a esta libreta.",
    );
  });
  document.getElementById("downloadGrades").addEventListener("click", () => {
    const student = current();
    if (!student) return;
    const url = window.URL.createObjectURL(
      new window.Blob(["\ufeff" + Academic.csv(student, period.value)], {
        type: "text/csv;charset=utf-8",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "libreta-" + student.id + ".csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    showToast("Descargaste una libreta de demostración.");
  });
}
function openPostsDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB)
      return reject(new Error("Almacenamiento no disponible."));
    const request = window.indexedDB.open("nazareno-ministerios-demo", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("posts", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Almacenamiento ocupado."));
  });
}
async function postsDB(action, value) {
  const db = await openPostsDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(
        "posts",
        action === "read" ? "readonly" : "readwrite",
      ),
      store = tx.objectStore("posts");
    const request =
      action === "read"
        ? store.getAll(undefined, 60)
        : action === "put"
          ? store.put(value)
          : store.delete(value);
    tx.oncomplete = () => {
      resolve(request.result);
      db.close();
    };
    tx.onerror = () => {
      reject(tx.error);
      db.close();
    };
    tx.onabort = () => {
      reject(tx.error);
      db.close();
    };
  });
}
function validPost(p) {
  return (
    p &&
    typeof p.id === "string" &&
    Object.hasOwn(MINISTRIES, p.ministry) &&
    ["foto", "video", "actividad"].includes(p.type) &&
    typeof p.title === "string" &&
    typeof p.text === "string"
  );
}
function revelarNuevos(cont) {
  if (!revealsListos || !cont) return;
  const nuevos = [...cont.querySelectorAll("[data-animate]:not(.in)")];
  if (!nuevos.length) return;
  if (reduceMotion) {
    nuevos.forEach((el) => el.classList.add("in"));
    return;
  }
  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      nuevos.forEach((el, i) => {
        const d = Math.min(i * 0.06, 0.6);
        el.style.transitionDelay = `${d}s`;
        el.classList.add("in");
        setTimeout(
          () => {
            el.style.transitionDelay = "";
          },
          (d + 1.2) * 1000,
        );
      }),
    ),
  );
}
function initMinistries() {
  const grid = document.getElementById("postGrid");
  if (!grid) return;
  let active = "discipulado",
    filter = "all",
    limit = 6,
    posts = [],
    urls = [];
  const render = () => {
    urls.forEach((url) => window.URL.revokeObjectURL(url));
    urls = [];
    const all = [...posts, ...seedPosts].filter(
      (p) => p.ministry === active && (filter === "all" || p.type === filter),
    );
    document.getElementById("postEmpty").hidden = all.length > 0;
    document.getElementById("morePosts").hidden = all.length <= limit;
    document.getElementById("feedStatus").textContent =
      `${all.length} publicaciones · Contenido de demostración`;
    grid.innerHTML = all
      .slice(0, limit)
      .map((p) => {
        let media;
        if (p.blob instanceof window.Blob) {
          const url = window.URL.createObjectURL(p.blob);
          urls.push(url);
          media =
            p.type === "video"
              ? `<div class="post-media"><video controls preload="metadata" aria-label="${esc(p.title)}" src="${url}"></video></div>`
              : `<div class="post-media"><img src="${url}" alt="${esc(p.title)}" width="960" height="686"></div>`;
        } else if (p.image)
          media = `<div class="post-media"><img src="images/${p.image}.webp" alt="Imagen ilustrativa de ${esc(MINISTRIES[active].name)}" width="1024" height="1024"></div>`;
        else
          media = `<div class="activity-date"><strong>${p.date ? esc(p.date.slice(8, 10)) : "→"}</strong><span>${p.date ? "ACTIVIDAD DE PRUEBA" : "AGENDA · A CONFIRMAR"}</span></div>`;
        return `<article class="post-card" data-animate="subir" style="opacity:0;transform:translateY(32px)">${media}<div class="post-body"><span class="post-kind">${esc(p.type)} · ${p.sample ? "Ejemplo" : "Prueba local"}</span><h3>${esc(p.title)}</h3>${p.date ? `<time datetime="${esc(p.date)}">${new Date(p.date + "T12:00:00").toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" })}</time>` : ""}<p>${esc(p.text)}</p>${!p.sample ? `<button class="text-link" type="button" data-delete-post="${esc(p.id)}">Eliminar esta prueba</button>` : ""}</div></article>`;
      })
      .join("");
    revelarNuevos(grid);
    if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
  };
  document.querySelectorAll("[data-ministry]").forEach((button) =>
    button.addEventListener("click", () => {
      active = button.dataset.ministry;
      filter = "all";
      limit = 6;
      const m = MINISTRIES[active];
      document
        .querySelectorAll("[data-ministry]")
        .forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      document
        .querySelectorAll("[data-filter]")
        .forEach((b) =>
          b.setAttribute("aria-pressed", String(b.dataset.filter === "all")),
        );
      document.getElementById("ministryName").textContent = m.name;
      document.getElementById("ministryDescription").textContent =
        m.description;
      document.getElementById("ministryImage").src =
        "images/" + m.image + ".webp";
      document.getElementById("ministryImage").alt =
        "Imagen ilustrativa del ministerio de " + m.name;
      document.getElementById("ministryContact").href =
        "https://wa.me/" +
        WHATSAPP_NUMBER +
        "?text=" +
        encodeURIComponent(
          "Hola, quisiera consultar cómo participar en el ministerio de " +
            m.name +
            " del Distrito Litoral.",
        );
      render();
    }),
  );
  document.querySelectorAll("[data-filter]").forEach((button) =>
    button.addEventListener("click", () => {
      filter = button.dataset.filter;
      limit = 6;
      document
        .querySelectorAll("[data-filter]")
        .forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      render();
    }),
  );
  document.getElementById("morePosts").addEventListener("click", () => {
    limit += 6;
    render();
  });
  document
    .getElementById("newPost")
    .addEventListener("click", (e) =>
      openDialog(document.getElementById("postDialog"), e.currentTarget),
    );
  const type = document.getElementById("postType"),
    file = document.getElementById("postFile");
  const syncType = () => {
    document.getElementById("postFileField").hidden =
      type.value === "actividad";
    file.value = "";
    file.accept =
      type.value === "video"
        ? "video/mp4,video/webm"
        : "image/jpeg,image/png,image/webp";
    document.getElementById("fileHelp").textContent =
      type.value === "video"
        ? "Videos MP4 o WebM hasta 20 MB."
        : "Fotos JPG, PNG o WebP hasta 2 MB.";
  };
  type.addEventListener("change", syncType);
  document.getElementById("postForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target,
      title = document.getElementById("postTitle"),
      text = document.getElementById("postText"),
      date = document.getElementById("postDate");
    if (title.value.trim().length < 3)
      return formError(
        form,
        "postError",
        "Ingresá un título de al menos tres caracteres.",
        title,
      );
    if (text.value.trim().length < 5)
      return formError(
        form,
        "postError",
        "Agregá una descripción de la publicación.",
        text,
      );
    if (date.value && !/^\d{4}-\d{2}-\d{2}$/.test(date.value))
      return formError(
        form,
        "postError",
        "Revisá la fecha de la actividad.",
        date,
      );
    let blob = null;
    if (type.value !== "actividad") {
      const media = file.files[0],
        allowed =
          type.value === "video"
            ? ["video/mp4", "video/webm"]
            : ["image/jpeg", "image/png", "image/webp"];
      if (!media || !allowed.includes(media.type))
        return formError(
          form,
          "postError",
          "Elegí un archivo del formato indicado.",
          file,
        );
      if (media.size > (type.value === "video" ? 20 : 2) * 1024 * 1024)
        return formError(
          form,
          "postError",
          "El archivo supera el tamaño permitido.",
          file,
        );
      blob = media;
    }
    if (posts.length >= 60)
      return formError(
        form,
        "postError",
        "Esta demo admite 60 publicaciones locales. Eliminá una prueba para continuar.",
      );
    const post = {
      id: window.crypto.randomUUID(),
      ministry: active,
      type: type.value,
      title: title.value.trim().slice(0, 100),
      text: text.value.trim().slice(0, 800),
      date: date.value,
      blob,
      created: Date.now(),
    };
    const submit = form.querySelector("[type=submit]");
    submit.disabled = true;
    submit.textContent = "Guardando…";
    try {
      await postsDB("put", post);
      posts.unshift(post);
      filter = "all";
      limit = 6;
      document
        .querySelectorAll("[data-filter]")
        .forEach((b) =>
          b.setAttribute("aria-pressed", String(b.dataset.filter === "all")),
        );
      render();
      form.reset();
      syncType();
      formError(form, "postError", "");
      document.getElementById("postDialog").close();
      showToast("Publicación guardada en este navegador.");
    } catch {
      formError(
        form,
        "postError",
        "No se pudo guardar. Revisá el espacio y el almacenamiento del navegador.",
      );
    } finally {
      submit.disabled = false;
      submit.textContent = "Publicar en esta demo ↗";
    }
  });
  grid.addEventListener("click", async (e) => {
    const button = e.target.closest("[data-delete-post]");
    if (!button) return;
    button.disabled = true;
    try {
      await postsDB("delete", button.dataset.deletePost);
      posts = posts.filter((p) => p.id !== button.dataset.deletePost);
      render();
      showToast("Publicación de prueba eliminada.");
    } catch {
      button.disabled = false;
      showToast("No se pudo eliminar la publicación.");
    }
  });
  render();
  postsDB("read")
    .then((items) => {
      posts = items.filter(validPost).sort((a, b) => b.created - a.created);
      render();
    })
    .catch(() =>
      showToast(
        "La lectura funciona; el guardado requiere almacenamiento del navegador.",
      ),
    );
}
function initContact() {
  const form = document.getElementById("contactForm");
  if (!form) return;
  const phone = document.getElementById("contactPhone");
  if (typeof window.IMask !== "undefined")
    window.IMask(phone, {
      mask: [
        { mask: "+{54} 9 (00) 0000-0000" },
        { mask: "+{54} 9 (000) 000-0000" },
        { mask: "+{54} 9 (0000) 00-0000" },
      ],
    });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("contactName"),
      email = document.getElementById("contactEmail"),
      message = document.getElementById("contactMessage");
    if (name.value.trim().length < 2)
      return formError(form, "contactError", "Ingresá tu nombre.", name);
    if (!email.validity.valid || !email.value.trim())
      return formError(form, "contactError", "Ingresá un email válido.", email);
    if (message.value.trim().length < 8)
      return formError(
        form,
        "contactError",
        "Contanos tu consulta con un poco más de detalle.",
        message,
      );
    formError(form, "contactError", "");
    const button = form.querySelector("[type=submit]");
    button.disabled = true;
    button.textContent = "Enviando…";
    setTimeout(() => {
      showToast(
        "¡Gracias! El envío de mensajes se activa al pasar la web a producción.",
      );
      form.reset();
      button.disabled = false;
      button.textContent = "Compartí tu consulta ↗";
    }, 800);
  });
}
function initWspFloat() {
  const btn = document.getElementById("wsp-float");
  if (!btn) return;
  window.addEventListener(
    "scroll",
    () => {
      if (window.scrollY > 600) btn.classList.add("visible");
    },
    { passive: true },
  );
}
function initHeroMotion() {
  if (reduceMotion || typeof gsap === "undefined") return;
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: "power2.out" } });
  const img = hero.querySelector(".hero-photo img");
  if (img) tl.from(img, { scale: 1.04, duration: 1.6 }, 0);
  tl.from(
    hero.querySelectorAll(".hero-eyebrow"),
    { y: 14, opacity: 0, duration: 0.65, clearProps: "all" },
    0.1,
  )
    .from(
      hero.querySelectorAll("h1"),
      { y: 20, opacity: 0, duration: 0.9, clearProps: "all" },
      0.2,
    )
    .from(
      hero.querySelectorAll(".hero-lead"),
      { y: 16, opacity: 0, duration: 0.7, clearProps: "all" },
      0.35,
    )
    .from(
      hero.querySelectorAll(".hero-ctas .btn"),
      { y: 12, opacity: 0, duration: 0.6, stagger: 0.08, clearProps: "all" },
      0.5,
    );
}
function enhanceNav() {
  const nav = document.getElementById("mainNav"),
    toggle = document.getElementById("menuToggle");
  if (!nav || !toggle) return;
  const sync = () => {
    if (nav.classList.contains("open")) {
      nav.setAttribute("role", "dialog");
      nav.setAttribute("aria-modal", "true");
    } else {
      nav.removeAttribute("role");
      nav.removeAttribute("aria-modal");
    }
  };
  new window.MutationObserver(sync).observe(nav, {
    attributes: true,
    attributeFilter: ["class"],
  });
  nav.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !nav.classList.contains("open")) return;
    const els = [...nav.querySelectorAll("button,a")].filter(
      (el) => el.offsetParent,
    );
    const first = els[0],
      last = els[els.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      last.focus();
      e.preventDefault();
    } else if (!e.shiftKey && document.activeElement === last) {
      first.focus();
      e.preventDefault();
    }
  });
  window.matchMedia("(min-width: 769px)").addEventListener("change", () => {
    nav.classList.remove("open");
    document.querySelector(".nav-backdrop")?.classList.remove("open");
    document.body.classList.remove("no-scroll");
    toggle.setAttribute("aria-expanded", "false");
  });
}

function showToast(msg) {
  let wrap = document.querySelector(".toast-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.className = "toast-wrap";
    wrap.setAttribute("aria-live", "polite");
    document.body.appendChild(wrap);
  }
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg><span>${esc(msg)}</span>`;
  wrap.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("hiding");
    setTimeout(() => toast.remove(), 220);
  }, 3200);
}

document.addEventListener("contextmenu", (e) => e.preventDefault());
document.addEventListener("dragstart", (e) => e.preventDefault());
document.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (
    k === "f12" ||
    (e.ctrlKey && e.shiftKey && ["i", "j", "c"].includes(k)) ||
    (e.ctrlKey && k === "u")
  ) {
    e.preventDefault();
  }
});

function initNav() {
  const toggle = document.getElementById("menuToggle");
  const nav = document.getElementById("mainNav");
  const closeBtn = document.getElementById("navClose");
  if (!toggle || !nav) return;
  let bd = document.querySelector(".nav-backdrop");
  if (!bd) {
    bd = document.createElement("div");
    bd.className = "nav-backdrop";
    document.body.appendChild(bd);
  }
  const desktopMq = window.matchMedia("(min-width: 769px)");
  const close = () => {
    nav.classList.remove("open");
    bd.classList.remove("open");
    if (!desktopMq.matches) nav.setAttribute("inert", "");
    toggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("no-scroll");
  };
  const open = () => {
    nav.classList.add("open");
    bd.classList.add("open");
    nav.removeAttribute("inert");
    toggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("no-scroll");
    nav.querySelector("a")?.focus();
  };
  toggle.addEventListener("click", () =>
    nav.classList.contains("open") ? close() : open(),
  );
  closeBtn?.addEventListener("click", () => {
    close();
    toggle.focus();
  });
  bd.addEventListener("click", close);
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      close();
      toggle.focus();
    }
  });
  const syncInert = () => {
    if (desktopMq.matches) nav.removeAttribute("inert");
    else if (!nav.classList.contains("open")) nav.setAttribute("inert", "");
  };
  desktopMq.addEventListener("change", syncInert);
  syncInert();
}

function initReveals() {
  revealsListos = true;
  const items = document.querySelectorAll("[data-animate]");
  if (!items.length) return;
  if (!("IntersectionObserver" in window) || reduceMotion) {
    items.forEach((el) => el.classList.add("in"));
    return;
  }
  const entrar = (el, n) => {
    const d = Math.min(n * 0.1, 0.6);
    el.style.transitionDelay = `${d}s`;
    el.classList.add("in");
    setTimeout(
      () => {
        el.style.transitionDelay = "";
      },
      (d + 1.2) * 1000,
    );
  };
  const io = new IntersectionObserver(
    (entries) => {
      let n = 0;
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entrar(entry.target, n++);
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0, rootMargin: "0px 0px -7% 0px" },
  );
  items.forEach((el) => io.observe(el));

  let queued = false;
  const sweep = () => {
    queued = false;
    let pending = 0;
    let n = 0;
    items.forEach((el) => {
      if (el.classList.contains("in")) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) {
        entrar(el, n++);
        io.unobserve(el);
      } else pending++;
    });
    if (!pending) {
      window.removeEventListener("scroll", queueSweep);
      window.removeEventListener("resize", queueSweep);
    }
  };
  const queueSweep = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(sweep);
    }
  };
  requestAnimationFrame(() => requestAnimationFrame(queueSweep));
  window.addEventListener("load", queueSweep);
  window.addEventListener("scroll", queueSweep, { passive: true });
  window.addEventListener("resize", queueSweep, { passive: true });
}

function initModelBarScroll() {
  const bar = document.querySelector(".gw-modelos");
  if (!bar) return;
  let showTimer = 0;
  let frame = 0;
  const update = () => {
    frame = 0;
    if (window.scrollY <= 8) {
      bar.classList.remove("gw-modelos--scrolling");
      return;
    }
    bar.classList.add("gw-modelos--scrolling");
    clearTimeout(showTimer);
    showTimer = setTimeout(
      () => bar.classList.remove("gw-modelos--scrolling"),
      120,
    );
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!frame) frame = requestAnimationFrame(update);
    },
    { passive: true },
  );
}

function initModelos() {
  const bar = document.querySelector(".gw-modelos");
  if (!bar) return;
  let m = bar.querySelector('[aria-current="page"]')?.dataset.modelo;
  try {
    if (m) window.sessionStorage.setItem("gw-modelo", m);
    else m = window.sessionStorage.getItem("gw-modelo") || "1";
  } catch {
    m = m || "1";
  }
  if (bar.hasAttribute("data-interna"))
    bar
      .querySelector(`[data-modelo="${m}"]`)
      ?.setAttribute("aria-current", "true");
  if (m === "2")
    document
      .querySelectorAll('a[href="./"], a[href="index.html"]')
      .forEach((a) => {
        if (!a.closest(".gw-modelos")) a.setAttribute("href", "modelo-2.html");
      });
}
if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined")
  gsap.registerPlugin(ScrollTrigger);
initDialogs();
initNotebook();
initMinistries();
initContact();
initModelos();
initModelBarScroll();
initNav();
enhanceNav();
initWspFloat();
initHeroMotion();
initReveals();
if (typeof gsap === "undefined")
  document
    .querySelectorAll("[data-animate]")
    .forEach((el) => el.classList.add("in"));
if (typeof ScrollTrigger !== "undefined")
  window.addEventListener("load", () => ScrollTrigger.refresh());
