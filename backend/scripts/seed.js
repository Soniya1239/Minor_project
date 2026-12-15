require('dotenv').config()
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const { User, Course, Quiz, Enrollment } = require('../models')

const COURSE_DATA = [
  {
    title: 'Modern React Development: From Zero to Production',
    description: 'Master React 18, hooks, Next.js, and TypeScript with real-world projects.',
    category: 'Web Development',
    level: 'Intermediate',
    thumbnail: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&q=80',
    quizQuestions: [
      { text: 'What hook is used for side effects in React?', options: ['useEffect', 'useSideEffect', 'useAction', 'useLifecycle'], correctIndex: 0 },
      { text: 'Which library is commonly used for routing in React?', options: ['react-router', 'react-nav', 'react-path', 'react-way'], correctIndex: 0 }
    ]
  },
  {
    title: 'Machine Learning Fundamentals with Python',
    description: 'Build and deploy ML models using scikit-learn, TensorFlow, and PyTorch.',
    category: 'Data & AI',
    level: 'Beginner',
    thumbnail: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=800&q=80',
    quizQuestions: [
      { text: 'What does ML stand for?', options: ['Machine Learning', 'Main Logic', 'Memory Link', 'Method Level'], correctIndex: 0 },
      { text: 'Which library is used for data manipulation in Python?', options: ['pandas', 'numpy', 'matplotlib', 'scikit'], correctIndex: 0 }
    ]
  },
  {
    title: 'Cloud Architecture with AWS & Kubernetes',
    description: 'Design scalable cloud infrastructure and deploy containerized applications.',
    category: 'DevOps',
    level: 'Advanced',
    thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=80',
    quizQuestions: [
      { text: 'What does AWS stand for?', options: ['Amazon Web Services', 'Advanced Web Systems', 'Application Web Solutions', 'Automated Web Setup'], correctIndex: 0 },
      { text: 'What is Kubernetes used for?', options: ['Container orchestration', 'Database management', 'Code compilation', 'Network security'], correctIndex: 0 }
    ]
  },
  {
    title: 'UI/UX Design Principles for Digital Products',
    description: 'Learn user research, wireframing, prototyping, and design systems.',
    category: 'Design',
    level: 'Beginner',
    thumbnail: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800&q=80',
    quizQuestions: [
      { text: 'What does UX stand for?', options: ['User Experience', 'User Interface', 'Universal Exchange', 'Utility Express'], correctIndex: 0 },
      { text: 'What is the first step in the design process?', options: ['User research', 'Wireframing', 'Prototyping', 'Testing'], correctIndex: 0 }
    ]
  },
  {
    title: 'Full-Stack TypeScript Development',
    description: 'Build complete applications with TypeScript, Node.js, PostgreSQL, and React.',
    category: 'Web Development',
    level: 'Advanced',
    thumbnail: 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=800&q=80',
    quizQuestions: [
      { text: 'What is TypeScript?', options: ['Typed superset of JavaScript', 'JavaScript framework', 'Database language', 'CSS preprocessor'], correctIndex: 0 },
      { text: 'Which keyword defines a type in TypeScript?', options: ['type', 'var', 'let', 'const'], correctIndex: 0 }
    ]
  },
  {
    title: 'Deep Learning with Neural Networks',
    description: 'Advanced neural network architectures, CNNs, RNNs, and transformer models.',
    category: 'Data & AI',
    level: 'Advanced',
    thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&q=80',
    quizQuestions: [
      { text: 'What does CNN stand for in deep learning?', options: ['Convolutional Neural Network', 'Central Neural Network', 'Computed Neural Network', 'Connected Neural Network'], correctIndex: 0 },
      { text: 'What is a transformer model primarily used for?', options: ['Natural language processing', 'Image classification', 'Database queries', 'Network routing'], correctIndex: 0 }
    ]
  }
]

async function main() {
  if (
    process.env.NODE_ENV !== 'development' ||
    !process.env.MONGODB_URI ||
    !process.env.SEED_PASSWORD ||
    process.env.SEED_PASSWORD.length < 8 ||
    Buffer.byteLength(process.env.SEED_PASSWORD) > 72
  )
    throw new Error(
      'Set NODE_ENV=development, MONGODB_URI and SEED_PASSWORD (8-72 bytes).',
    )
  await mongoose.connect(process.env.MONGODB_URI)
  const hash = await bcrypt.hash(process.env.SEED_PASSWORD, 12)
  const accounts = [
    { name: 'Demo Admin', email: 'admin@learnhub.local', role: 'admin' },
    ...Array.from({ length: 2 }, (_, i) => ({
      name: `Demo Instructor ${i + 1}`,
      email: `instructor${i + 1}@learnhub.local`,
      role: 'instructor',
    })),
    ...Array.from({ length: 5 }, (_, i) => ({
      name: `Demo Student ${i + 1}`,
      email: `student${i + 1}@learnhub.local`,
      role: 'student',
    })),
  ]
  const users = []
  for (const account of accounts) {
    let u = await User.findOne({ email: account.email })
    if (!u) u = await User.create({ ...account, password: hash })
    users.push(u)
  }
  for (let i = 0; i < COURSE_DATA.length; i++) {
    const courseData = COURSE_DATA[i]
    const instructor = users[1 + i % 2]
    let c = await Course.findOne({ title: courseData.title, instructor: instructor._id })
    if (!c)
      c = await Course.create({
        title: courseData.title,
        description: courseData.description,
        category: courseData.category,
        level: courseData.level,
        thumbnail: courseData.thumbnail,
        isPublished: true,
        instructor: instructor._id,
        sections: [
          {
            sectionTitle: 'Getting started',
            order: 0,
            lessons: [
              {
                title: 'Introduction',
                content: 'Welcome to this course.',
                order: 0,
              },
              {
                title: 'Core concepts',
                content: 'Practice the concepts in this lesson.',
                order: 1,
              },
            ],
          },
        ],
      })
    if (!c.quiz) {
      const q = await Quiz.create({
        course: c._id,
        title: `${courseData.title} Quiz`,
        questions: courseData.quizQuestions,
      })
      c.quiz = q._id
      await c.save()
    }
    const studentIndex = i % 5
    await Enrollment.updateOne(
      { student: users[2 + studentIndex]._id, course: c._id },
      { $setOnInsert: { student: users[2 + studentIndex]._id, course: c._id } },
      { upsert: true },
    )
  }
  console.log(
    'Demo data ready. Demo accounts use SEED_PASSWORD supplied on their first creation.',
  )
}
main()
  .catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
