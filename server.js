const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const path = require('path');
const multer = require('multer');
const PDFDocument = require('pdfkit');

const app = express();
const PORT = 3000;

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/imagenes/'); 
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname)); 
    }
});
const upload = multer({ storage: storage });

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

const db = new sqlite3.Database('./biblioteca.db', (err) => {
    if (err) console.error('Error DB:', err.message);
    else console.log('Conectado exitosamente a SQLite.');
});

db.serialize(() => {
    db.run("PRAGMA foreign_keys = ON");

    db.run(`CREATE TABLE IF NOT EXISTS usuarios (
        id_usuario INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        matricula TEXT NOT NULL UNIQUE,
        telefono TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS libros (
        id_libro INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo TEXT NOT NULL,
        autor TEXT,
        isbn TEXT UNIQUE,
        stock INTEGER NOT NULL DEFAULT 0,
        precio_reposicion REAL,
        imagen TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS prestamos (
        id_prestamo INTEGER PRIMARY KEY AUTOINCREMENT,
        id_usuario INTEGER NOT NULL,
        fecha_prestamo TEXT DEFAULT CURRENT_TIMESTAMP,
        fecha_limite TEXT,
        estado TEXT CHECK(estado IN ('Activo', 'Finalizado')) DEFAULT 'Activo',
        FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS detalle_prestamo (
        id_detalle INTEGER PRIMARY KEY AUTOINCREMENT,
        id_prestamo INTEGER NOT NULL,
        id_libro INTEGER NOT NULL,
        cantidad INTEGER NOT NULL DEFAULT 1,
        FOREIGN KEY (id_prestamo) REFERENCES prestamos(id_prestamo),
        FOREIGN KEY (id_libro) REFERENCES libros(id_libro)
    )`);
});

