const PRODUCTS=[
{id:"1",name:"Cristal",category:"Cervezas",price:60,image:"imagenes/cristal.jpg",emoji:"🍺",detail:"Caja / presentación referencial"},
{id:"2",name:"Pilsen Callao",category:"Cervezas",price:62,image:"imagenes/pilsen-callao.jpg",emoji:"🍺",detail:"Pack / presentación referencial"},
{id:"3",name:"Cusqueña Dorada",category:"Cervezas",price:64,image:"imagenes/cusquena-dorada.jpg",emoji:"🍺",detail:"Caja / presentación referencial"},
{id:"4",name:"Cusqueña Trigo",category:"Cervezas",price:64,image:"imagenes/cusquena-trigo.jpg",emoji:"🍺",detail:"Caja / presentación referencial"},
{id:"5",name:"Cusqueña Negra",category:"Cervezas",price:64,image:"imagenes/cusquena-negra.jpg",emoji:"🍺",detail:"Caja / presentación referencial"},
{id:"6",name:"Pilsen Trujillo",category:"Cervezas",price:60,image:"imagenes/pilsen-trujillo.jpg",emoji:"🍺",detail:"Pack / presentación referencial"},
{id:"7",name:"Guaraná Backus",category:"Bebidas sin alcohol",price:35,image:"imagenes/guarana.jpg",emoji:"🥤",detail:"Presentación referencial"},
{id:"8",name:"Maltin Power",category:"Bebidas sin alcohol",price:38,image:"imagenes/maltin-power.jpg",emoji:"🥤",detail:"Presentación referencial"}];

const $=id=>document.getElementById(id);
const leer=k=>{try{return JSON.parse(localStorage.getItem("bc_"+k)||"[]")}catch{return[]}};
const guardar=(k,v)=>localStorage.setItem("bc_"+k,JSON.stringify(v));

let carrito={},nube=null,sesion=null,clienteSesion=null,vigilancia=null,mapaCliente=null,marcadorCliente=null,mapaRepartidor=null,marcadorRepartidor=null,canal=null;
const cfg=window.APP_CONFIG||{};
if(cfg.SUPABASE_URL&&cfg.SUPABASE_ANON_KEY&&window.supabase) nube=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);

/* ---------- AVISOS (TOAST) ---------- */
let timerAviso=null;
function aviso(msg,tipo="info"){
  const t=$("toast");
  t.textContent=msg;
  t.className="toast show"+(tipo==="error"?" toast-error":"");
  clearTimeout(timerAviso);
  timerAviso=setTimeout(()=>t.classList.remove("show"),3000);
}

/* ---------- CARRITO PERSISTENTE ---------- */
function cargarCarrito(){
  try{carrito=JSON.parse(localStorage.getItem("bc_carrito")||"{}")}catch{carrito={}}
  Object.keys(carrito).forEach(id=>{if(!PRODUCTS.find(p=>p.id===id))delete carrito[id]});
}
function guardarCarrito(){localStorage.setItem("bc_carrito",JSON.stringify(carrito))}
cargarCarrito();

/* ---------- NAVEGACIÓN ---------- */
function mostrarVista(v){
  document.querySelectorAll(".view").forEach(x=>x.classList.add("hidden"));
  const vista=$("view-"+v);
  if(!vista)return;
  vista.classList.remove("hidden");
  if(v==="catalogo")renderProductos();
  if(v==="personal")refrescarPersonal();
  setTimeout(()=>{if(mapaCliente)mapaCliente.invalidateSize();if(mapaRepartidor)mapaRepartidor.invalidateSize()},150);
  window.scrollTo({top:0,behavior:"smooth"});
}
window.mostrarVista=mostrarVista;
window.showView=mostrarVista;
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>mostrarVista(b.dataset.view));

