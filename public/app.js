'use strict';

/* ============================================================
   Aroma · Perfumería — frontend móvil (SPA sin framework)
   ============================================================ */

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9.5 20v-6h5v6"/>',
  bottle: '<path d="M9 3h6v3H9z"/><path d="M7.5 6h9l1 3v10a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2V9z"/><path d="M8 13h8"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M17.5 14.2A6.5 6.5 0 0 1 21.5 20"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 9v5M12 17h.01"/>',
  edit: '<path d="M4 20h4l10-10-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
};

const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

const money = (value) => new Intl.NumberFormat('es-AR', {
  style: 'currency', currency: 'ARS', maximumFractionDigits: 0,
}).format(Number(value) || 0);

const fmtDate = (value) => new Date(value).toLocaleDateString('es-AR', {
  day: '2-digit', month: 'short', year: 'numeric',
});

const fmtDateTime = (value) => new Date(value).toLocaleString('es-AR', {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

const toLocalInput = (value) => {
  const date = value ? new Date(value) : new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const PLACEHOLDER = '/img/placeholder.svg';
const safeImg = (url) => esc(url || PLACEHOLDER);

/* ---------- Cliente HTTP ---------- */
async function api(path, options = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers: options.body
        ? { 'Content-Type': 'application/json', ...(options.headers || {}) }
        : options.headers,
    });
  } catch (error) {
    throw new Error('No se pudo conectar con el servidor.');
  }

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new Error('El servidor devolvió una respuesta inválida.');
  }

  if (!response.ok || !payload.ok) {
    const error = new Error(payload.message || 'Ocurrió un error.');
    error.errors = payload.errors;
    throw error;
  }
  return payload.data;
}

/* ---------- Helpers de interfaz ---------- */
function toast(message, type = 'ok') {
  const element = document.createElement('div');
  element.className = `toast ${type}`;
  element.textContent = message;
  $('#toast-root').append(element);
  setTimeout(() => {
    element.classList.add('out');
    setTimeout(() => element.remove(), 260);
  }, 2600);
}

