const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = 3000;

// Configuración de fotos
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'public/uploads/')
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname)
    }
});
const upload = multer({ storage: storage });

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Base de datos
const db = new sqlite3.Database('./database.db', (err) => {
    if (err) {
        console.error('Error al abrir la BD:', err.message);
    } else {
        console.log('Conectado a la base de datos SQLite.');
        db.run(`CREATE TABLE IF NOT EXISTS Productos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            categoria TEXT NOT NULL,
            precio REAL NOT NULL,
            imagen_url TEXT,
            stock INTEGER NOT NULL
        )`);
    }
});

// 1. RUTA: Iniciar sesión
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    if (email === 'edissonmora120@gmail.com' && password === 'xG7$vP2@kL9!') {
        res.redirect('/admin.html');
    } else {
        res.send('<h1>Error: Credenciales incorrectas</h1><a href="/login.html">Volver</a>');
    }
});

// 2. RUTA: Subir un nuevo producto
app.post('/api/productos', upload.single('imagen'), (req, res) => {
    // Aquí le decimos que también reciba el "stock" del formulario
    const { nombre, categoria, precio, stock } = req.body; 
    const imagen_url = req.file ? '/uploads/' + req.file.filename : '';
    
    // Cambiamos el "1" por la palabra "stock"
    db.run(`INSERT INTO Productos (nombre, categoria, precio, imagen_url, stock) VALUES (?, ?, ?, ?, ?)`,
        [nombre, categoria, precio, imagen_url, stock],
        function(err) {
            if (err) return res.status(500).send("Error al guardar el producto.");
            res.redirect('/admin.html');
        });
});

// 3. RUTA: Leer los productos para mostrarlos
app.get('/api/productos', (req, res) => {
    db.all("SELECT * FROM Productos", [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// 4. RUTA: Eliminar un producto (¡Esta es la que estaba fallando!)
app.delete('/api/productos/:id', (req, res) => {
    const id = req.params.id;
    db.run(`DELETE FROM Productos WHERE id = ?`, id, function(err) {
        if (err) {
            return res.status(500).send("Error al eliminar el producto.");
        }
        res.status(200).send("Producto eliminado correctamente.");
    });
});

// NUEVA RUTA: Aprobar venta manual (Resta 1 al stock)
app.put('/api/productos/:id/vender', (req, res) => {
    const id = req.params.id;
    // Solo resta si hay más de 0 en stock
    db.run(`UPDATE Productos SET stock = stock - 1 WHERE id = ? AND stock > 0`, [id], function(err) {
        if (err) {
            return res.status(500).send("Error al actualizar el inventario.");
        }
        res.status(200).send("Stock actualizado correctamente.");
    });
});

// NUEVA RUTA: Editar un producto (Nombre, Precio y Stock)
app.put('/api/productos/:id/editar', (req, res) => {
    const id = req.params.id;
    const { nombre, precio, stock } = req.body;
    
    db.run(`UPDATE Productos SET nombre = ?, precio = ?, stock = ? WHERE id = ?`, 
        [nombre, precio, stock, id], 
        function(err) {
            if (err) {
                return res.status(500).send("Error al actualizar el producto.");
            }
            res.status(200).send("Producto editado correctamente.");
    });
});

// Encender servidor
app.listen(PORT, () => {
    console.log(`¡Servidor de CHAVAL store corriendo! Visita: http://localhost:${PORT}`);
});