/* ---------- PRODUCTOS ---------- */
function tarjeta(p){
  return `<article class="product-card">
    <div class="product-image"><img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.outerHTML='<div class=&quot;product-placeholder&quot;>${p.emoji}</div>'"></div>
    <span class="product-tag">${p.category}</span>
    <h3>${p.name}</h3>
    <p>${p.detail}</p>
    <div class="product-foot"><b>S/ ${p.price.toFixed(2)}</b><button onclick="agregar('${p.id}')" aria-label="Agregar ${p.name}">+</button></div>
  </article>`;
}
$("homeProducts").innerHTML=PRODUCTS.slice(0,4).map(tarjeta).join("");

function renderProductos(){
  const q=($("productSearch").value||"").toLowerCase();
  const c=$("categoryFilter").value;
  const filtrados=PRODUCTS.filter(p=>p.name.toLowerCase().includes(q)&&(c==="Todos"||p.category===c));
  $("catalogProducts").innerHTML=filtrados.length
    ? filtrados.map(tarjeta).join("")
    : `<p class="muted" style="grid-column:1/-1">No se encontraron productos para "${q}".</p>`;
}
$("productSearch").oninput=renderProductos;
$("categoryFilter").onchange=renderProductos;
renderProductos();

/* ---------- CARRITO ---------- */
function agregar(id){
  carrito[id]=(carrito[id]||0)+1;
  guardarCarrito();
  renderCarrito();
  $("cartDrawer").classList.remove("hidden");
  document.body.style.overflow="hidden";
  const p=PRODUCTS.find(x=>x.id===id);
  aviso(`${p.name} agregado al carrito`);
}
window.agregar=agregar;
window.add=agregar;

function cambiarCantidad(id,d){
  carrito[id]=(carrito[id]||0)+d;
  if(carrito[id]<=0)delete carrito[id];
  guardarCarrito();
  renderCarrito();
}
window.cambiarCantidad=cambiarCantidad;
window.qty=cambiarCantidad;

function renderCarrito(){
  const arr=Object.entries(carrito).map(([id,n])=>({...PRODUCTS.find(p=>p.id===id),n}));
  $("cartCount").textContent=arr.reduce((s,p)=>s+p.n,0);
  $("cartItems").innerHTML=arr.map(p=>`
    <div class="cart-row">
      <span><b>${p.name}</b><br>S/ ${p.price} c/u</span>
      <span>
        <button onclick="cambiarCantidad('${p.id}',-1)" aria-label="Quitar uno">−</button>
        ${p.n}
        <button onclick="cambiarCantidad('${p.id}',1)" aria-label="Agregar uno">+</button>
      </span>
    </div>`).join("")||"<p class='muted'>Carrito vacío.</p>";
  $("cartTotal").textContent="S/ "+arr.reduce((s,p)=>s+p.price*p.n,0).toFixed(2);
}

function abrirCarrito(){
  $("cartDrawer").classList.remove("hidden");
  document.body.style.overflow="hidden";
}
function cerrarCarrito(){
  $("cartDrawer").classList.add("hidden");
  document.body.style.overflow="";
}
$("cartOpen").onclick=abrirCarrito;
$("cartClose").onclick=cerrarCarrito;
$("cartDrawer").addEventListener("click",e=>{if(e.target===$("cartDrawer"))cerrarCarrito()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("cartDrawer").classList.contains("hidden"))cerrarCarrito()});

/* ---------- CÓDIGO ÚNICO ---------- */
function generarCodigo(){
  let c,existe=true,intentos=0;
  while(existe&&intentos<10){
    c="BC-"+Math.floor(100000+Math.random()*900000);
    existe=leer("pedidos").some(o=>o.codigo===c);
    intentos++;
  }
  return c;
}