app.get('/api/libros', (req, res) => {
    db.all("SELECT * FROM libros", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/libros', upload.single('imagen'), (req, res) => {
    const { titulo, autor, isbn, stock, precio } = req.body;
    
    const imagenPath = req.file ? `/imagenes/${req.file.filename}` : null;

    const sql = `INSERT INTO libros (titulo, autor, isbn, stock, precio_reposicion, imagen) VALUES (?, ?, ?, ?, ?, ?)`;
    const params = [titulo, autor, isbn, stock, precio, imagenPath];
    
    db.run(sql, params, function(err) {
        if (err) return res.status(400).json({ error: err.message });
        res.json({ message: "Libro agregado", id: this.lastID });
    });
});

app.put('/api/libros/:id', upload.single('imagen'), (req, res) => {
    const { titulo, autor, isbn, stock, precio } = req.body;
    let sql, params;

    if (req.file) {
        const imagenPath = `/imagenes/${req.file.filename}`;
        sql = `UPDATE libros SET titulo=?, autor=?, isbn=?, stock=?, precio_reposicion=?, imagen=? WHERE id_libro=?`;
        params = [titulo, autor, isbn, stock, precio, imagenPath, req.params.id];
    } else {
        sql = `UPDATE libros SET titulo=?, autor=?, isbn=?, stock=?, precio_reposicion=? WHERE id_libro=?`;
        params = [titulo, autor, isbn, stock, precio, req.params.id];
    }

    db.run(sql, params, function(err) {
        if (err) return res.status(400).json({ error: err.message });
        res.json({ message: "Libro actualizado" });
    });
});

app.delete('/api/libros/:id', (req, res) => {
    db.run("DELETE FROM libros WHERE id_libro = ?", req.params.id, function(err) {
        if (err) return res.status(400).json({ error: err.message });
        res.json({ message: "Libro eliminado", changes: this.changes });
    });
});

app.get('/api/usuarios', (req, res) => {
    db.all("SELECT * FROM usuarios", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/usuarios', (req, res) => {
    const { nombre, matricula, telefono } = req.body;
    db.run("INSERT INTO usuarios (nombre, matricula, telefono) VALUES (?, ?, ?)", 
        [nombre, matricula, telefono], 
        function(err) {
            if (err) return res.status(400).json({ error: err.message });
            res.json({ message: "Usuario registrado", id: this.lastID });
    });
});

app.put('/api/usuarios/:id', (req, res) => {
    const { nombre, matricula, telefono } = req.body;
    db.run("UPDATE usuarios SET nombre=?, matricula=?, telefono=? WHERE id_usuario=?", 
        [nombre, matricula, telefono, req.params.id], 
        function(err) {
            if (err) return res.status(400).json({ error: err.message });
            res.json({ message: "Usuario actualizado" });
    });
});

app.delete('/api/usuarios/:id', (req, res) => {
    db.run("DELETE FROM usuarios WHERE id_usuario = ?", req.params.id, function(err) {
        if (err) return res.status(400).json({ error: err.message });
        res.json({ message: "Usuario eliminado" });
    });
});

app.post('/api/prestamos', (req, res) => {
    const { id_usuario, libros, fecha_limite } = req.body;
    
    if (!libros || libros.length === 0) {
        return res.status(400).json({ error: "El carrito está vacío" });
    }

    db.serialize(() => {
        db.run("BEGIN TRANSACTION");

        const sqlPrestamo = "INSERT INTO prestamos (id_usuario, fecha_limite) VALUES (?, ?)";
        
        db.run(sqlPrestamo, [id_usuario, fecha_limite], function(err) {
            if (err) {
                db.run("ROLLBACK");
                return res.status(500).json({ error: err.message });
            }

            const id_prestamo = this.lastID;
            const sqlDetalle = "INSERT INTO detalle_prestamo (id_prestamo, id_libro) VALUES (?, ?)";
            const sqlUpdateStock = "UPDATE libros SET stock = stock - 1 WHERE id_libro = ?";

            libros.forEach(libro => {
                db.run(sqlDetalle, [id_prestamo, libro.id_libro]);
                db.run(sqlUpdateStock, [libro.id_libro]);
            });

            db.run("COMMIT", function(err) {
                if (err) return res.status(500).json({ error: "Error en transacción" });
                res.json({ message: "Préstamo exitoso", id_prestamo: id_prestamo });
            });
        });
    });
});

app.get('/api/prestamos/:id/pdf', (req, res) => {
    const id = req.params.id;
    const sql = `
        SELECT p.id_prestamo, p.fecha_prestamo, p.fecha_limite, 
               u.nombre as usuario, u.matricula,
               l.titulo, l.autor 
        FROM prestamos p
        JOIN usuarios u ON p.id_usuario = u.id_usuario
        JOIN detalle_prestamo dp ON p.id_prestamo = dp.id_prestamo
        JOIN libros l ON dp.id_libro = l.id_libro
        WHERE p.id_prestamo = ?
    `;

    db.all(sql, [id], (err, rows) => {
        if (err) return res.status(500).send("Error BD");
        if (!rows || rows.length === 0) return res.status(404).send("No encontrado");

        const doc = new PDFDocument();
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename=ticket_${id}.pdf`);

        doc.pipe(res);

        doc.fontSize(20).text('Biblioteca Escolar', { align: 'center' });
        doc.moveDown();
        doc.fontSize(12).text(`Folio: #${rows[0].id_prestamo}`);
        doc.text(`Fecha: ${rows[0].fecha_prestamo}`);
        doc.text(`Cliente: ${rows[0].usuario} (${rows[0].matricula})`);
        doc.text(`Devolución: ${rows[0].fecha_limite}`);
        doc.moveDown();
        doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
        doc.moveDown();
        
        doc.fontSize(14).text('Libros Prestados:', { underline: true });
        doc.fontSize(12);
        rows.forEach((r, i) => {
            doc.text(`${i + 1}. ${r.titulo} - ${r.autor}`);
        });

        doc.end();
    });
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});