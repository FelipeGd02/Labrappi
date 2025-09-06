const express = require("express")
const path = require("path")
const fs = require("fs")
const cors = require("cors")

const app = express()

app.use(express.json())
app.use(cors())
app.use("/app1", express.static(path.join(__dirname, "app1")))
app.use("/app2", express.static(path.join(__dirname, "app2")))
app.use("/app3", express.static(path.join(__dirname, "app3")))

function readDatabase() {
  try {
    const data = fs.readFileSync(path.join(__dirname, "database.json"), "utf8")
    return JSON.parse(data)
  } catch (error) {
    console.error("Error reading database:", error)
    return { users: [], stores: [], products: [], orders: [], sessions: [] }
  }
}

function writeDatabase(data) {
  try {
    fs.writeFileSync(path.join(__dirname, "database.json"), JSON.stringify(data, null, 2))
    return true
  } catch (error) {
    console.error("Error writing database:", error)
    return false
  }
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) {
    return res.status(401).json({ error: 'Token de acceso requerido' })
  }

  const db = readDatabase()
  const session = db.sessions.find(s => s.token === token)
  
  if (!session) {
    return res.status(403).json({ error: 'Token inválido' })
  }

  req.user = session.user
  next()
}

function generateToken() {
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}

app.post("/api/register", (req, res) => {
  const { email, password, name, role, address, phone, vehicle, license } = req.body
  const db = readDatabase()

  if (!email || !password || !name || !role) {
    return res.status(400).json({ error: 'Faltan campos requeridos' })
  }

  const allowedRoles = ['consumidor', 'administrador', 'repartidor']
  if (!allowedRoles.includes(role)) {
    return res.status(400).json({ error: 'Rol inválido' })
  }

  const existingUser = db.users.find(u => u.email.toLowerCase() === email.toLowerCase())
  if (existingUser) {
    return res.status(409).json({ error: 'El email ya está registrado' })
  }

  const newUser = {
    id: db.users.length > 0 ? Math.max(...db.users.map(u => u.id)) + 1 : 1,
    email,
    password,
    name,
    role
  }

  if (role === 'consumidor') {
    newUser.address = address || ''
    newUser.phone = phone || ''
  } else if (role === 'repartidor') {
    newUser.vehicle = vehicle || ''
    newUser.license = license || ''
  }

  db.users.push(newUser)
  
  const token = generateToken()
  const session = {
    token,
    userId: newUser.id,
    user: newUser,
    createdAt: new Date().toISOString()
  }
  db.sessions.push(session)

  writeDatabase(db)

  return res.status(201).json({
    token,
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role
    }
  })
})

app.post("/api/login", (req, res) => {
  const { email, password } = req.body
  const db = readDatabase()
  
  const user = db.users.find(u => u.email === email && u.password === password)
  
  if (!user) {
    return res.status(401).json({ error: 'Credenciales inválidas' })
  }

  const token = generateToken()
  const session = {
    token,
    userId: user.id,
    user: user,
    createdAt: new Date().toISOString()
  }

  db.sessions.push(session)
  writeDatabase(db)

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  })
})

app.post("/api/logout", authenticateToken, (req, res) => {
  const db = readDatabase()
  db.sessions = db.sessions.filter(s => s.token !== req.headers['authorization'].split(' ')[1])
  writeDatabase(db)
  res.json({ message: 'Sesión cerrada exitosamente' })
})

app.get("/api/stores", (req, res) => {
  const db = readDatabase()
  res.json(db.stores.filter(store => store.isOpen))
})

app.get("/api/stores/:id", (req, res) => {
  const db = readDatabase()
  const store = db.stores.find(s => s.id === parseInt(req.params.id))
  
  if (!store) {
    return res.status(404).json({ error: 'Tienda no encontrada' })
  }
  
  res.json(store)
})

