import { useEffect, useState } from 'react'
import { Search, X, Sparkles } from 'lucide-react'
import { getApiErrorMessage } from '../api/axios'
import { getCourses } from '../api/courses'
import CourseCard from '../components/CourseCard'
import { CourseCardSkeleton } from '../components/Skeletons'
import { extractCourses, getEntityId } from '../utils/course'

const CATEGORY_OPTIONS = [
  'All',
  'Web Development',
  'Data & AI',
  'DevOps',
  'Design',
]

const LEVEL_OPTIONS = ['All', 'Beginner', 'Intermediate', 'Advanced']

const DEMO_COURSES = [
  {
    _id: 'demo-1',
    id: 'demo-1',
    title: 'Modern React Development: From Zero to Production',
    description: 'Master React 18, hooks, Next.js, and TypeScript with real-world projects.',
    category: 'Web Development',
    level: 'Intermediate',
    thumbnail: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&q=80',
    instructor: {
      _id: 'instructor-1',
      name: 'Demo Instructor 1',
    },
    isPublished: true,
    sections: [
      {
        _id: 'section-1',
        sectionTitle: 'Getting started',
        order: 0,
        lessons: [
          {
            _id: 'lesson-1-1',
            title: 'Introduction',
            order: 0,
            videoUrl: '',
            content: 'Welcome to this course.',
          },
          {
            _id: 'lesson-1-2',
            title: 'Core concepts',
            order: 1,
            videoUrl: '',
            content: 'Practice the concepts in this lesson.',
          },
        ],
      },
    ],
    quiz: 'demo-quiz-1',
  },
  {
    _id: 'demo-2',
    id: 'demo-2',
    title: 'Machine Learning Fundamentals with Python',
    description: 'Build and deploy ML models using scikit-learn, TensorFlow, and PyTorch.',
    category: 'Data & AI',
    level: 'Beginner',
    thumbnail: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=800&q=80',
    instructor: {
      _id: 'instructor-2',
      name: 'Demo Instructor 2',
    },
    isPublished: true,
    sections: [
      {
        _id: 'section-2',
        sectionTitle: 'Getting started',
        order: 0,
        lessons: [
          {
            _id: 'lesson-2-1',
            title: 'Introduction',
            order: 0,
            videoUrl: '',
            content: 'Welcome to this course.',
          },
          {
            _id: 'lesson-2-2',
            title: 'Core concepts',
            order: 1,
            videoUrl: '',
            content: 'Practice the concepts in this lesson.',
          },
        ],
      },
    ],
    quiz: 'demo-quiz-2',
  },
  {
    _id: 'demo-3',
    id: 'demo-3',
    title: 'Cloud Architecture with AWS & Kubernetes',
    description: 'Design scalable cloud infrastructure and deploy containerized applications.',
    category: 'DevOps',
    level: 'Advanced',
    thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=80',
    instructor: {
      _id: 'instructor-1',
      name: 'Demo Instructor 1',
    },
    isPublished: true,
    sections: [
      {
        _id: 'section-3',
        sectionTitle: 'Getting started',
        order: 0,
        lessons: [
          {
            _id: 'lesson-3-1',
            title: 'Introduction',
            order: 0,
            videoUrl: '',
            content: 'Welcome to this course.',
          },
          {
            _id: 'lesson-3-2',
            title: 'Core concepts',
            order: 1,
            videoUrl: '',
            content: 'Practice the concepts in this lesson.',
          },
        ],
      },
    ],
    quiz: 'demo-quiz-3',
  },
  {
    _id: 'demo-4',
    id: 'demo-4',
    title: 'UI/UX Design Principles for Digital Products',
    description: 'Learn user research, wireframing, prototyping, and design systems.',
    category: 'Design',
    level: 'Beginner',
    thumbnail: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800&q=80',
    instructor: {
      _id: 'instructor-2',
      name: 'Demo Instructor 2',
    },
    isPublished: true,
    sections: [
      {
        _id: 'section-4',
        sectionTitle: 'Getting started',
        order: 0,
        lessons: [
          {
            _id: 'lesson-4-1',
            title: 'Introduction',
            order: 0,
            videoUrl: '',
            content: 'Welcome to this course.',
          },
          {
            _id: 'lesson-4-2',
            title: 'Core concepts',
            order: 1,
            videoUrl: '',
            content: 'Practice the concepts in this lesson.',
          },
        ],
      },
    ],
    quiz: 'demo-quiz-4',
  },
  {
    _id: 'demo-5',
    id: 'demo-5',
    title: 'Full-Stack TypeScript Development',
    description: 'Build complete applications with TypeScript, Node.js, PostgreSQL, and React.',
    category: 'Web Development',
    level: 'Advanced',
    thumbnail: 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=800&q=80',
    instructor: {
      _id: 'instructor-1',
      name: 'Demo Instructor 1',
    },
    isPublished: true,
    sections: [
      {
        _id: 'section-5',
        sectionTitle: 'Getting started',
        order: 0,
        lessons: [
          {
            _id: 'lesson-5-1',
            title: 'Introduction',
            order: 0,
            videoUrl: '',
            content: 'Welcome to this course.',
          },
          {
            _id: 'lesson-5-2',
            title: 'Core concepts',
            order: 1,
            videoUrl: '',
            content: 'Practice the concepts in this lesson.',
          },
        ],
      },
    ],
    quiz: 'demo-quiz-5',
  },
  {
    _id: 'demo-6',
    id: 'demo-6',
    title: 'Deep Learning with Neural Networks',
    description: 'Advanced neural network architectures, CNNs, RNNs, and transformer models.',
    category: 'Data & AI',
    level: 'Advanced',
    thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&q=80',
    instructor: {
      _id: 'instructor-2',
      name: 'Demo Instructor 2',
    },
    isPublished: true,
    sections: [
      {
        _id: 'section-6',
        sectionTitle: 'Getting started',
        order: 0,
        lessons: [
          {
            _id: 'lesson-6-1',
            title: 'Introduction',
            order: 0,
            videoUrl: '',
            content: 'Welcome to this course.',
          },
          {
            _id: 'lesson-6-2',
            title: 'Core concepts',
            order: 1,
            videoUrl: '',
            content: 'Practice the concepts in this lesson.',
          },
        ],
      },
    ],
    quiz: 'demo-quiz-6',
  },
]