function openSheet({ title, body, onMount }) {
  const root = $('#sheet-root');
  root.innerHTML = `
    <div class="sheet-overlay" data-close></div>
    <section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-header">
        <h2>${esc(title)}</h2>
        <button type="button" class="sheet-close" data-close aria-label="Cerrar">×</button>
      </div>
      ${body}
    </section>`;

  const sheet = $('.sheet', root);
  const close = () => {
    root.innerHTML = '';
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (event) => {
    if (event.key === 'Escape') close();
  };

  $$('[data-close]', root).forEach((element) => element.addEventListener('click', close));
  document.addEventListener('keydown', onKey);
  if (onMount) onMount(sheet, close);
  return close;
}

function confirmAction({ title, message, confirmLabel = 'Eliminar', danger = true, onConfirm }) {
  let close;
  close = openSheet({
    title,
    body: `
      <p class="sheet-text">${esc(message)}</p>
      <div class="sheet-actions">
        <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
        <button type="button" id="confirm-btn" class="btn ${danger ? 'btn-danger' : 'btn-primary'}">${esc(confirmLabel)}</button>
      </div>`,
    onMount(sheet) {
      $('#confirm-btn', sheet).addEventListener('click', async (event) => {
        const button = event.currentTarget;
        setBusy(button, true, 'Espere...');
        try {
          await onConfirm();
          close();
        } catch (error) {
          toast(error.message, 'error');
          setBusy(button, false, confirmLabel);
        }
      });
    },
  });
  return close;
}

function setBusy(button, busy, label) {
  if (!button) return;
  if (busy) {
    button.dataset.label = button.dataset.label || button.textContent.trim();
    button.disabled = true;
    button.textContent = label || 'Guardando...';
  } else {
    button.disabled = false;
    button.textContent = button.dataset.label || label || 'Guardar';
  }
}

function showErrors(form, error) {
  $$('.form-error', form).forEach((element) => element.remove());
  $$('.invalid', form).forEach((element) => element.classList.remove('invalid'));

  const messages = error.errors
    ? (Array.isArray(error.errors) ? error.errors : Object.values(error.errors))
    : [];

  const box = document.createElement('div');
  box.className = 'form-error';
  box.innerHTML = `<strong>${esc(error.message)}</strong>${
    messages.length ? `<ul>${messages.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>` : ''
  }`;
  form.prepend(box);

  if (error.errors && !Array.isArray(error.errors)) {
    Object.keys(error.errors).forEach((name) => {
      const field = form.querySelector(`[name="${name}"]`);
      if (field) field.classList.add('invalid');
    });
  }
}

const emptyState = (text, symbol = '✦') => `
  <div class="empty"><div class="empty-symbol">${symbol}</div><p>${esc(text)}</p></div>`;

const loadingState = () => '<div class="loading">Cargando…</div>';

const errorState = (message) => `
  <div class="error-block"><strong>${esc(message)}</strong><br>
  <button type="button" class="btn btn-ghost" onclick="location.reload()">Reintentar</button></div>`;

/* ---------- Vista: Inicio ---------- */
async function viewInicio(root) {
  const data = await api('/resumen');

  const stats = [
    { label: 'Facturado', value: money(data.facturado), accent: true, glyph: 'chart' },
    { label: 'Ventas', value: data.ventas, glyph: 'receipt' },
    { label: 'Perfumes', value: data.productos, glyph: 'bottle' },
    { label: 'Clientes', value: data.clientes, glyph: 'users' },
  ];

  root.innerHTML = `
    <div class="page-head">
      <p class="eyebrow">Panel</p>
      <h1>Tu perfumería</h1>
      <p class="subtitle">Resumen general del negocio</p>
    </div>

    <div class="stat-grid">
      ${stats.map((stat) => `
        <div class="card stat">
          ${icon(stat.glyph, 'stat-icon')}
          <div class="stat-label">${stat.label}</div>
          <div class="stat-value ${stat.accent ? 'accent' : ''}">${esc(stat.value)}</div>
        </div>`).join('')}
    </div>

    <section class="section">
      <div class="section-head"><h2>Alertas de stock</h2><small>${data.stockBajo.length ? `${data.stockBajo.length} perfume(s)` : ''}</small></div>
      <div class="card">
        ${data.stockBajo.length
          ? data.stockBajo.map((product) => `
              <div class="mini-row">
                <div><strong>${esc(product.nombre)}</strong><small>Quedan pocas unidades</small></div>
                <span class="badge low">${product.stock} uds.</span>
              </div>`).join('')
          : emptyState('Todos los perfumes tienen stock', '✓')}
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Últimas ventas</h2><a href="#/ventas" class="small">Ver todas</a></div>
      <div class="card">
        ${data.ultimasVentas.length
          ? data.ultimasVentas.map((sale) => `
              <div class="mini-row">
                <div>
                  <strong>#${sale.id} · ${esc(sale.cliente_nombre)} ${esc(sale.cliente_apellido)}</strong>
                  <small>${fmtDate(sale.fecha)} · ${sale.items} ${sale.items === 1 ? 'perfume' : 'perfumes'}</small>
                </div>
                <span class="mini-right">${money(sale.total)}</span>
              </div>`).join('')
          : emptyState('Todavía no hay ventas', '◇')}
      </div>
    </section>`;
}

/* ---------- Vista: Perfumes ---------- */
const productoUI = { q: '', cat: '' };

function productCard(product) {
  const low = product.activo === 1 && product.stock <= 8;
  return `
    <article class="card product ${product.activo ? '' : 'is-off'}">
      <img src="${safeImg(product.imagen)}" alt="Foto de ${esc(product.nombre)}" loading="lazy">
      <div class="product-body">
        <div class="product-top">
          <h3 class="product-name">${esc(product.nombre)}</h3>
          ${product.activo ? (low ? '<span class="badge low">Pocas unidades</span>' : '') : '<span class="badge off">Inactivo</span>'}
        </div>
        <p class="product-meta">${esc(product.marca)} · ${esc(product.categoria_nombre)}</p>
        <p class="price">${money(product.precio)}</p>
        <p class="stock-line ${low ? 'low' : ''}">${product.stock} en stock</p>
        <div class="row-actions">
          <button type="button" class="btn btn-sm" data-action="edit" data-id="${product.id}">Editar</button>
          <button type="button" class="btn btn-sm ${product.activo ? 'btn-danger-ghost' : ''}" data-action="toggle" data-id="${product.id}">
            ${product.activo ? 'Dar de baja' : 'Reactivar'}
          </button>
        </div>
      </div>
    </article>`;
}

async function viewProductos(root) {
  const [productos, categorias] = await Promise.all([api('/productos'), api('/categorias')]);

  root.innerHTML = `
    <div class="page-head">
      <p class="eyebrow">Catálogo</p>
      <h1>Perfumes</h1>
      <p class="subtitle">${productos.length} registrados · usá + para agregar</p>
    </div>
    <div class="search">
      ${icon('search')}
      <input id="product-search" type="search" placeholder="Buscar perfume o marca" value="${esc(productoUI.q)}">
    </div>
    <div class="chips" id="product-chips">
      <button type="button" class="chip ${productoUI.cat === '' ? 'active' : ''}" data-cat="">Todos</button>
      ${categorias.map((categoria) => `
        <button type="button" class="chip ${productoUI.cat === String(categoria.id) ? 'active' : ''}" data-cat="${categoria.id}">${esc(categoria.nombre)}</button>`).join('')}
    </div>
    <div id="product-list"></div>`;

  const list = $('#product-list', root);
  const draw = () => {
    const query = productoUI.q.trim().toLowerCase();
    const filtrados = productos.filter((product) => {
      const porTexto = !query || `${product.nombre} ${product.marca}`.toLowerCase().includes(query);
      const porCategoria = !productoUI.cat || String(product.categoria_id) === productoUI.cat;
      return porTexto && porCategoria;
    });
    list.innerHTML = filtrados.length
      ? filtrados.map(productCard).join('')
      : emptyState('No encontramos perfumes con esos filtros');
  };

  draw();

  $('#product-search', root).addEventListener('input', (event) => {
    productoUI.q = event.target.value;
    draw();
  });

  $('#product-chips', root).addEventListener('click', (event) => {
    const chip = event.target.closest('[data-cat]');
    if (!chip) return;
    productoUI.cat = chip.dataset.cat;
    $$('.chip', root).forEach((element) => element.classList.toggle('active', element === chip));
    draw();
  });

  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const id = Number(button.dataset.id);

    if (button.dataset.action === 'edit') {
      openProductoForm(id);
      return;
    }

    if (button.dataset.action === 'toggle') {
      const product = productos.find((item) => item.id === id);
      if (!product || product.activo) {
        confirmAction({
          title: 'Dar de baja',
          message: `¿Ocultar "${product ? product.nombre : 'este perfume'}" del catálogo? Podés reactivarlo después.`,
          confirmLabel: 'Dar de baja',
          onConfirm: async () => {
            await api(`/productos/${id}`, { method: 'DELETE' });
            toast('Perfume dado de baja');
            render();
          },
        });
      } else {
        api(`/productos/${id}/estado`, { method: 'PATCH', body: JSON.stringify({ activo: true }) })
          .then(() => { toast('Perfume reactivado'); render(); })
          .catch((error) => toast(error.message, 'error'));
      }
    }
  });
}