app.put("/api/stores/:id/status", authenticateToken, (req, res) => {
  if (req.user.role !== 'administrador') {
    return res.status(403).json({ error: 'Acceso denegado' })
  }

  const db = readDatabase()
  const store = db.stores.find(s => s.id === parseInt(req.params.id))
  
  if (!store || store.adminId !== req.user.id) {
    return res.status(404).json({ error: 'Tienda no encontrada' })
  }

  store.isOpen = req.body.isOpen
  writeDatabase(db)
  
  res.json(store)
})

app.post("/api/stores", authenticateToken, (req, res) => {
  if (req.user.role !== 'administrador') {
    return res.status(403).json({ error: 'Acceso denegado' })
  }

  const { name, description, address, phone, deliveryTime, deliveryFee } = req.body
  
  if (!name || !description || !address || !phone) {
    return res.status(400).json({ error: 'Faltan campos requeridos' })
  }

  const db = readDatabase()
  
  const existingStore = db.stores.find(s => s.adminId === req.user.id)
  if (existingStore) {
    return res.status(409).json({ error: 'Ya tienes una tienda registrada' })
  }

  const newStore = {
    id: db.stores.length > 0 ? Math.max(...db.stores.map(s => s.id)) + 1 : 1,
    name,
    description,
    address,
    phone,
    isOpen: true,
    adminId: req.user.id,
    rating: 0,
    deliveryTime: deliveryTime || '30-45 min',
    deliveryFee: deliveryFee || 3000
  }

  db.stores.push(newStore)
  writeDatabase(db)
  
  res.status(201).json(newStore)
})

app.put("/api/stores/:id", authenticateToken, (req, res) => {
  if (req.user.role !== 'administrador') {
    return res.status(403).json({ error: 'Acceso denegado' })
  }

  const db = readDatabase()
  const storeIndex = db.stores.findIndex(s => s.id === parseInt(req.params.id))
  
  if (storeIndex === -1 || db.stores[storeIndex].adminId !== req.user.id) {
    return res.status(404).json({ error: 'Tienda no encontrada' })
  }

  const allowedFields = ['name', 'description', 'address', 'phone', 'deliveryTime', 'deliveryFee']
  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) {
      db.stores[storeIndex][field] = req.body[field]
    }
  })

  writeDatabase(db)
  
  res.json(db.stores[storeIndex])
})

app.get("/api/stores/:storeId/products", (req, res) => {
  const db = readDatabase()
  const products = db.products.filter(p => p.storeId === parseInt(req.params.storeId) && p.isAvailable)
  res.json(products)
})

app.post("/api/products", authenticateToken, (req, res) => {
  if (req.user.role !== 'administrador') {
    return res.status(403).json({ error: 'Acceso denegado' })
  }

  const db = readDatabase()
  const newProduct = {
    id: db.products.length > 0 ? Math.max(...db.products.map(p => p.id)) + 1 : 1,
    ...req.body,
    isAvailable: true
  }

  db.products.push(newProduct)
  writeDatabase(db)
  
  res.status(201).json(newProduct)
})

app.put("/api/products/:id", authenticateToken, (req, res) => {
  if (req.user.role !== 'administrador') {
    return res.status(403).json({ error: 'Acceso denegado' })
  }

  const db = readDatabase()
  const productIndex = db.products.findIndex(p => p.id === parseInt(req.params.id))
  
  if (productIndex === -1) {
    return res.status(404).json({ error: 'Producto no encontrado' })
  }

  db.products[productIndex] = { ...db.products[productIndex], ...req.body }
  writeDatabase(db)
  
  res.json(db.products[productIndex])
})

app.post("/api/orders", authenticateToken, (req, res) => {
  if (req.user.role !== 'consumidor' && req.user.role !== 'administrador' && req.user.role !== 'repartidor') {
    return res.status(403).json({ error: 'Acceso denegado' })
  }

  const db = readDatabase()
  const newOrder = {
    id: db.orders.length > 0 ? Math.max(...db.orders.map(o => o.id)) + 1 : 1,
    userId: req.user.id,
    status: 'pendiente',
    createdAt: new Date().toISOString(),
    deliveryId: null,
    ...req.body
  }

  db.orders.push(newOrder)
  writeDatabase(db)
  
  res.status(201).json(newOrder)
})

