import { runBulkQuestions } from './bulk-questions.js'
import { runBulkFlashcards } from './bulk-flashcards.js'
import { runBulkBlog } from './bulk-blog.js'

const type = process.env.TYPE ?? 'all'
const dryRun = process.env.DRY_RUN !== 'false'

if (type === 'questions' || type === 'all') await runBulkQuestions(dryRun)
if (type === 'flashcards' || type === 'all') await runBulkFlashcards()
if (type === 'blog' || type === 'all') await runBulkBlog(dryRun)