/* ---------- CHECKOUT ---------- */
$("checkoutForm").onsubmit=async e=>{
  e.preventDefault();
  if(nube && !clienteSesion){
    $("checkoutMessage").textContent="Debes iniciar sesión para confirmar el pedido.";
    return;
  }
  const fd=Object.fromEntries(new FormData(e.target));
  const items=Object.entries(carrito).map(([id,n])=>{
    const p=PRODUCTS.find(x=>x.id===id);
    return {nombre_producto:p.name,cantidad:n,precio_unitario:p.price};
  });
  if(!items.length){
    $("checkoutMessage").textContent="Agrega productos al carrito.";
    return;
  }
  const total=items.reduce((s,p)=>s+p.cantidad*p.precio_unitario,0);
  const c=generarCodigo();
  const btn=e.target.querySelector("button");
  if(btn){btn.disabled=true;btn.textContent="Enviando…"}
  try{
    if(nube){
      const {data:o,error}=await nube.from("pedidos").insert({
        codigo:c,
        nombre_cliente:fd.customer_name,
        telefono_cliente:fd.customer_phone,
        direccion_entrega:fd.delivery_address,
        total,
        estado:"Pedido recibido",
        cliente_id: clienteSesion.user.id
      }).select().single();
      if(error)throw error;
      const {error:e2}=await nube.from("detalle_pedidos").insert(
        items.map(x=>({...x,pedido_id:o.id}))
      );
      if(e2)throw e2;
    }else{
      const a=leer("pedidos");
      a.unshift({
        id:c,codigo:c,
        nombre_cliente:fd.customer_name,
        telefono_cliente:fd.customer_phone,
        direccion_entrega:fd.delivery_address,
        total,estado:"Pedido recibido",
        items,creado_en:new Date().toISOString()
      });
      guardar("pedidos",a);
    }
    $("checkoutMessage").innerHTML=`✅ Pedido creado. <b>Código: ${c}</b><br><small>Guárdalo para seguimiento.</small>`;
    carrito={};
    guardarCarrito();
    renderCarrito();
    e.target.reset();
    aviso("Pedido confirmado");
  }catch(err){
    $("checkoutMessage").textContent="Error: "+err.message;
    aviso("Error al crear pedido","error");
  }finally{
    if(btn){btn.disabled=false;btn.textContent="Confirmar pedido"}
  }
};

/* ---------- SEGUIMIENTO ---------- */
async function buscarPedido(c){
  if(nube){
    const {data,error}=await nube.from("pedidos").select("*,detalle_pedidos(*)").eq("codigo",c).maybeSingle();
    if(error)throw error;
    return data;
  }
  return leer("pedidos").find(x=>x.codigo===c);
}

$("trackBtn").onclick=async()=>{
  const c=$("trackCode").value.trim().toUpperCase();
  if(!c){aviso("Ingresa un código","error");return}
  $("orderDetails").textContent="Consultando…";
  try{
    const o=await buscarPedido(c);
    if(!o){$("orderDetails").textContent="Pedido no encontrado.";return}
    const pasos=["Pedido recibido","En preparación","Verificación de pedido","Despachado","En camino","Entregado"];
    const idx=pasos.indexOf(o.estado);
    $("orderDetails").innerHTML=`
      <div class="order-code">${o.codigo}</div>
      <b>${o.estado}</b>
      <p>Cliente: ${o.nombre_cliente}</p>
      <p>Destino: ${o.direccion_entrega}</p>
      <p>Total: S/ ${Number(o.total).toFixed(2)}</p>
      <div class="timeline">${pasos.map((s,i)=>`
        <div class="step ${i<=idx?'done':''} ${i===idx?'current':''}">
          <b>${s}</b>${i===idx?' <small>(actual)</small>':''}
        </div>`).join("")}
      </div>`;
    await obtenerUbicacion(c);
    suscribir(c);
  }catch(e){
    $("orderDetails").textContent=e.message;
  }
};

async function obtenerUbicacion(c){
  try{
    let l;
    if(nube){
      const r=await nube.from("ubicaciones_repartidor").select("*").eq("codigo_pedido",c).maybeSingle();
      if(r.error)throw r.error;
      l=r.data;
    }else{
      l=leer("ubicaciones").find(x=>x.codigo_pedido===c);
    }
    if(l)actualizarMapa(Number(l.latitud),Number(l.longitud),l.actualizado_en);
    else{$("gpsStatus").textContent="Sin ubicación GPS aún";$("gpsUpdated").textContent="El repartidor aún no comparte su ubicación."}
  }catch(e){
    $("gpsStatus").textContent="Error al consultar GPS";
  }
}

