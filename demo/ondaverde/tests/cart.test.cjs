const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "../script.js"), "utf8");

function setup() {
  const storage = new Map();
  const ctx = vm.createContext({
    location: { pathname: "/demo/ondaverde/" },
    window: { matchMedia: () => ({ matches: false }) },
    document: {
      addEventListener() {},
      dispatchEvent() {},
      body: {
        classList: { contains: () => false },
        dataset: { pagina: "home" },
      },
    },
    localStorage: {
      getItem: (k) => storage.get(k),
      setItem: (k, v) => storage.set(k, v),
    },
    CustomEvent: class {},
  });
  assert.ok(source.trimEnd().endsWith("initApp();"));
  vm.runInContext(source.trimEnd().slice(0, -"initApp();".length), ctx);
  vm.runInContext(
    'PRODUCTOS = [{id:"ov-001", precio:9500, descuento:0, stock:5},{id:"ov-002", precio:10000, descuento:10, stock:3}];',
    ctx,
  );
  return { run: (s) => vm.runInContext(s, ctx), storage };
}

test("cantidades, stock y totales de varias líneas", () => {
  const { run } = setup();
  run("Cart.add(PRODUCTOS[0], 2); Cart.add(PRODUCTOS[1], 1);");
  assert.equal(run("Cart.total()"), 28000);
  run("Cart.add(PRODUCTOS[0], 8)");
  assert.equal(run("Cart.count()"), 6);
  run('Cart.setQty("ov-002", 0)');
  assert.equal(run("Cart.total()"), 56500);
  run('Cart.remove("ov-001")');
  assert.equal(run("Cart.total()"), 9000);
  run("Cart.clear()");
  assert.equal(run("Cart.count()"), 0);
});

test("reconciliar elimina referencias inexistentes y stock agotado", () => {
  const { run } = setup();
  run(
    'Cart.save([{id:"ov-001",qty:8},{id:"ov-002",qty:1},{id:"ov-099",qty:1}]); Cart.syncStock([{id:"ov-001",stock:2},{id:"ov-002",stock:0}]);',
  );
  assert.equal(run("JSON.stringify(Cart.get())"), '[{"id":"ov-001","qty":2}]');
});

test("datos corruptos y duplicados no contaminan el carrito", () => {
  const { run, storage } = setup();
  storage.set("ondaverde_cart", "{broken");
  assert.equal(run("Cart.count()"), 0);
  assert.equal(run('JSON.stringify(cleanCart({id:"ov-001"}))'), "[]");
  assert.equal(
    run(
      'JSON.stringify(cleanCart([null,{id:"<script>",qty:1},{id:"ov-001",qty:2.9},{id:"ov-001",qty:4},{id:"ov-002",qty:-2},{id:"ov-003",qty:"4"},{id:"ov-004",qty:Infinity},{id:"ov-005",qty:300}]))',
    ),
    '[{"id":"ov-001","qty":2},{"id":"ov-005","qty":99}]',
  );
});

test("persistencia acotada a 40 referencias y solo id/cantidad", () => {
  const { run } = setup();
  assert.equal(
    run(
      'cleanCart(Array.from({length:150},(_,i)=>({id:`ov-${String(i).padStart(3,"0")}`,qty:1,nombre:"No guardar"}))).length',
    ),
    40,
  );
  assert.equal(
    run('JSON.stringify(cleanCart([{id:"ov-001",qty:1,nombre:"No guardar"}]))'),
    '[{"id":"ov-001","qty":1}]',
  );
});

test("precio argentino, descuento y texto seguro", () => {
  const { run } = setup();
  assert.equal(run("formatearPrecio(9500)"), "$9.500");
  assert.equal(run("precioFinal({precio:101,descuento:10})"), 91);
  assert.equal(
    run('esc("<img src=x> & \\\"hola\\\"")'),
    "&lt;img src=x&gt; &amp; &quot;hola&quot;",
  );
  assert.equal(run("safeQty(1000,5)"), 5);
  assert.equal(run('safeQty("dato")'), 1);
});

test("ambos modelos y catálogos comparten el mismo motor", () => {
  for (const file of [
    "index.html",
    "modelo-2.html",
    "catalogo.html",
    "catalogo-2.html",
    "admin.html",
  ]) {
    const html = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
    assert.match(html, /src="script\.js\?v=/);
    assert.doesNotMatch(html, /productos\.js/);
  }
});
