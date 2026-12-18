require('dotenv').config()
const mongoose = require('mongoose')
if (
  !process.env.MONGODB_URI ||
  !process.env.JWT_SECRET ||
  process.env.JWT_SECRET.length < 32
) {
  console.error('Set MONGODB_URI and a JWT_SECRET of at least 32 characters.')
  process.exit(1)
}
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    require('./app').listen(process.env.PORT || 5000, '0.0.0.0', () =>
      console.log(
        'LearnHub API listening on port ' + (process.env.PORT || 5000),
      ),
    )
  })
  .catch((error) => {
    console.error('MongoDB connection failed:', error.message)
    process.exit(1)
  })