function actualizarMapa(lat,lng,t){
  if(!window.L){$("gpsStatus").textContent="Mapa no disponible";return}
  if(!mapaCliente){
    mapaCliente=L.map("customerMap").setView([lat,lng],15);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:"© OpenStreetMap"}).addTo(mapaCliente);
    marcadorCliente=L.marker([lat,lng]).addTo(mapaCliente).bindPopup("Última ubicación del repartidor").openPopup();
  }else{
    marcadorCliente.setLatLng([lat,lng]);
    mapaCliente.setView([lat,lng],15);
  }
  $("gpsStatus").textContent="GPS actualizado";
  $("gpsUpdated").textContent="Actualizado: "+new Date(t).toLocaleString();
  setTimeout(()=>mapaCliente.invalidateSize(),150);
}

function suscribir(c){
  if(!nube)return;
  if(canal)nube.removeChannel(canal);
  canal=nube.channel("gps-"+c)
    .on("postgres_changes",{event:"*",schema:"public",table:"ubicaciones_repartidor",filter:"codigo_pedido=eq."+c},p=>{
      if(p.new)actualizarMapa(p.new.latitud,p.new.longitud,p.new.actualizado_en);
    })
    .subscribe();
}

/* ---------- RECLAMOS ---------- */
$("claimForm").onsubmit=async e=>{
  e.preventDefault();
  const fd=new FormData(e.target);
  const archivo=fd.get("evidence");
  try{
    if(nube){
      const {data:u}=await nube.auth.getUser();
      if(!u.user)throw Error("Inicia sesión para registrar el reclamo en la nube.");
      let ruta=null;
      if(archivo&&archivo.size){
        ruta=Date.now()+"-"+archivo.name;
        const sub=await nube.storage.from("evidencias-reclamos").upload(ruta,archivo);
        if(sub.error)throw sub.error;
      }
      const r=await nube.from("reclamos").insert({
        codigo_pedido:fd.get("order_code"),
        tipo_reclamo:fd.get("claim_type"),
        descripcion:fd.get("description"),
        ruta_evidencia:ruta,
        cliente_id:u.user.id
      });
      if(r.error)throw r.error;
    }else{
      const a=leer("reclamos");
      a.unshift({
        codigo_pedido:fd.get("order_code"),
        tipo_reclamo:fd.get("claim_type"),
        descripcion:fd.get("description"),
        evidencia:archivo?.name||"",
        creado_en:new Date().toISOString()
      });
      guardar("reclamos",a);
    }
    $("claimMessage").textContent="✅ Reclamo registrado.";
    e.target.reset();
    aviso("Reclamo enviado");
  }catch(err){
    $("claimMessage").textContent=err.message;
    aviso("Error al enviar reclamo","error");
  }
};

/* ---------- PERSONAL ---------- */
$("staffLoginBtn").onclick=async()=>{
  if(!nube){$("staffMessage").textContent="Configura Supabase o entra en modo demostración.";return}
  const email=$("staffEmail").value.trim();
  const password=$("staffPassword").value;
  if(!email||!password){$("staffMessage").textContent="Ingresa correo y contraseña.";return}
  const r=await nube.auth.signInWithPassword({email,password});
  if(r.error){$("staffMessage").textContent=r.error.message;return}
  sesion=r.data.session;
  activarPersonal();
};
$("demoStaffBtn").onclick=()=>{sesion={demo:true};activarPersonal()};

function activarPersonal(){
  $("staffLogin").classList.add("hidden");
  $("staffPanel").classList.remove("hidden");
  cargarPedidos();
  cargarReclamos();
}
function refrescarPersonal(){
  if(sesion)activarPersonal();
  else if(nube){
    nube.auth.getSession().then(({data})=>{
      if(data.session){sesion=data.session;activarPersonal()}
    });
  }
}
$("staffLogoutBtn")?.addEventListener("click",cerrarSesion);
function cerrarSesion(){
  detenerGPS();
  if(nube&&sesion&&!sesion.demo)nube.auth.signOut();
  sesion=null;
  $("staffPanel").classList.add("hidden");
  $("staffLogin").classList.remove("hidden");
}