/* ---------- Vista: Clientes ---------- */
const clienteUI = { q: '' };

async function viewClientes(root) {
  const clientes = await api('/clientes');

  root.innerHTML = `
    <div class="page-head">
      <p class="eyebrow">Agenda</p>
      <h1>Clientes</h1>
      <p class="subtitle">${clientes.length} contactos guardados</p>
    </div>
    <div class="search">
      ${icon('search')}
      <input id="client-search" type="search" placeholder="Buscar por nombre o teléfono" value="${esc(clienteUI.q)}">
    </div>
    <div id="client-list"></div>`;

  const list = $('#client-list', root);
  const draw = () => {
    const query = clienteUI.q.trim().toLowerCase();
    const filtrados = clientes.filter((cliente) => !query ||
      `${cliente.nombre} ${cliente.apellido} ${cliente.telefono}`.toLowerCase().includes(query));

    list.innerHTML = filtrados.length ? filtrados.map((cliente) => `
      <article class="card client-row">
        <div class="avatar">${esc((cliente.nombre[0] || '') + (cliente.apellido[0] || ''))}</div>
        <div class="client-info">
          <h3>${esc(cliente.nombre)} ${esc(cliente.apellido)}</h3>
          <p>${esc(cliente.telefono)}${cliente.email ? ` · ${esc(cliente.email)}` : ''}</p>
          ${cliente.direccion ? `<p>${esc(cliente.direccion)}</p>` : ''}
        </div>
        <div class="row-actions">
          <button type="button" class="btn btn-sm" data-action="edit" data-id="${cliente.id}">Editar</button>
          <button type="button" class="btn btn-sm btn-danger-ghost" data-action="delete" data-id="${cliente.id}">Borrar</button>
        </div>
      </article>`).join('') : emptyState('No hay clientes que coincidan');
  };

  draw();

  $('#client-search', root).addEventListener('input', (event) => {
    clienteUI.q = event.target.value;
    draw();
  });

  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const id = Number(button.dataset.id);

    if (button.dataset.action === 'edit') {
      openClienteForm(id);
    } else {
      confirmAction({
        title: 'Eliminar cliente',
        message: '¿Seguro que querés eliminar este cliente? No se puede si tiene ventas asociadas.',
        onConfirm: async () => {
          await api(`/clientes/${id}`, { method: 'DELETE' });
          toast('Cliente eliminado');
          render();
        },
      });
    }
  });
}