app.get("/api/orders/user", authenticateToken, (req, res) => {
  if (req.user.role !== 'consumidor' && req.user.role !== 'administrador' && req.user.role !== 'repartidor') {
    return res.status(403).json({ error: 'Acceso denegado' })
  }

  const db = readDatabase()
  const userOrders = db.orders.filter(o => o.userId === req.user.id)
  res.json(userOrders)
})

app.get("/api/orders/all", authenticateToken, (req, res) => {
  if (req.user.role !== 'administrador') {
    return res.status(403).json({ error: 'Acceso denegado' })
  }

  const db = readDatabase()
  res.json(db.orders)
})

app.get("/api/orders/available", authenticateToken, (req, res) => {
  if (req.user.role !== 'repartidor') {
    return res.status(403).json({ error: 'Acceso denegado' })
  }

  const db = readDatabase()
  const availableOrders = db.orders.filter(o => o.status === 'pendiente' && !o.deliveryId)
  res.json(availableOrders)
})

app.get("/api/orders/delivery", authenticateToken, (req, res) => {
  if (req.user.role !== 'repartidor') {
    return res.status(403).json({ error: 'Acceso denegado' })
  }

  const db = readDatabase()
  const deliveryOrders = db.orders.filter(o => o.deliveryId === req.user.id)
  res.json(deliveryOrders)
})

app.put("/api/orders/:id/accept", authenticateToken, (req, res) => {
  if (req.user.role !== 'repartidor') {
    return res.status(403).json({ error: 'Acceso denegado' })
  }

  const db = readDatabase()
  const order = db.orders.find(o => o.id === parseInt(req.params.id))
  
  if (!order) {
    return res.status(404).json({ error: 'Orden no encontrada' })
  }

  if (order.deliveryId) {
    return res.status(400).json({ error: 'Orden ya fue aceptada' })
  }

  order.deliveryId = req.user.id
  order.status = 'en_camino'
  writeDatabase(db)
  
  res.json(order)
})

app.put("/api/orders/:id/status", authenticateToken, (req, res) => {
  const db = readDatabase()
  const order = db.orders.find(o => o.id === parseInt(req.params.id))
  
  if (!order) {
    return res.status(404).json({ error: 'Orden no encontrada' })
  }

  if (req.user.role === 'repartidor' && order.deliveryId !== req.user.id) {
    return res.status(403).json({ error: 'No tienes permisos para esta orden' })
  }

  order.status = req.body.status
  writeDatabase(db)
  
  res.json(order)
})

app.get("/api/user/profile", authenticateToken, (req, res) => {
  res.json(req.user)
})

app.put("/api/user/profile", authenticateToken, (req, res) => {
  const db = readDatabase()
  const userIndex = db.users.findIndex(u => u.id === req.user.id)
  
  if (userIndex === -1) {
    return res.status(404).json({ error: 'Usuario no encontrado' })
  }

  db.users[userIndex] = { ...db.users[userIndex], ...req.body }
  
  const sessionIndex = db.sessions.findIndex(s => s.userId === req.user.id)
  if (sessionIndex !== -1) {
    db.sessions[sessionIndex].user = db.users[userIndex]
  }
  
  writeDatabase(db)
  
  res.json(db.users[userIndex])
})

const PORT = process.env.PORT || 5050
app.listen(PORT, () => {
  console.log(`Servidor ejecutándose en puerto ${PORT}`)
  console.log(`App Consumidor: http://localhost:${PORT}/app1`)
  console.log(`App Administrador: http://localhost:${PORT}/app2`)
  console.log(`App Repartidor: http://localhost:${PORT}/app3`)
})