/* ---------- LISTA DE PEDIDOS ---------- */
async function cargarPedidos(){
  const lista=$("ordersList");
  if(!lista)return;
  lista.textContent="Cargando…";
  try{
    let pedidos;
    if(nube){
      const r=await nube.from("pedidos")
        .select("*,detalle_pedidos(*)")
        .order("creado_en",{ascending:false})
        .limit(50);
      if(r.error)throw r.error;
      pedidos=r.data;
    }else{
      pedidos=leer("pedidos");
    }
    if(!pedidos.length){
      lista.innerHTML="<p class='muted'>No hay pedidos aún.</p>";
      return;
    }
    lista.innerHTML=pedidos.map(o=>{
      const items=o.detalle_pedidos||o.items||[];
      const productosHTML=items.map(it=>`
        <div class="item-row">
          <span>${it.nombre_producto||it.product_name} × ${it.cantidad||it.quantity}</span>
          <span>S/ ${Number(it.precio_unitario||it.unit_price).toFixed(2)}</span>
          <span><b>S/ ${(Number(it.precio_unitario||it.unit_price)*(it.cantidad||it.quantity)).toFixed(2)}</b></span>
        </div>`).join("")||"<p class='muted'>Sin detalle.</p>";

      const cls=o.estado==="Entregado"?"entregado":
                o.estado==="Incidencia reportada"?"incidencia":
                o.estado==="En camino"?"en-camino":"";

      return `
      <div class="pedido-card">
        <div class="pedido-head">
          <div>
            <b style="font-size:15px">${o.codigo}</b>
            <span class="status ${cls}" style="margin-left:8px">${o.estado}</span>
          </div>
          <div style="text-align:right">
            <b>S/ ${Number(o.total).toFixed(2)}</b>
            <div style="margin-top:5px">
              <button type="button" onclick="usarCodigo('${o.codigo}')" style="padding:4px 10px;font-size:10px">Usar en GPS/Estado</button>
            </div>
          </div>
        </div>

        <div class="pedido-info">
          <div><small>👤 Cliente</small><br><b>${o.nombre_cliente}</b></div>
          <div><small>📞 Teléfono</small><br><b><a href="tel:${o.telefono_cliente}" style="color:#2864e8;text-decoration:none">${o.telefono_cliente}</a></b></div>
          <div style="grid-column:1/-1"><small>📍 Dirección de entrega</small><br><b>${o.direccion_entrega}</b></div>
          <div style="grid-column:1/-1"><small>🕒 Fecha del pedido</small><br><b>${o.creado_en?new Date(o.creado_en).toLocaleString():"—"}</b></div>
        </div>

        <div class="pedido-productos">
          <small style="font-weight:700;color:#53627a">📦 Productos pedidos:</small>
          ${productosHTML}
        </div>

        <div class="pedido-checks">
          <label><input type="checkbox" ${["En preparación","Verificación de pedido","Despachado","En camino","Entregado"].includes(o.estado)?"checked":""} onchange="marcarEstado('${o.codigo}','En preparación',this.checked)"> Preparado</label>
          <label><input type="checkbox" ${["Verificación de pedido","Despachado","En camino","Entregado"].includes(o.estado)?"checked":""} onchange="marcarEstado('${o.codigo}','Verificación de pedido',this.checked)"> Verificado</label>
          <label><input type="checkbox" ${["Despachado","En camino","Entregado"].includes(o.estado)?"checked":""} onchange="marcarEstado('${o.codigo}','Despachado',this.checked)"> Despachado</label>
        </div>
      </div>`;
    }).join("");
  }catch(e){
    lista.innerHTML=`<p class="muted">Error: ${e.message}</p>`;
  }
}