/* ---------- Vista: Ventas ---------- */
async function viewVentas(root) {
  const ventas = await api('/ventas');

  root.innerHTML = `
    <div class="page-head">
      <p class="eyebrow">Comprobantes</p>
      <h1>Ventas</h1>
      <p class="subtitle">${ventas.length} registradas · usá + para crear una</p>
    </div>
    <div id="sale-list">
      ${ventas.length ? ventas.map((sale) => `
        <article class="card sale-card">
          <div class="sale-top">
            <div>
              <p class="sale-client">#${sale.id} · ${esc(sale.cliente_nombre)} ${esc(sale.cliente_apellido)}</p>
              <p class="sale-date">${fmtDateTime(sale.fecha)}</p>
            </div>
            <span class="sale-total">${money(sale.total)}</span>
          </div>
          <div class="sale-bottom">
            <span class="badge">${sale.items} ${sale.items === 1 ? 'perfume' : 'perfumes'}</span>
            <div class="sale-actions">
              <button type="button" class="btn btn-sm" data-action="detail" data-id="${sale.id}">Detalle</button>
              <button type="button" class="btn btn-sm" data-action="edit" data-id="${sale.id}">Editar</button>
              <button type="button" class="btn btn-sm btn-danger-ghost" data-action="delete" data-id="${sale.id}">Borrar</button>
            </div>
          </div>
        </article>`).join('') : emptyState('Todavía no registraste ventas', '◇')}
    </div>`;

  $('#sale-list', root).addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const id = Number(button.dataset.id);

    if (button.dataset.action === 'detail') openVentaDetail(id);
    if (button.dataset.action === 'edit') openVentaForm(id);
    if (button.dataset.action === 'delete') {
      confirmAction({
        title: 'Eliminar venta',
        message: '¿Seguro que querés eliminar la venta? El stock de los perfumes volverá a sumarse.',
        onConfirm: async () => {
          await api(`/ventas/${id}`, { method: 'DELETE' });
          toast('Venta eliminada');
          render();
        },
      });
    }
  });
}