function getCourseCategory(course) {
  const category = course?.category
  if (typeof category === 'object') return category?.name || category?.title || null
  return category || null
}

export default function CourseCatalogPage() {
  const [searchInput, setSearchInput] = useState('')
  const [category, setCategory] = useState('All')
  const [level, setLevel] = useState('All')
  const [courses, setCourses] = useState([])
  const [availableCategories, setAvailableCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [_error, setError] = useState('')
  const [_retryCount, _setRetryCount] = useState(0)
  const [isOfflineMode, setIsOfflineMode] = useState(false)
  const [offlineBannerDismissed, setOfflineBannerDismissed] = useState(false)

  const categoryOptions = [...new Set([...CATEGORY_OPTIONS, ...availableCategories])]
  const hasActiveFilters = Boolean(searchInput.trim() || category !== 'All' || level !== 'All')

  useEffect(() => {
    let cancelled = false

    const timeout = setTimeout(async () => {
      if (cancelled) return

      setLoading(true)
      setError('')
      setIsOfflineMode(false)

      try {
        const data = await getCourses({
          q: searchInput,
          category: category === 'All' ? '' : category,
          level: level === 'All' ? '' : level,
        })

        const courseList = extractCourses(data)

        if (!cancelled) {
          setCourses(courseList)
          setAvailableCategories((previousCategories) => {
            const nextCategories = new Set(previousCategories)
            courseList.forEach((course) => {
              const courseCategory = getCourseCategory(course)
              if (courseCategory) nextCategories.add(courseCategory)
            })
            return [...nextCategories]
          })
        }
      } catch (requestError) {
        if (!cancelled) {
          setCourses(DEMO_COURSES)
          setIsOfflineMode(true)
          setError(getApiErrorMessage(requestError, 'Unable to load courses.'))
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }, 350)

    return () => {
      cancelled = true
      clearTimeout(timeout)
    }
  }, [searchInput, category, level])

  const clearFilters = () => {
    setSearchInput('')
    setCategory('All')
    setLevel('All')
  }

  const filteredCourses = isOfflineMode
    ? DEMO_COURSES.filter((course) => {
        const matchesSearch = course.title.toLowerCase().includes(searchInput.toLowerCase()) ||
                               course.description.toLowerCase().includes(searchInput.toLowerCase())
        const matchesCategory = category === 'All' || course.category === category
        const matchesLevel = level === 'All' || course.level === level
        return matchesSearch && matchesCategory && matchesLevel
      })
    : courses

  return (
    <section className="min-h-screen bg-sky-50/80">
      <div className="bg-gradient-to-br from-sky-200 via-sky-100 to-teal-100/90 text-slate-900 py-12 px-4 sm:px-6 lg:px-8 border-b border-sky-300/70">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-emerald-600">Course Catalog</p>
            <h1 className="text-3xl sm:text-4xl font-bold font-heading">Discover & Learn</h1>
            <p className="mt-2 text-stone-600 max-w-2xl">
              Explore courses across programming, design, data science, and more.
            </p>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-3 bg-white border border-stone-200 rounded-2xl p-4 -mb-8 relative z-10 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)]">
            <div className="relative flex-1 w-full">
              <label htmlFor="course-search" className="sr-only">
                Search courses
              </label>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
              <input
                id="course-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search courses..."
                className="w-full rounded-lg border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all duration-200"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {categoryOptions.slice(0, 5).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                    category === cat
                      ? 'bg-emerald-600 text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200 hover:text-stone-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by level"
              value={level}
              onChange={(event) => setLevel(event.target.value)}
              className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all duration-200"
            >
              {LEVEL_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="flex items-center justify-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 transition-colors"
              >
                <X className="h-4 w-4" />
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {isOfflineMode && !offlineBannerDismissed && (
          <div className="mb-6 rounded-xl border border-amber-200/80 bg-amber-50 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-amber-600" />
              <p className="text-sm text-amber-800">
                Backend offline — showing sample preview courses
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOfflineBannerDismissed(true)}
              className="text-amber-600 hover:text-amber-800 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <CourseCardSkeleton key={index} />
            ))}
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
            <h2 className="text-xl font-semibold font-heading text-slate-900">No courses found</h2>
            <p className="mt-2 text-sm text-stone-600">
              {hasActiveFilters
                ? 'Try adjusting your search or filters.'
                : 'There are no courses available in the catalog yet.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-stone-500">
              Showing {filteredCourses.length} {filteredCourses.length === 1 ? 'course' : 'courses'}
            </p>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredCourses.map((course, index) => (
                <CourseCard
                  key={getEntityId(course) || course?.slug || index}
                  course={course}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
