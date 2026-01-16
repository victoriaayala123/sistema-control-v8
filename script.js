let productos = JSON.parse(localStorage.getItem("webvic_v7_prod")) || [];
let ventas = JSON.parse(localStorage.getItem("webvic_v7_ventas")) || [];
let filtro = "";

const guardar = () => {
    localStorage.setItem("webvic_v7_prod", JSON.stringify(productos));
    localStorage.setItem("webvic_v7_ventas", JSON.stringify(ventas));
};

const actualizarDatalist = () => {
    const list = document.getElementById("lista-productos");
    if (!list) return;
    list.innerHTML = "";
    productos.forEach(p => {
        const option = document.createElement("option");
        option.value = p.nombre;
        list.appendChild(option);
    });
};

function render() {
    // Inventario
    const tbodyInv = document.getElementById("tbody-inventario");
    if (tbodyInv) {
        tbodyInv.innerHTML = "";
        productos.filter(p => p.nombre.toLowerCase().includes(filtro.toLowerCase()))
        .forEach(p => {
            tbodyInv.innerHTML += `<tr>
                <td>${p.nombre}</td>
                <td>$${Number(p.precio).toFixed(2)}</td>
                <td style="color:${p.stock < 5 ? 'red' : 'black'}; font-weight:bold">${p.stock}</td>
                <td>
                    <button class="btn-sm" style="background:#e0e7ff; color:#4338ca; margin-right:5px" onclick="prepararEdicion('${p.nombre}')">✏️</button>
                    <button class="btn-sm btn-danger" onclick="eliminar('${p.nombre}')">🗑️</button>
                </td>
            </tr>`;
        });
    }

    // Ventas
    const tbodyVnt = document.getElementById("tbody-ventas");
    if (tbodyVnt) {
        tbodyVnt.innerHTML = "";
        let efe = 0, tra = 0;
        ventas.forEach(v => {
            if(v.metodo === "Efectivo") efe += v.total; else tra += v.total;
            tbodyVnt.innerHTML += `<tr>
                <td>${v.hora}</td>
                <td>${v.nombre}</td>
                <td>${v.metodo === "Efectivo" ? '💵' : '📱'} ${v.metodo}</td>
                <td>$${Number(v.total).toFixed(2)}</td>
            </tr>`;
        });

        // Totales
        const resumenDiv = document.getElementById("totales-finales");
        if (resumenDiv) {
            resumenDiv.innerHTML = `
                <div style="display:flex; justify-content:space-between"><span>Efectivo:</span><span>$${efe.toFixed(2)}</span></div>
                <div style="display:flex; justify-content:space-between"><span>Transferencia:</span><span>$${tra.toFixed(2)}</span></div>
                <div style="display:flex; justify-content:space-between; margin-top:10px; color:#4f46e5; font-size:1.2rem">
                    <span>TOTAL CAJA:</span><span>$${(efe+tra).toFixed(2)}</span>
                </div>
            `;
        }
    }
    actualizarDatalist();
}

// Eventos de Formulario
document.getElementById("form-product").onsubmit = (e) => {
    e.preventDefault();
    const n = document.getElementById("nombre").value.trim();
    const p = {
        nombre: n,
        precio: Number(document.getElementById("precio").value),
        stock: Number(document.getElementById("stock").value)
    };
    const i = productos.findIndex(x => x.nombre.toLowerCase() === n.toLowerCase());
    if(i !== -1) productos[i] = p; else productos.push(p);
    
    document.getElementById("btn-save-main").textContent = "Guardar Producto";
    document.getElementById("btn-save-main").style.background = "#6366f1";
    guardar(); render(); e.target.reset();
};

document.getElementById("form-sale").onsubmit = (e) => {
    e.preventDefault();
    const n = document.getElementById("nombre-venta").value;
    const c = Number(document.getElementById("cantidad-venta").value);
    const m = document.getElementById("metodo-pago").value;
    const p = productos.find(x => x.nombre === n);

    if(p && p.stock >= c) {
        p.stock -= c;
        ventas.push({
            hora: new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}),
            nombre: p.nombre, metodo: m, total: p.precio * c
        });
        guardar(); render(); e.target.reset();
    } else { alert("Stock insuficiente o producto no encontrado."); }
};

document.getElementById("busqueda").oninput = (e) => { filtro = e.target.value; render(); };

// Funciones de Acción
function eliminar(n) {
    if(confirm("¿Eliminar producto?")) {
        productos = productos.filter(p => p.nombre !== n);
        guardar(); render();
    }
}

function prepararEdicion(nombreProd) {
    const p = productos.find(x => x.nombre === nombreProd);
    if(p) {
        document.getElementById("nombre").value = p.nombre;
        document.getElementById("precio").value = p.precio;
        document.getElementById("stock").value = p.stock;
        document.getElementById("btn-save-main").textContent = "Actualizar Producto";
        document.getElementById("btn-save-main").style.background = "#10b981";
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

// --- REPORTES Y BACKUP ---

document.getElementById("btn-pdf").onclick = () => {
    try {
        const { jsPDF } = window.jspdf;
        if (!jsPDF) throw new Error("Librería jsPDF no encontrada.");
        
        const doc = new jsPDF();
        const fecha = new Date().toLocaleDateString();
        
        doc.text("Reporte de Ventas - Control Plus", 14, 20);
        doc.autoTable({
            startY: 30,
            head: [['Hora', 'Producto', 'Metodo', 'Total']],
            body: ventas.map(v => [v.hora, v.nombre, v.metodo, `$${v.total.toFixed(2)}`]),
            headStyles: { fillColor: [99, 102, 241] }
        });

        doc.save(`Ventas_${fecha.replace(/\//g, '-')}.pdf`);
    } catch (err) {
        alert("Error al generar PDF. Asegúrate de tener conexión a internet.");
        console.error(err);
    }
};

document.getElementById("btn-csv").onclick = () => {
    let c = "Hora,Producto,Metodo,Total\n";
    ventas.forEach(v => c += `${v.hora},${v.nombre},${v.metodo},${v.total.toFixed(2)}\n`);
    const b = new Blob([c], {type:'text/csv;charset=utf-8'});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = "Ventas.csv"; a.click();
};

document.getElementById("btn-export-bkp").onclick = () => {
    const data = { productos, ventas };
    const blob = new Blob([JSON.stringify(data)], {type: "application/json"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = "backup.json"; a.click();
};

document.getElementById("btn-import-bkp").onclick = () => document.getElementById("input-import").click();
document.getElementById("input-import").onchange = (e) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
        const data = JSON.parse(ev.target.result);
        productos = data.productos || [];
        ventas = data.ventas || [];
        guardar(); render();
    };
    reader.readAsText(e.target.files[0]);
};

document.getElementById("btn-clear").onclick = () => { 
    if(confirm("¿Borrar TODO el inventario?")) { productos = []; guardar(); render(); } 
};

// Carga Inicial
render();