/* ---------- Formulario: Perfume ---------- */
async function openProductoForm(id) {
  try {
    const [producto, categorias] = await Promise.all([
      id ? api(`/productos/${id}`) : Promise.resolve(null),
      api('/categorias'),
    ]);
    const product = producto || {};

    openSheet({
      title: id ? 'Editar perfume' : 'Nuevo perfume',
      body: `
        <form id="sheet-form">
          <div class="field"><label for="p-nombre">Nombre</label>
            <input id="p-nombre" name="nombre" type="text" maxlength="100" required placeholder="Ej. Aura Ámbar" value="${esc(product.nombre)}"></div>
          <div class="field"><label for="p-marca">Marca</label>
            <input id="p-marca" name="marca" type="text" maxlength="60" required placeholder="Ej. Maison Lune" value="${esc(product.marca)}"></div>
          <div class="field"><label for="p-categoria">Categoría</label>
            <select id="p-categoria" name="categoria_id" required>
              <option value="">Elegí una categoría</option>
              ${categorias.map((categoria) => `
                <option value="${categoria.id}" ${String(categoria.id) === String(product.categoria_id) ? 'selected' : ''}>${esc(categoria.nombre)}</option>`).join('')}
            </select></div>
          <div class="field"><label for="p-precio">Precio ($)</label>
            <input id="p-precio" name="precio" type="number" inputmode="decimal" min="1" step="0.01" required placeholder="128000" value="${esc(product.precio ?? '')}"></div>
          <div class="field"><label for="p-stock">Stock (unidades)</label>
            <input id="p-stock" name="stock" type="number" inputmode="numeric" min="0" step="1" required placeholder="10" value="${esc(product.stock ?? 0)}"></div>
          <div class="field"><label for="p-imagen">URL de la foto (opcional)</label>
            <input id="p-imagen" name="imagen" type="url" inputmode="url" placeholder="https://..." value="${esc(product.imagen)}">
            <p class="field-hint">Si se deja vacía se muestra una ilustración.</p></div>
          <div class="field"><label for="p-descripcion">Descripción (opcional)</label>
            <textarea id="p-descripcion" name="descripcion" rows="2" maxlength="1000" placeholder="Notas y tamaño del frasco">${esc(product.descripcion)}</textarea></div>
          <button type="submit" class="btn btn-primary btn-block">${id ? 'Guardar cambios' : 'Crear perfume'}</button>
        </form>`,
      onMount(sheet, close) {
        const form = $('#sheet-form', sheet);
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const button = $('button[type="submit"]', form);
          const data = Object.fromEntries(new FormData(form).entries());
          setBusy(button, true, 'Guardando...');
          try {
            await api(id ? `/productos/${id}` : '/productos', {
              method: id ? 'PUT' : 'POST',
              body: JSON.stringify(data),
            });
            close();
            toast(id ? 'Perfume actualizado' : 'Perfume creado');
            render();
          } catch (error) {
            showErrors(form, error);
            toast(error.message, 'error');
            setBusy(button, false);
          }
        });
      },
    });
  } catch (error) {
    toast(error.message, 'error');
  }
}

/* ---------- Formulario: Cliente ---------- */
async function openClienteForm(id) {
  try {
    const cliente = id ? await api(`/clientes/${id}`) : {};

    openSheet({
      title: id ? 'Editar cliente' : 'Nuevo cliente',
      body: `
        <form id="sheet-form">
          <div class="field"><label for="c-nombre">Nombre</label>
            <input id="c-nombre" name="nombre" type="text" maxlength="60" required autocomplete="given-name" value="${esc(cliente.nombre)}"></div>
          <div class="field"><label for="c-apellido">Apellido</label>
            <input id="c-apellido" name="apellido" type="text" maxlength="60" required autocomplete="family-name" value="${esc(cliente.apellido)}"></div>
          <div class="field"><label for="c-telefono">Teléfono</label>
            <input id="c-telefono" name="telefono" type="tel" maxlength="30" required inputmode="tel" autocomplete="tel" placeholder="2935 000-0000" value="${esc(cliente.telefono)}"></div>
          <div class="field"><label for="c-email">Correo (opcional)</label>
            <input id="c-email" name="email" type="email" maxlength="120" inputmode="email" autocomplete="email" placeholder="nombre@correo.com" value="${esc(cliente.email)}"></div>
          <div class="field"><label for="c-direccion">Dirección (opcional)</label>
            <input id="c-direccion" name="direccion" type="text" maxlength="180" autocomplete="street-address" value="${esc(cliente.direccion)}"></div>
          <button type="submit" class="btn btn-primary btn-block">${id ? 'Guardar cambios' : 'Crear cliente'}</button>
        </form>`,
      onMount(sheet, close) {
        const form = $('#sheet-form', sheet);
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const button = $('button[type="submit"]', form);
          const data = Object.fromEntries(new FormData(form).entries());
          setBusy(button, true, 'Guardando...');
          try {
            await api(id ? `/clientes/${id}` : '/clientes', {
              method: id ? 'PUT' : 'POST',
              body: JSON.stringify(data),
            });
            close();
            toast(id ? 'Cliente actualizado' : 'Cliente creado');
            render();
          } catch (error) {
            showErrors(form, error);
            toast(error.message, 'error');
            setBusy(button, false);
          }
        });
      },
    });
  } catch (error) {
    toast(error.message, 'error');
  }
}

