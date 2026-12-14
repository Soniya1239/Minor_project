const jwt = require('jsonwebtoken')
const { User } = require('../models')
async function auth(req, res, next) {
  try {
    const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1]
    if (!token)
      return res.status(401).json({ message: 'Authentication required' })
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    req.user = await User.findById(payload.sub)
    if (!req.user)
      return res.status(401).json({ message: 'Authentication required' })
    next()
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' })
  }
}
const roles =
  (...allowed) =>
  (req, res, next) =>
    allowed.includes(req.user.role)
      ? next()
      : res.status(403).json({ message: 'Forbidden' })
module.exports = { auth, roles }
