require('dotenv').config()
const mongoose = require('mongoose')
const { Course } = require('../models')

const DEFAULT_THUMBNAIL = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80'

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error('Set MONGODB_URI in .env file')
  }

  await mongoose.connect(process.env.MONGODB_URI)

  const result = await Course.updateMany(
    { $or: [{ thumbnail: { $in: ['', null] }, { thumbnail: { $exists: false } }] },
    { $set: { thumbnail: DEFAULT_THUMBNAIL } }
  )

  console.log(`Updated ${result.modifiedCount} courses with missing thumbnails`)
  console.log('Thumbnail field now has a default value for new courses')
}

main()
  .catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