/* ---------- Detalle de venta ---------- */
async function openVentaDetail(id) {
  try {
    const venta = await api(`/ventas/${id}`);
    openSheet({
      title: `Venta #${venta.id}`,
      body: `
        <p class="sheet-text">${esc(venta.cliente_nombre)} ${esc(venta.cliente_apellido)} · ${fmtDateTime(venta.fecha)}</p>
        <div class="card">
          ${venta.items.map((item) => `
            <div class="mini-row">
              <div><strong>${esc(item.producto_nombre)}</strong><small>${item.cantidad} × ${money(item.precio_unitario)}</small></div>
              <span class="mini-right">${money(item.subtotal)}</span>
            </div>`).join('')}
        </div>
        ${venta.observaciones ? `<p class="sheet-text" style="margin-top:12px">“${esc(venta.observaciones)}”</p>` : ''}
        <div class="total-bar"><span>Total</span><strong>${money(venta.total)}</strong></div>
        <div class="sheet-actions">
          <button type="button" id="edit-sale" class="btn btn-primary">Editar</button>
          <button type="button" id="delete-sale" class="btn btn-danger-ghost">Eliminar</button>
        </div>`,
      onMount(sheet, close) {
        $('#edit-sale', sheet).addEventListener('click', () => {
          close();
          openVentaForm(id);
        });
        $('#delete-sale', sheet).addEventListener('click', () => {
          close();
          confirmAction({
            title: 'Eliminar venta',
            message: '¿Seguro que querés eliminar la venta? El stock volverá a sumarse.',
            onConfirm: async () => {
              await api(`/ventas/${id}`, { method: 'DELETE' });
              toast('Venta eliminada');
              render();
            },
          });
        });
      },
    });
  } catch (error) {
    toast(error.message, 'error');
  }
}

/* ---------- Formulario: Venta ---------- */
async function openVentaForm(id) {
  try {
    const [clientes, productos, venta] = await Promise.all([
      api('/clientes'),
      api('/productos'),
      id ? api(`/ventas/${id}`) : Promise.resolve(null),
    ]);

    const seleccionados = new Map();
    if (venta) venta.items.forEach((item) => seleccionados.set(item.producto_id, item.cantidad));

    const disponibles = productos.filter((product) => product.activo || seleccionados.has(product.id));

    openSheet({
      title: id ? 'Editar venta' : 'Nueva venta',
      body: `
        <form id="sheet-form">
          <div class="field"><label for="v-cliente">Cliente</label>
            <select id="v-cliente" name="cliente_id" required>
              <option value="">Elegí un cliente</option>
              ${clientes.map((cliente) => `
                <option value="${cliente.id}" ${venta && String(cliente.id) === String(venta.cliente_id) ? 'selected' : ''}>${esc(cliente.nombre)} ${esc(cliente.apellido)}</option>`).join('')}
            </select>
            ${clientes.length ? '' : '<p class="field-hint">Primero creá un cliente desde la pestaña Clientes.</p>'}
          </div>
          <div class="field"><label for="v-fecha">Fecha y hora</label>
            <input id="v-fecha" name="fecha" type="datetime-local" required value="${toLocalInput(venta ? venta.fecha : new Date())}"></div>

          <div class="sub-label">Perfumes <span>Tocá + para agregar</span></div>
          <div class="picker" id="sale-picker">
            ${disponibles.map((product) => {
              const cantidad = seleccionados.get(product.id) || 0;
              return `
                <div class="picker-row ${cantidad ? 'picked' : ''}" data-product="${product.id}" data-stock="${product.stock}">
                  <img src="${safeImg(product.imagen)}" alt="" loading="lazy">
                  <div class="picker-info">
                    <strong>${esc(product.nombre)}</strong>
                    <small>${money(product.precio)} · ${product.stock} disponibles</small>
                  </div>
                  <div class="stepper">
                    <button type="button" class="step-btn" data-step="-1" aria-label="Quitar uno">−</button>
                    <span class="qty">${cantidad}</span>
                    <button type="button" class="step-btn" data-step="1" aria-label="Agregar uno">+</button>
                  </div>
                </div>`;
            }).join('') || '<div class="empty"><p>No hay perfumes activos</p></div>'}
          </div>

          <div class="field" style="margin-top:14px"><label for="v-obs">Observaciones (opcional)</label>
            <textarea id="v-obs" name="observaciones" rows="2" maxlength="255" placeholder="Ej. Retiro en local">${esc(venta?.observaciones)}</textarea></div>

          <div class="total-bar"><span>Total</span><strong id="sale-total">${money(0)}</strong></div>
          <button type="submit" class="btn btn-primary btn-block">${id ? 'Guardar cambios' : 'Registrar venta'}</button>
        </form>`,
      onMount(sheet, close) {
        const form = $('#sheet-form', sheet);
        const picker = $('#sale-picker', sheet);
        const precios = new Map(disponibles.map((product) => [product.id, Number(product.precio)]));

        const recalcular = () => {
          const total = [...seleccionados].reduce((sum, [productId, cantidad]) =>
            sum + (precios.get(productId) || 0) * cantidad, 0);
          $('#sale-total', sheet).textContent = money(total);
        };
        recalcular();

        picker.addEventListener('click', (event) => {
          const button = event.target.closest('[data-step]');
          if (!button) return;
          const row = button.closest('[data-product]');
          const productId = Number(row.dataset.product);
          const stock = Number(row.dataset.stock);
          const quantityLabel = $('.qty', row);
          let cantidad = Number(quantityLabel.textContent || 0);
          cantidad = Math.max(0, Math.min(stock, cantidad + Number(button.dataset.step)));
          quantityLabel.textContent = cantidad;
          row.classList.toggle('picked', cantidad > 0);
          if (cantidad) seleccionados.set(productId, cantidad);
          else seleccionados.delete(productId);
          recalcular();
        });

        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const button = $('button[type="submit"]', form);
          const data = Object.fromEntries(new FormData(form).entries());
          const fecha = new Date(data.fecha);
          if (Number.isNaN(fecha.getTime())) {
            showErrors(form, { message: 'Elegí una fecha válida.', errors: { fecha: 'Fecha inválida.' } });
            return;
          }

          const payload = {
            cliente_id: data.cliente_id,
            fecha: fecha.toISOString(),
            observaciones: data.observaciones,
            items: [...seleccionados].filter(([, cantidad]) => cantidad > 0)
              .map(([producto_id, cantidad]) => ({ producto_id, cantidad })),
          };

          setBusy(button, true, 'Guardando...');
          try {
            await api(id ? `/ventas/${id}` : '/ventas', {
              method: id ? 'PUT' : 'POST',
              body: JSON.stringify(payload),
            });
            close();
            toast(id ? 'Venta actualizada' : 'Venta registrada');
            render();
          } catch (error) {
            showErrors(form, error);
            toast(error.message, 'error');
            setBusy(button, false);
          }
        });
      },
    });
  } catch (error) {
    toast(error.message, 'error');
  }
}