window.usarCodigo=cod=>{
  $("staffOrderCode").value=cod;
  $("driverOrderCode").value=cod;
  aviso("Código cargado: "+cod);
};
window.marcarEstado=async(codigo,estado,checked)=>{
  if(!checked)return;
  try{
    if(nube){
      const r=await nube.from("pedidos").update({estado}).eq("codigo",codigo);
      if(r.error)throw r.error;
    }else{
      const a=leer("pedidos"),o=a.find(x=>x.codigo===codigo);
      if(o)o.estado=estado;
      guardar("pedidos",a);
    }
    aviso("Estado actualizado: "+estado);
    cargarPedidos();
  }catch(e){
    aviso("Error: "+e.message,"error");
  }
};
if($("refreshOrdersBtn"))$("refreshOrdersBtn").onclick=cargarPedidos;

/* ---------- LISTA DE RECLAMOS ---------- */
async function cargarReclamos(){
  const lista=$("claimsList");
  if(!lista)return;
  lista.textContent="Cargando…";
  try{
    let reclamos;
    if(nube){
      const r=await nube.from("reclamos").select("*").order("creado_en",{ascending:false}).limit(50);
      if(r.error)throw r.error;
      reclamos=r.data;
    }else{
      reclamos=leer("reclamos");
    }
    if(!reclamos.length){lista.innerHTML="<p class='muted'>No hay reclamos.</p>";return}
    lista.innerHTML=reclamos.map(c=>{
      const pendiente=c.estado==="Pendiente"||!c.estado;
      return `<div class="order-row">
        <div>
          <b>${c.codigo_pedido}</b>
          <small>${c.tipo_reclamo}</small>
          <small>${c.descripcion}</small>
          ${c.ruta_evidencia?`<small>📷 Evidencia adjunta</small>`:c.evidencia?`<small>📷 ${c.evidencia}</small>`:""}
        </div>
        <div style="text-align:right">
          <span class="status ${pendiente?'':'entregado'}">${c.estado||'Pendiente'}</span>
          ${pendiente?`<button type="button" onclick="resolverReclamo('${c.id||c.codigo_pedido}')" style="padding:4px 10px;font-size:10px">Resolver</button>`:""}
        </div>
      </div>`;
    }).join("");
  }catch(e){
    lista.innerHTML=`<p class="muted">Error: ${e.message}</p>`;
  }
}
window.resolverReclamo=async id=>{
  try{
    if(nube){
      const r=await nube.from("reclamos").update({estado:"Resuelto"}).eq("id",id);
      if(r.error)throw r.error;
    }else{
      const a=leer("reclamos");
      const c=a.find(x=>x.codigo_pedido===id||x.id===id);
      if(c)c.estado="Resuelto";
      guardar("reclamos",a);
    }
    aviso("Reclamo resuelto");
    cargarReclamos();
  }catch(e){
    aviso("Error: "+e.message,"error");
  }
};
if($("refreshClaimsBtn"))$("refreshClaimsBtn").onclick=cargarReclamos;

/* ---------- GPS REPARTIDOR ---------- */
async function guardarGPS(c,lat,lng){
  const fila={codigo_pedido:c,latitud:lat,longitud:lng,actualizado_en:new Date().toISOString()};
  if(nube){
    const r=await nube.from("ubicaciones_repartidor").upsert(fila,{onConflict:"codigo_pedido"});
    if(r.error)throw r.error;
  }else{
    const a=leer("ubicaciones").filter(x=>x.codigo_pedido!==c);
    a.push(fila);
    guardar("ubicaciones",a);
  }
  if(!window.L)return;
  if(!mapaRepartidor){
    mapaRepartidor=L.map("driverMap").setView([lat,lng],15);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:"© OpenStreetMap"}).addTo(mapaRepartidor);
    marcadorRepartidor=L.marker([lat,lng]).addTo(mapaRepartidor);
  }else{
    marcadorRepartidor.setLatLng([lat,lng]);
    mapaRepartidor.setView([lat,lng],15);
  }
}