/* ---------- Enrutado ---------- */
const routes = {
  '/inicio': viewInicio,
  '/productos': viewProductos,
  '/clientes': viewClientes,
  '/ventas': viewVentas,
};

const fabLabels = {
  '/productos': 'Nuevo perfume',
  '/clientes': 'Nuevo cliente',
  '/ventas': 'Nueva venta',
};

let renderToken = 0;
let currentPath = '/inicio';

async function render() {
  const token = ++renderToken;
  const hash = location.hash.replace(/^#/, '') || '/inicio';
  const path = routes[hash] ? hash : '/inicio';
  currentPath = path;

  $$('.tab').forEach((tab) => tab.classList.toggle('active', tab.dataset.tab === path.slice(1)));

  const fab = $('#fab');
  fab.hidden = path === '/inicio';
  fab.setAttribute('aria-label', fabLabels[path] || 'Nuevo registro');

  $('#sheet-root').innerHTML = '';
  const root = $('#view');
  root.innerHTML = loadingState();

  try {
    await routes[path](root);
  } catch (error) {
    if (token !== renderToken) return;
    root.innerHTML = errorState(error.message);
  }
}

$('#fab').addEventListener('click', () => {
  if (currentPath === '/productos') openProductoForm();
  if (currentPath === '/clientes') openClienteForm();
  if (currentPath === '/ventas') openVentaForm();
});

window.addEventListener('hashchange', render);

document.addEventListener('error', (event) => {
  const image = event.target;
  if (image instanceof HTMLImageElement && !image.src.endsWith('/img/placeholder.svg')) {
    image.src = PLACEHOLDER;
  }
}, true);

if (!location.hash) location.hash = '#/inicio';
render();