$("gpsStart").onclick=()=>{
  if(!sesion){$("driverGpsMessage").textContent="Inicia sesión.";return}
  const c=$("driverOrderCode").value.trim().toUpperCase();
  if(!c){$("driverGpsMessage").textContent="Escribe código de pedido.";return}
  if(!navigator.geolocation){$("driverGpsMessage").textContent="GPS no disponible.";return}
  if(vigilancia!==null)navigator.geolocation.clearWatch(vigilancia);
  vigilancia=navigator.geolocation.watchPosition(async p=>{
    try{
      await guardarGPS(c,p.coords.latitude,p.coords.longitude);
      $("driverGpsMessage").textContent="Compartiendo GPS · precisión "+Math.round(p.coords.accuracy)+" m";
    }catch(e){
      $("driverGpsMessage").textContent=e.message;
    }
  },e=>$("driverGpsMessage").textContent=e.message,{enableHighAccuracy:true,maximumAge:3000,timeout:20000});
};

function detenerGPS(){
  if(vigilancia!==null){navigator.geolocation.clearWatch(vigilancia);vigilancia=null}
  if($("driverGpsMessage"))$("driverGpsMessage").textContent="GPS detenido";
}
$("gpsStop").onclick=detenerGPS;

/* ---------- ACTUALIZAR ESTADO ---------- */
$("updateOrderBtn").onclick=async()=>{
  if(!sesion)return;
  const c=$("staffOrderCode").value.trim().toUpperCase();
  const s=$("staffOrderStatus").value;
  if(!c){$("updateMessage").textContent="Escribe código de pedido.";return}
  try{
    if(nube){
      const r=await nube.from("pedidos").update({estado:s}).eq("codigo",c);
      if(r.error)throw r.error;
    }else{
      const a=leer("pedidos"),o=a.find(x=>x.codigo===c);
      if(!o)throw Error("Pedido no encontrado en este navegador.");
      o.estado=s;
      guardar("pedidos",a);
    }
    $("updateMessage").textContent="✅ Estado actualizado.";
    aviso("Estado actualizado");
    cargarPedidos();
  }catch(e){
    $("updateMessage").textContent=e.message;
  }
};

/* ---------- AUTENTICACIÓN DE CLIENTES ---------- */
async function actualizarEstadoCliente(){
  if(!nube)return;
  const {data}=await nube.auth.getSession();
  clienteSesion=data.session;
  const authDiv=$("clienteAuth");
  const datosDiv=$("checkoutDatos");
  if(!authDiv||!datosDiv)return;
  if(clienteSesion){
    authDiv.classList.add("hidden");
    datosDiv.classList.remove("hidden");
  }else{
    authDiv.classList.remove("hidden");
    datosDiv.classList.add("hidden");
  }
}
actualizarEstadoCliente();
if(nube)nube.auth.onAuthStateChange(()=>actualizarEstadoCliente());

$("clienteLoginBtn") && ($("clienteLoginBtn").onclick=async()=>{
  const email=$("clienteEmail").value.trim();
  const password=$("clientePassword").value;
  if(!email||!password){$("clienteAuthMessage").textContent="Ingresa correo y contraseña.";return}
  const r=await nube.auth.signInWithPassword({email,password});
  if(r.error){$("clienteAuthMessage").textContent=r.error.message;return}
  aviso("Sesión iniciada");
  actualizarEstadoCliente();
});

$("clienteRegisterBtn") && ($("clienteRegisterBtn").onclick=async()=>{
  const email=$("clienteEmail").value.trim();
  const password=$("clientePassword").value;
  if(!email||!password){$("clienteAuthMessage").textContent="Ingresa correo y contraseña.";return}
  if(password.length<6){$("clienteAuthMessage").textContent="La contraseña debe tener al menos 6 caracteres.";return}
  const r=await nube.auth.signUp({email,password});
  if(r.error){$("clienteAuthMessage").textContent=r.error.message;return}
  $("clienteAuthMessage").textContent="✅ Cuenta creada. Revisa tu correo o inicia sesión.";
  aviso("Cuenta creada");
});

/* ---------- INICIO ---------- */
renderCarrito();
if(nube)nube.auth.getSession().then(({data})=>{
  if(data.session){
    sesion=data.session;
    clienteSesion=data.session;
    actualizarEstadoCliente();
  }
});